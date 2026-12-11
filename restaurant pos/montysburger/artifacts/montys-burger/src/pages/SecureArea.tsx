import { useEffect, useState, type ReactNode } from 'react';
import { ClerkProvider, SignIn, SignUp, useUser, AuthenticateWithRedirectCallback } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import CouponClaim from './CouponClaim';
import CouponVerification from '../components/CouponVerification';
import OwnerLive from './OwnerLive';
import PlatformAdmin from './PlatformAdmin';
import Manager from './Manager';
import Kitchen from './Kitchen';
import LiveOwnerOrders from './LiveOwnerOrders';
import { api } from '../catalog-types';
import '../styles/secure-area.css';

const currentBrowserPath = () => typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;

function SetupNotice() {
  return <main className="secure-shell"><Link className="secure-brand" to="/">MONTY'S.</Link><section className="secure-card">
    <span className="eyebrow">SECURE ACCESS</span><h1>SIGN-IN IS UNAVAILABLE.</h1>
    <p>Owner, Manager, Kitchen, and platform administration actions stay disabled until secure sign-in is configured. Public menu browsing remains available.</p>
    <Link className="btn btn-maroon" to="/">Back to website</Link>
  </section></main>;
}
function AuthPage({ signup = false }: { signup?: boolean }) {
  return <main className="secure-shell"><Link className="secure-brand" to="/">MONTY'S.</Link><div className="secure-auth">
    <div><span className="eyebrow">YOUR MONTY'S ACCOUNT</span><h1>GOOD THINGS.<br />SECURE ACCESS.</h1><p>Sign in to claim a one-time coupon request. Promo codes work directly in the cart.</p><Link to="/">Back to the website</Link></div>
    {signup ? <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /> : <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />}
  </div></main>;
}
function CouponAccountGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return <main className="secure-shell" role="status">Loading secure access…</main>;
  if (!isSignedIn) return <main className="secure-shell"><section className="secure-card"><span className="eyebrow">ONE-TIME COUPON CLAIM</span><h1>SIGN IN TO CONTINUE.</h1><p>Cart promo codes do not need an account. Sign-in is only used to claim a one-time WhatsApp coupon reference.</p><Link className="btn btn-maroon" to={`/sign-in?redirect_url=${encodeURIComponent(currentBrowserPath())}`}>Sign in</Link><Link className="secure-text-link" to="/">Back to website</Link></section></main>;
  return children;
}

