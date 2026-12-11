import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { categories, dietaryLabel, price, type MenuItem } from '../data';
import { useCatalog } from '../catalog';
import ProductMedia from '../components/ProductMedia';
import { useOperations } from '../operations';
import { useCart } from '../cart';

type Props = {
  onOrder: (item: MenuItem, source: string) => void;
  onChat: (source: string) => void;
  track: (event: string, properties?: Record<string, unknown>) => void;
};

function productProperties(item: MenuItem, sourceSection: string) {
  return { productId: item.id, productName: item.name, category: categories.find(c => c.id === item.category)?.slug, price: item.price, sourceSection };
}

export function ProductCard({ item, onOrder, track, position = 1, sourceSection = 'menu_grid' }: Props & { item: MenuItem; position?: number; sourceSection?: string }) {
  const ref = useRef<HTMLElement>(null);
  const { isAvailable } = useOperations();
  const { addItem } = useCart();
  const location = useLocation();
  const demoQuery = new URLSearchParams(location.search).get('demo') === '1' ? '?demo=1' : '';
  const available = isAvailable(item.id);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        track('menu_item_impression', { ...productProperties(item, sourceSection), position });
        observer.disconnect();
      }
    }, { threshold: .35 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [item, track, position, sourceSection]);
  return (
    <article className="product-card" ref={ref}>
      <Link to={`/menu/${item.slug}${demoQuery}`} className="product-image" aria-label={`View ${item.name}`}>
        <ProductMedia item={item} controls={false} />
        <span className="product-image-arrow"><ArrowRight size={21} /></span>
      </Link>
      <div className="product-info">
        <div className="product-meta"><span>{categories.find(c => c.id === item.category)?.name}</span>{dietaryLabel(item) && <span className={`diet-pill ${dietaryLabel(item) === 'VEG' ? 'veg' : 'nonveg'}`}>{dietaryLabel(item)}</span>}</div>
        <Link to={`/menu/${item.slug}${demoQuery}`} className="product-title-link"><h3>{item.name}</h3></Link>
        <p>{item.description}</p>
        {!available && <span className="menu-unavailable" role="status">Currently unavailable</span>}
        <div className="product-bottom"><strong>{price(item.price)}</strong><div className="product-order-options">
          <button className="menu-add-to-cart" type="button" disabled={!available} onClick={() => addItem(item.id)}>{available ? 'Add to cart' : 'Unavailable'} <ShoppingBag size={14} /></button>
          <button className="text-arrow" disabled={!available} onClick={() => onOrder(item, 'product_card')}>{available ? 'WhatsApp' : 'Unavailable'} <ArrowUpRight size={15} /></button>
        </div></div>
      </div>
    </article>
  );
}

export default function Menu({ onOrder, onChat, track }: Props) {
  const { products: menuItems, error: catalogError, loaded } = useCatalog();
  const [category, setCategory] = useState('all');
  const [dietary, setDietary] = useState('all');
  const [search, setSearch] = useState('');
  const location = useLocation();
  useEffect(() => {
    const source = new URLSearchParams(location.search).get('source') === 'hero_cta' ? 'hero_cta' : 'nav';
    track('menu_view', { source });
  }, [track, location.search]);
  const results = useMemo(() => menuItems.filter(item => {
    const categoryMatch = category === 'all' || item.category === categories.find(c => c.slug === category)?.id;
    const dietaryMatch = dietary === 'all' || (dietary === 'veg'
      ? (item.dietary.includes('veg') && item.id !== 'MENU_ITEM_005')
      : item.dietary.includes('non-veg'));
    const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const haystack = `${item.name} ${item.description} ${item.tags.join(' ')} ${categories.find(c => c.id === item.category)?.name}`.toLowerCase();
    return categoryMatch && dietaryMatch && terms.every(term => haystack.includes(term));
  }), [category, dietary, search, menuItems]);
  function chooseCategory(value: string) { setCategory(value); if (value !== 'all') track('menu_category_view', { category: value }); }
  function chooseDietary(value: string) {
    setDietary(value);
    const count = menuItems.filter(i => (category === 'all' || i.category === categories.find(c => c.slug === category)?.id) &&
      (value === 'all' || (value === 'veg' ? i.dietary.includes('veg') && i.id !== 'MENU_ITEM_005' : i.dietary.includes('non-veg')))).length;
    track('menu_filter', { filterType: 'dietary', filterValue: value, resultCount: count });
  }
  const searchTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(searchTimer.current), []);
  return (
    <main className="menu-page">
      <section className="page-intro menu-intro">
        <div className="container">
          <span className="eyebrow">THE GOOD STUFF · MONTY'S MENU</span>
          <h1>FIND YOUR <span>FAVOURITE.</span></h1>
          <p>Smash burgers, little extras, and fries that hit different. Every item straight from Monty's menu.</p>
        </div>
      </section>
      <section className="menu-content container">
        {catalogError && <p className="order-demo-note" role="status">{loaded ? 'Showing the last loaded menu.' : 'Showing the original menu.'} Live updates are temporarily unavailable.</p>}
        <div className="menu-toolbar">
          <div className="menu-tabs" role="group" aria-label="Menu category">
            {[{ slug: 'all', name: 'All' }, ...categories].map(cat =>
              <button key={cat.slug} className={category === cat.slug ? 'active' : ''} aria-pressed={category === cat.slug} onClick={() => chooseCategory(cat.slug)}>{cat.name}</button>)}
          </div>
          <div className="menu-search"><Search size={19} /><label className="sr-only" htmlFor="menu-search">Search the menu</label>
            <input id="menu-search" placeholder="Search the menu..." value={search} onChange={e => {
              const value = e.target.value;
              setSearch(value);
              clearTimeout(searchTimer.current);
              searchTimer.current = window.setTimeout(() => {
                const terms = value.toLowerCase().trim().split(/\s+/).filter(Boolean);
                track('menu_search', { query: '[not stored for privacy]', resultCount: menuItems.filter(i => terms.every(t => `${i.name} ${i.description} ${i.tags.join(' ')}`.toLowerCase().includes(t))).length });
              }, 450);
            }} />
          </div>
        </div>
        <div className="menu-filter-row">
          <div className="filter-label"><SlidersHorizontal size={16} /> Dietary preference</div>
          <div className="filter-options">{[['all', 'All items'], ['veg', 'Vegetarian'], ['non-veg', 'Non-veg']].map(([value, label]) =>
            <button key={value} aria-pressed={dietary === value} className={dietary === value ? 'active' : ''} onClick={() => chooseDietary(value)}>{label}</button>)}</div>
          <span className="menu-count">{results.length} {results.length === 1 ? 'item' : 'items'}</span>
        </div>
        {results.length ? <div className="product-grid">{results.map((item, i) => <ProductCard key={item.id} item={item} position={i + 1} onOrder={onOrder} onChat={onChat} track={track} />)}</div>
          : <div className="menu-empty"><h2>No menu matches.</h2><p>Try another search or filter, or ask Monty to help you choose.</p><button className="btn btn-maroon" onClick={() => { setSearch(''); setCategory('all'); setDietary('all'); }}>Clear filters</button></div>}
        <div className="menu-note">Allergen information is not available. Contact us on WhatsApp for allergen queries. Dietary details for dips need confirmation from the team.</div>
      </section>
      <section className="menu-end"><div className="container"><div><span className="eyebrow">NOT SURE WHAT TO GET?</span><h2>ASK MONTY.</h2><p>Tell us what you like. Get a recommendation from the verified menu.</p></div><button className="btn btn-cream" onClick={() => onChat('menu_page')}>Find my burger <ArrowRight size={18} /></button></div></section>
    </main>
  );
}

