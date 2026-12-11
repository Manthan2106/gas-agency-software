import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, type Coupon, type LiveProduct, type Media, type ShowcaseSlide } from '../catalog-types';
import { categories, price } from '../data';
import { useCatalog } from '../catalog';
import '../styles/owner-live.css';

type Tab = 'products' | 'slides' | 'coupons';
type Content = { products: LiveProduct[]; slides: ShowcaseSlide[]; coupons: Coupon[] };
type ProductDraft = {
  id?: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: string;
  available: boolean;
  featured: boolean;
  bestSeller: boolean;
  dietary: string;
};
type SlideDraft = {
  id?: string;
  kind: ShowcaseSlide['kind'];
  title: string;
  description: string;
  link: string;
  active: boolean;
  sortOrder: string;
  startsAt: string;
  endsAt: string;
};
type CouponDraft = {
  id?: string;
  code: string;
  discountType: Coupon['discountType'];
  amount: string;
  minimumSpend: string;
  maxDiscount: string;
  startsAt: string;
  endsAt: string;
  maxUses: string;
  perCustomerLimit: string;
  active: boolean;
};

const blankProduct: ProductDraft = {
  name: '', slug: '', category: '', description: '', price: '', available: true,
  featured: false, bestSeller: false, dietary: '',
};
const blankSlide: SlideDraft = {
  kind: 'offer', title: '', description: '', link: '/menu', active: true, sortOrder: '0', startsAt: '', endsAt: '',
};
const blankCoupon: CouponDraft = {
  code: '', discountType: 'percent', amount: '', minimumSpend: '0', maxDiscount: '',
  startsAt: '', endsAt: '', maxUses: '', perCustomerLimit: '1', active: true,
};
const dateInput = (value: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = (value: string) => value ? new Date(value).toISOString() : null;
const errorMessage = (cause: unknown) => cause instanceof Error ? cause.message : 'Something went wrong. Please try again.';

function MediaPreview({ url, type }: { url?: string; type?: 'image' | 'video' }) {
  if (!url) return <div className="ol-media-placeholder">Upload a visual<br /><span>JPG · PNG · WEBP · GIF · MP4 · WEBM</span></div>;
  return <div className="ol-media-preview">{type === 'video'
    ? <video src={url} controls muted playsInline />
    : <img src={url} alt="Selected media preview" />}</div>;
}

function UploadField({ current, onUploaded, disabled }: { current?: Pick<Media, 'url' | 'type'>; onUploaded: (media: Media) => void; disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  async function handleChange(event: FormEvent<HTMLInputElement>) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    const input = event.currentTarget as HTMLInputElement;
    if (!file) return;
    setError('');
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
    if (!allowed.includes(file.type)) {
      setError('Choose a JPG, PNG, WEBP, GIF, MP4 or WEBM file.');
      input.value = '';
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Files must be 12 MiB or smaller.');
      input.value = '';
      return;
    }
    const form = new FormData();
    form.append('file', file);
    setUploading(true);
    try {
      const media = await api<Media>('/api/owner/media', { method: 'POST', body: form });
      onUploaded(media);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUploading(false);
      input.value = '';
    }
  }
  return <div className="ol-upload-wrap">
    <MediaPreview url={current?.url} type={current?.type} />
    <input ref={inputRef} className="ol-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={handleChange} disabled={disabled || uploading} aria-label="Upload image or video" />
    <button className="ol-button ol-button-quiet" type="button" onClick={() => inputRef.current?.click()} disabled={disabled || uploading}>{uploading ? 'Uploading…' : current ? 'Replace media' : 'Choose media'}</button>
    {error && <p className="ol-field-error" role="alert">{error}</p>}
  </div>;
}

export default function OwnerLive() {
  const catalog = useCatalog();
  const [tab, setTab] = useState<Tab>('products');
  const [content, setContent] = useState<Content>({ products: [], slides: [], coupons: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [productDraft, setProductDraft] = useState<ProductDraft | null>(null);
  const [productMedia, setProductMedia] = useState<Media | undefined>();
  const [slideDraft, setSlideDraft] = useState<SlideDraft | null>(null);
  const [slideMedia, setSlideMedia] = useState<Media | undefined>();
  const [couponDraft, setCouponDraft] = useState<CouponDraft | null>(null);
  const [productFilter, setProductFilter] = useState<'live' | 'archived' | 'all'>('live');

  const loadContent = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setContent(await api<Content>('/api/owner/content'));
    } catch (cause) {
      setLoadError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void loadContent(); }, [loadContent]);

  const finishMutation = async (message: string) => {
    setNotice(message);
    setActionError('');
    await Promise.all([loadContent(), catalog.refresh()]);
  };
  const products = useMemo(() => content.products.filter(product => productFilter === 'all' || Boolean(product.archived) === (productFilter === 'archived')), [content.products, productFilter]);
  const categoriesList = categories as Array<{ id: string; name?: string; label?: string }>;

  function editProduct(product?: LiveProduct) {
    setActionError('');
    setNotice('');
    setProductMedia(undefined);
    setProductDraft(product ? {
      id: product.id, name: product.name, slug: product.slug, category: product.category,
      description: product.description, price: String(product.price), available: Boolean(product.available),
      featured: Boolean(product.featured), bestSeller: Boolean(product.bestSeller), dietary: (product.dietary || []).join(', '),
    } : { ...blankProduct, category: categoriesList[0]?.id || '' });
  }
  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (!productDraft) return;
    setSaving(true); setActionError(''); setNotice('');
    try {
      const payload = {
        ...(productDraft.id ? { id: productDraft.id } : {}),
        name: productDraft.name.trim(), slug: productDraft.slug.trim(),
        category: productDraft.category, description: productDraft.description.trim(),
        price: Number(productDraft.price), ...(productMedia ? { mediaId: productMedia.id } : {}),
        available: productDraft.available, featured: productDraft.featured, bestSeller: productDraft.bestSeller,
        dietary: productDraft.dietary.split(',').map(value => value.trim()).filter(Boolean),
      };
      await api<LiveProduct>('/api/owner/products', { method: 'POST', body: JSON.stringify(payload) });
      setProductDraft(null); setProductMedia(undefined);
      await finishMutation('Menu item saved.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  async function toggleArchive(product: LiveProduct) {
    const next = !product.archived;
    if (next && !window.confirm(`Archive “${product.name}” from the live menu?`)) return;
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api(`/api/owner/products/${encodeURIComponent(product.id)}`, { method: 'PATCH', body: JSON.stringify({ archived: next }) });
      await finishMutation(next ? 'Menu item archived.' : 'Menu item restored.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  function editSlide(slide?: ShowcaseSlide) {
    setActionError(''); setNotice(''); setSlideMedia(undefined);
    setSlideDraft(slide ? {
      id: slide.id, kind: slide.kind, title: slide.title, description: slide.description, link: slide.link,
      active: slide.active, sortOrder: String(slide.sortOrder), startsAt: dateInput(slide.startsAt), endsAt: dateInput(slide.endsAt),
    } : { ...blankSlide, sortOrder: String(content.slides.length) });
  }
  async function saveSlide(event: FormEvent) {
    event.preventDefault();
    if (!slideDraft) return;
    if (!slideDraft.id && !slideMedia) { setActionError('A media file is required for a new showcase slide.'); return; }
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api<ShowcaseSlide>('/api/owner/slides', { method: 'POST', body: JSON.stringify({
        ...(slideDraft.id ? { id: slideDraft.id } : {}),
        kind: slideDraft.kind, title: slideDraft.title.trim(), description: slideDraft.description.trim(),
        ...(slideMedia ? { mediaId: slideMedia.id } : {}), link: slideDraft.link.trim(),
        active: slideDraft.active, sortOrder: Number(slideDraft.sortOrder),
        startsAt: toIso(slideDraft.startsAt), endsAt: toIso(slideDraft.endsAt),
      }) });
      setSlideDraft(null); setSlideMedia(undefined);
      await finishMutation('Showcase slide saved.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  async function toggleSlide(slide: ShowcaseSlide) {
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api(`/api/owner/slides/${encodeURIComponent(slide.id)}`, { method: 'PATCH', body: JSON.stringify({ active: !slide.active }) });
      await finishMutation(slide.active ? 'Showcase slide paused.' : 'Showcase slide activated.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  async function deleteSlide(slide: ShowcaseSlide) {
    if (!window.confirm(`Permanently remove “${slide.title}” from the showcase? This cannot be undone.`)) return;
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api(`/api/owner/slides/${encodeURIComponent(slide.id)}`, { method: 'DELETE' });
      await finishMutation('Showcase slide permanently removed.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  function editCoupon(coupon?: Coupon) {
    setActionError(''); setNotice('');
    setCouponDraft(coupon ? {
      id: coupon.id, code: coupon.code, discountType: coupon.discountType, amount: String(coupon.amount),
      minimumSpend: String(coupon.minimumSpend), maxDiscount: coupon.maxDiscount === null ? '' : String(coupon.maxDiscount),
      startsAt: dateInput(coupon.startsAt), endsAt: dateInput(coupon.endsAt),
      maxUses: String(coupon.maxUses), perCustomerLimit: String(coupon.perCustomerLimit), active: coupon.active,
    } : { ...blankCoupon, code: makeCouponCode() });
  }
  function makeCouponCode() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return `MONTY${Array.from(bytes, byte => chars[byte % chars.length]).join('')}`;
  }
  async function saveCoupon(event: FormEvent) {
    event.preventDefault();
    if (!couponDraft) return;
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api<Coupon>('/api/owner/coupons', { method: 'POST', body: JSON.stringify({
        ...(couponDraft.id ? { id: couponDraft.id } : {}),
        code: couponDraft.code.trim().toUpperCase(), discountType: couponDraft.discountType,
        amount: Number(couponDraft.amount), minimumSpend: Number(couponDraft.minimumSpend),
        maxDiscount: couponDraft.maxDiscount === '' ? null : Number(couponDraft.maxDiscount),
        startsAt: toIso(couponDraft.startsAt), endsAt: toIso(couponDraft.endsAt),
        maxUses: Number(couponDraft.maxUses), perCustomerLimit: Number(couponDraft.perCustomerLimit),
        active: couponDraft.active,
      }) });
      setCouponDraft(null);
      await finishMutation('Coupon saved.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  async function toggleCoupon(coupon: Coupon) {
    setSaving(true); setActionError(''); setNotice('');
    try {
      await api(`/api/owner/coupons/${encodeURIComponent(coupon.id)}`, { method: 'PATCH', body: JSON.stringify({ active: !coupon.active }) });
      await finishMutation(coupon.active ? 'Coupon paused.' : 'Coupon activated.');
    } catch (cause) { setActionError(errorMessage(cause)); }
    finally { setSaving(false); }
  }

  return <main className="owner-live">
    <header className="ol-header">
      <div className="ol-header-top"><span className="ol-kicker">MONTY’S BURGER / LIVE MENU MANAGER</span><span className="ol-secure"><i aria-hidden="true" /> Public editor</span></div>
      <div className="ol-title-row"><div><h1>Manage the <em>menu.</em></h1><p>Edit the live menu, showcase stories and customer promo codes.</p></div><div className="ol-title-actions"><Link className="ol-button ol-button-light" to="/owner-live-orders">Live order report</Link><Link className="ol-button ol-button-light" to="/">Visit website</Link><button className="ol-button ol-button-light" type="button" onClick={() => void loadContent()} disabled={loading}>↻ <span>Refresh</span></button></div></div>
      <nav className="ol-tabs" aria-label="Live content sections">
        {([['products', 'Menu', content.products.length], ['slides', 'Showcase', content.slides.length], ['coupons', 'Coupons', content.coupons.length]] as const).map(([key, label, count]) =>
          <button type="button" key={key} className={tab === key ? 'is-active' : ''} onClick={() => { setTab(key); setActionError(''); setNotice(''); setProductDraft(null); setSlideDraft(null); setCouponDraft(null); }} aria-current={tab === key ? 'page' : undefined}>
            <span>{label}</span><small>{count.toString().padStart(2, '0')}</small>
          </button>)}
      </nav>
    </header>
    <section className="ol-main">
      <aside className="ol-access-warning" role="note"><strong>Open manager access:</strong> anyone who reaches this page can change live menu items, showcase content and promo codes.</aside>
      <div className="ol-status-row"><div><span className="ol-live-mark" />CONTENT CONTROL <span className="ol-status-separator">/</span> {tab.toUpperCase()}</div><span>{content.products.filter(product => !product.archived).length} menu items live</span></div>
      {notice && <div className="ol-notice" role="status">{notice}</div>}
      {actionError && <div className="ol-error" role="alert"><strong>Couldn’t save that change.</strong><span>{actionError}</span></div>}
      {loadError && <div className="ol-error" role="alert"><strong>Live content did not load.</strong><span>{loadError}</span><button type="button" className="ol-text-button" onClick={() => void loadContent()}>Try again</button></div>}
      {loading && <div className="ol-loading" role="status"><i /><i /><i /><span>Loading live content…</span></div>}
      {!loading && !loadError && tab === 'products' && <section className="ol-section" aria-label="Menu products">
        <div className="ol-section-heading"><div><span className="ol-kicker">THE MENU, YOUR WAY</span><h2>Menu <em>items</em></h2><p>Keep the live menu sharp. Archive what’s gone; bring it back whenever you’re ready.</p></div><button type="button" className="ol-button ol-button-gold" onClick={() => editProduct()}>＋ <span>Add product</span></button></div>
        <div className="ol-filter-line"><div className="ol-filter-tabs" aria-label="Menu product filter">{(['live', 'archived', 'all'] as const).map(filter => <button type="button" key={filter} className={productFilter === filter ? 'is-active' : ''} onClick={() => setProductFilter(filter)}>{filter === 'live' ? 'Live menu' : filter === 'archived' ? 'Archived' : 'Everything'}</button>)}</div><span>{products.length} shown</span></div>
        {productDraft && <form className="ol-editor" onSubmit={saveProduct}>
          <div className="ol-editor-heading"><div><span className="ol-kicker">{productDraft.id ? 'EDIT THE MENU' : 'NEW MENU ITEM'}</span><h3>{productDraft.id ? productDraft.name : 'Add something delicious'}</h3></div><button type="button" className="ol-close" aria-label="Close editor" onClick={() => setProductDraft(null)}>×</button></div>
          <div className="ol-form-grid"><div className="ol-form-fields">
            <label className="ol-field">Product name<input required value={productDraft.name} onChange={event => setProductDraft({ ...productDraft, name: event.target.value })} /></label>
            <label className="ol-field">URL slug<input required value={productDraft.slug} onChange={event => setProductDraft({ ...productDraft, slug: event.target.value })} /></label>
            <label className="ol-field">Category<select required value={productDraft.category} onChange={event => setProductDraft({ ...productDraft, category: event.target.value })}><option value="" disabled>Select category</option>{categoriesList.map(category => <option key={category.id} value={category.id}>{category.name || category.label || category.id}</option>)}</select></label>
            <label className="ol-field">Price (₹)<input required type="number" min="0" step="1" value={productDraft.price} onChange={event => setProductDraft({ ...productDraft, price: event.target.value })} /></label>
            <label className="ol-field ol-field-wide">Description<textarea rows={3} value={productDraft.description} onChange={event => setProductDraft({ ...productDraft, description: event.target.value })} /></label>
            <label className="ol-field ol-field-wide">Dietary tags <small>Separate with commas</small><input value={productDraft.dietary} placeholder="veg, spicy" onChange={event => setProductDraft({ ...productDraft, dietary: event.target.value })} /></label>
            <div className="ol-checks ol-field-wide">{([['available', 'Available to order'], ['featured', 'Featured'], ['bestSeller', 'Best seller']] as const).map(([key, label]) => <label key={key}><input type="checkbox" checked={productDraft[key]} onChange={event => setProductDraft({ ...productDraft, [key]: event.target.checked })} />{label}</label>)}</div>
          </div><div className="ol-media-column"><UploadField current={productMedia || (productDraft.id ? (() => { const item = content.products.find(product => product.id === productDraft.id); return item?.mediaUrl ? { url: item.mediaUrl, type: item.mediaType || 'image' } : undefined; })() : undefined)} onUploaded={setProductMedia} disabled={saving} /><p>Leave media untouched to keep the current product image.</p></div></div>
          <div className="ol-form-actions"><button type="button" className="ol-button ol-button-quiet" onClick={() => setProductDraft(null)}>Cancel</button><button className="ol-button ol-button-gold" disabled={saving}>{saving ? 'Saving…' : 'Save menu item'}</button></div>
        </form>}
        {products.length === 0 ? <div className="ol-empty"><span className="ol-empty-stamp">01</span><h3>{productFilter === 'archived' ? 'Nothing on the shelf.' : 'A clean slate.'}</h3><p>{productFilter === 'archived' ? 'Archived items will land here.' : 'Add a menu item and give guests something to crave.'}</p>{productFilter !== 'archived' && <button className="ol-text-button" type="button" onClick={() => editProduct()}>Add the first item →</button>}</div>
          : <div className="ol-product-list">{products.map(product => <article className={`ol-product-row ${product.archived ? 'is-archived' : ''}`} key={product.id}>
            <div className="ol-product-photo">{product.mediaUrl ? product.mediaType === 'video' ? <video src={product.mediaUrl} muted controls playsInline /> : <img src={product.mediaUrl} alt="" /> : <span>NO<br />MEDIA</span>}</div>
            <div className="ol-product-copy"><div className="ol-product-overline"><span>{product.category}</span><span className={product.archived ? 'ol-pill is-muted' : 'ol-pill'}>{product.archived ? 'Archived' : product.available ? 'Live' : 'Unavailable'}</span></div><h3>{product.name}</h3><p>{product.description}</p><div className="ol-product-tags">{product.featured && <span>Featured</span>}{product.bestSeller && <span>Bestseller</span>}{(product.dietary || []).map(tag => <span key={tag}>{tag}</span>)}</div></div>
            <strong className="ol-product-price">{price(product.price)}</strong>
            <div className="ol-row-actions"><button type="button" onClick={() => editProduct(product)}>Edit</button><button type="button" className={product.archived ? 'ol-restore' : 'ol-danger'} onClick={() => void toggleArchive(product)} disabled={saving}>{product.archived ? 'Restore' : 'Archive'}</button></div>
          </article>)}</div>}
      </section>}
      {!loading && !loadError && tab === 'slides' && <section className="ol-section" aria-label="Showcase slides">
        <div className="ol-section-heading"><div><span className="ol-kicker">THE FIRST THING THEY SEE</span><h2>Showcase <em>stories</em></h2><p>Offers, store highlights and bestsellers. Schedule the moment; set the sequence.</p></div><button type="button" className="ol-button ol-button-gold" onClick={() => editSlide()}>＋ <span>New slide</span></button></div>
        {slideDraft && <form className="ol-editor" onSubmit={saveSlide}>
          <div className="ol-editor-heading"><div><span className="ol-kicker">{slideDraft.id ? 'EDIT SHOWCASE' : 'NEW SHOWCASE SLIDE'}</span><h3>{slideDraft.id ? slideDraft.title : 'Set the scene'}</h3></div><button type="button" className="ol-close" aria-label="Close editor" onClick={() => setSlideDraft(null)}>×</button></div>
          <div className="ol-form-grid"><div className="ol-form-fields">
            <label className="ol-field">Story type<select value={slideDraft.kind} onChange={event => setSlideDraft({ ...slideDraft, kind: event.target.value as SlideDraft['kind'] })}><option value="offer">Offer</option><option value="highlight">Store highlight</option><option value="bestseller">Bestseller</option></select></label>
            <label className="ol-field">Display order<input type="number" min="0" step="1" value={slideDraft.sortOrder} onChange={event => setSlideDraft({ ...slideDraft, sortOrder: event.target.value })} /></label>
            <label className="ol-field ol-field-wide">Headline<input required value={slideDraft.title} onChange={event => setSlideDraft({ ...slideDraft, title: event.target.value })} /></label>
            <label className="ol-field ol-field-wide">Description<textarea rows={3} value={slideDraft.description} onChange={event => setSlideDraft({ ...slideDraft, description: event.target.value })} /></label>
            <label className="ol-field ol-field-wide">Internal link <small>Optional — use a site-relative path, e.g. /menu</small><input value={slideDraft.link} placeholder="/menu" onChange={event => setSlideDraft({ ...slideDraft, link: event.target.value })} /></label>
            <label className="ol-field">Starts at<input type="datetime-local" value={slideDraft.startsAt} onChange={event => setSlideDraft({ ...slideDraft, startsAt: event.target.value })} /></label>
            <label className="ol-field">Ends at<input type="datetime-local" value={slideDraft.endsAt} onChange={event => setSlideDraft({ ...slideDraft, endsAt: event.target.value })} /></label>
            <div className="ol-checks ol-field-wide"><label><input type="checkbox" checked={slideDraft.active} onChange={event => setSlideDraft({ ...slideDraft, active: event.target.checked })} />Active</label></div>
          </div><div className="ol-media-column"><UploadField current={slideMedia || (slideDraft.id ? (() => { const slide = content.slides.find(item => item.id === slideDraft.id); return slide ? { url: slide.mediaUrl, type: slide.mediaType } : undefined; })() : undefined)} onUploaded={setSlideMedia} disabled={saving} /><p>{slideDraft.id ? 'Keep the existing media or upload a replacement.' : 'A visual is required before a new slide can be saved.'}</p></div></div>
          <div className="ol-form-actions"><button type="button" className="ol-button ol-button-quiet" onClick={() => setSlideDraft(null)}>Cancel</button><button className="ol-button ol-button-gold" disabled={saving}>{saving ? 'Saving…' : 'Save showcase'}</button></div>
        </form>}
        {content.slides.length === 0 && !slideDraft ? <div className="ol-empty"><span className="ol-empty-stamp">02</span><h3>No stories in rotation.</h3><p>Build a showcase with a real offer, store highlight or menu favourite.</p><button className="ol-text-button" type="button" onClick={() => editSlide()}>Create a slide →</button></div> :
          <div className="ol-slide-list">{[...content.slides].sort((a, b) => a.sortOrder - b.sortOrder).map(slide => <article className="ol-slide-row" key={slide.id}>
            <div className="ol-slide-thumb">{slide.mediaType === 'video' ? <video src={slide.mediaUrl} muted playsInline /> : <img src={slide.mediaUrl} alt="" />}</div>
            <div className="ol-slide-copy"><div className="ol-product-overline"><span>{slide.kind}</span><span className={slide.active ? 'ol-pill' : 'ol-pill is-muted'}>{slide.active ? 'Active' : 'Paused'}</span></div><h3>{slide.title}</h3><p>{slide.description || 'No description added.'}</p><small>Order {slide.sortOrder} · {slide.startsAt ? new Date(slide.startsAt).toLocaleString() : 'No start date'} → {slide.endsAt ? new Date(slide.endsAt).toLocaleString() : 'No end date'}</small></div>
            <div className="ol-row-actions"><button type="button" onClick={() => editSlide(slide)}>Edit</button><button type="button" onClick={() => void toggleSlide(slide)} disabled={saving}>{slide.active ? 'Pause' : 'Activate'}</button><button type="button" className="ol-danger" onClick={() => void deleteSlide(slide)} disabled={saving}>Remove</button></div>
          </article>)}</div>}
      </section>}
      {!loading && !loadError && tab === 'coupons' && <section className="ol-section" aria-label="Coupons">
        <aside className="ol-claim-note"><div><strong>One-time WhatsApp claims</strong><span>Checking and redeeming claim references stays restricted to an authorized owner account.</span></div><Link to="/owner-coupon-tools">Verify a claim →</Link></aside>
        <div className="ol-section-heading"><div><span className="ol-kicker">A LITTLE SOMETHING EXTRA</span><h2>Coupon <em>codes</em></h2><p>Create promo codes customers can apply directly in the cart. Set an expiry, discount and claim limits.</p></div><button type="button" className="ol-button ol-button-gold" onClick={() => editCoupon()}>＋ <span>New coupon</span></button></div>
        {couponDraft && <form className="ol-editor" onSubmit={saveCoupon}>
          <div className="ol-editor-heading"><div><span className="ol-kicker">{couponDraft.id ? 'EDIT COUPON' : 'NEW COUPON'}</span><h3>{couponDraft.id ? couponDraft.code : 'Give them a reason to return'}</h3></div><button type="button" className="ol-close" aria-label="Close editor" onClick={() => setCouponDraft(null)}>×</button></div>
          <div className="ol-form-fields ol-coupon-fields">
            <label className="ol-field">Coupon code<div className="ol-code-input"><input required value={couponDraft.code} onChange={event => setCouponDraft({ ...couponDraft, code: event.target.value.toUpperCase() })} /><button type="button" onClick={() => setCouponDraft({ ...couponDraft, code: makeCouponCode() })} aria-label="Generate a new coupon code">Generate</button></div></label>
            <label className="ol-field">Discount type<select value={couponDraft.discountType} onChange={event => setCouponDraft({ ...couponDraft, discountType: event.target.value as CouponDraft['discountType'] })}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></label>
            <label className="ol-field">Discount amount<input required type="number" min="0.01" step="0.01" value={couponDraft.amount} onChange={event => setCouponDraft({ ...couponDraft, amount: event.target.value })} /></label>
            <label className="ol-field">Minimum spend (₹)<input type="number" min="0" step="1" value={couponDraft.minimumSpend} onChange={event => setCouponDraft({ ...couponDraft, minimumSpend: event.target.value })} /></label>
            <label className="ol-field">Maximum discount (₹) <small>Optional cap</small><input type="number" min="0" step="1" value={couponDraft.maxDiscount} onChange={event => setCouponDraft({ ...couponDraft, maxDiscount: event.target.value })} /></label>
            <label className="ol-field">Total claim limit<input required type="number" min="1" step="1" value={couponDraft.maxUses} onChange={event => setCouponDraft({ ...couponDraft, maxUses: event.target.value })} /></label>
            <label className="ol-field">Per customer limit<input required type="number" min="1" step="1" value={couponDraft.perCustomerLimit} onChange={event => setCouponDraft({ ...couponDraft, perCustomerLimit: event.target.value })} /></label>
            <label className="ol-field">Starts at<input type="datetime-local" value={couponDraft.startsAt} onChange={event => setCouponDraft({ ...couponDraft, startsAt: event.target.value })} /></label>
            <label className="ol-field">Expires at<input required type="datetime-local" value={couponDraft.endsAt} onChange={event => setCouponDraft({ ...couponDraft, endsAt: event.target.value })} /></label>
            <div className="ol-checks ol-field-wide"><label><input type="checkbox" checked={couponDraft.active} onChange={event => setCouponDraft({ ...couponDraft, active: event.target.checked })} />Active</label></div>
          </div>
          <div className="ol-form-actions"><button type="button" className="ol-button ol-button-quiet" onClick={() => setCouponDraft(null)}>Cancel</button><button className="ol-button ol-button-gold" disabled={saving}>{saving ? 'Saving…' : 'Save coupon'}</button></div>
        </form>}
        {content.coupons.length === 0 && !couponDraft ? <div className="ol-empty"><span className="ol-empty-stamp">03</span><h3>No coupon codes yet.</h3><p>When there’s a real promotion to share, create it here.</p><button className="ol-text-button" type="button" onClick={() => editCoupon()}>Create a coupon →</button></div> :
          <div className="ol-coupon-list">{content.coupons.map(coupon => <article className={`ol-coupon-card ${coupon.active ? '' : 'is-paused'}`} key={coupon.id}>
            <div className="ol-coupon-ticket"><span>CODE</span><strong>{coupon.code}</strong><i /></div>
            <div className="ol-coupon-info"><div className="ol-product-overline"><span>{coupon.discountType === 'percent' ? `${coupon.amount}% OFF` : `${price(coupon.amount)} OFF`}</span><span className={coupon.active ? 'ol-pill' : 'ol-pill is-muted'}>{coupon.active ? 'Active' : 'Paused'}</span></div><h3>{coupon.discountType === 'percent' ? `${coupon.amount}% off` : `${price(coupon.amount)} off`}</h3><p>Min. spend {price(coupon.minimumSpend)}{coupon.maxDiscount !== null ? ` · Up to ${price(coupon.maxDiscount)} off` : ''}</p><small>{coupon.used} of {coupon.maxUses} claims · {coupon.perCustomerLimit} per customer · Expires {new Date(coupon.endsAt).toLocaleDateString()}</small></div>
            <div className="ol-row-actions"><button type="button" onClick={() => editCoupon(coupon)}>Edit</button><button type="button" onClick={() => void toggleCoupon(coupon)} disabled={saving}>{coupon.active ? 'Pause' : 'Activate'}</button></div>
          </article>)}</div>}
      </section>}
      <footer className="ol-footnote"><span>Monty’s Burger</span><span>Live content control · changes publish only after the server confirms</span></footer>
    </section>
  </main>;
}
