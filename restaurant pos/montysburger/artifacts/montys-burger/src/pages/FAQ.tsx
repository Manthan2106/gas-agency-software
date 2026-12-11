import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import faqContent from '../faq-content.json';
import './faq.css';

export default function FAQ() {
  return (
    <main className="secondary-page faq-page">
      <section className="page-intro">
        <div className="container">
          <span className="eyebrow">GOOD TO KNOW</span>
          <h1>MONTY'S BURGER <span>FAQs</span></h1>
          <p>Answers about the menu, ordering, location, and details to confirm with the team.</p>
        </div>
      </section>
      <section className="container faq-content" aria-label="Frequently asked questions">
        <div className="faq-list">
          {faqContent.map((entry) => (
            <details className="faq-item" key={entry.question}>
              <summary>{entry.question}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{entry.answer}</p>
            </details>
          ))}
        </div>
        <aside className="faq-contact">
          <div>
            <span className="eyebrow">STILL HAVE A QUESTION?</span>
            <h2>ASK THE MONTY'S TEAM.</h2>
            <p>Check current availability, directions, opening hours, or menu details directly with the team.</p>
          </div>
          <div className="faq-actions">
            <Link className="btn btn-gold" to="/contact">Contact Monty's <ArrowRight size={18} /></Link>
            <Link className="text-arrow" to="/menu">Browse the menu <ArrowRight size={17} /></Link>
          </div>
        </aside>
      </section>
    </main>
  );
}