export function ProductDetail({ onOrder, onChat, track }: Props) {
  const { products: menuItems, loaded, error } = useCatalog();
  const { isAvailable } = useOperations();
  const { addItem } = useCart();
  const location = useLocation();
  const demoQuery = new URLSearchParams(location.search).get('demo') === '1' ? '?demo=1' : '';
  const { slug } = useParams();
  const item = menuItems.find(i => i.slug === slug);
  useEffect(() => { if (item) track('menu_item_view', productProperties(item, 'product_detail')); }, [item, track]);
  if (!item && !loaded && !error) return <main className="not-found container" role="status">Loading the live menu…</main>;
  if (!item) return <main className="not-found container"><h1>Not on the menu.</h1><p>That item could not be found.</p><Link className="btn btn-maroon" to="/menu">Back to menu</Link></main>;
  const related = menuItems.filter(i => i.id !== item.id && i.category === item.category).slice(0, 3);
  return (
    <main className="detail-page">
      <div className="container"><Link className="back-link" to={`/menu${demoQuery}`}><ArrowLeft size={17} /> Back to the menu</Link></div>
      <section className="detail-main container">
        <div className="detail-image"><ProductMedia item={item} />{item.verificationStatus !== 'owner_supplied' && <span>DEMO IMAGERY</span>}</div>
        <div className="detail-copy">
          <span className="eyebrow">{categories.find(c => c.id === item.category)?.name} · MONTY'S MENU</span>
          <h1>{item.name}</h1>
          {dietaryLabel(item) && <span className={`diet-pill ${dietaryLabel(item) === 'VEG' ? 'veg' : 'nonveg'}`}>{dietaryLabel(item)}</span>}
          <p className="detail-description">{item.description}</p>
          {item.ingredients.length > 0 && <div className="detail-facts"><strong>From the menu</strong><p>{item.ingredients.join(' · ')}</p></div>}
          <div className="detail-facts"><strong>Allergens</strong><p>Allergen information is not available. Contact us on WhatsApp for allergen queries.</p></div>
          {item.id === 'MENU_ITEM_002' && <small>Price shown is from the supplied menu; please confirm the latest price with the team.</small>}
          {(item.id === 'MENU_ITEM_004' || item.id === 'MENU_ITEM_005') && <small>Dietary classification and ingredient details for this dip need confirmation from the team.</small>}
           {!isAvailable(item.id) && <p className="menu-unavailable" role="status">Currently unavailable · ordering for this item is paused in this demo.</p>}
            <div className="detail-actions"><strong>{price(item.price)}</strong><div className="detail-order-options">
              <button className="btn btn-maroon" disabled={!isAvailable(item.id)} onClick={() => addItem(item.id)}>{isAvailable(item.id) ? 'Add to cart' : 'Currently unavailable'} <ShoppingBag size={17} /></button>
              <button className="btn btn-gold" disabled={!isAvailable(item.id)} onClick={() => onOrder(item, 'product_detail')}>{isAvailable(item.id) ? 'Order on WhatsApp' : 'Currently unavailable'} <ArrowUpRight size={17} /></button>
            </div></div>
          <button className="detail-ask" onClick={() => onChat('product_page')}>Not sure? Ask Monty <ArrowRight size={16} /></button>
        </div>
      </section>
      {related.length > 0 && <section className="related container"><div className="section-top"><div><span className="eyebrow">KEEP EXPLORING</span><h2>GOOD COMPANY.</h2></div><Link to="/menu" className="text-arrow">Full menu <ArrowRight size={18} /></Link></div><div className="product-grid">{related.map((relatedItem, i) => <ProductCard key={relatedItem.id} item={relatedItem} position={i + 1} onOrder={onOrder} onChat={onChat} track={track} />)}</div></section>}
    </main>
  );
}