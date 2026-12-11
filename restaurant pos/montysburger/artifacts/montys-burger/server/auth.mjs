import { clerkClient, getAuth } from '@clerk/express';

export function authConfigured() { return Boolean(process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY); }
export function optionalUserId(req) { return authConfigured() ? getAuth(req).userId || undefined : undefined; }
export function isOwnerUser(user, ownerIds = process.env.OWNER_CLERK_USER_IDS || '') {
  const owners = ownerIds.split(',').map(id => id.trim()).filter(Boolean);
  return owners.includes(user.id) || user.publicMetadata?.role === 'owner';
}
export function isSuperAdminUser(user, superAdminIds = process.env.GRUPINV_SUPER_ADMIN_USER_IDS || '') {
  const admins = superAdminIds.split(',').map(id => id.trim()).filter(Boolean);
  return admins.includes(user.id) || user.publicMetadata?.role === 'super_admin';
}
export function isManagerUser(user, managerIds = process.env.GRUPINV_MANAGER_USER_IDS || '') {
  const managers = managerIds.split(',').map(id => id.trim()).filter(Boolean);
  return managers.includes(user.id) || user.publicMetadata?.role === 'manager';
}
export function isKitchenUser(user, kitchenIds = process.env.GRUPINV_KITCHEN_USER_IDS || '') {
  const kitchenUsers = kitchenIds.split(',').map(id => id.trim()).filter(Boolean);
  return kitchenUsers.includes(user.id) || user.publicMetadata?.role === 'kitchen';
}
export function getApplicationRole(user) {
  if (isSuperAdminUser(user)) return 'super_admin';
  if (isOwnerUser(user)) return 'owner';
  if (isManagerUser(user)) return 'manager';
  if (isKitchenUser(user)) return 'kitchen';
  return 'customer';
}
export function hasDeploymentRoleAssignment(userId) {
  return ['OWNER_CLERK_USER_IDS', 'GRUPINV_MANAGER_USER_IDS', 'GRUPINV_KITCHEN_USER_IDS', 'GRUPINV_SUPER_ADMIN_USER_IDS']
    .some(name => (process.env[name] || '').split(',').map(id => id.trim()).filter(Boolean).includes(userId));
}
export function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  try {
    const origin = new URL(req.get('origin') || '');
    if (origin.host !== req.get('host')) return res.status(403).json({ error: 'Requests must come from this website.' });
  } catch { return res.status(403).json({ error: 'A valid website origin is required.' }); }
  next();
}
export async function authenticated(req, res, next) {
  if (!authConfigured()) return res.status(503).json({ error: 'Sign-in is not configured for owner or coupon access.' });
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.userId = userId;
  next();
}
export async function ownerOnly(req, res, next) {
  try {
    const user = await clerkClient.users.getUser(req.userId);
    if (!isOwnerUser(user)) return res.status(403).json({ error: 'This account is not authorized as an owner.' });
    next();
  } catch { res.status(503).json({ error: 'Owner authorization could not be verified. Please retry.' }); }
}
export async function superAdminOnly(req, res, next) {
  try {
    const user = await clerkClient.users.getUser(req.userId);
    if (!isSuperAdminUser(user)) return res.status(403).json({ error: 'This account is not authorized as a platform administrator.' });
    req.platformAdminId = user.id;
    next();
  } catch { res.status(503).json({ error: 'Platform administrator authorization could not be verified. Please retry.' }); }
}
