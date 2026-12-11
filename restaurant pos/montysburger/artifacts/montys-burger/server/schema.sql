CREATE TABLE IF NOT EXISTS montys_media (
  id uuid PRIMARY KEY, bytes bytea NOT NULL, mime text NOT NULL,
  created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS montys_products (
  id text PRIMARY KEY, data jsonb NOT NULL, archived boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS montys_product_slug ON montys_products ((data->>'slug'));
CREATE TABLE IF NOT EXISTS montys_slides (
  id uuid PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS montys_coupons (
  id uuid PRIMARY KEY, code text UNIQUE NOT NULL, data jsonb NOT NULL,
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS montys_coupon_claims (
  id uuid PRIMARY KEY, coupon_id uuid NOT NULL REFERENCES montys_coupons(id),
  user_id text NOT NULL, request_id uuid NOT NULL, fingerprint text NOT NULL,
  receipt jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), redeemed_at timestamptz,
  UNIQUE(user_id, request_id)
);

CREATE TABLE IF NOT EXISTS grupinv_platform_config (
  restaurant_id TEXT PRIMARY KEY,
  config JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS grupinv_admin_audit (
  id UUID PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  admin_id TEXT NOT NULL,
  action TEXT NOT NULL,
  change_key TEXT NOT NULL,
  previous_value JSONB,
  new_value JSONB,
  previous_config JSONB NOT NULL,
  new_config JSONB NOT NULL,
  config_version INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS grupinv_admin_audit_restaurant_created_idx
  ON grupinv_admin_audit (restaurant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS grupinv_role_audit (
  id UUID PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  admin_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  previous_role TEXT NOT NULL,
  new_role TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS grupinv_role_audit_restaurant_created_idx
  ON grupinv_role_audit (restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS montys_claim_customer ON montys_coupon_claims(coupon_id, user_id);

CREATE SEQUENCE IF NOT EXISTS montys_live_order_token_seq START WITH 1000;

CREATE TABLE IF NOT EXISTS montys_live_orders (
  id UUID PRIMARY KEY,
  restaurant_id TEXT NOT NULL,
  token_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN (
    'NEW', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY',
    'COMPLETED', 'CANCEL_REQUESTED', 'CANCELLED'
  )),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  order_data JSONB NOT NULL,
  checkout_request_id UUID,
  checkout_fingerprint TEXT,
  tracking_token_hash TEXT,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE montys_live_orders ADD COLUMN IF NOT EXISTS checkout_request_id UUID;
ALTER TABLE montys_live_orders ADD COLUMN IF NOT EXISTS checkout_fingerprint TEXT;
ALTER TABLE montys_live_orders ADD COLUMN IF NOT EXISTS tracking_token_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS montys_live_orders_checkout_request
  ON montys_live_orders(restaurant_id, checkout_request_id) WHERE checkout_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS montys_live_orders_status_created_idx
  ON montys_live_orders(restaurant_id, status, created_at DESC);
