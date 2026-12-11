import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { FEATURE_REGISTRY, MODULE_REGISTRY, getEffectiveFeatures, validateFeatureConfig } from '../src/platform/feature-registry.ts';
import { getRestaurantConfig, getRestaurantFeatureDefaults } from '../clients/restaurant-registry.ts';
import { restaurantConfigSchema } from '../src/platform/restaurant-config.ts';

const configSchema = z.object({
  restaurant: restaurantConfigSchema,
  modules: z.record(z.string(), z.boolean()),
  features: z.record(z.string(), z.boolean()),
}).strict();

export class PlatformConfigError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'PlatformConfigError';
    this.status = status;
  }
}

const restaurantClientId = process.env.GRUPINV_RESTAURANT_CLIENT || 'montys';
const restaurantDefaults = getRestaurantFeatureDefaults(restaurantClientId);
export const DEFAULT_PLATFORM_CONFIG = {
  restaurant: structuredClone(getRestaurantConfig(restaurantClientId)),
  modules: { ...restaurantDefaults.modules },
  features: { ...restaurantDefaults.features },
};

export const restaurantId = DEFAULT_PLATFORM_CONFIG.restaurant.id;
if (process.env.GRUPINV_RESTAURANT_ID && process.env.GRUPINV_RESTAURANT_ID !== restaurantId) {
  throw new Error('GRUPINV_RESTAURANT_ID must match the selected GRUPINV_RESTAURANT_CLIENT profile.');
}
const moduleKeys = new Set(MODULE_REGISTRY.map(item => item.key));
const featureKeys = new Set(FEATURE_REGISTRY.map(item => item.key));

export function parsePlatformConfig(input) {
  const parsed = configSchema.safeParse(input);
  if (!parsed.success) {
    throw new PlatformConfigError(`Configuration is invalid: ${parsed.error.issues.map(issue => `${issue.path.join('.') || 'config'}: ${issue.message}`).join('; ')}`);
  }
  if (parsed.data.restaurant.id !== restaurantId) {
    throw new PlatformConfigError('The restaurant ID is fixed for this deployment and cannot be changed.');
  }
  const unknownModules = Object.keys(parsed.data.modules).filter(key => !moduleKeys.has(key));
  const unknownFeatures = Object.keys(parsed.data.features).filter(key => !featureKeys.has(key));
  if (unknownModules.length || unknownFeatures.length) {
    throw new PlatformConfigError(`Unknown configuration keys: ${[...unknownModules, ...unknownFeatures].join(', ')}.`);
  }
  const normalized = {
    restaurant: parsed.data.restaurant,
    modules: { ...DEFAULT_PLATFORM_CONFIG.modules, ...parsed.data.modules },
    features: { ...DEFAULT_PLATFORM_CONFIG.features, ...parsed.data.features },
  };
  if (normalized.features['storefront.whatsapp_handoff'] && !normalized.restaurant.contact.whatsapp?.trim()) {
    throw new PlatformConfigError('Configure a WhatsApp destination number before enabling WhatsApp handoff.');
  }
  const errors = validateFeatureConfig(normalized);
  if (errors.length) throw new PlatformConfigError(errors.join(' '));
  return normalized;
}

export async function readPlatformConfig(pool) {
  const { rows } = await pool.query(
    'SELECT config, version, updated_by, updated_at FROM grupinv_platform_config WHERE restaurant_id = $1',
    [restaurantId],
  );
  if (!rows.length) return { config: structuredClone(DEFAULT_PLATFORM_CONFIG), version: 0, updatedBy: null, updatedAt: null };
  return {
    config: parsePlatformConfig(rows[0].config),
    version: Number(rows[0].version),
    updatedBy: rows[0].updated_by,
    updatedAt: rows[0].updated_at,
  };
}

export function publicConfigSnapshot(record) {
  return {
    restaurant: record.config.restaurant,
    modules: record.config.modules,
    features: getEffectiveFeatures(record.config),
    version: record.version,
    updatedAt: record.updatedAt,
  };
}

