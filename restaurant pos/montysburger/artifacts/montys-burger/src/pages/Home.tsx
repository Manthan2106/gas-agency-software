import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, ChevronRight, CircleHelp, MapPin, MessageCircle, Plus, Sparkles } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { categories as menuCategories, price, type MenuItem } from '../data';
import { useCatalog } from '../catalog';
import ProductMedia from '../components/ProductMedia';
import { useOperations } from '../operations';
import { HungryPortalSection } from '../components/home-scroll-effects/HungryPortalSection';
import { SmashedSearedStackedSection } from '../components/home-scroll-effects/SmashedSearedStackedSection';
import { GrillGoodStuffSection } from '../components/home-scroll-effects/GrillGoodStuffSection';
import { KeepItMessySection } from '../components/home-messy/KeepItMessySection';
import './home.css';

gsap.registerPlugin(ScrollTrigger);
// Mobile browser chrome changes height during a swipe; don't rebuild pins mid-gesture.
ScrollTrigger.config({ ignoreMobileResize: true });

type HomeProps = {
  onOrder: (item: MenuItem | null, source: string) => void;
  onChat: (source: string) => void;
  track: (event: string, properties?: Record<string, unknown>) => void;
};

export default function Home({ onOrder, onChat, track }: HomeProps) {
  const { products: menuItems } = useCatalog();
  const featured = useMemo(() => menuItems.filter(item => item.featured), [menuItems]);
  const { isAvailable, state: operations } = useOperations();
  const [category, setCategory] = useState('cat-burgers');
  const pageRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const seenItems = useRef(new Set<string>());

  const previewItems = useMemo(
    () => menuItems.filter((item) => item.category === category).slice(0, 4),
    [category, menuItems],
  );

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      mobile: '(max-width: 767px), (max-width: 1023px) and (pointer: coarse)',
    }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const ctx = gsap.context(() => {
        const isDesktop = !conditions.mobile;
        const hero = heroRef.current;
        const burger = hero?.querySelector<HTMLImageElement>('.home-hero-art img');
        gsap.from('.home-hero-copy > *', { y: 34, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power4.out', delay: 0.1 });
        gsap.from('.home-hero-art', { opacity: 0, scale: 0.95, duration: 1.1, ease: 'power4.out' });
        gsap.to('.home-hero-art img', { y: -12, duration: 3.2, repeat: -1, yoyo: true, ease: 'power1.inOut' });
        if (hero && burger) {
          // Relative motion keeps the burger moving at ~60% of the page's scroll speed.
          gsap.fromTo('.home-hero-art', { y: 0 }, {
            y: () => hero.offsetHeight * (isDesktop ? 0.4 : 0.12),
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          const smash = gsap.timeline({ paused: true })
            .to(burger, { scaleY: 0.88, transformOrigin: '50% 55%', duration: 0.15, ease: 'power1.in' })
            .to(burger, { scaleY: 1, duration: 0.25, ease: 'back.out(1.2)' });
          ScrollTrigger.create({
            trigger: hero,
            start: 'top top-=5%',
            once: true,
            onEnter: () => smash.play(0),
          });
        }
        gsap.utils.toArray<HTMLElement>('.home-reveal').forEach((el) => {
          gsap.from(el, {
            y: 38,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 84%', once: true },
          });
        });
      }, pageRef);
      return () => ctx.revert();
    });
    let disposed = false;
    let refreshTimer: number;
    const refreshLayout = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => { if (!disposed) ScrollTrigger.refresh(); }, 180);
    };
    document.fonts.ready.then(() => { if (!disposed) refreshLayout(); });
    window.addEventListener('orientationchange', refreshLayout);
    window.addEventListener('pageshow', refreshLayout);

    const observed: HTMLElement[] = [];
    const hero = heroRef.current;
    if (hero) observed.push(hero);
    const offer = document.querySelector<HTMLElement>('#home-offer');
    if (offer) observed.push(offer);
    const location = document.querySelector<HTMLElement>('#home-location');
    if (location) observed.push(location);
    const itemCards = Array.from(document.querySelectorAll<HTMLElement>('.home-product-card[data-menu-impression]'));
    itemCards.forEach(card => observed.push(card));
    let heroTimer: number | undefined;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const node = entry.target as HTMLElement;
        if (node === hero) {
          if (!entry.isIntersecting) clearTimeout(heroTimer);
          else if (!seenItems.current.has('hero_view')) heroTimer = window.setTimeout(() => {
            if (!seenItems.current.has('hero_view')) { seenItems.current.add('hero_view'); track('hero_view'); }
          }, 2000);
          return;
        }
        if (!entry.isIntersecting) return;
        const event = node === hero ? 'hero_view' : node.dataset.menuImpression ? 'menu_item_impression' : node.id === 'home-offer' ? 'offer_view' : 'location_view';
        const key = `${event}:${node.dataset.menuImpression || node.id || 'hero'}`;
        if (seenItems.current.has(key)) return;
        seenItems.current.add(key);
        const product = menuItems.find(item => item.id === node.dataset.menuImpression);
        const props = product ? { productId: product.id, productName: product.name, category: product.category, price: product.price, sourceSection: 'featured', position: featured.findIndex(i => i.id === product.id) + 1 }
          : event === 'offer_view' ? { offerId: 'DEMO_OFFER_001', offerTitle: 'Sample offer — not active' }
          : { locationId: 'LOC_001', city: 'Vadodara' };
        track(event, props);
        observer.unobserve(node);
      });
    }, { threshold: 0.3 });
    observed.forEach(node => observer.observe(node));
    const onScroll = () => {
      if (hero && window.scrollY > hero.offsetHeight * .05 && !seenItems.current.has('scroll_smash')) {
        seenItems.current.add('scroll_smash');
        track('hero_interaction_complete', { interactionType: 'scroll_smash' });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      disposed = true;
      clearTimeout(refreshTimer);
      clearTimeout(heroTimer);
      media.revert();
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('orientationchange', refreshLayout);
      window.removeEventListener('pageshow', refreshLayout);
    };
  }, [track]);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = (entry.target as HTMLElement).dataset.menuImpression;
      const product = menuItems.find(item => item.id === id);
      if (!product || seenItems.current.has(`menu_item_impression:${id}`)) return;
      seenItems.current.add(`menu_item_impression:${id}`);
      track('menu_item_impression', { productId: product.id, productName: product.name, category: product.category, price: product.price, sourceSection: 'menu_preview', position: menuItems.filter(i => i.category === product.category).findIndex(i => i.id === product.id) + 1 });
      observer.unobserve(entry.target);
    }), { threshold: .3 });
    document.querySelectorAll<HTMLElement>('.home-preview-item').forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [category, track]);

  const completeHero = (source: string) => track('hero_interaction_complete', { source });

  return (
    <main className="home-page" ref={pageRef}>
      <section className="home-hero" ref={heroRef}>
        <div className="home-hero-grain" />
        <div className="home-hero-copy">
          <p className="home-kicker">VADODARA / SMASH BURGERS</p>
          <h1>PERFECTLY<br /><em>SMASHED.</em></h1>
          <p className="home-hero-sub">Deeply satisfying burgers, made for the kind of hunger that does not negotiate.</p>
          <div className="home-hero-actions">
            <Link className="btn btn-primary" to="/menu?source=hero_cta" onClick={() => completeHero('explore_menu')}>Explore the menu <ArrowUpRight size={17} /></Link>
            <button className="home-text-button" onClick={() => { completeHero('order'); onOrder(null, 'hero'); }}>Order on WhatsApp <ArrowUpRight size={16} /></button>
          </div>
        </div>
        <div className="home-hero-art">
          <div className="home-art-stamp">MONTY'S<br /><strong>SMASH</strong><br />CLUB</div>
          <picture>
            <source srcSet="/assets/hero/hero-double-smash.webp" type="image/webp" />
            <img src="/assets/hero/hero-double-smash.jpg" width="1200" height="896" fetchPriority="high" decoding="async" alt="Double smash burger with melted cheese and sauce" />
          </picture>
          <span className="home-image-note">Demo imagery</span>
        </div>
        <div className="home-scroll-cue"><ArrowDownRight size={18} /> SCROLL TO GET HUNGRY</div>
      </section>

      <HungryPortalSection />
      <SmashedSearedStackedSection />
      <GrillGoodStuffSection />

      <section className="home-section home-featured">
        <div className="home-section-heading home-reveal"><p className="home-kicker">01 / SIGNATURES</p><h2>THE ONES<br /><span>YOU COME BACK FOR.</span></h2><Link to="/menu" className="home-round-link">See full menu <ArrowUpRight size={18} /></Link></div>
        <div className="home-feature-grid">
          {featured.slice(0, 3).map((item, index) => (
            <article className={`home-product-card home-reveal home-product-${index + 1}`} data-menu-impression={item.id} key={item.id}>
              <Link to={`/menu/${item.slug}`} className="home-product-image"><ProductMedia item={item} controls={false} /><span className="home-card-index">0{index + 1}</span>{item.verificationStatus !== 'owner_supplied' && <span className="home-image-note">Demo imagery</span>}</Link>
              <div className="home-product-meta"><div><h3>{item.name}</h3><p>{item.description}</p>{!isAvailable(item.id) && <span className="menu-unavailable">Currently unavailable</span>}</div><strong>{price(item.price)}</strong></div>
              <button className="home-card-order" disabled={!isAvailable(item.id)} onClick={() => onOrder(item, 'featured_card')}>{isAvailable(item.id) ? 'Add to order' : 'Currently unavailable'} <Plus size={15} /></button>
            </article>
          ))}
        </div>
      </section>

      <section className="home-statement home-reveal">
        <div className="home-checker" />
        <p className="home-kicker">GOOD BURGERS / HAPPIER DAYS</p>
        <h2>BIG FLAVOUR.<br /><i>NO FUSS.</i></h2>
        <p className="home-statement-copy">The smash-burger style is built on a hot griddle, a quick press and crisp edges. Simple in idea, big on flavour.</p>
      </section>

      <section className="home-process">
        <div className="home-process-photo home-reveal"><img src="/assets/process/smash-griddle.jpg" alt="Illustrative demo photograph of a patty on a griddle" /><span className="home-image-note">Demo imagery</span></div>
        <div className="home-process-copy home-reveal"><p className="home-kicker">02 / THE CRAFT</p><h2>THE<br /><span>SMASH</span><br />MATTERS.</h2><p>High heat and a proper press give a smash burger its crisp edges. It is the technique behind the name.</p><Link to="/about" className="home-arrow-link">More about Monty's <ArrowUpRight size={17} /></Link></div>
      </section>

      <section className="home-section home-menu-preview">
        <div className="home-section-heading home-reveal"><p className="home-kicker">03 / PICK YOUR MOOD</p><h2>START WITH<br /><span>SOMETHING GOOD.</span></h2><Link to="/menu" className="home-round-link">All items <ArrowUpRight size={18} /></Link></div>
        <div className="home-tabs" role="tablist">{menuCategories.map((cat) => <button key={cat.id} className={category === cat.id ? 'is-active' : ''} onClick={() => { setCategory(cat.id); track('menu_category_view', { category: cat.slug }); }} role="tab" aria-selected={category === cat.id}>{cat.name}</button>)}</div>
        <div className="home-preview-list">
          {previewItems.map((item) => <article className="home-preview-item home-reveal" data-menu-impression={item.id} key={item.id}><Link to={`/menu/${item.slug}`} className="home-preview-thumb"><ProductMedia item={item} controls={false} alt="" /></Link><div><h3>{item.name}</h3><p>{item.description}</p>{!isAvailable(item.id) && <span className="menu-unavailable">Currently unavailable</span>}</div><strong>{price(item.price)}</strong><button disabled={!isAvailable(item.id)} onClick={() => onOrder(item, 'menu_preview')} aria-label={isAvailable(item.id) ? `Order ${item.name}` : `${item.name} currently unavailable`}><ArrowUpRight size={18} /></button></article>)}
        </div>
      </section>

      <section className="home-ai home-reveal">
        <div className="home-ai-mark"><Sparkles size={24} /></div>
        <div><p className="home-kicker">NOT SURE? ASK MONTY.</p><h2>LET'S FIND<br /><i>YOUR BURGER.</i></h2><p>Tell us what you are in the mood for. Monty knows the menu.</p></div>
        <button className="btn btn-light" onClick={() => onChat('home_ai_entry')}>Ask Monty <ChevronRight size={17} /></button>
      </section>

      <KeepItMessySection />

      <section className="home-section home-offers" id="home-offer">
        <div className="home-section-heading home-reveal"><p className="home-kicker">04 / FOR THE HUNGRY</p><h2>A LITTLE<br /><span>EXTRA.</span></h2></div>
        <article className="home-offer-card home-reveal"><img src="/assets/offers/offer-smash-combo.jpg" alt="Burger and fries on a table" /><div className="home-offer-overlay"><span className="home-demo-badge">{operations.offer.active ? 'DEMO OFFER ENABLED · SAMPLE ONLY' : 'DEMO / SAMPLE OFFER'}</span><h3>Offer details to be confirmed.</h3><p>This is a sample promotion for the demo experience. Please check with Monty's for current offers.</p><Link to="/offers" className="home-arrow-link">View offers <ArrowUpRight size={17} /></Link></div></article>
      </section>

      <section className="home-location" id="home-location">
        <div className="home-location-copy home-reveal"><p className="home-kicker">05 / FIND YOUR WAY</p><h2>MADE IN<br /><span>VADODARA.</span></h2><p>Find Monty's in Vadodara, Gujarat. Address and opening hours will be confirmed by the Monty's team.</p><div className="home-location-detail"><MapPin size={18} /><span><b>Location</b>Vadodara, Gujarat<br /><small>Address TBC / Opening hours TBC</small></span></div><div className="home-location-actions"><Link className="btn btn-light" to="/locations">Location details <ArrowUpRight size={17} /></Link><button className="home-text-button" onClick={() => onOrder(null, 'location')}>Order on WhatsApp <ArrowUpRight size={16} /></button></div></div>
        <div className="home-location-visual home-reveal"><img src="/assets/location/store-interior.jpg" alt="Concept image of a restaurant interior, not a verified Monty's location" /><div className="home-map-label"><MapPin size={16} /> CONCEPT IMAGE / LOCATION NOT VERIFIED</div><span className="home-image-note">Demo imagery · not a verified location</span></div>
      </section>

      <section className="home-final home-reveal"><div className="home-final-checker" /><p className="home-kicker">WHEN THE CRAVING CALLS</p><h2>MAKE IT<br /><i>MONTY'S.</i></h2><button className="btn btn-primary" onClick={() => onOrder(null, 'final_cta')}>Order on WhatsApp <MessageCircle size={17} /></button><p className="home-demo-note"><CircleHelp size={14} /> Demo imagery shown throughout. Some menu details, location and offers await confirmation.</p></section>

    </main>
  );
}