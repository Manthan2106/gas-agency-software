import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './SmashedSearedStackedSection.css';

gsap.registerPlugin(ScrollTrigger);

const beats = [
  {
    word: 'SMASHED.',
    detail: '01 / THE PRESS',
    copy: 'Crispy-edged patties, pressed hard and cooked with intent.',
    image: '/assets/menu/double-smash-burger.webp',
    alt: 'Double Smash burger with crisp-edged patties and melted cheese',
    imageClass: 'double',
  },
  {
    word: 'SEARED.',
    detail: '02 / THE GRIDDLE',
    copy: 'Deep flavor, high heat, and that unmistakable griddle finish.',
    image: '/assets/gallery/cheese-pull.webp',
    alt: 'A ribbon of melted cheese pulled from a freshly grilled burger',
    imageClass: 'seared',
  },
  {
    word: 'STACKED.',
    detail: '03 / THE LAST LAYER',
    copy: 'Layered with cheese, sauce, and everything worth coming back for.',
    image: '/assets/menu/paneer-burger.webp',
    alt: 'Paneer burger stacked with a griddled patty and fresh toppings',
    imageClass: 'paneer',
  },
];

export function SmashedSearedStackedSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const media = gsap.matchMedia();
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 700px)',
      mobile: '(max-width: 699px), (max-width: 1023px) and (pointer: coarse)',
    }, (matched) => {
      if (!matched.conditions?.motion) return;

      const context = gsap.context(() => {
        const panels = gsap.utils.toArray<HTMLElement>('.monty-sss__beat', section);
        if (panels.length !== 3) return;
        const mobile = Boolean(matched.conditions?.mobile);
        const arrival = mobile ? 50 : 82;
        const departure = mobile ? -45 : -75;
        gsap.set(panels, { opacity: 0, y: mobile ? 50 : 72, scale: mobile ? 0.94 : 0.88, rotationY: mobile ? 2 : 5 });
        gsap.set(panels[0], { opacity: 1, y: 0, scale: 1, rotationY: 0 });

        const sequence = gsap.timeline({
          scrollTrigger: {
            id: 'montys-method',
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round(mobile ? section.offsetHeight * 1.6 : window.innerHeight * 1.85)}`,
            pin: section,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: mobile ? true : 0.8,
            invalidateOnRefresh: true,
          },
        });

        sequence
          .to(panels[0], { opacity: mobile ? 0 : 0.08, y: departure, scale: 0.9, rotationY: mobile ? -2 : -4, ease: 'none', duration: 0.2 }, 0.24)
          .fromTo(panels[1], { opacity: 0, y: arrival, scale: mobile ? 0.94 : 0.86, rotationY: mobile ? 2 : 5 }, {
            opacity: 1, y: 0, scale: 1, rotationY: 0, ease: 'none', duration: 0.25,
          }, 0.27)
          .to(panels[1], { opacity: mobile ? 0 : 0.08, y: mobile ? departure : -72, scale: 0.9, rotationY: mobile ? -2 : -4, ease: 'none', duration: 0.2 }, 0.61)
          .fromTo(panels[2], { opacity: 0, y: mobile ? arrival : 80, scale: mobile ? 0.94 : 0.86, rotationY: mobile ? 2 : 5 }, {
            opacity: 1, y: 0, scale: 1, rotationY: 0, ease: 'none', duration: 0.25,
          }, 0.64);
      }, section);

      return () => context.revert();
    });

    return () => media.revert();
  }, []);

  return (
    <section className="monty-sss" ref={sectionRef} aria-label="Smashed, seared, stacked">
      <div className="monty-sss__stage">
        <header className="monty-sss__intro">
          <p className="monty-sss__eyebrow">THE MONTY’S METHOD</p>
          <span className="monty-sss__location">Vadodara · Built for the craving</span>
        </header>

        <div className="monty-sss__sequence">
          {beats.map((beat, index) => (
            <article className={`monty-sss__beat monty-sss__beat--${beat.imageClass}`} key={beat.word}>
              <figure className="monty-sss__media">
                <img
                  className="monty-sss__image"
                  src={beat.image}
                  alt={beat.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                />
                <figcaption className="monty-sss__image-caption">{beat.detail}</figcaption>
              </figure>
              <div className="monty-sss__copy">
                <p className="monty-sss__beat-number">MONTY’S / 0{index + 1}</p>
                <h2 className="monty-sss__word">{beat.word}</h2>
                <p className="monty-sss__description">{beat.copy}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="monty-sss__footnote">A little heat. A lot of heart.</p>
      </div>
    </section>
  );
}