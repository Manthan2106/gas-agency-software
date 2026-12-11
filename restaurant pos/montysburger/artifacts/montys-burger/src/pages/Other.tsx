import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Instagram, MapPin, MessageCircle, Clock3 } from 'lucide-react';
import { instagram } from '../data';
import { useOperations } from '../operations';
import { useCatalog } from '../catalog';
import ShowcaseGallery from '../components/ShowcaseGallery';

type Props = {
  onOrder: (item: null, source: string) => void;
  track: (event: string, properties?: Record<string, unknown>) => void;
};

function Intro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <section className="page-intro"><div className="container"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div></section>;
}

export function About({ onOrder }: Props) {
  return <main className="secondary-page">
    <Intro eyebrow="A LITTLE ABOUT US" title="SIMPLE. BOLD. DELICIOUS." description="Monty's is all about smash burgers in Vadodara. Good burgers, happier days." />
    <section className="split-section container">
      <div className="split-photo"><img src="/assets/hero/hero-burger-hand.jpg" alt="Demo image of a burger held in hand" loading="lazy" /><span>DEMO IMAGERY</span></div>
      <div className="split-copy"><span className="eyebrow">THE MONTY'S WAY</span><h2>SMASHED<br /><em>WITH LOVE.</em></h2><p>Perfectly Smashed. Deeply Satisfying.</p><p>Chicken and paneer smash burgers, in-house dips, and crinkle fries. That's the menu we can share with confidence.</p><Link className="btn btn-maroon" to="/menu">Meet the menu <ArrowRight size={19} /></Link></div>
    </section>
    <section className="wide-photo"><img src="/assets/process/smash-griddle.jpg" alt="Demo image of a burger cooking on a griddle" loading="lazy" /><div><span className="eyebrow">GOOD FOOD. GOOD MOOD.</span><h2>THE SMASH IS THE STORY.</h2><button className="btn btn-gold" onClick={() => onOrder(null, 'about')}>Ask about ordering <ArrowUpRight size={19} /></button></div><small>DEMO IMAGERY</small></section>
  </main>;
}

export function Offers({ track }: Props) {
  const { slides, error } = useCatalog();
  const { state: operations } = useOperations();
  useEffect(() => { track('offer_view', { offerId: 'DEMO_OFFER_001', offerTitle: 'Sample offer — demo only' }); }, [track]);
  return <main className="secondary-page">
    <Intro eyebrow="WHAT'S COOKING" title={slides.some(s => s.kind === 'offer') ? 'THE LATEST OFFERS.' : 'GOOD THINGS AHEAD.'} description={slides.some(s => s.kind === 'offer') ? 'Current promotions published by the Monty’s owner. Check each offer’s details and expiry.' : "Current promotions have not been confirmed by Monty's yet."} />
    {error && <p className="container order-demo-note" role="status">Live offers could not be refreshed. Check with the team for current availability.</p>}
    <ShowcaseGallery variant="offers" />
    {!slides.some(s => s.kind === 'offer') && <>
    <section className="container offer-page-grid">
      <div className="offer-page-image"><img src="/assets/offers/offer-smash-combo.jpg" alt="Demo image showing a burger and fries" /><span>DEMO IMAGERY</span></div>
      <div className="offer-page-content"><span className="demo-stamp">{operations.offer.active ? 'DEMO SWITCH ENABLED — SAMPLE ONLY' : 'DEMO — SAMPLE OFFER'}</span><h2>MORE GOOD<br />STUFF, SOON.</h2><p>This is an illustrative offer space, not an active Monty's promotion. Check with the team for current deals and availability.</p><Link to="/menu" className="btn btn-maroon" onClick={() => track('offer_click', { offerId: 'DEMO_OFFER_001', ctaType: 'learn_more' })}>Explore the menu <ArrowRight size={19} /></Link></div>
    </section>
    </>}
  </main>;
}

