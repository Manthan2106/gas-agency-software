import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Instagram, Menu as MenuIcon, MessageCircle, ShoppingBag, Tag, X } from 'lucide-react';
import { useAnalytics } from './analytics';
import { useCart } from './cart';
import type { MenuItem } from './data';
import Chat from './components/Chat';
import OrderReview from './components/OrderReview';
import { CartPage, CheckoutPage, OrderTrackingPage } from './pages/OrderFlow';
import Home from './pages/Home';
import ClientHome from './pages/ClientHome';
import Menu, { ProductDetail } from './pages/Menu';
import Dashboard from './pages/Dashboard';
import Manager from './pages/Manager';
import Kitchen from './pages/Kitchen';
import { useOperations } from './operations';
import { RoleSwitcher } from './operations-ui';
import { About, Contact, Gallery, Locations, Offers } from './pages/Other';
import FAQ from './pages/FAQ';
import SecureArea from './pages/SecureArea';
import ShowcaseGallery from './components/ShowcaseGallery';
import { useCatalog } from './catalog';
import { applyPageSeo, resolvePageSeo } from './seo';
import type { InquiryTopic, OrderLine } from './whatsapp';
import { useCapabilities } from './platform/capabilities';
import type { FeatureKey } from './platform/feature-registry';
import './styles/owner-ods.css';

const links: { name: string; href: string; feature?: FeatureKey }[] = [
  { name: 'Home', href: '/' },
  { name: 'Menu', href: '/menu', feature: 'storefront.menu' },
  { name: 'About', href: '/about' },
  { name: 'Offers', href: '/offers', feature: 'storefront.offers' },
  { name: 'Locations', href: '/locations', feature: 'storefront.locations' },
];

