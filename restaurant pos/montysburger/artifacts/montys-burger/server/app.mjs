import express from 'express';
import { randomUUID, createHash, createHmac } from 'node:crypto';
import { Pool } from 'pg';
import multer from 'multer';
import sharp from 'sharp';
import { fileTypeFromBuffer } from 'file-type';
import { rateLimit } from 'express-rate-limit';
import { clerkMiddleware, clerkClient } from '@clerk/express';
import { publishableKeyFromHost } from '@clerk/shared/keys';
import { CLERK_PROXY_PATH, clerkProxyMiddleware, getClerkProxyHost } from './middlewares/clerkProxyMiddleware.ts';
import { authenticated, ownerOnly, superAdminOnly, sameOrigin, authConfigured, isOwnerUser, isSuperAdminUser, getApplicationRole, hasDeploymentRoleAssignment, optionalUserId } from './auth.mjs';
import { productSchema, slideSchema, couponSchema, claimSchema, calculateQuote, cartSchema, liveOrderCreateSchema, publicOrderCreateSchema, BusinessError } from './validation.mjs';
import { getProducts, getSlides, getCoupons, mediaFields } from './content.mjs';
import { FEATURE_REGISTRY, MODULE_REGISTRY, getEffectiveFeatures } from '../src/platform/feature-registry.ts';
import { PlatformConfigError, parsePlatformConfig, publicConfigSnapshot, readAdminAudit, readPlatformConfig, restaurantId, rollbackPlatformConfig, savePlatformConfig } from './platform-config.mjs';

export const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
class StaffOrderError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

function readExpectedRevision(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new BusinessError('Reload the latest order before changing it.');
  return value;
}

async function updateLiveOrder(pool, id, expectedRevision, userId, update) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new StaffOrderError('Order not found.', 404);
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      'SELECT order_data, revision FROM montys_live_orders WHERE id=$1 AND restaurant_id=$2 FOR UPDATE',
      [id, restaurantId],
    );
    if (!result.rows.length) throw new StaffOrderError('Order not found.', 404);
    const row = result.rows[0];
    const revision = Number(row.revision);
    if (revision !== expectedRevision) throw new StaffOrderError('This order changed in another session. The latest order has been reloaded.');
    const next = update(row.order_data);
    next.revision = revision + 1;
    next.updatedAt = new Date().toISOString();
    const saved = await client.query(
      `UPDATE montys_live_orders
       SET status=$2, revision=$3, order_data=$4, updated_by=$5, updated_at=$6
       WHERE id=$1 AND revision=$7 AND restaurant_id=$8
       RETURNING order_data`,
      [id, next.status, next.revision, next, userId, next.updatedAt, revision, restaurantId],
    );
    if (!saved.rowCount) throw new StaffOrderError('This order changed in another session. The latest order has been reloaded.');
    await client.query('COMMIT');
    return saved.rows[0].order_data;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { /* preserve the original error */ }
    throw error;
  } finally {
    client.release();
  }
}

