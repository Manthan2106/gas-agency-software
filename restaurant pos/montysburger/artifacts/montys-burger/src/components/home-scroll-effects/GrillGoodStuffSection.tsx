import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './GrillGoodStuffSection.css';

gsap.registerPlugin(ScrollTrigger);

const products = [
  {
    name: 'Chicken Smash',
    fullName: 'Chicken Smash Burger',
    number: '01',
    image: '/assets/menu/chicken-smash-burger.webp',
    alt: 'Chicken Smash burger with golden, crisp edges and creamy house sauce',
    trait: 'CRISP EDGES · HOUSE SAUCE',
    copy: 'Crispy, juicy and unapologetically satisfying.',
    position: 'center 52%',
  },
  {
    name: 'Double Smash',
    fullName: 'Double Smash Burger',
    number: '02',
    image: '/assets/menu/double-smash-burger.webp',
    alt: 'Double Smash burger layered with two griddle-seared patties and melted cheese',
    trait: 'TWO PATTIES · MELTY CHEESE',
    copy: 'Two patties, more sear, more cheese, more reason to come back.',
    position: 'center 54%',
  },
  {
    name: 'Paneer',
    fullName: 'Paneer Burger',
    number: '03',
    image: '/assets/menu/paneer-burger.webp',
    alt: 'Paneer burger with a golden griddled paneer patty and fresh toppings',
    trait: 'GRIDDLE-SEARED · BIG FLAVOR',
    copy: 'Bold, balanced and built for vegetarian cravings.',
    position: 'center 53%',
  },
];

export function GrillGoodStuffSection() {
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
        const posters = gsap.utils.toArray<HTMLElement>('.monty-grill__poster', section);
        const stories = gsap.utils.toArray<HTMLElement>('.monty-grill__story', section);
        if (posters.length !== 3 || stories.length !== 3) return;
        const mobile = Boolean(matched.conditions?.mobile);
        const below = mobile ? 95 : 245;
        const above = mobile ? -95 : -220;

        gsap.set(posters[0], { opacity: 1, y: 0, scale: 1, rotationY: 0, zIndex: 3 });
        gsap.set(posters[1], { opacity: mobile ? 0 : 0.2, y: below, scale: 0.7, rotationY: -7, zIndex: 2 });
        gsap.set(posters[2], { opacity: mobile ? 0 : 0.08, y: mobile ? 150 : 380, scale: 0.6, rotationY: 8, zIndex: 1 });
        gsap.set(stories[0], { opacity: 1, y: 0 });
        gsap.set(stories[1], { opacity: 0, y: 16 });
        gsap.set(stories[2], { opacity: 0, y: 16 });

        const sequence = gsap.timeline({
          scrollTrigger: {
            id: 'montys-grill',
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round(mobile ? section.offsetHeight * 1.6 : window.innerHeight * 1.8)}`,
            pin: section,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: mobile ? true : 0.8,
            invalidateOnRefresh: true,
          },
        });

        sequence
          .to(posters[0], { opacity: mobile ? 0 : 0.12, y: above, scale: 0.7, rotationY: 7, ease: 'none', duration: 0.3 }, 0.24)
          .to(posters[1], { opacity: 1, y: 0, scale: 1, rotationY: 0, ease: 'none', duration: 0.3 }, 0.24)
          .to(posters[2], { opacity: mobile ? 0 : 0.2, y: below, scale: 0.7, rotationY: -7, ease: 'none', duration: 0.3 }, 0.24)
          .set(posters[1], { zIndex: 4 }, 0.24)
          .to(stories[0], { opacity: 0, y: -12, ease: 'none', duration: 0.12 }, 0.3)
          .to(stories[1], { opacity: 1, y: 0, ease: 'none', duration: 0.15 }, 0.34)
          .to(posters[1], { opacity: mobile ? 0 : 0.12, y: above, scale: 0.7, rotationY: 7, ease: 'none', duration: 0.3 }, 0.62)
          .to(posters[2], { opacity: 1, y: 0, scale: 1, rotationY: 0, ease: 'none', duration: 0.3 }, 0.62)
          .set(posters[2], { zIndex: 5 }, 0.62)
          .to(stories[1], { opacity: 0, y: -12, ease: 'none', duration: 0.12 }, 0.68)
          .to(stories[2], { opacity: 1, y: 0, ease: 'none', duration: 0.15 }, 0.72);
      }, section);

      return () => context.revert();
    });

    return () => media.revert();
  }, []);

  return (
    <section className="monty-grill" ref={sectionRef} aria-labelledby="monty-grill-title">
      <div className="monty-grill__stage">
        <header className="monty-grill__intro">
          <p className="monty-grill__eyebrow">FROM THE GRIDDLE</p>
          <h2 className="monty-grill__title" id="monty-grill-title">THE GRILL<span>.</span></h2>
          <p className="monty-grill__dek">The good stuff, done properly.</p>
        </header>

        <div className="monty-grill__products">
          {products.map((product, index) => (
            <article className="monty-grill__item" key={product.number}>
              <figure className="monty-grill__poster">
                <img
                  src={product.image}
                  alt={product.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  style={{ objectPosition: product.position }}
                />
                <figcaption>
                  <span>THE MONTY’S CUT</span>
                  <span>{product.number} / 03</span>
                </figcaption>
              </figure>
              <div className="monty-grill__story">
                <p className="monty-grill__story-number">THE GOOD STUFF / {product.number}</p>
                <h3>{product.fullName}</h3>
                <p className="monty-grill__trait">{product.trait}</p>
                <p className="monty-grill__copy">{product.copy}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="monty-grill__signature">Good food. Good mood.</p>
      </div>
    </section>
  );
}