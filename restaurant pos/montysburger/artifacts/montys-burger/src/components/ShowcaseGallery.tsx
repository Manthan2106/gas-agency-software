import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { imageFor } from '../data';
import { useCatalog } from '../catalog';
import type { LiveProduct, ShowcaseSlide } from '../catalog-types';
import '../styles/showcase-gallery.css';

type Props = { variant?: 'home' | 'offers' };
type GalleryItem = {
  id: string;
  title: string;
  description: string;
  kind: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  link: string;
  fallback?: boolean;
};
const internalLink = (path: string) => path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\');

export default function ShowcaseGallery({ variant = 'home' }: Props) {
  const { slides, products } = useCatalog();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const reducedMotion = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { reducedMotion.current = query.matches; if (query.matches) setPlaying(false); };
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    const node = rootRef.current;
    if (!node || !('IntersectionObserver' in window)) { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.18 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [slides, products, variant]);
  const items = useMemo<GalleryItem[]>(() => {
    const chosen = variant === 'offers' ? slides.filter(slide => slide.kind === 'offer') : slides;
    const published = [...chosen].sort((a, b) => a.sortOrder - b.sortOrder).map((slide: ShowcaseSlide) => ({
      id: slide.id, title: slide.title, description: slide.description, kind: slide.kind,
      mediaUrl: slide.mediaUrl, mediaType: slide.mediaType, link: slide.link,
    }));
    if (variant === 'offers') return published;
    const bestsellers = products.filter((product: LiveProduct) => product.bestSeller && !product.archived);
    const menuFeatures = (bestsellers.length ? bestsellers : published.length ? [] : products.filter(product => product.featured && !product.archived)).filter(product => !published.some(slide => slide.link === `/menu/${product.slug}`)).map(product => ({
      id: `menu-${product.id}`, title: product.name, description: product.description,
      kind: product.bestSeller ? 'Menu bestseller' : 'From the menu', mediaUrl: product.mediaUrl || imageFor(product),
      mediaType: product.mediaType || 'image', link: `/menu/${product.slug}`, fallback: true,
    }));
    return [...published, ...menuFeatures];
  }, [products, slides, variant]);
  const changeIndex = useCallback((next: number) => {
    if (!items.length) return;
    const normalized = (next + items.length) % items.length;
    setIndex(normalized);
    const node = scrollerRef.current?.children.item(normalized) as HTMLElement | null;
    if (node) scrollerRef.current?.scrollTo({ left: node.offsetLeft, behavior: reducedMotion.current ? 'auto' : 'smooth' });
  }, [items.length]);
  useEffect(() => { if (index >= items.length && items.length) changeIndex(0); }, [index, items.length, changeIndex]);

  useEffect(() => {
    if (!playing || !inView || hovered || focused || items.length < 2 || reducedMotion.current) return;
    const timer = window.setInterval(() => changeIndex(index + 1), 5600);
    return () => window.clearInterval(timer);
  }, [playing, inView, hovered, focused, items.length, index, changeIndex]);
  const onScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const children = Array.from(scroller.children) as HTMLElement[];
    if (!children.length) return;
    const left = scroller.scrollLeft;
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    children.forEach((child, childIndex) => {
      const nextDistance = Math.abs(child.offsetLeft - left);
      if (nextDistance < distance) { nearest = childIndex; distance = nextDistance; }
    });
    setIndex(nearest);
  }, []);
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); changeIndex(index + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); changeIndex(index - 1); }
  };
  if (!items.length) return null;

  return <section className={`showcase-gallery showcase-${variant}`} ref={rootRef} aria-label={variant === 'offers' ? 'Current offers' : 'Monty’s featured menu and stories'} onKeyDown={onKeyDown}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
    <div className="sg-topline"><span className="sg-brand-stamp">M</span><span className="sg-eyebrow">{variant === 'offers' ? 'GOOD THINGS, FOR A LITTLE LESS' : 'FROM THE MONTY’S COUNTER'}</span><span className="sg-count">{String(index + 1).padStart(2, '0')} <i>/</i> {String(items.length).padStart(2, '0')}</span></div>
    <div className="sg-stage">
      <div className="sg-scroller" ref={scrollerRef} onScroll={onScroll} tabIndex={0} aria-label="Swipe or use arrow keys to browse">
        {items.map((item, itemIndex) => <article className={`sg-slide ${item.fallback ? 'is-menu-feature' : ''}`} key={item.id} aria-roledescription="slide" aria-label={`${itemIndex + 1} of ${items.length}: ${item.title}`}>
          <div className="sg-visual">{item.mediaType === 'video'
            ? <video src={item.mediaUrl} controls muted playsInline preload="metadata" aria-label={item.title} />
            : <img src={item.mediaUrl} alt="" loading={itemIndex === 0 ? 'eager' : 'lazy'} />}</div>
          <div className="sg-copy"><span className="sg-kind">{item.kind}</span><h2>{item.title}</h2><p>{item.description}</p>{item.fallback && <span className="sg-truth-label">{item.kind === 'Menu bestseller' ? 'MENU BESTSELLER' : 'MENU SELECTION'} · NOT AN OFFER</span>}
            {internalLink(item.link) && <a className="sg-cta" href={item.link}><span>{item.fallback ? 'Meet your new favourite' : 'Take a closer look'}</span><b aria-hidden="true">↗</b></a>}
          </div>
          <span className="sg-slide-number" aria-hidden="true">{String(itemIndex + 1).padStart(2, '0')}</span>
        </article>)}
      </div>
      <div className="sg-controls" aria-label="Showcase controls">
        <button type="button" className="sg-arrow" onClick={() => changeIndex(index - 1)} aria-label="Previous slide">←</button>
        <div className="sg-dots" role="group" aria-label="Choose a slide">{items.map((item, dotIndex) => <button type="button" key={item.id} aria-label={`Show slide ${dotIndex + 1}: ${item.title}`} aria-current={index === dotIndex ? 'true' : undefined} className={index === dotIndex ? 'is-active' : ''} onClick={() => changeIndex(dotIndex)} />)}</div>
        <button type="button" className="sg-arrow" onClick={() => changeIndex(index + 1)} aria-label="Next slide">→</button>
        {items.length > 1 && <button type="button" className="sg-play" onClick={() => setPlaying(!playing)} aria-pressed={playing} aria-label={playing ? 'Pause automatic slides' : 'Play automatic slides'}>{playing ? 'Ⅱ' : '▶'}</button>}
      </div>
    </div>
  </section>;
}
