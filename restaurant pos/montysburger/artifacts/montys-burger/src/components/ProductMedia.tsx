import { imageFor, type MenuItem } from '../data';
export default function ProductMedia({ item, className, alt = item.name, controls = true }: { item: MenuItem; className?: string; alt?: string; controls?: boolean }) {
  return item.mediaType === 'video'
    ? <video className={className} src={imageFor(item)} muted controls={controls} playsInline preload="metadata" aria-label={alt} />
    : <img className={className} src={imageFor(item)} alt={alt} loading="lazy" />;
}