function Header({ onOrder }: { onOrder: (item: null, source: string) => void }) {
  const { products, slides } = useCatalog();
  const { pathname, search } = useLocation();
  const { getItemCount } = useCart();
  const { isEnabled, restaurant } = useCapabilities();
  const visibleLinks = links.filter(link => {
    const page = link.href === '/' ? 'home' : link.href.slice(1);
    return restaurant.storefront.enabledPages.includes(page) && (!link.feature || isEnabled(link.feature));
  });
  const cartCount = getItemCount();
  const brandName = restaurant.id === 'montys-burger' ? "MONTY'S" : restaurant.name.toUpperCase();
  const brandTagline = restaurant.id === 'montys-burger' ? 'SMASH BURGERS' : restaurant.branding.tagline;
  const demoQuery = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 30);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => { setDrawer(false); }, [pathname]);
  const solid = scrolled || pathname !== '/' || drawer || slides.length > 0 || products.some(item => item.featured || item.bestSeller);
  return <header className={`site-header ${solid ? 'solid' : ''}`}>
      <div className="header-inner container">
        <Link to={`/${demoQuery}`} className="brand-lockup" aria-label={`${restaurant.name} home`}>{restaurant.id === 'montys-burger' ? <span className="brand-icon">M</span> : <img className="restaurant-brand-logo" src={restaurant.branding.logo} alt="" />}<span>{brandName}<small>{brandTagline}</small></span></Link>
        <nav className="desktop-nav" aria-label="Main navigation">{visibleLinks.map(link =>
        <NavLink key={link.name} to={`${link.href}${demoQuery}`} end={link.href === '/'} className={({ isActive }) => [isActive ? 'active' : '', link.href === '/offers' ? 'offers-nav-link' : ''].filter(Boolean).join(' ')}>{link.href === '/offers' && <Tag size={13} aria-hidden="true" />}<span>{link.name}</span></NavLink>)}</nav>
      {isEnabled('storefront.whatsapp_handoff') && <button className="btn btn-header header-order" onClick={() => onOrder(null, 'nav')}>Order on WhatsApp <ArrowUpRight size={16} /></button>}
      {isEnabled('storefront.cart') && <Link className="header-cart" to={`/cart${demoQuery}`} aria-label={`View cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
        <ShoppingBag size={17} /><span>Cart</span>{cartCount > 0 && <b>{cartCount}</b>}
      </Link>}
      <button className="mobile-toggle icon-button" onClick={() => setDrawer(!drawer)} aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer}>{drawer ? <X size={24} /> : <MenuIcon size={24} />}</button>
    </div>
    {drawer && <nav className="mobile-nav" aria-label="Mobile navigation">{visibleLinks.map(link => <NavLink key={link.name} to={`${link.href}${demoQuery}`} onClick={() => setDrawer(false)} className={({ isActive }) => [isActive ? 'active' : '', link.href === '/offers' ? 'offers-nav-link' : ''].filter(Boolean).join(' ')}><span>{link.href === '/offers' && <Tag size={16} aria-hidden="true" />}{link.name}</span><ArrowRight size={20} /></NavLink>)}{isEnabled('storefront.cart') && <NavLink to={`/cart${demoQuery}`} onClick={() => setDrawer(false)}>Cart ({cartCount}) <ShoppingBag size={18} /></NavLink>}{isEnabled('storefront.whatsapp_handoff') && <button onClick={() => { setDrawer(false); onOrder(null, 'nav'); }}>Order on WhatsApp <ArrowUpRight size={20} /></button>}</nav>}
  </header>;
}

function Footer({ onOrder }: { onOrder: (item: null, source: string) => void }) {
  const { search } = useLocation();
  const { isEnabled, restaurant } = useCapabilities();
  const footerBrandName = restaurant.id === 'montys-burger' ? "MONTY'S" : restaurant.name.toUpperCase();
  const footerCopyright = restaurant.id === 'montys-burger' ? "© MONTY'S BURGER · VADODARA" : `© ${restaurant.name.toUpperCase()}`;
  const demoQuery = new URLSearchParams(search).get('demo') === '1' ? '?demo=1' : '';
  return <footer className="site-footer">
    <div className="checker" aria-hidden="true" />
    <div className="container footer-main">
      <div className="footer-brand"><Link to="/" aria-label={`${restaurant.name} home`}>{footerBrandName}.</Link><p>{restaurant.id === 'montys-burger' ? <>Perfectly Smashed.<br />Deeply Satisfying.</> : restaurant.branding.tagline}</p></div>
      <div className="footer-links"><span>EXPLORE</span>{isEnabled('storefront.menu') && restaurant.storefront.enabledPages.includes('menu') && <Link to={`/menu${demoQuery}`}>Menu</Link>}{restaurant.storefront.enabledPages.includes('about') && <Link to={`/about${demoQuery}`}>Our story</Link>}{isEnabled('storefront.faq') && restaurant.storefront.enabledPages.includes('faq') && <Link to={`/faq${demoQuery}`}>FAQs</Link>}{isEnabled('storefront.gallery') && restaurant.storefront.enabledPages.includes('gallery') && <Link to={`/gallery${demoQuery}`}>Gallery</Link>}{isEnabled('storefront.offers') && restaurant.storefront.enabledPages.includes('offers') && <Link to={`/offers${demoQuery}`}>Offers</Link>}</div>
      <div className="footer-links"><span>FIND US</span>{isEnabled('storefront.locations') && restaurant.storefront.enabledPages.includes('locations') && <Link to={`/locations${demoQuery}`}>Locations</Link>}{isEnabled('storefront.contact') && restaurant.storefront.enabledPages.includes('contact') && <Link to={`/contact${demoQuery}`}>Contact</Link>}{restaurant.contact.instagram && isEnabled('storefront.contact') && <a href={restaurant.contact.instagram} target="_blank" rel="noopener noreferrer">Instagram <Instagram size={14} /></a>}{isEnabled('operations.overview') && <Link to="/owner-demo?demo=1">Owner demo</Link>}{isEnabled('operations.live_content') && <Link to="/owner">Manage live menu</Link>}</div>
      <div className="footer-cta"><span>HUNGRY?</span><h3>LET'S MAKE<br />IT HAPPEN.</h3>{isEnabled('storefront.whatsapp_handoff') && <button className="btn btn-gold" onClick={() => onOrder(null, 'footer')}>Order on WhatsApp <ArrowUpRight size={18} /></button>}</div>
    </div>
    <div className="container footer-bottom"><span>{footerCopyright}</span><span>Demo imagery is illustrative. Confirm menu availability and details with the team.</span></div>
  </footer>;
}

export default function App() {
  const { pathname, search } = useLocation();
  const { track } = useAnalytics();
  const { isAvailable } = useOperations();
  const cart = useCart();
  const { isEnabled, isModuleEnabled, error: capabilityError, restaurant } = useCapabilities();
  const demoMode = new URLSearchParams(search).get('demo') === '1';
  const previousPath = useRef('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSource, setChatSource] = useState('floating_button');
  const [order, setOrder] = useState<{ item: MenuItem | null; source: string; topic: InquiryTopic } | null>(null);
  useEffect(() => {
    const pageSeo = resolvePageSeo(pathname);
    if (restaurant.id !== 'montys-burger') {
      pageSeo.title = `${restaurant.name} | ${pathname === '/' ? 'Home' : pathname.split('/').filter(Boolean).pop() || 'Home'}`;
      pageSeo.description = restaurant.branding.tagline || `Visit ${restaurant.name} to explore its sample restaurant profile.`;
    }
    applyPageSeo(pageSeo);
    window.scrollTo({ top: 0, behavior: 'instant' });
    const analyticsPath = pathname.startsWith('/order/') ? '/order/:orderId' : pathname;
    const previousAnalyticsPath = previousPath.current.startsWith('/order/') ? '/order/:orderId' : previousPath.current;
    track('page_view', { page: analyticsPath, pageTitle: pageSeo.title, referrerPage: previousAnalyticsPath });
    previousPath.current = pathname;
  }, [pathname, track, restaurant.name]);

  const openChat = useCallback((source: string) => { if (isEnabled('storefront.ai_assistant')) { setChatSource(source); setChatOpen(true); } }, [isEnabled]);
  const closeChat = useCallback(() => setChatOpen(false), []);
  const closeOrder = useCallback(() => setOrder(null), []);
  const openOrder = useCallback((item: MenuItem | null, source: string, topic: InquiryTopic = 'general') => {
    if (!isEnabled('storefront.whatsapp_handoff') || (item && !isAvailable(item.id))) return;
    setChatOpen(false);
    const ids = item ? [item.id] : [];
    track('whatsapp_click', { source, productContext: ids, estimatedTotal: item?.price ?? 0 });
    if (item) {
      if (source !== 'ai_chat') track('menu_item_cta', { productId: item.id, productName: item.name, category: item.category, price: item.price, ctaType: 'order_whatsapp' });
      track('order_intent', { productIds: ids, estimatedTotal: item.price, source });
    }
    setOrder({ item, source, topic: source === 'locations' || source === 'location' ? 'directions' : topic });
  }, [track, isAvailable, isEnabled]);
  const confirmOrder = useCallback((lines: OrderLine[]) => {
    if (!order) return;
    track('whatsapp_handoff', { productIds: lines.map(line => line.item.id), lineItems: lines.map(line => ({ productId: line.item.id, quantity: line.quantity })), messagePreview: lines.map(line => `${line.item.name} x${line.quantity}`).join(', '), source: order.source });
    if (order.source === 'ai_chat') track('ai_handoff', { handoffType: 'whatsapp', productContext: lines.map(line => line.item.id), conversationLength: 1 });
  }, [order, track]);

  if (pathname === '/owner' || pathname.startsWith('/owner/')) {
    if (!isEnabled('operations.live_content')) return <FeatureDisabled />;
    return <SecureArea />;
  }
  if (pathname === '/manager' || pathname.startsWith('/manager/') || pathname === '/kitchen' || pathname.startsWith('/kitchen/') || pathname === '/owner-live-orders') return <SecureArea />;
  if (pathname.startsWith('/platform-admin')) return <SecureArea />;
  if (pathname.startsWith('/sign-in') || pathname.startsWith('/sign-up') || pathname === '/sso-callback' || pathname === '/redeem' || pathname === '/owner-coupon-tools') return <SecureArea />;
  if (pathname.startsWith('/owner-demo') || pathname.startsWith('/manager-demo') || pathname.startsWith('/kitchen-demo')) {
    const demoFeature: FeatureKey = pathname.startsWith('/manager-demo')
      ? 'operations.manager_desk'
      : pathname.startsWith('/kitchen-demo') ? 'operations.kitchen_display' : 'operations.overview';
    if (!isModuleEnabled('operations') || !isEnabled(demoFeature)) return <FeatureDisabled />;
    return <Routes>
    <Route path="/owner-demo/*" element={<Dashboard />} />
    <Route path="/manager-demo/*" element={<Manager />} />
    <Route path="/kitchen-demo/*" element={<Kitchen />} />
  </Routes>;
  }
  const disabledPage = (feature?: FeatureKey, page?: string) => {
    const unavailableFeature = feature ? !isEnabled(feature) : false;
    const unavailablePage = page ? !restaurant.storefront.enabledPages.includes(page) : false;
    return unavailableFeature || unavailablePage ? <FeatureDisabled /> : null;
  };
  return <>
    {capabilityError && <div className="capability-warning" role="status">Feature settings could not be refreshed. The current safe defaults remain active.</div>}
    {demoMode && <div className="customer-demo-role-wrap"><RoleSwitcher current="customer" /></div>}
    <Header onOrder={openOrder} />
    {pathname === '/' && isEnabled('storefront.gallery') && <div className="header-showcase"><ShowcaseGallery /></div>}
    <Routes>
      <Route path="/" element={restaurant.id === 'montys-burger' ? <Home onOrder={openOrder} onChat={openChat} track={track} /> : <ClientHome />} />
      <Route path="/menu" element={disabledPage('storefront.menu', 'menu') || <Menu onOrder={openOrder} onChat={openChat} track={track} />} />
      <Route path="/menu/:slug" element={disabledPage('storefront.product_details') || <ProductDetail onOrder={openOrder} onChat={openChat} track={track} />} />
      <Route path="/about" element={disabledPage(undefined, 'about') || <About onOrder={openOrder} track={track} />} />
      <Route path="/offers" element={disabledPage('storefront.offers', 'offers') || <Offers onOrder={openOrder} track={track} />} />
      <Route path="/locations" element={disabledPage('storefront.locations', 'locations') || <Locations onOrder={openOrder} track={track} />} />
      <Route path="/gallery" element={disabledPage('storefront.gallery', 'gallery') || <Gallery />} />
      <Route path="/contact" element={disabledPage('storefront.contact', 'contact') || <Contact onOrder={openOrder} track={track} />} />
      <Route path="/faq" element={disabledPage('storefront.faq', 'faq') || <FAQ />} />
      <Route path="/cart" element={disabledPage('storefront.cart') || <CartPage />} />
      <Route path="/checkout" element={disabledPage('storefront.checkout') || <CheckoutPage />} />
      <Route path="/order/:orderId" element={disabledPage('storefront.checkout') || <OrderTrackingPage />} />
      <Route path="*" element={<main className="not-found container"><span className="eyebrow">404 · NOT FOUND</span><h1>THIS ONE'S NOT ON THE MENU.</h1><p>The page you are looking for doesn't exist.</p><Link className="btn btn-maroon" to="/">Back home <ArrowRight size={18} /></Link></main>} />
    </Routes>
    <Footer onOrder={openOrder} />
    {isEnabled('storefront.ai_assistant') && <button className="floating-chat" onClick={() => openChat('floating_button')} aria-label="Ask Monty menu assistant"><MessageCircle size={19} /><span>ASK MONTY</span></button>}
    {isEnabled('storefront.whatsapp_handoff') && <button className="floating-order" onClick={() => openOrder(null, 'floating_button')} aria-label="Start a WhatsApp handoff"><MessageCircle size={22} /><span>WHATSAPP</span></button>}
    {isEnabled('storefront.ai_assistant') && <Chat open={chatOpen} source={chatSource} onClose={closeChat} onOrder={openOrder} onHandoff={topic => openOrder(null, 'ai_chat', topic)} track={track} />}
    {order && isEnabled('storefront.whatsapp_handoff') && <OrderReview item={order.item} source={order.source} topic={order.topic} onClose={closeOrder} onConfirm={confirmOrder} />}
    {cart.confirmation && <div className="cart-toast" role="status" aria-live="polite"><span>{cart.confirmation}</span><Link to={demoMode ? '/cart?demo=1' : '/cart'}>View cart</Link><button type="button" aria-label="Dismiss cart confirmation" onClick={cart.dismissConfirmation}><X size={15} /></button></div>}
  </>;
}

function FeatureDisabled() {
  return <main className="feature-disabled container"><span className="eyebrow">FEATURE UNAVAILABLE</span><h1>THIS PAGE IS CURRENTLY DISABLED.</h1><p>The restaurant administrator has turned off this section.</p><Link className="btn btn-maroon" to="/">Back to home</Link></main>;
}