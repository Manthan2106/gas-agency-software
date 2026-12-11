import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useClerk, useUser } from '@clerk/react';
import { Activity, ArrowLeft, Building2, Check, Clock3, Cog, Eye, FileClock, GitBranch, LogOut, Shield, Store, ToggleLeft, TriangleAlert, Users } from 'lucide-react';
import { api } from '../catalog-types';
import { FEATURE_REGISTRY, MODULE_REGISTRY, getEffectiveFeatures, type FeatureKey, type FeatureDefinition, type FeatureConfig, type ModuleDefinition, type ModuleKey } from '../platform/feature-registry';
import { getRestaurantConfig, getRestaurantFeatureDefaults } from '../../clients/restaurant-registry';
import type { RestaurantConfig } from '../platform/restaurant-config';
import '../styles/platform-admin.css';
import '../styles/platform-roles.css';

type PlatformConfig = FeatureConfig & { restaurant: RestaurantConfig };
type AdminRecord = {
  config: PlatformConfig;
  version: number;
  updatedBy: string | null;
  updatedAt: string | null;
  featureRegistry: readonly FeatureDefinition[];
  moduleRegistry: typeof MODULE_REGISTRY;
  integrations: { id: string; label: string; configured: boolean }[];
};
type AuditEntry = {
  id: string;
  admin_id: string;
  action: string;
  change_key: string;
  previous_value: unknown;
  new_value: unknown;
  config_version: number;
  created_at: string;
};
type Preview = { valid: boolean; effectiveFeatures: Record<FeatureKey, boolean>; warnings: string[] };
type AuthInfo = { userId: string; owner: boolean; superAdmin: boolean };
type AppRole = 'customer' | 'owner' | 'manager' | 'kitchen' | 'super_admin';
type EditableRole = Exclude<AppRole, 'super_admin'>;
type AdminUser = { id: string; name: string; email: string | null; role: AppRole; protected: boolean; createdAt: number | null; lastSignInAt: number | null };
type RoleAuditEntry = { id: string; admin_id: string; target_user_id: string; previous_role: string; new_role: string; status: string; error_code: string | null; created_at: string };
type TabKey = 'overview' | 'features' | 'dependencies' | 'health' | 'restaurant' | 'history' | 'users';

const emptyConfig: PlatformConfig = {
  restaurant: getRestaurantConfig(import.meta.env.VITE_RESTAURANT_CLIENT || 'montys'),
  ...getRestaurantFeatureDefaults(import.meta.env.VITE_RESTAURANT_CLIENT || 'montys'),
};

function AdminFrame({ children, eyebrow = 'GRUPINV PLATFORM' }: { children: ReactNode; eyebrow?: string }) {
  return <main className="platform-admin-shell">
    <header className="platform-admin-topbar">
      <Link className="platform-admin-brand" to="/"><span className="platform-admin-brand-mark">G</span><span>GRUPINV<small>RESTAURANT OPERATIONS</small></span></Link>
      <Link className="platform-admin-back" to="/"><ArrowLeft size={15} /> Back to Monty's</Link>
    </header>
    <div className="platform-admin-content"><div className="platform-admin-eyebrow">{eyebrow}</div>{children}</div>
  </main>;
}

function valueLabel(value: unknown) {
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return 'Restaurant profile';
  return String(value);
}

