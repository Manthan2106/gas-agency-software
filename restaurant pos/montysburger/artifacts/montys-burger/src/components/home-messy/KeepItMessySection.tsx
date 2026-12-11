import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { CircularGallery } from './CircularGallery';
import type { CircularGalleryItem } from './galleryItems';
import './KeepItMessySection.css';

const messyGallery: CircularGalleryItem[] = [
  { id: 'messy-smash-action', src: '/assets/gallery/messy/smash-action.webp', alt: 'A smashed burger patty crackling on the hot griddle', label: 'HOT OFF THE GRILL.' },
  { id: 'messy-cheese-pull', src: '/assets/gallery/cheese-pull.webp', alt: 'Melted cheese stretching from a freshly built burger', label: 'CHEESE, PLEASE.' },
  { id: 'messy-fries-dip', src: '/assets/gallery/fries-dip.webp', alt: 'Crinkle fries being dipped into a rich sauce', label: 'CRINKLE CUT.', objectPosition: 'center 58%' },
  { id: 'messy-burger-hand', src: '/assets/gallery/messy/burger-hand.webp', alt: 'Hands holding a loaded burger ready to eat', label: 'NO NAPKINS.' },
  { id: 'messy-sauce-drip', src: '/assets/gallery/messy/sauce-drip.webp', alt: 'Glossy burger sauce dripping over crisp edges', label: 'SAUCE EVERYWHERE.' },
  { id: 'messy-double-smash', src: '/assets/menu/double-smash-burger.webp', alt: 'Double smash burger stacked with melted cheese', label: 'DOUBLE SMASH.' },
  { id: 'messy-chicken-smash', src: '/assets/menu/chicken-smash-burger.webp', alt: 'Crispy chicken smash burger with fresh toppings', label: 'CHICKEN SMASH.' },
  { id: 'messy-paneer', src: '/assets/menu/paneer-burger.webp', alt: 'Paneer burger with a toasted bun and bright toppings', label: 'PANEER BURGER.' },
  { id: 'messy-fries-detail', src: '/assets/gallery/messy/fries-dip-detail.webp', alt: 'A close-up of crinkle fries beside a cup of dipping sauce', label: 'FRIES & DIP.' },
  { id: 'messy-cheesy-dip', src: '/assets/gallery/messy/cheesy-dip.webp', alt: 'Warm cheesy dip catching the light in a small cup', label: 'CHEESY DIP.' },
  { id: 'messy-bang-bang', src: '/assets/gallery/messy/bang-bang-dip.webp', alt: 'Bang bang dip ready for fries and crispy bites', label: 'BANG BANG DIP.' },
  { id: 'messy-griddle-detail', src: '/assets/gallery/messy/griddle-detail.webp', alt: 'Close-up of burger patties searing beneath a spatula', label: 'ON THE GRIDDLE.' },
  { id: 'messy-burger-cheese', src: '/assets/gallery/messy/burger-cheese-detail.webp', alt: 'Melted cheese and sauce spilling over a pair of crispy patties', label: 'CRISPY EDGES.' },
  { id: 'messy-interior', src: '/assets/gallery/messy/store-interior.webp', alt: 'Concept image of a warmly lit restaurant interior, not a verified Monty’s location' },
];

export function KeepItMessySection() {
  return (
    <section className="keep-messy" aria-labelledby="keep-messy-title">
      <div className="keep-messy__intro">
        <p className="keep-messy__eyebrow">THE MESSY SIDE / DEMO IMAGERY</p>
        <h2 id="keep-messy-title"><span>KEEP IT</span><em>MESSY.</em></h2>
        <p className="keep-messy__microcopy">The good stuff was never meant to stay clean.</p>
        <span className="keep-messy__scribble" aria-hidden="true">eat first.</span>
      </div>
      <CircularGallery items={messyGallery} ariaLabel="Interactive collection of Monty’s food and atmosphere photographs" />
      <div className="keep-messy__closing">
        <p>STILL HUNGRY?</p>
        <Link className="keep-messy__cta" to="/menu">EXPLORE THE MENU <ArrowUpRight size={17} /></Link>
        <small>ILLUSTRATIVE DEMO IMAGERY</small>
      </div>
    </section>
  );
}

export default KeepItMessySection;