function OwnerCouponTools() {
  const { isLoaded, isSignedIn } = useUser();
  const [owner, setOwner] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    setOwner(null);
    setError('');
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    api<{ owner: boolean }>('/api/auth/me')
      .then(status => { if (active) setOwner(status.owner); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Access could not be checked.'); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn, retry]);

  if (!isLoaded) return <main className="secure-shell" role="status">Loading secure access…</main>;
  if (!isSignedIn) return <main className="secure-shell"><section className="secure-card">
    <span className="eyebrow">ONE-TIME COUPON CLAIMS</span><h1>OWNER SIGN-IN.</h1>
    <p>Verifying a customer’s one-time coupon reference is restricted to an authorized owner account.</p>
    <Link className="btn btn-maroon" to={`/sign-in?redirect_url=${encodeURIComponent(currentBrowserPath())}`}>Sign in for reference verification</Link>
    <Link className="secure-text-link" to="/owner">Back to the public menu manager</Link>
  </section></main>;
  if (error) return <main className="secure-shell"><section className="secure-card"><h1>ACCESS CHECK FAILED.</h1><p role="alert">{error}</p><button className="btn btn-maroon" onClick={() => setRetry(value => value + 1)}>Retry</button><Link className="secure-text-link" to="/owner">Back to menu manager</Link></section></main>;
  if (owner !== true) return <main className="secure-shell"><section className="secure-card"><h1>OWNER ACCESS NOT ASSIGNED.</h1><p>This account is not authorized to look up or redeem customer claim references. Public menu and cart-code editing remain available at the manager page.</p><Link className="secure-text-link" to="/owner">Back to menu manager</Link></section></main>;
  return <main className="secure-shell"><section className="secure-card secure-coupon-tools">
    <span className="eyebrow">AUTHORIZED OWNER TOOLS</span><h1>VERIFY A CLAIM.</h1>
    <p>Look up a one-time WhatsApp coupon reference and mark it redeemed once at the restaurant.</p>
    <CouponVerification />
    <Link className="secure-text-link" to="/owner">Back to the public menu manager</Link>
  </section></main>;
}

function OwnerLiveGate() {
  const { isLoaded, isSignedIn } = useUser();
  const [owner, setOwner] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    api<{ owner: boolean }>('/api/auth/me')
      .then(status => { if (active) setOwner(status.owner); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Owner access could not be checked.'); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn]);
  if (!isLoaded) return <main className="secure-shell" role="status">Loading secure access…</main>;
  if (!isSignedIn) return <main className="secure-shell"><section className="secure-card">
    <span className="eyebrow">OWNER MENU MANAGEMENT</span><h1>OWNER SIGN-IN.</h1>
    <p>Live menu and offer changes require an account explicitly authorized as a restaurant owner.</p>
    <Link className="btn btn-maroon" to={`/sign-in?redirect_url=${encodeURIComponent(currentBrowserPath())}`}>Sign in securely</Link>
    <Link className="secure-text-link" to="/">Back to website</Link>
  </section></main>;
  if (error) return <main className="secure-shell"><section className="secure-card"><h1>ACCESS CHECK FAILED.</h1><p role="alert">{error}</p><Link className="secure-text-link" to="/">Back to website</Link></section></main>;
  if (owner !== true) return <main className="secure-shell"><section className="secure-card"><h1>OWNER ACCESS NOT ASSIGNED.</h1><p>This account is not authorized to change live restaurant content. Contact the restaurant administrator to assign the owner role.</p><Link className="secure-text-link" to="/">Back to website</Link></section></main>;
  return <OwnerLive />;
}

function OwnerOrdersGate() {
  const { isLoaded, isSignedIn } = useUser();
  const [owner, setOwner] = useState<boolean | null>(null);
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    api<{ owner: boolean }>('/api/auth/me').then(value => { if (active) setOwner(value.owner); }).catch(() => { if (active) setOwner(false); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn]);
  if (!isLoaded) return <main className="secure-shell" role="status">Loading secure access…</main>;
  if (!isSignedIn) return <main className="secure-shell"><section className="secure-card"><h1>OWNER SIGN-IN.</h1><p>Live order reports require an authorized owner account.</p><Link className="btn btn-maroon" to={`/sign-in?redirect_url=${encodeURIComponent(currentBrowserPath())}`}>Sign in securely</Link></section></main>;
  if (owner !== true) return <main className="secure-shell"><section className="secure-card"><h1>OWNER ACCESS REQUIRED.</h1><p>This account is not authorized to view live order reports.</p></section></main>;
  return <LiveOwnerOrders />;
}

function StaffRoleGate({ role, children }: { role: 'manager' | 'kitchen'; children: ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  const [accountRole, setAccountRole] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    setAccountRole(null);
    setError('');
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    api<{ role: string }>('/api/auth/me')
      .then(status => { if (active) setAccountRole(status.role); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Staff access could not be checked.'); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn, retry]);
  if (!isLoaded) return <main className="secure-shell" role="status">Loading secure access…</main>;
  if (!isSignedIn) return <main className="secure-shell"><section className="secure-card">
    <span className="eyebrow">STAFF SIGN-IN</span><h1>SECURE STAFF ACCESS.</h1>
    <p>Sign in with the account assigned to the {role === 'manager' ? 'Manager' : 'Kitchen'} role.</p>
    <Link className="btn btn-maroon" to={`/sign-in?redirect_url=${encodeURIComponent(currentBrowserPath())}`}>Sign in</Link>
    <Link className="secure-text-link" to="/">Back to website</Link>
  </section></main>;
  if (error) return <main className="secure-shell"><section className="secure-card"><h1>ACCESS CHECK FAILED.</h1><p role="alert">{error}</p><button className="btn btn-maroon" onClick={() => setRetry(value => value + 1)}>Retry</button></section></main>;
  if (accountRole !== role) return <main className="secure-shell"><section className="secure-card">
    <h1>STAFF ROLE REQUIRED.</h1><p>This account is not authorized for the {role === 'manager' ? 'Manager' : 'Kitchen'} workspace.</p>
    <Link className="secure-text-link" to="/">Back to website</Link>
  </section></main>;
  return children;
}

export default function SecureArea() {
  const navigate = useNavigate();
  const locationSearch = typeof window === 'undefined' ? '' : window.location.search;
  const hostname = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const requestedRedirect = new URLSearchParams(locationSearch).get('redirect_url') || '/redeem';
  const fallbackRedirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//') ? requestedRedirect : '/';
  // An explicit setup notice preserves the public website while provisioning is blocked.
  if (typeof window === 'undefined' || !import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) return <SetupNotice />;
  const clerkPubKey = publishableKeyFromHost(
    hostname,
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
  );
  const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl}
    routerPush={to => navigate(to)} routerReplace={to => navigate(to, { replace: true })}
    signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl={fallbackRedirect} signUpFallbackRedirectUrl={fallbackRedirect}
    localization={{ signIn: { start: { title: "Welcome to Monty's", subtitle: 'Sign in for secure access' } }, signUp: { start: { title: "Join Monty's", subtitle: 'Create your customer account' } } }}
    appearance={{
      theme: 'simple', options: { logoImageUrl: `${origin}/montys-mark.svg`, logoLinkUrl: '/', logoPlacement: 'inside' },
      variables: { colorPrimary: '#611f2f', colorForeground: '#31151c', colorMutedForeground: '#6d5558', colorBackground: '#fff9e9', colorInput: '#ffffff', colorInputForeground: '#31151c', colorDanger: '#a6202d', colorNeutral: '#611f2f', fontFamily: '"DM Sans", sans-serif', borderRadius: '8px' },
      elements: {
        cardBox: { width: '440px', maxWidth: '100%', background: '#fff9e9' }, card: { background: 'transparent' }, footer: { background: 'transparent' },
        headerTitle: { color: '#31151c' }, headerSubtitle: { color: '#6d5558' }, formFieldLabel: { color: '#31151c' },
        footerActionLink: { color: '#611f2f' }, footerActionText: { color: '#6d5558' }, dividerText: { color: '#6d5558' },
        socialButtonsBlockButtonText: { color: '#31151c' }, identityPreviewEditButton: { color: '#611f2f' },
        formFieldSuccessText: { color: '#256436' }, alertText: { color: '#a6202d' },
      },
    }}>
    <Routes>
      <Route path="/sign-in/*" element={<AuthPage />} /><Route path="/sign-up/*" element={<AuthPage signup />} />
      <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />} />
      <Route path="/redeem" element={<CouponAccountGate><CouponClaim /></CouponAccountGate>} />
      <Route path="/owner-coupon-tools" element={<OwnerCouponTools />} />
      <Route path="/owner/*" element={<OwnerLiveGate />} />
      <Route path="/owner-live-orders" element={<OwnerOrdersGate />} />
      <Route path="/platform-admin/*" element={<PlatformAdmin />} />
      <Route path="/manager/*" element={<StaffRoleGate role="manager"><Manager live /></StaffRoleGate>} />
      <Route path="/kitchen/*" element={<StaffRoleGate role="kitchen"><Kitchen live /></StaffRoleGate>} />
    </Routes>
  </ClerkProvider>;
}
