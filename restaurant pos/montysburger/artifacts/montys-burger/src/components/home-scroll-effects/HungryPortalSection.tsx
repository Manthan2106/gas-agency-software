import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './HungryPortalSection.css';

gsap.registerPlugin(ScrollTrigger);

export function HungryPortalSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const media = gsap.matchMedia();
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      mobile: '(max-width: 699px), (max-width: 1023px) and (pointer: coarse)',
    }, ({ conditions }) => {
      if (!conditions?.motion) return;

      const context = gsap.context(() => {
        const left = section.querySelector<HTMLElement>('.monty-portal__panel--left');
        const right = section.querySelector<HTMLElement>('.monty-portal__panel--right');
        const image = section.querySelector<HTMLElement>('.monty-portal__image');
        const tone = section.querySelector<HTMLElement>('.monty-portal__tone');
        const dotA = section.querySelector<HTMLElement>('.monty-portal__dot--a');
        const dotB = section.querySelector<HTMLElement>('.monty-portal__dot--b');
        const secondary = gsap.utils.toArray<HTMLElement>('.monty-portal__secondary', section);
        if (!left || !right || !image || !tone || !dotA || !dotB) return;

        const mobile = Boolean(conditions?.mobile);
        const timeline = gsap.timeline({
          scrollTrigger: {
            id: 'montys-portal',
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.round((mobile ? section.offsetHeight : window.innerHeight) * (mobile ? 0.95 : 1.8))}`,
            pin: section,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        // The timeline is one unit long: every pose, including the exit, has an
        // exact scroll position and reverses without a timer or velocity tween.
        timeline
          .fromTo(left, { xPercent: 0 }, { xPercent: -105, ease: 'none', duration: 0.62 }, 0.10)
          .fromTo(right, { xPercent: 0 }, { xPercent: 105, ease: 'none', duration: 0.62 }, 0.10)
          .fromTo(image, { scale: mobile ? 1.02 : 1.03, yPercent: mobile ? 1 : 2 }, {
            scale: mobile ? 0.97 : 0.94, yPercent: 0, ease: 'none', duration: 0.62,
          }, 0.10)
          .fromTo(tone, { opacity: 0 }, { opacity: 0.15, ease: 'none', duration: 0.62 }, 0.10)
          .fromTo(dotA, { x: 0, y: 0, scale: 1 }, {
            x: () => -window.innerWidth * (mobile ? 0.27 : 0.38),
            y: () => -window.innerHeight * (mobile ? 0.23 : 0.32),
            scale: 0.75, ease: 'none', duration: 0.62,
          }, 0.10)
          .fromTo(dotB, { x: 0, y: 0, scale: 1 }, {
            x: () => window.innerWidth * (mobile ? 0.27 : 0.38),
            y: () => window.innerHeight * (mobile ? 0.22 : 0.30),
            scale: 1.15, ease: 'none', duration: 0.62,
          }, 0.10)
          .to(image, { scale: mobile ? 0.93 : 0.90, ease: 'none', duration: 0.12 }, 0.88)
          .fromTo(secondary, { opacity: 0, scale: 0.85 }, {
            opacity: 1, scale: 1, ease: 'none', duration: 0.12, stagger: 0,
          }, 0.88);
      }, section);

      return () => context.revert();
    });

    return () => media.revert();
  }, []);

  return (
    <section className="monty-portal" ref={sectionRef} aria-labelledby="monty-portal-title">
      <h2 className="monty-portal__sr" id="monty-portal-title">Hungry?</h2>
      <div className="monty-portal__stage">
        <img className="monty-portal__image" src="/assets/menu/double-smash-burger.webp"
          alt="Double Smash burger with seared patties and melted cheese" loading="eager" decoding="async" />
        <div className="monty-portal__tone" aria-hidden="true" />
        <div className="monty-portal__secondary monty-portal__secondary--chicken" aria-hidden="true">
          <img src="/assets/menu/chicken-smash-burger.webp" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="monty-portal__secondary monty-portal__secondary--fries" aria-hidden="true">
          <img src="/assets/menu/crinkle-fries.webp" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="monty-portal__panel monty-portal__panel--left" aria-hidden="true">
          <span className="monty-portal__word monty-portal__word--left">HUN</span>
        </div>
        <div className="monty-portal__panel monty-portal__panel--right" aria-hidden="true">
          <span className="monty-portal__word monty-portal__word--right">GRY<span>?</span></span>
        </div>
        <span className="monty-portal__dot monty-portal__dot--a" aria-hidden="true" />
        <span className="monty-portal__dot monty-portal__dot--b" aria-hidden="true" />
      </div>
      <div className="monty-portal__static" aria-hidden="true">
        <div className="monty-portal__static-title">HUNGRY<span>?</span></div>
        <img src="/assets/menu/double-smash-burger.webp" alt="" loading="lazy" decoding="async" />
      </div>
    </section>
  );
}