export default function PlatformAdmin() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const [authInfo, setAuthInfo] = useState<AuthInfo | null>(null);
  const [accessError, setAccessError] = useState('');
  const [record, setRecord] = useState<AdminRecord | null>(null);
  const [draft, setDraft] = useState<PlatformConfig>(emptyConfig);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [roleAudit, setRoleAudit] = useState<RoleAuditEntry[]>([]);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, EditableRole>>({});
  const [roleSearch, setRoleSearch] = useState('');
  const [roleLoading, setRoleLoading] = useState(false);
  const [roleOffset, setRoleOffset] = useState(0);
  const [roleHasMore, setRoleHasMore] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [tab, setTab] = useState<TabKey>('overview');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    const [nextRecord, nextAudit] = await Promise.all([
      api<AdminRecord>('/api/platform-admin/config'),
      api<{ entries: AuditEntry[] }>('/api/platform-admin/audit'),
    ]);
    setRecord(nextRecord);
    setDraft(nextRecord.config);
    setAudit(nextAudit.entries);
  }, []);

  const loadRoleData = useCallback(async () => {
    setRoleLoading(true);
    setError('');
    try {
      const [userList, history] = await Promise.all([
        api<{ users: AdminUser[]; hasMore: boolean }>('/api/platform-admin/users?limit=50&offset=0'),
        api<{ entries: RoleAuditEntry[] }>('/api/platform-admin/role-audit'),
      ]);
      setAdminUsers(userList.users);
      setRoleOffset(userList.users.length);
      setRoleHasMore(userList.hasMore);
      setRoleDrafts(Object.fromEntries(userList.users.map(person => [person.id, person.role === 'super_admin' ? 'customer' : person.role])));
      setRoleAudit(history.entries);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'User access could not be loaded.');
    } finally { setRoleLoading(false); }
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    api<AuthInfo>('/api/auth/me')
      .then(async info => {
        if (!active) return;
        setAuthInfo(info);
        if (info.superAdmin) await loadAdminData();
      })
      .catch(cause => {
        if (active) setAccessError(cause instanceof Error ? cause.message : 'Your access could not be checked.');
      });
    return () => { active = false; };
  }, [isLoaded, isSignedIn, loadAdminData]);

  useEffect(() => {
    if (tab === 'users' && authInfo?.superAdmin) void loadRoleData();
  }, [tab, authInfo?.superAdmin, loadRoleData]);

  const configuredFeatures: readonly FeatureDefinition[] = record?.featureRegistry || FEATURE_REGISTRY;
  const changed = useMemo(() => record ? JSON.stringify(draft) !== JSON.stringify(record.config) : false, [draft, record]);

  const saveRecord = (next: AdminRecord) => {
    setRecord(current => current ? { ...current, ...next } : next);
    setDraft(next.config);
    setPreview(null);
    setNotice(`Settings saved as version ${next.version}.`);
    setError('');
  };

  const updateModule = (key: ModuleKey, enabled: boolean) => {
    setDraft(current => ({ ...current, modules: { ...current.modules, [key]: enabled } }));
    setPreview(null);
    setNotice('');
  };

  const updateFeature = (key: FeatureKey, enabled: boolean) => {
    setDraft(current => ({ ...current, features: { ...current.features, [key]: enabled } }));
    setPreview(null);
    setNotice('');
  };

  const previewChanges = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      setPreview(await api<Preview>('/api/platform-admin/config/preview', { method: 'POST', body: JSON.stringify({ config: draft }) }));
      setNotice('Preview is ready. Nothing has been saved yet.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The preview could not be generated.');
      setPreview(null);
    } finally { setBusy(false); }
  };

  const saveChanges = async () => {
    if (!record) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const saved = await api<AdminRecord>('/api/platform-admin/config', {
        method: 'PUT',
        body: JSON.stringify({ config: draft, expectedVersion: record.version }),
      });
      saveRecord({ ...record, ...saved });
      const latestAudit = await api<{ entries: AuditEntry[] }>('/api/platform-admin/audit');
      setAudit(latestAudit.entries);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Settings could not be saved.');
    } finally { setBusy(false); }
  };

  const rollback = async (entry: AuditEntry) => {
    if (!record || !window.confirm(`Restore the full settings snapshot from before version ${entry.config_version}? This keeps the audit history and creates a new version.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const restored = await api<AdminRecord>('/api/platform-admin/config/rollback', {
        method: 'POST',
        body: JSON.stringify({ auditId: entry.id, expectedVersion: record.version }),
      });
      saveRecord({ ...record, ...restored });
      const latestAudit = await api<{ entries: AuditEntry[] }>('/api/platform-admin/audit');
      setAudit(latestAudit.entries);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Settings could not be restored.');
    } finally { setBusy(false); }
  };

  const loadMoreUsers = async () => {
    if (roleLoading || !roleHasMore) return;
    setRoleLoading(true); setError('');
    try {
      const page = await api<{ users: AdminUser[]; hasMore: boolean }>(`/api/platform-admin/users?limit=50&offset=${roleOffset}`);
      setAdminUsers(current => [...current, ...page.users]);
      setRoleDrafts(current => ({ ...current, ...Object.fromEntries(page.users.map(person => [person.id, person.role === 'super_admin' ? 'customer' : person.role])) }));
      setRoleOffset(current => current + page.users.length);
      setRoleHasMore(page.hasMore);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'More accounts could not be loaded.');
    } finally { setRoleLoading(false); }
  };

  const saveUserRole = async (person: AdminUser) => {
    const role = roleDrafts[person.id];
    if (!role || role === person.role || person.protected || person.role === 'super_admin') return;
    if (!window.confirm(`Change ${person.name}'s role from ${person.role} to ${role}? The change takes effect on the next authenticated request.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api(`/api/platform-admin/users/${encodeURIComponent(person.id)}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role, expectedRole: person.role }),
      });
      setNotice(`${person.name}'s role is now ${role}.`);
      await loadRoleData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The account role could not be changed.');
    } finally { setBusy(false); }
  };

  const updateRestaurant = (section: 'top' | 'contact' | 'branding', key: string, value: string) => {
    const optionalField = (section === 'contact' && ['phone', 'whatsapp', 'email', 'instagram'].includes(key))
      || (section === 'branding' && key === 'tagline');
    const savedValue = optionalField && value.trim() === '' ? undefined : value;
    setDraft(current => {
      if (section === 'top') return { ...current, restaurant: { ...current.restaurant, [key]: savedValue } };
      return {
        ...current,
        restaurant: {
          ...current.restaurant,
          [section]: { ...current.restaurant[section], [key]: savedValue },
        },
      };
    });
    setPreview(null); setNotice('');
  };

  if (!isLoaded) return <AdminFrame><div className="platform-admin-loading">Loading secure access…</div></AdminFrame>;
  if (!isSignedIn) return <AdminFrame eyebrow="SECURE ADMINISTRATION"><section className="platform-admin-gate">
    <span className="platform-admin-icon"><Shield size={24} /></span><h1>Super Admin sign-in required</h1>
    <p>Platform settings are separate from restaurant owner accounts. Sign in with the account assigned to GRUPINV Super Admin.</p>
    <Link className="platform-admin-button primary" to="/sign-in?redirect_url=%2Fplatform-admin">Sign in securely</Link>
  </section></AdminFrame>;
  if (accessError) return <AdminFrame eyebrow="SECURE ADMINISTRATION"><section className="platform-admin-gate">
    <span className="platform-admin-icon warning"><TriangleAlert size={24} /></span><h1>Access could not be checked</h1><p role="alert">{accessError}</p>
    <button className="platform-admin-button" onClick={() => window.location.reload()}>Try again</button>
  </section></AdminFrame>;
  if (!authInfo) return <AdminFrame><div className="platform-admin-loading">Checking administrator role…</div></AdminFrame>;
  if (!authInfo.superAdmin) return <AdminFrame eyebrow="SECURE ADMINISTRATION"><section className="platform-admin-gate">
    <span className="platform-admin-icon warning"><Shield size={24} /></span><h1>This account is not a Super Admin</h1>
    <p>Owner accounts cannot change platform settings. To authorize this signed-in account, add its user ID to the Replit secret <code>GRUPINV_SUPER_ADMIN_USER_IDS</code>, then restart the web workflow.</p>
    <label className="platform-admin-user-id">Your Clerk user ID<input readOnly value={authInfo.userId} onFocus={event => event.currentTarget.select()} /></label>
    <button className="platform-admin-button" onClick={() => navigator.clipboard?.writeText(authInfo.userId)}>Copy user ID</button>
    <button className="platform-admin-text-button" onClick={() => signOut({ redirectUrl: '/' })}><LogOut size={15} /> Sign out</button>
  </section></AdminFrame>;
  if (!record) return <AdminFrame><div className="platform-admin-loading">Loading platform settings…</div>{error && <p className="platform-admin-alert error">{error}</p>}</AdminFrame>;

  const modules: readonly ModuleDefinition[] = record.moduleRegistry || MODULE_REGISTRY;
  const effectiveFeatures = getEffectiveFeatures(draft);
  const enabledCount = Object.values(effectiveFeatures).filter(Boolean).length;
  const filteredUsers = adminUsers.filter(person => `${person.name} ${person.email || ''} ${person.id} ${person.role}`.toLowerCase().includes(roleSearch.toLowerCase()));
  const sections: { key: TabKey; label: string; icon: typeof Store }[] = [
    { key: 'overview', label: 'Dashboard', icon: Building2 },
    { key: 'features', label: 'Feature control', icon: ToggleLeft },
    { key: 'dependencies', label: 'Dependencies', icon: GitBranch },
    { key: 'health', label: 'Platform health', icon: Activity },
    { key: 'restaurant', label: 'Restaurant setup', icon: Store },
    { key: 'users', label: 'Users & roles', icon: Users },
    { key: 'history', label: 'Change history', icon: FileClock },
  ];

  return <AdminFrame eyebrow="GRUPINV SUPER ADMIN">
    <section className="platform-admin-heading">
      <div><span className="platform-admin-kicker">PLATFORM CONTROL</span><h1>Super Admin</h1><p>Manage access, features, and restaurant configuration for this deployment.</p></div>
      <div className="platform-admin-heading-actions"><span className="platform-admin-version"><span /> Version {record.version}</span><button className="platform-admin-text-button" onClick={() => signOut({ redirectUrl: '/' })}><LogOut size={15} /> Sign out</button></div>
    </section>
    <div className="platform-admin-layout">
      <nav className="platform-admin-nav" aria-label="Super Admin sections">{sections.map(item => <button type="button" key={item.key} className={tab === item.key ? 'active' : ''} onClick={() => setTab(item.key)}><item.icon size={17} />{item.label}</button>)}</nav>
      <section className="platform-admin-main">
        {error && <p className="platform-admin-alert error" role="alert">{error}</p>}
        {notice && <p className="platform-admin-alert success" role="status"><Check size={15} />{notice}</p>}
        {changed && <p className="platform-admin-alert draft" role="status">You have unsaved changes. Preview them before saving.</p>}
        {tab === 'overview' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">DEPLOYMENT OVERVIEW</span><h2>{record.config.restaurant.name}</h2><p>Single-restaurant configuration · {record.config.restaurant.timezone} · {record.config.restaurant.currency}</p></div><span className="platform-admin-deployment"><span /> Configuration active</span></div>
          <div className="platform-admin-stat-grid">
            <article><span>Modules</span><strong>{Object.values(draft.modules).filter(Boolean).length}<small> / {modules.length} enabled</small></strong></article>
            <article><span>Available features</span><strong>{enabledCount}<small> enabled</small></strong></article>
            <article><span>Latest version</span><strong>v{record.version}<small> {record.updatedAt ? `· ${new Date(record.updatedAt).toLocaleDateString()}` : '· defaults'}</small></strong></article>
          </div>
          <section className="platform-admin-card"><div className="platform-admin-card-heading"><div><h3>Connected services</h3><p>Credential values are never shown or stored in restaurant configuration.</p></div><Cog size={18} /></div>
            <div className="platform-admin-integrations">{record.integrations.map(item => <div key={item.id}><span className={item.configured ? 'status-dot ready' : 'status-dot'} /><strong>{item.label}</strong><span>{item.configured ? 'Connected' : 'Not connected'}</span></div>)}</div>
          </section>
          <div className="platform-admin-note"><TriangleAlert size={18} /><p>Several operations and analysis modules are browser-local demonstrations. Their data is not shared across devices and should not be used as production order, inventory, or financial records.</p></div>
          <button className="platform-admin-button primary" onClick={() => setTab('features')}><ToggleLeft size={16} /> Review feature controls</button>
        </div>}

        {tab === 'features' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">CAPABILITY REGISTRY</span><h2>Feature control</h2><p>Changes are server-validated, versioned, and applied to the public site within 15 seconds.</p></div></div>
          <div className="platform-admin-feature-list">{modules.map(module => <section className="platform-admin-card" key={module.key}>
            <header className="platform-admin-module-header"><div><span className="platform-admin-kicker">MODULE</span><h3>{module.label}</h3><p>{module.description}</p></div><label className="platform-admin-switch"><input type="checkbox" checked={draft.modules[module.key]} disabled={module.locked} onChange={event => updateModule(module.key, event.target.checked)} /><span /><b>{draft.modules[module.key] ? (module.locked ? 'Required' : 'On') : 'Off'}</b></label></header>
            <div className="platform-admin-feature-rows">{configuredFeatures.filter(feature => feature.module === module.key).map(feature => {
              const featureKey = feature.key as FeatureKey;
              const available = feature.status !== 'unavailable';
              const isEffective = effectiveFeatures[featureKey];
              return <label className={`platform-admin-feature-row ${!available ? 'unavailable' : ''}`} key={feature.key}>
                <span className="platform-admin-feature-copy"><strong>{feature.label}</strong><small>{feature.description}</small>{feature.lockedReason && <small className="platform-admin-lock-reason">{feature.lockedReason}</small>}<em className={`feature-status ${feature.status}`}>{feature.status === 'live' ? 'Available' : feature.status === 'browser_demo' ? 'Browser-local demo' : 'Unavailable'}</em></span>
                <span className="platform-admin-feature-state">{available ? (isEffective ? 'Effective' : 'Off') : 'Not available'}</span>
                <input aria-label={`${feature.label}: ${available ? 'enabled' : 'unavailable'}`} type="checkbox" checked={draft.features[featureKey]} disabled={!available || feature.locked} onChange={event => updateFeature(featureKey, event.target.checked)} />
              </label>;
            })}</div>
          </section>)}</div>
          <div className="platform-admin-action-bar"><button className="platform-admin-button" onClick={previewChanges} disabled={busy || !changed}><Eye size={16} /> Preview changes</button><button className="platform-admin-button primary" onClick={saveChanges} disabled={busy || !changed || !preview}><Check size={16} /> {busy ? 'Saving…' : 'Save settings'}</button></div>
          {preview && <div className="platform-admin-preview"><strong>Preview passed</strong><span>{Object.values(preview.effectiveFeatures).filter(Boolean).length} features will be active.</span>{preview.warnings.length > 0 && <details><summary>{preview.warnings.length} demo-data notices</summary><ul>{preview.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul></details>}</div>}
        </div>}

        {tab === 'dependencies' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">CAPABILITY RELATIONSHIPS</span><h2>Feature dependencies</h2><p>Features that require another capability are listed with their current effective state.</p></div></div>
          <section className="platform-admin-card">
            {configuredFeatures.filter(feature => (feature.dependencies?.length ?? 0) > 0).map(feature => {
              const featureKey = feature.key as FeatureKey;
              const dependencies = feature.dependencies!.map(key => configuredFeatures.find(candidate => candidate.key === key));
              const missing = dependencies.filter(dependency => !dependency || !effectiveFeatures[dependency.key as FeatureKey]);
              return <article className="platform-admin-dependency-row" key={feature.key}>
                <div><strong>{feature.label}</strong><small>{modules.find(module => module.key === feature.module)?.label ?? feature.module} · {effectiveFeatures[featureKey] ? 'effective' : 'currently off'}</small></div>
                <div className="platform-admin-dependency-targets"><span>Requires</span>{dependencies.map((dependency, index) => <b key={`${feature.key}-${index}`}>{dependency?.label ?? feature.dependencies![index]}</b>)}</div>
                <span className={`platform-admin-dependency-state ${missing.length ? 'blocked' : 'ready'}`}>{missing.length ? 'Dependency inactive' : 'Satisfied'}</span>
              </article>;
            })}
          </section>
          <div className="platform-admin-note"><TriangleAlert size={18} /><p>These relationships are enforced by the effective feature configuration. Operational order state is browser-local, so this panel cannot inspect active orders before a change.</p></div>
        </div>}

        {tab === 'health' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">DEPLOYMENT STATUS</span><h2>Platform health</h2><p>Service configuration checks available from this deployment. “Configured” does not mean an external service has been live-tested.</p></div></div>
          <div className="platform-admin-stat-grid">
            <article><span>Platform config API</span><strong>Reachable<small> settings loaded</small></strong></article>
            <article><span>Configuration version</span><strong>v{record.version}<small>{record.updatedAt ? ` · updated ${new Date(record.updatedAt).toLocaleDateString()}` : ' · defaults'}</small></strong></article>
            <article><span>Feature registry</span><strong>{configuredFeatures.length}<small> registered capabilities</small></strong></article>
          </div>
          <section className="platform-admin-card"><div className="platform-admin-card-heading"><div><h3>Integration configuration</h3><p>Presence checks only; no external provider health probe is performed.</p></div><Activity size={18} /></div>
            <div className="platform-admin-integrations">{record.integrations.map(item => <div key={item.id}><span className={item.configured ? 'status-dot ready' : 'status-dot'} /><strong>{item.label}</strong><span>{item.configured ? 'Configured · not live-tested' : 'Not configured'}</span></div>)}</div>
          </section>
          <div className="platform-admin-note"><TriangleAlert size={18} /><p>Owner, Manager, and Kitchen order state remains browser-local in this build. Production order-health and active-order impact checks require shared server-side order storage.</p></div>
        </div>}

        {tab === 'restaurant' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">CLIENT CONFIGURATION</span><h2>Restaurant setup</h2><p>Brand, locale, and public contact settings for this restaurant deployment.</p></div></div>
          <div className="platform-admin-card platform-admin-form-grid">
            <label>Restaurant name<input value={draft.restaurant.name} onChange={event => updateRestaurant('top', 'name', event.target.value)} /></label>
            <label>Locale<input value={draft.restaurant.locale} onChange={event => updateRestaurant('top', 'locale', event.target.value)} /></label>
            <label>Currency<input maxLength={3} value={draft.restaurant.currency} onChange={event => updateRestaurant('top', 'currency', event.target.value.toUpperCase())} /></label>
            <label>Time zone<input value={draft.restaurant.timezone} onChange={event => updateRestaurant('top', 'timezone', event.target.value)} /></label>
            <label>Contact phone<input value={draft.restaurant.contact.phone ?? ''} onChange={event => updateRestaurant('contact', 'phone', event.target.value)} /></label>
            <label>WhatsApp handoff number<input value={draft.restaurant.contact.whatsapp ?? ''} onChange={event => updateRestaurant('contact', 'whatsapp', event.target.value)} /></label>
            <label>Logo path<input value={draft.restaurant.branding.logo} onChange={event => updateRestaurant('branding', 'logo', event.target.value)} /></label>
            <label>Primary color<input className="platform-admin-color-input" value={draft.restaurant.branding.primaryColor} onChange={event => updateRestaurant('branding', 'primaryColor', event.target.value)} /></label>
            <label>Dark primary color<input className="platform-admin-color-input" value={draft.restaurant.branding.primaryDarkColor} onChange={event => updateRestaurant('branding', 'primaryDarkColor', event.target.value)} /></label>
            <label>Accent color<input className="platform-admin-color-input" value={draft.restaurant.branding.accentColor} onChange={event => updateRestaurant('branding', 'accentColor', event.target.value)} /></label>
            <label>Tagline<input value={draft.restaurant.branding.tagline ?? ''} onChange={event => updateRestaurant('branding', 'tagline', event.target.value)} /></label>
            <label>Display font<input value={draft.restaurant.branding.displayFont} onChange={event => updateRestaurant('branding', 'displayFont', event.target.value)} /></label>
            <label>Body font<input value={draft.restaurant.branding.bodyFont} onChange={event => updateRestaurant('branding', 'bodyFont', event.target.value)} /></label>
            <label>Instagram URL<input type="url" value={draft.restaurant.contact.instagram ?? ''} onChange={event => updateRestaurant('contact', 'instagram', event.target.value)} /></label>
          </div>
          <div className="platform-admin-note"><Building2 size={18} /><p>Restaurant identity is fixed to this deployment. This control panel does not create another tenant or transfer data to another client.</p></div>
          <div className="platform-admin-action-bar"><button className="platform-admin-button" onClick={previewChanges} disabled={busy || !changed}><Eye size={16} /> Preview changes</button><button className="platform-admin-button primary" onClick={saveChanges} disabled={busy || !changed || !preview}><Check size={16} /> {busy ? 'Saving…' : 'Save settings'}</button></div>
          {preview && <div className="platform-admin-preview"><strong>Preview passed</strong><span>Restaurant settings are valid and ready to save.</span></div>}
        </div>}

        {tab === 'users' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">RESTAURANT ACCESS</span><h2>Users &amp; roles</h2><p>Assign restaurant roles without granting platform-level access.</p></div></div>
          <div className="platform-admin-note"><Shield size={18} /><p>Owner, Manager, and Kitchen roles are assigned through Clerk and checked by the server. Super Admin is never assignable here; its first account stays explicitly controlled by the deployment allowlist.</p></div>
          <div className="platform-admin-users-toolbar"><label>Search accounts<input type="search" placeholder="Name, email, ID, or role" value={roleSearch} onChange={event => setRoleSearch(event.target.value)} /></label><span>{filteredUsers.length} shown · {adminUsers.length} loaded</span></div>
          {roleLoading && adminUsers.length === 0 ? <div className="platform-admin-empty"><Clock3 size={23} /><strong>Loading accounts…</strong></div>
            : filteredUsers.length === 0 ? <div className="platform-admin-empty"><Users size={23} /><strong>{roleSearch ? 'No matching accounts' : 'No accounts found'}</strong><span>{roleSearch ? 'Try a different search.' : 'Accounts appear here after they sign in.'}</span></div>
              : <div className="platform-admin-people-list">{filteredUsers.map(person => {
                const selectedRole = roleDrafts[person.id] || (person.role === 'super_admin' ? 'customer' : person.role);
                const protectedRole = person.protected || person.role === 'super_admin';
                return <article className="platform-admin-person" key={person.id}>
                  <div className="platform-admin-person-identity"><strong>{person.name}</strong><span>{person.email || 'No primary email'}</span><code>{person.id}</code></div>
                  <div className="platform-admin-person-controls">
                    <span className={`platform-admin-role-badge role-${person.role}`}>{person.role.replace('_', ' ')}</span>
                    <label>Assign role<select aria-label={`Role for ${person.name}`} value={selectedRole} disabled={busy || protectedRole} onChange={event => setRoleDrafts(current => ({ ...current, [person.id]: event.target.value as EditableRole }))}>
                      <option value="customer">Customer</option><option value="owner">Owner</option><option value="manager">Manager</option><option value="kitchen">Kitchen</option>
                    </select></label>
                    <button className="platform-admin-button small" disabled={busy || roleLoading || protectedRole || selectedRole === person.role} onClick={() => void saveUserRole(person)}>{protectedRole ? 'Protected' : 'Save role'}</button>
                  </div>
                </article>;
              })}</div>}
          {roleHasMore && <div className="platform-admin-action-bar"><button className="platform-admin-button" disabled={roleLoading} onClick={() => void loadMoreUsers()}>{roleLoading ? 'Loading…' : 'Load more accounts'}</button></div>}
          <section className="platform-admin-role-history"><div className="platform-admin-card-heading"><div><h3>Recent role changes</h3><p>Account IDs are recorded so access changes can be reviewed without duplicating personal details.</p></div><FileClock size={18} /></div>
            {roleAudit.length === 0 ? <div className="platform-admin-empty compact"><span>No role changes recorded yet.</span></div> : <div className="platform-admin-role-audit">{roleAudit.map(entry => <article key={entry.id}><div><strong>{entry.previous_role} → {entry.new_role}</strong><span>{entry.target_user_id} · by {entry.admin_id}</span></div><div><small>{new Date(entry.created_at).toLocaleString()}</small><b className={`role-audit-status ${entry.status}`}>{entry.status}</b>{entry.error_code && <code>{entry.error_code}</code>}</div></article>)}</div>}
          </section>
        </div>}

        {tab === 'history' && <div className="platform-admin-section">
          <div className="platform-admin-section-title"><div><span className="platform-admin-kicker">APPEND-ONLY CHANGE RECORD</span><h2>Change history</h2><p>Every restore creates a new version. Earlier audit entries are retained.</p></div></div>
          {audit.length === 0 ? <div className="platform-admin-empty"><Clock3 size={23} /><strong>No changes recorded yet</strong><span>Saved settings will appear here.</span></div> : <div className="platform-admin-audit-list">{audit.map(entry => <article className="platform-admin-audit-row" key={entry.id}>
            <div className="platform-admin-audit-icon"><FileClock size={17} /></div><div className="platform-admin-audit-details"><strong>{entry.change_key === 'restaurant.profile' ? 'Restaurant profile' : entry.change_key}</strong><span>Version {entry.config_version} · {entry.action.startsWith('rollback:') ? 'Restored settings' : 'Updated settings'} · {new Date(entry.created_at).toLocaleString()}</span></div>
            <div className="platform-admin-audit-values"><span>{valueLabel(entry.previous_value)}</span><b>→</b><span>{valueLabel(entry.new_value)}</span></div>
            <button className="platform-admin-button small" disabled={busy} onClick={() => void rollback(entry)}>Restore prior settings</button>
          </article>)}</div>}
        </div>}
      </section>
    </div>
    <footer className="platform-admin-footer"><span><Shield size={13} /> Restricted to assigned Super Admins</span><span>Signed in as {user?.primaryEmailAddress?.emailAddress || authInfo.userId}</span></footer>
  </AdminFrame>;
}