function createLiveOrderRecord(input, products, tokenSequence, id, userId) {
  const itemQuantities = new Map();
  for (const line of input.items) {
    const quantity = (itemQuantities.get(line.menuItemId) || 0) + line.quantity;
    if (quantity > 20) throw new BusinessError('A menu item cannot exceed 20 per order.');
    itemQuantities.set(line.menuItemId, quantity);
  }
  const items = [...itemQuantities.entries()].map(([menuItemId, quantity]) => {
    const product = products.find(item => item.id === menuItemId && !item.archived);
    if (!product || product.available === false) throw new BusinessError('A menu item is unavailable. Refresh the menu and try again.');
    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new BusinessError('A menu item has an invalid price.');
    const subtotal = Math.round(unitPrice * 100) * quantity / 100;
    return { menuItemId, name: product.name, quantity, unitPrice, subtotal };
  });
  const total = items.reduce((sum, item) => sum + Math.round(item.subtotal * 100), 0) / 100;
  const timestamp = new Date().toISOString();
  return {
    id,
    tokenNumber: `M${String(tokenSequence).padStart(3, '0')}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 0,
    priorityUpdatedAt: timestamp,
    source: input.source,
    orderType: input.orderType,
    customerName: input.customerName || 'Guest',
    ...(input.orderType === 'dine_in' && input.tableInfo ? { tableInfo: input.tableInfo } : {}),
    status: 'NEW',
    items,
    subtotal: total,
    total,
    ...(input.notes ? { notes: input.notes } : {}),
    priority: 'normal',
    dataStatus: 'PRODUCTION',
    verificationStatus: 'LIVE_STAFF',
    paymentStatus: 'NOT_COLLECTED',
    createdBy: userId,
  };
}
function publicTrackingToken(requestId) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new StaffOrderError('Secure order tracking is temporarily unavailable.', 503);
  return createHmac('sha256', secret).update(`${restaurantId}:website-order:${requestId}`).digest('hex');
}
function publicOrderFingerprint(input) {
  const normalized = {
    customerName: input.customerName || '',
    orderType: input.orderType,
    tableInfo: input.orderType === 'dine_in' ? input.tableInfo || '' : '',
    notes: input.notes || '',
    items: [...input.items].sort((a,b) => a.menuItemId.localeCompare(b.menuItemId)),
  };
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}
function publicOrderView(order) {
  const { id, tokenNumber, source, orderType, tableInfo, customerName, status, items, subtotal, total, notes,
    createdAt, updatedAt, acceptedAt, preparationStartedAt, readyAt, completedAt, paymentStatus } = order;
  return { id, tokenNumber, source, orderType, tableInfo, customerName, status, items, subtotal, total, notes,
    createdAt, updatedAt, acceptedAt, preparationStartedAt, readyAt, completedAt, paymentStatus };
}

export function createApp(pool = db, identityClient = null) {
  const identityUsers = () => (identityClient ?? clerkClient).users;
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, _res, next) => {
    req.url = req.url.replace(/^\/restaurant-api(?=\/|\?|$)/, '/api');
    next();
  });
  app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
  if (authConfigured()) app.use(clerkMiddleware(req => ({
    publishableKey: publishableKeyFromHost(getClerkProxyHost(req) ?? '', process.env.CLERK_PUBLISHABLE_KEY),
  })));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next();
  });
  app.use('/api', sameOrigin);
  app.use(express.json({ limit: '100kb' }));
  app.get('/api/setup', (_req, res) => res.json({ authConfigured: authConfigured() }));
  const requireFeature = key => async (_req, res, next) => {
    try {
      const record = await readPlatformConfig(pool);
      if (!getEffectiveFeatures(record.config)[key]) return res.status(404).json({ error: 'This feature is currently unavailable.' });
      next();
    } catch (error) { next(error); }
  };
  app.get('/api/catalog', requireFeature('storefront.menu'), async (_req, res) => {
    const [products, slides] = await Promise.all([getProducts(pool), getSlides(pool)]);
    res.json({ products, slides });
  });
  app.get('/api/platform/public-config', async (_req, res, next) => {
    try {
      res.json(publicConfigSnapshot(await readPlatformConfig(pool)));
    } catch (error) { next(error); }
  });
  app.post('/api/public/orders', requireFeature('storefront.checkout'), rateLimit({ windowMs: 60000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res, next) => {
    const client = await pool.connect();
    try {
      const input = publicOrderCreateSchema.parse(req.body);
      const fingerprint = publicOrderFingerprint(input);
      const trackingToken = publicTrackingToken(input.requestId);
      const trackingHash = createHash('sha256').update(trackingToken).digest('hex');
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`${restaurantId}:website:${input.requestId}`]);
      const prior = await client.query(
        'SELECT order_data,checkout_fingerprint FROM montys_live_orders WHERE restaurant_id=$1 AND checkout_request_id=$2 FOR UPDATE',
        [restaurantId, input.requestId],
      );
      if (prior.rows.length) {
        if (prior.rows[0].checkout_fingerprint !== fingerprint) throw new StaffOrderError('This checkout reference was already used for a different order.', 409);
        await client.query('COMMIT');
        return res.json({ order: publicOrderView(prior.rows[0].order_data), accessToken: trackingToken });
      }
      const products = await getProducts(client);
      const { rows: sequence } = await client.query(`SELECT nextval('montys_live_order_token_seq') AS sequence`);
      const order = createLiveOrderRecord({
        source: 'website', customerName: input.customerName, orderType: input.orderType,
        tableInfo: input.tableInfo, notes: input.notes, items: input.items,
      }, products, sequence[0].sequence, randomUUID(), 'website-customer');
      order.status = 'PLACED';
      order.verificationStatus = 'LIVE_WEBSITE';
      order.customerAccess = undefined;
      await client.query(
        `INSERT INTO montys_live_orders(id,restaurant_id,token_number,status,revision,order_data,checkout_request_id,checkout_fingerprint,tracking_token_hash,created_by,updated_by,created_at,updated_at)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'website-customer','website-customer',$10,$10)`,
        [order.id, restaurantId, order.tokenNumber, order.status, order.revision, order, input.requestId, fingerprint, trackingHash, order.createdAt],
      );
      await client.query('COMMIT');
      res.status(201).json({ order: publicOrderView(order), accessToken: trackingToken });
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { /* preserve the original error */ }
      next(error);
    } finally { client.release(); }
  });
  app.get('/api/public/orders/:id', rateLimit({ windowMs: 60000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res, next) => {
    try {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) return res.sendStatus(404);
      const token = req.get('x-order-access-token') || '';
      if (!/^[0-9a-f]{64}$/i.test(token)) return res.sendStatus(404);
      const hash = createHash('sha256').update(token).digest('hex');
      const { rows } = await pool.query(
        'SELECT order_data FROM montys_live_orders WHERE id=$1 AND restaurant_id=$2 AND tracking_token_hash=$3',
        [req.params.id, restaurantId, hash],
      );
      if (!rows.length || rows[0].order_data.source !== 'website') return res.sendStatus(404);
      res.json({ order: publicOrderView(rows[0].order_data) });
    } catch (error) { next(error); }
  });
  app.get('/api/auth/me', authenticated, rateLimit({ windowMs: 60000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res) => {
    const user = await identityUsers().getUser(req.userId);
    const role = getApplicationRole(user);
    res.json({ userId: user.id, role, owner: isOwnerUser(user), superAdmin: isSuperAdminUser(user) });
  });
  const roleOnly = allowedRoles => async (req, res, next) => {
    try {
      const user = await identityUsers().getUser(req.userId);
      const role = getApplicationRole(user);
      if (!allowedRoles.includes(role)) return res.status(403).json({ error: 'This account is not authorized for that staff action.' });
      req.staffRole = role;
      next();
    } catch {
      res.status(503).json({ error: 'Staff authorization could not be verified. Please retry.' });
    }
  };
  const staffRead = express.Router();
  staffRead.use(rateLimit({ windowMs: 60000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }), authenticated, roleOnly(['manager', 'kitchen']));
  staffRead.get('/orders', async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        'SELECT order_data FROM montys_live_orders WHERE restaurant_id=$1 ORDER BY created_at DESC',
        [restaurantId],
      );
      res.json({ orders: rows.map(row => row.order_data) });
    } catch (error) { next(error); }
  });
  app.use('/api/staff', staffRead);

  const managerOrders = express.Router();
  managerOrders.use(rateLimit({ windowMs: 60000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }), authenticated, roleOnly(['manager']));
  managerOrders.post('/orders', async (req, res, next) => {
    const client = await pool.connect();
    try {
      const input = liveOrderCreateSchema.parse(req.body);
      const products = await getProducts(pool);
      await client.query('BEGIN');
      const token = await client.query(`SELECT nextval('montys_live_order_token_seq') AS sequence`);
      const id = randomUUID();
      const order = createLiveOrderRecord(input, products, token.rows[0].sequence, id, req.userId);
      await client.query(
        `INSERT INTO montys_live_orders(id,restaurant_id,token_number,status,revision,order_data,created_by,updated_by,created_at,updated_at)
         VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8,$8)`,
        [id, restaurantId, order.tokenNumber, order.status, order.revision, order, req.userId, order.createdAt],
      );
      await client.query('COMMIT');
      res.status(201).json({ order });
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { /* preserve the original error */ }
      next(error);
    } finally {
      client.release();
    }
  });
  managerOrders.patch('/orders/:id/status', async (req, res, next) => {
    try {
      const expectedRevision = readExpectedRevision(req.body?.expectedRevision);
      const order = await updateLiveOrder(pool, req.params.id, expectedRevision, req.userId, current => {
        if (req.body?.action === 'resolve_cancellation') {
          if (current.status !== 'CANCEL_REQUESTED' || typeof req.body.approved !== 'boolean') {
            throw new StaffOrderError('This order has no cancellation request to resolve.');
          }
          const status = req.body.approved ? 'CANCELLED' : current.previousStatus || 'NEW';
          const resolved = { ...current, status };
          delete resolved.previousStatus;
          if (!req.body.approved) delete resolved.cancellationReason;
          return resolved;
        }
        const status = req.body?.status;
        if (!['ACCEPTED', 'COMPLETED', 'CANCELLED'].includes(status)) {
          throw new BusinessError('Managers can accept, complete, or cancel an order.');
        }
        const allowed = {
          NEW: ['ACCEPTED', 'CANCELLED'], PLACED: ['ACCEPTED', 'CANCELLED'],
          ACCEPTED: ['CANCELLED'], PREPARING: ['CANCELLED'], READY: ['COMPLETED', 'CANCELLED'],
        };
        if (!allowed[current.status]?.includes(status)) throw new StaffOrderError('This order cannot make that status change.');
        const timestamp = new Date().toISOString();
        const next = { ...current, status };
        if (status === 'ACCEPTED') {
          next.acceptedAt = timestamp;
          next.managerAcceptedBy = req.userId;
        }
        if (status === 'COMPLETED') next.completedAt = timestamp;
        if (status === 'CANCELLED') next.cancellationReason = String(req.body?.reason || 'Manager cancelled this order').trim().slice(0, 120);
        delete next.previousStatus;
        return next;
      });
      res.json({ order });
    } catch (error) { next(error); }
  });
  managerOrders.patch('/orders/:id/priority', async (req, res, next) => {
    try {
      if (!['normal', 'high'].includes(req.body?.priority)) throw new BusinessError('Choose normal or high priority.');
      const expectedRevision = readExpectedRevision(req.body?.expectedRevision);
      const order = await updateLiveOrder(pool, req.params.id, expectedRevision, req.userId, current => ({
        ...current, priority: req.body.priority, priorityUpdatedAt: new Date().toISOString(),
      }));
      res.json({ order });
    } catch (error) { next(error); }
  });
  app.use('/api/manager', managerOrders);

  const kitchenOrders = express.Router();
  kitchenOrders.use(rateLimit({ windowMs: 60000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }), authenticated, roleOnly(['kitchen']));
  kitchenOrders.patch('/orders/:id/status', async (req, res, next) => {
    try {
      const expectedRevision = readExpectedRevision(req.body?.expectedRevision);
      const order = await updateLiveOrder(pool, req.params.id, expectedRevision, req.userId, current => {
        const status = req.body?.status;
        const allowed = {
          ACCEPTED: ['PREPARING', 'CANCEL_REQUESTED'],
          PREPARING: ['READY', 'CANCEL_REQUESTED'],
        };
        if (!['PREPARING', 'READY', 'CANCEL_REQUESTED'].includes(status)) {
          throw new BusinessError('Kitchen can start preparation, mark an order ready, or request cancellation.');
        }
        if (!allowed[current.status]?.includes(status)) throw new StaffOrderError('This order cannot make that status change.');
        const timestamp = new Date().toISOString();
        const next = { ...current, status };
        if (status === 'PREPARING' && !next.preparationStartedAt) next.preparationStartedAt = timestamp;
        if (status === 'READY') next.readyAt = timestamp;
        if (status === 'CANCEL_REQUESTED') {
          next.previousStatus = current.status;
          next.cancellationReason = String(req.body?.reason || 'Unable to fulfill').trim().slice(0, 120);
        }
        return next;
      });
      res.json({ order });
    } catch (error) { next(error); }
  });
  app.use('/api/kitchen', kitchenOrders);

  const platformAdmin = express.Router();
  platformAdmin.use(
    rateLimit({ windowMs: 60000, limit: 90, standardHeaders: 'draft-8', legacyHeaders: false }),
    authenticated,
    superAdminOnly,
  );
  platformAdmin.get('/config', async (req, res, next) => {
    try {
      const record = await readPlatformConfig(pool);
      const integrations = [
        { id: 'clerk', label: 'Clerk sign-in', configured: authConfigured() },
        { id: 'whatsapp-business', label: 'WhatsApp Business API', configured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) },
        { id: 'payments', label: 'Payment gateway', configured: Boolean(process.env.STRIPE_SECRET_KEY) },
        { id: 'pos', label: 'Point of sale', configured: false },
      ];
      res.json({
        ...record,
        adminId: req.platformAdminId,
        featureRegistry: FEATURE_REGISTRY,
        moduleRegistry: MODULE_REGISTRY,
        integrations,
      });
    } catch (error) { next(error); }
  });
  platformAdmin.post('/config/preview', (req, res, next) => {
    try {
      const config = parsePlatformConfig(req.body?.config);
      const effectiveFeatures = getEffectiveFeatures(config);
      const warnings = FEATURE_REGISTRY
        .filter(feature => feature.status === 'browser_demo' && effectiveFeatures[feature.key])
        .map(feature => `${feature.label} is browser-local/demo data, not shared production records.`);
      res.json({ valid: true, effectiveFeatures, warnings });
    } catch (error) { next(error); }
  });
  platformAdmin.put('/config', async (req, res, next) => {
    try {
      const record = await savePlatformConfig(pool, {
        config: req.body?.config,
        expectedVersion: req.body?.expectedVersion,
        adminId: req.platformAdminId,
      });
      res.json(record);
    } catch (error) { next(error); }
  });
  platformAdmin.get('/audit', async (_req, res, next) => {
    try { res.json({ entries: await readAdminAudit(pool, 100) }); }
    catch (error) { next(error); }
  });
  platformAdmin.get('/users', async (req, res, next) => {
    try {
      const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
      const offset = Math.min(10000, Math.max(0, Number.parseInt(String(req.query.offset || '0'), 10) || 0));
      const result = await identityUsers().getUserList({ limit, offset });
      const users = result.data.map(user => ({
        id: user.id,
        name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || 'Unnamed account',
        email: user.emailAddresses?.find(address => address.id === user.primaryEmailAddressId)?.emailAddress || null,
        role: getApplicationRole(user),
        protected: hasDeploymentRoleAssignment(user.id),
        createdAt: user.createdAt || null,
        lastSignInAt: user.lastSignInAt || null,
      }));
      res.json({ users, limit, offset, hasMore: users.length === limit });
    } catch (error) { next(error); }
  });
  platformAdmin.get('/role-audit', async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        `SELECT id,admin_id,target_user_id,previous_role,new_role,status,error_code,created_at
         FROM grupinv_role_audit WHERE restaurant_id=$1 ORDER BY created_at DESC LIMIT 100`,
        [restaurantId],
      );
      res.json({ entries: rows });
    } catch (error) { next(error); }
  });
  platformAdmin.put('/users/:userId/role', async (req, res, next) => {
    const { userId } = req.params;
    const { role, expectedRole } = req.body || {};
    if (!/^user_[A-Za-z0-9_-]{1,100}$/.test(userId)) return res.status(400).json({ error: 'Invalid Clerk user ID.' });
    if (!['customer', 'owner', 'manager', 'kitchen'].includes(role)) {
      return res.status(400).json({ error: 'Choose Customer, Owner, Manager, or Kitchen. Super Admin is assigned separately.' });
    }
    if (!['customer', 'owner', 'manager', 'kitchen'].includes(expectedRole)) {
      return res.status(400).json({ error: 'Reload the account list before assigning a role.' });
    }
    try {
      let target;
      try { target = await identityUsers().getUser(userId); }
      catch (error) {
        if (error?.status === 404 || error?.statusCode === 404) return res.status(404).json({ error: 'That account was not found.' });
        throw error;
      }
      if (isSuperAdminUser(target) || hasDeploymentRoleAssignment(userId)) {
        return res.status(409).json({ error: 'This account has a protected deployment-level role. Change it through the deployment authorization settings.' });
      }
      const previousRole = getApplicationRole(target);
      if (previousRole !== expectedRole) return res.status(409).json({ error: 'This account role changed since the list was loaded. Refresh the list and review it again.' });
      if (previousRole === role) return res.json({ user: { id: target.id, role: previousRole }, unchanged: true });

      const auditId = randomUUID();
      await pool.query(
        `INSERT INTO grupinv_role_audit
          (id,restaurant_id,admin_id,target_user_id,previous_role,new_role,status)
         VALUES ($1,$2,$3,$4,$5,$6,'pending')`,
        [auditId, restaurantId, req.platformAdminId, userId, previousRole, role],
      );

      try {
        await identityUsers().updateUserMetadata(userId, { publicMetadata: { role: role === 'customer' ? null : role } });
      } catch (error) {
        const errorCode = String(error?.status || error?.statusCode || 'provider_error').slice(0, 64);
        await pool.query(`UPDATE grupinv_role_audit SET status='failed',error_code=$1 WHERE id=$2`, [errorCode, auditId]);
        return res.status(502).json({ error: 'The role change was not applied. Review the role audit log and try again.' });
      }
      try {
        await pool.query(`UPDATE grupinv_role_audit SET status='completed' WHERE id=$1`, [auditId]);
      } catch (error) {
        console.error('Role change completed but audit confirmation is pending:', error?.message || 'database error');
        return res.status(503).json({ error: 'The role changed, but its audit confirmation is pending. Check role history before retrying.' });
      }
      res.json({ user: { id: target.id, role }, auditId });
    } catch (error) { next(error); }
  });
  platformAdmin.post('/config/rollback', async (req, res, next) => {
    try {
      const record = await rollbackPlatformConfig(pool, {
        auditId: req.body?.auditId,
        expectedVersion: req.body?.expectedVersion,
        adminId: req.platformAdminId,
      });
      res.json(record);
    } catch (error) { next(error); }
  });
  app.use('/api/platform-admin', platformAdmin);
  app.get('/api/owner/live-orders', rateLimit({ windowMs: 60000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }), authenticated, ownerOnly, requireFeature('operations.overview'), async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        "SELECT order_data FROM montys_live_orders WHERE restaurant_id=$1 AND order_data->>'source'='website' ORDER BY created_at DESC",
        [restaurantId],
      );
      const orders = rows.map(row => row.order_data);
      const completed = orders.filter(order => order.status === 'COMPLETED');
      res.json({ orders: orders.map(publicOrderView), completedCount: completed.length, completedOrderValue: Math.round(completed.reduce((sum, order) => sum + Math.round(Number(order.total) * 100), 0)) / 100 });
    } catch (error) { next(error); }
  });
  app.get('/api/media/:id', async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.sendStatus(404);
    const { rows } = await pool.query('SELECT mime, octet_length(bytes) AS size FROM montys_media WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.sendStatus(404);
    const { mime, size } = rows[0];
    res.set({ 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes', 'Content-Disposition': 'inline' });
    const range = req.get('range');
    let start = 0; let end = size - 1;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      if (!match[1]) start = Math.max(0, size - Number(match[2]));
      else { start = Number(match[1]); if (match[2]) end = Math.min(Number(match[2]), size - 1); }
      if (start >= size || end < start) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    const content = await pool.query('SELECT substring(bytes FROM $2 FOR $3) AS chunk FROM montys_media WHERE id=$1', [req.params.id, start + 1, end - start + 1]);
    res.set('Content-Length', String(end - start + 1)).end(content.rows[0].chunk);
  });
  const owner = express.Router();
  owner.use(
    rateLimit({ windowMs: 60000, limit: 90, standardHeaders: 'draft-8', legacyHeaders: false }),
    authenticated,
    ownerOnly,
    requireFeature('operations.live_content'),
  );
  owner.use('/coupons', requireFeature('storefront.coupons'));
  owner.get('/content', async (_req, res) => {
    const [products, slides, coupons] = await Promise.all([getProducts(pool, true), getSlides(pool, true), getCoupons(pool)]);
    res.json({ products, slides, coupons });
  });
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1, fields: 0 } });
  owner.post('/media', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Choose a media file to upload.' });
    const detected = await fileTypeFromBuffer(req.file.buffer);
    if (!detected || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'].includes(detected.mime))
      return res.status(400).json({ error: 'Upload JPG, PNG, WEBP, GIF, MP4 or WEBM. SVG and other executable formats are not allowed.' });
    let bytes = req.file.buffer; let mime = detected.mime;
    if (mime.startsWith('image/')) {
      // Decode to verify image content, strip metadata and constrain oversized images.
      bytes = await sharp(bytes, { animated: mime === 'image/gif', limitInputPixels: 40000000 })
        .rotate().resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
      mime = 'image/webp';
      if (bytes.length > 12 * 1024 * 1024) return res.status(400).json({ error: 'The processed media is too large. Choose a smaller file.' });
    }
    const id = randomUUID();
    await pool.query('INSERT INTO montys_media(id, bytes, mime, created_by) VALUES ($1,$2,$3,$4)', [id, bytes, mime, req.userId || 'public-owner-dashboard']);
    res.status(201).json({ id, url: `/api/media/${id}`, type: mime.startsWith('video/') ? 'video' : 'image' });
  });
  owner.post('/products', async (req, res) => {
    const input = productSchema.parse(req.body); const id = input.id || `product_${randomUUID()}`;
    const products = await getProducts(pool, true); const existing = products.find(p => p.id === id);
    if (input.id && !existing) return res.status(404).json({ error: 'Product not found.' });
    if (products.some(p => p.id !== id && p.slug === input.slug)) return res.status(409).json({ error: 'A product with this URL slug already exists.' });
    const media = await mediaFields(pool, input.mediaId, existing, true);
    const { mediaId: _mediaId, ...fields } = input;
    const data = {
      ...existing, ...fields, id, ...media, currency: 'INR', imageAssetId: null,
      tags: existing?.tags || [], ingredients: existing?.ingredients || [], spiceLevel: existing?.spiceLevel ?? null,
      allergenInformation: existing?.allergenInformation ?? null, orderUrl: null,
      verificationStatus: 'owner_supplied', notes: existing?.notes || '',
    };
    await pool.query(`INSERT INTO montys_products(id,data) VALUES($1,$2)
      ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data, updated_at=now()`, [id, data]);
    res.status(201).json(data);
  });
  owner.patch('/products/:id', async (req, res) => {
    if (typeof req.body.archived !== 'boolean') return res.status(400).json({ error: 'Archived must be true or false.' });
    const existing = (await getProducts(pool, true)).find(p => p.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    await pool.query(`INSERT INTO montys_products(id,data,archived) VALUES($1,$2,$3)
      ON CONFLICT(id) DO UPDATE SET archived=EXCLUDED.archived,updated_at=now()`, [existing.id, existing, req.body.archived]);
    res.json({ ok: true });
  });
  owner.post('/slides', async (req, res) => {
    const input = slideSchema.parse(req.body); const id = input.id || randomUUID();
    const existing = (await getSlides(pool, true)).find(s => s.id === id);
    if (input.id && !existing) return res.status(404).json({ error: 'Showcase entry not found.' });
    const media = await mediaFields(pool, input.mediaId, existing, true);
    const { mediaId: _mediaId, ...fields } = input; const data = { ...fields, ...media, id };
    await pool.query('INSERT INTO montys_slides(id,data) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,updated_at=now()', [id, data]);
    res.status(201).json(data);
  });
  owner.patch('/slides/:id', async (req, res) => {
    if (typeof req.body.active !== 'boolean') return res.status(400).json({ error: 'Active must be true or false.' });
    const result = await pool.query(`UPDATE montys_slides SET data=jsonb_set(data,'{active}',$2::jsonb),updated_at=now() WHERE id=$1`, [req.params.id, JSON.stringify(req.body.active)]);
    if (!result.rowCount) return res.status(404).json({ error: 'Showcase entry not found.' });
    res.json({ ok: true });
  });
  owner.delete('/slides/:id', async (req, res) => {
    const result = await pool.query('DELETE FROM montys_slides WHERE id=$1', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Showcase entry not found.' });
    res.json({ ok: true });
  });
  owner.post('/coupons', async (req, res) => {
    const input = couponSchema.parse(req.body); const id = input.id || randomUUID();
    if (Date.parse(input.endsAt) <= Date.now()) return res.status(400).json({ error: 'Choose a future coupon expiry.' });
    const existing = await pool.query('SELECT used,code FROM montys_coupons WHERE id=$1', [id]);
    if (input.id && !existing.rows.length) return res.status(404).json({ error: 'Coupon not found.' });
    if (existing.rows[0]?.used > 0 && existing.rows[0].code !== input.code) return res.status(400).json({ error: 'A claimed coupon cannot be renamed. Create a new coupon instead.' });
    if (existing.rows[0]?.used > input.maxUses) return res.status(400).json({ error: 'The limit cannot be lower than the number already claimed.' });
    const saved = await pool.query(`INSERT INTO montys_coupons(id,code,data) VALUES($1,$2,$3)
      ON CONFLICT(id) DO UPDATE SET code=EXCLUDED.code,data=EXCLUDED.data,updated_at=now()
      WHERE montys_coupons.used <= (EXCLUDED.data->>'maxUses')::integer
      AND (montys_coupons.used=0 OR montys_coupons.code=EXCLUDED.code)`, [id, input.code, input]);
    if (!saved.rowCount) return res.status(409).json({ error: 'Coupon usage changed while saving. Refresh and review the limits.' });
    res.status(201).json({ ...input, id, used: existing.rows[0]?.used || 0 });
  });
  owner.patch('/coupons/:id', async (req, res) => {
    if (typeof req.body.active !== 'boolean') return res.status(400).json({ error: 'Active must be true or false.' });
    const result = await pool.query(`UPDATE montys_coupons SET data=jsonb_set(data,'{active}',$2::jsonb),updated_at=now() WHERE id=$1`, [req.params.id, JSON.stringify(req.body.active)]);
    if (!result.rowCount) return res.status(404).json({ error: 'Coupon not found.' });
    res.json({ ok: true });
  });
  owner.post('/claims/:id/redeem', async (req, res) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) return res.status(400).json({ error: 'Enter a valid claim reference.' });
    const result = await pool.query(`UPDATE montys_coupon_claims SET redeemed_at=now()
      WHERE id=$1 AND redeemed_at IS NULL AND (receipt->>'expiresAt')::timestamptz > now()
      RETURNING redeemed_at`, [req.params.id]);
    if (!result.rowCount) return res.status(409).json({ error: 'This claim was already redeemed, has expired, or does not exist.' });
    res.json({ redeemedAt: result.rows[0].redeemed_at });
  });
  app.use('/api/owner', owner);
  const coupons = express.Router();
  coupons.post('/quote', requireFeature('storefront.coupons'), rateLimit({ windowMs: 60000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res) => {
    const code = typeof req.body.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const items = cartSchema.parse(req.body.items);
    const result = await pool.query('SELECT id,code,data,used FROM montys_coupons WHERE code=$1', [code]);
    if (!result.rows.length) return res.status(400).json({ error: 'Coupon not found.' });
    const row = result.rows[0];
    const userId = optionalUserId(req);
    const claims = userId
      ? await pool.query('SELECT count(*)::int AS n FROM montys_coupon_claims WHERE coupon_id=$1 AND user_id=$2', [row.id, userId])
      : null;
    res.json(calculateQuote({ ...row.data, code: row.code, used: row.used }, await getProducts(pool), items, claims?.rows[0].n || 0));
  });
  coupons.post('/claim', requireFeature('storefront.coupons'), authenticated, rateLimit({ windowMs: 60000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false }), async (req, res) => {
    const input = claimSchema.parse(req.body);
    const fingerprint = createHash('sha256').update(JSON.stringify({ code: input.code, items: [...input.items].sort((a,b) => a.menuItemId.localeCompare(b.menuItemId)) })).digest('hex');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Serializes retries across coupons for this customer without a single global lock.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [req.userId]);
      const prior = await client.query('SELECT fingerprint,receipt FROM montys_coupon_claims WHERE user_id=$1 AND request_id=$2', [req.userId, input.requestId]);
      if (prior.rows.length) {
        if (prior.rows[0].fingerprint !== fingerprint) throw new BusinessError('This request reference was already used for a different cart. Start a new coupon request.');
        await client.query('COMMIT'); return res.json(prior.rows[0].receipt);
      }
      const result = await client.query('SELECT id,code,data,used FROM montys_coupons WHERE code=$1 FOR UPDATE', [input.code]);
      if (!result.rows.length) throw new BusinessError('Coupon not found.');
      const coupon = result.rows[0];
      const claims = await client.query('SELECT count(*)::int AS n FROM montys_coupon_claims WHERE coupon_id=$1 AND user_id=$2', [coupon.id, req.userId]);
      const quote = calculateQuote({ ...coupon.data, code: coupon.code, used: coupon.used }, await getProducts(client), input.items, claims.rows[0].n);
      const receipt = { ...quote, id: randomUUID(), expiresAt: coupon.data.endsAt, claimedAt: new Date().toISOString(), status: 'coupon_claimed_not_order_confirmed' };
      await client.query('INSERT INTO montys_coupon_claims(id,coupon_id,user_id,request_id,fingerprint,receipt) VALUES($1,$2,$3,$4,$5,$6)', [receipt.id, coupon.id, req.userId, input.requestId, fingerprint, receipt]);
      await client.query('UPDATE montys_coupons SET used=used+1 WHERE id=$1', [coupon.id]);
      await client.query('COMMIT'); res.status(201).json(receipt);
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  });
  app.use('/api/coupons', coupons);
  app.get('/api/coupons/claims/:id', requireFeature('storefront.coupon_verification'), authenticated, ownerOnly, async (req, res) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) return res.status(400).json({ error: 'Enter a valid claim reference.' });
    const result = await pool.query('SELECT receipt,redeemed_at FROM montys_coupon_claims WHERE id=$1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Claim not found.' });
    res.json({ ...result.rows[0].receipt, redeemedAt: result.rows[0].redeemed_at, validAtLookup: Date.parse(result.rows[0].receipt.expiresAt) > Date.now() });
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.name === 'ZodError') return res.status(400).json({ error: error.issues.map(i => `${i.path.join('.') || 'Entry'}: ${i.message}`).join(' ') });
    if (error.code === '23505') return res.status(409).json({ error: 'That code or product URL is already in use.' });
    if (error instanceof multer.MulterError) return res.status(400).json({ error: 'Upload one media file, up to 12 MB.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'The request is too large.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request JSON.' });
    // Expected validation failures may be returned; database and provider details must not leak.
    if (error instanceof BusinessError)
      return res.status(400).json({ error: error.message });
    if (error instanceof PlatformConfigError)
      return res.status(error.status).json({ error: error.message });
    if (error instanceof StaffOrderError)
      return res.status(error.status).json({ error: error.message });
    console.error('API request failed', error.code || error.name);
    res.status(503).json({ error: 'The service is temporarily unavailable. Please try again.' });
  });
  return app;
}
