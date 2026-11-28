'use client';

import { useEffect } from 'react';

/** Lightweight, delegated pointer effects shared by every route. */
export function MotionEffects() {
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    let frame = 0;
    let activeCard: HTMLElement | null = null;
    const update = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        document.documentElement.style.setProperty('--pointer-x', `${event.clientX}px`);
        document.documentElement.style.setProperty('--pointer-y', `${event.clientY}px`);

        const target = event.target instanceof Element
          ? event.target.closest<HTMLElement>('[data-motion-card]')
          : null;
        if (activeCard !== target) {
          activeCard?.style.removeProperty('--card-rotate-x');
          activeCard?.style.removeProperty('--card-rotate-y');
          activeCard?.style.removeProperty('--card-light-x');
          activeCard?.style.removeProperty('--card-light-y');
          activeCard = target;
        }
        if (target) {
          const bounds = target.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width - 0.5;
          const y = (event.clientY - bounds.top) / bounds.height - 0.5;
          target.style.setProperty('--card-light-x', `${event.clientX - bounds.left}px`);
          target.style.setProperty('--card-light-y', `${event.clientY - bounds.top}px`);
          target.style.setProperty('--card-rotate-x', `${-y * 3}deg`);
          target.style.setProperty('--card-rotate-y', `${x * 3}deg`);
        }
      });
    };
    const clearCard = (event: PointerEvent) => {
      const next = event.relatedTarget instanceof Element
        ? event.relatedTarget.closest<HTMLElement>('[data-motion-card]')
        : null;
      if (activeCard && activeCard !== next) {
        activeCard.style.removeProperty('--card-rotate-x');
        activeCard.style.removeProperty('--card-rotate-y');
        activeCard.style.removeProperty('--card-light-x');
        activeCard.style.removeProperty('--card-light-y');
        activeCard = next;
      }
    };

    window.addEventListener('pointermove', update, { passive: true });
    document.addEventListener('pointerout', clearCard, { passive: true });
    return () => {
      window.removeEventListener('pointermove', update);
      document.removeEventListener('pointerout', clearCard);
      if (frame) window.cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty('--pointer-x');
      document.documentElement.style.removeProperty('--pointer-y');
      activeCard?.style.removeProperty('--card-rotate-x');
      activeCard?.style.removeProperty('--card-rotate-y');
      activeCard?.style.removeProperty('--card-light-x');
      activeCard?.style.removeProperty('--card-light-y');
    };
  }, []);

  return null;
}
