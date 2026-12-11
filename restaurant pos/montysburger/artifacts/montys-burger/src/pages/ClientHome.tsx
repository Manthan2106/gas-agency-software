import { Link } from 'react-router-dom';
import { ArrowRight, Coffee, MapPin } from 'lucide-react';
import { useCatalog } from '../catalog';
import { useCapabilities } from '../platform/capabilities';
import '../styles/client-home.css';

export default function ClientHome() {
  const { restaurant } = useCapabilities();
  const { products } = useCatalog();
  const featured = products.filter(item => item.available).slice(0, 3);
  const isJuniperProof = restaurant.id === 'juniper-cafe';
  const money = new Intl.NumberFormat(restaurant.locale, { style: 'currency', currency: restaurant.currency, maximumFractionDigits: 0 });

  return <main className="client-home">
    <section className="client-home-hero">
      <span className="eyebrow">{isJuniperProof ? 'SAMPLE CLIENT · REUSABLE STOREFRONT' : 'RESTAURANT STARTER · SETUP REQUIRED'}</span>
      <div className="client-home-mark"><Coffee size={24} /></div>
      <h1>{restaurant.name}</h1>
      <p>{restaurant.branding.tagline}</p>
      <Link className="btn btn-maroon" to="/menu">{isJuniperProof ? 'Explore the sample menu' : 'Open the menu'} <ArrowRight size={17} /></Link>
      <small>{isJuniperProof ? 'Architecture proof only. Replace sample content and confirm business details before publishing.' : 'Add verified restaurant details and menu content before publishing.'}</small>
    </section>
    <section className="client-home-menu" aria-labelledby="client-home-menu-title">
      <div><span className="eyebrow">{isJuniperProof ? 'A SECOND RESTAURANT PROFILE' : 'YOUR CLIENT CATALOG'}</span><h2 id="client-home-menu-title">{isJuniperProof ? 'A menu from a different client' : 'Set up your menu'}</h2><p>{isJuniperProof ? 'This page reads the selected restaurant profile, theme, and catalog seed instead of Monty’s content.' : 'Add client-specific products to the starter catalog. No Monty’s menu data is included in this template.'}</p></div>
      {featured.length ? <div className="client-home-products">{featured.map(item => <article key={item.id}>
        <img src={item.mediaUrl} alt="" loading="lazy" />
        <div><strong>{item.name}</strong><p>{item.description}</p><b>{money.format(item.price)}</b></div>
      </article>)}</div> : <p className="client-home-loading">Loading the sample café menu…</p>}
      {restaurant.locations[0] && <p className="client-home-location"><MapPin size={15} /> {restaurant.locations[0].name} — replace location details before publishing.</p>}
    </section>
  </main>;
}