function changesBetween(previous, next) {
  const changes = [];
  for (const module of MODULE_REGISTRY) {
    if (previous.modules[module.key] !== next.modules[module.key]) {
      changes.push({ key: `module.${module.key}`, previous: previous.modules[module.key], next: next.modules[module.key] });
    }
  }
  for (const feature of FEATURE_REGISTRY) {
    if (previous.features[feature.key] !== next.features[feature.key]) {
      changes.push({ key: feature.key, previous: previous.features[feature.key], next: next.features[feature.key] });
    }
  }
  if (JSON.stringify(previous.restaurant) !== JSON.stringify(next.restaurant)) {
    changes.push({ key: 'restaurant.profile', previous: previous.restaurant, next: next.restaurant });
  }
  return changes;
}

export async function savePlatformConfig(pool, { config: input, expectedVersion, adminId, action = 'configuration_updated' }) {
  if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
    throw new PlatformConfigError('A valid expectedVersion is required.');
  }
  if (typeof adminId !== 'string' || !adminId.trim()) {
    throw new PlatformConfigError('The signed-in administrator could not be identified.', 401);
  }
  const nextConfig = parsePlatformConfig(input);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const currentResult = await client.query(
      'SELECT config, version FROM grupinv_platform_config WHERE restaurant_id = $1 FOR UPDATE',
      [restaurantId],
    );
    const currentVersion = currentResult.rows.length ? Number(currentResult.rows[0].version) : 0;
    if (currentVersion !== expectedVersion) {
      throw new PlatformConfigError(`Settings changed in another session. Reload the latest version ${currentVersion} before saving.`, 409);
    }
    const previousConfig = currentResult.rows.length ? parsePlatformConfig(currentResult.rows[0].config) : structuredClone(DEFAULT_PLATFORM_CONFIG);
    const changes = changesBetween(previousConfig, nextConfig);
    if (!changes.length) {
      await client.query('COMMIT');
      return { config: previousConfig, version: currentVersion, updatedBy: null, updatedAt: null, changed: false };
    }
    const nextVersion = currentVersion + 1;
    const updated = await client.query(
      `INSERT INTO grupinv_platform_config (restaurant_id, config, version, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (restaurant_id) DO UPDATE
       SET config = EXCLUDED.config, version = EXCLUDED.version, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at
       RETURNING updated_at`,
      [restaurantId, nextConfig, nextVersion, adminId],
    );
    for (const change of changes) {
      await client.query(
        `INSERT INTO grupinv_admin_audit
          (id, restaurant_id, admin_id, action, change_key, previous_value, new_value, previous_config, new_config, config_version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [randomUUID(), restaurantId, adminId, action, change.key, change.previous, change.next, previousConfig, nextConfig, nextVersion],
      );
    }
    await client.query('COMMIT');
    return { config: nextConfig, version: nextVersion, updatedBy: adminId, updatedAt: updated.rows[0].updated_at, changed: true };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function readAdminAudit(pool, limit = 100) {
  const safeLimit = Math.max(1, Math.min(Number.isInteger(limit) ? limit : 100, 200));
  const { rows } = await pool.query(
    `SELECT id, admin_id, action, change_key, previous_value, new_value, config_version, created_at
     FROM grupinv_admin_audit WHERE restaurant_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2`,
    [restaurantId, safeLimit],
  );
  return rows;
}

export async function rollbackPlatformConfig(pool, { auditId, expectedVersion, adminId }) {
  if (typeof auditId !== 'string' || !z.string().uuid().safeParse(auditId).success) {
    throw new PlatformConfigError('A valid audit entry ID is required.');
  }
  const { rows } = await pool.query(
    'SELECT previous_config FROM grupinv_admin_audit WHERE restaurant_id = $1 AND id = $2',
    [restaurantId, auditId],
  );
  if (!rows.length) throw new PlatformConfigError('The audit entry was not found.', 404);
  return savePlatformConfig(pool, {
    config: rows[0].previous_config,
    expectedVersion,
    adminId,
    action: `rollback:${auditId}`,
  });
}