export function Locations({ onOrder, track }: Props) {
  useEffect(() => { track('location_view', { locationId: 'LOC_001', city: 'Vadodara' }); }, [track]);
  return <main className="secondary-page">
    <Intro eyebrow="COME FIND US" title="VADODARA, WE'RE HERE." description="Dine In. Takeaway. Delivery. For exact directions and the latest details, message the team." />
    <section className="container location-page-grid">
      <div className="location-feature"><span className="location-number">01 / VADODARA</span><MapPin size={40} strokeWidth={1.5} /><h2>MONTY'S<br />BURGER</h2><p>Vadodara, Gujarat, India</p><div className="location-lines"><span><MapPin size={18} /> [Location TBC]</span><span><Clock3 size={18} /> [Opening hours TBC]</span></div><button className="btn btn-gold" onClick={() => onOrder(null, 'locations')}>Ask for directions on WhatsApp <ArrowUpRight size={19} /></button><small>Exact address and map link are pending confirmation.</small></div>
      <div className="location-photo"><img src="/assets/location/store-interior.jpg" alt="Illustrative demo restaurant interior, not Monty's verified location" loading="lazy" /><span>DEMO IMAGERY · NOT A VERIFIED MONTY'S LOCATION</span></div>
    </section>
  </main>;
}

const gallery = [
  { file: 'gallery/cheese-pull.jpg', alt: 'Demo close-up of melted cheese on a burger' },
  { file: 'gallery/burger-hand.jpg', alt: 'Demo photograph of a burger held in hand' },
  { file: 'gallery/smash-action.jpg', alt: 'Demo photograph of a smash burger on the griddle' },
  { file: 'gallery/fries-dip.jpg', alt: 'Demo photograph of fries with dip' },
  { file: 'gallery/sauce-drip.jpg', alt: 'Demo close-up of sauce on a burger' },
  { file: 'hero/hero-burger-hand.jpg', alt: 'Demo lifestyle burger photograph' },
];

export function Gallery() {
  return <main className="secondary-page">
    <Intro eyebrow="THE GOOD STUFF, UP CLOSE" title="FEAST YOUR EYES." description="A little preview of the Monty's feeling. These illustrative images are for the demo and are not customer photos or verified Monty's products." />
    <section className="container gallery-page-grid">{gallery.map((photo, i) => <figure key={photo.file}><img src={`/assets/${photo.file}`} alt={photo.alt} loading="lazy" /><figcaption>DEMO IMAGERY <span>0{i + 1}</span></figcaption></figure>)}</section>
    <div className="container gallery-social"><p>More from Monty's</p><a className="btn btn-maroon" href={instagram} target="_blank" rel="noopener noreferrer">Visit Instagram <Instagram size={18} /></a></div>
  </main>;
}

export function Contact({ onOrder }: Props) {
  return <main className="secondary-page">
    <Intro eyebrow="SAY HELLO" title="LET'S TALK BURGERS." description="Questions about the menu, an order, or finding us? The Monty's team is just a message away." />
    <section className="contact-grid container">
      <div className="contact-main"><MessageCircle size={39} /><h2>GOOD CONVERSATIONS<br />START HERE.</h2><p>Chat directly with the team for orders, allergen information, availability, delivery details, or directions.</p><button className="btn btn-gold" onClick={() => onOrder(null, 'contact')}>Message on WhatsApp <ArrowUpRight size={20} /></button><span>+91 63520 13759</span></div>
      <div className="contact-side"><span className="eyebrow">STAY IN THE LOOP</span><h3>@montysindia</h3><p>Follow Monty's on Instagram.</p><a href={instagram} target="_blank" rel="noopener noreferrer" className="text-arrow">Open Instagram <ArrowUpRight size={18} /></a><hr /><span className="eyebrow">VISIT</span><h3>Vadodara, Gujarat</h3><p>Exact address and opening hours are pending confirmation.</p><Link to="/locations" className="text-arrow">Location details <ArrowRight size={18} /></Link></div>
    </section>
  </main>;
}