/**
 * Light Astra — reveal on scroll
 *
 * Elements marked with data-reveal fade in the first time they scroll into view. The motion
 * system's classes (.reveal, .reveal-scale, .cinematic-image, .light-sweep, .stagger-group,
 * .dashboard-reveal, .scene, and a word heading .words that does not play on load; see animations.css) use the same pending state, and when one is lifted the
 * element also gets .is-revealed, which starts the one-shot sweep and the staggered children.
 *
 * Content is never hidden by default. Only elements that are still below the viewport when
 * this module starts are given .reveal-pending, so a script that fails to load, a visitor
 * who prefers reduced motion, a print-out and a search engine all see every piece of content.
 *
 * Markup contract:
 *   [data-reveal], .reveal, .reveal-scale, .cinematic-image, .light-sweep, .stagger-group, .dashboard-reveal, .scene, .words:not(.words--load)
 *                                 the element to reveal (a .scene, an illustration that assembles once, waits until a quarter
 *                                 of it is on screen, so its sequence is seen rather than played while it is still arriving)
 *   [data-reveal-delay="1".."6"]  optional stagger step (the delay itself is defined in CSS)
 * CSS contract:
 *   .reveal-pending               the hidden starting state
 *   .is-revealed                  added when the pending state is lifted (not to elements already in view)
 *   [data-reveal]                 carries the transition
 */

import { effectsAllowed, onMotionPreferenceChange } from './preferences.js';

const SELECTOR = '[data-reveal], .reveal, .reveal-scale, .cinematic-image, .light-sweep, .stagger-group, .dashboard-reveal, .scene, .words:not(.words--load)';

export function initReveal(config = {}) {
  const items = Array.from(document.querySelectorAll(SELECTOR));
  if (!items.length || !('IntersectionObserver' in window)) {
    return;
  }
  if (config.effects && (config.effects.enabled === false || config.effects.reveal === false)) {
    return;
  }
  if (!effectsAllowed()) {
    return;
  }

  const pending = new Set();
  const lift = (entries, from) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('reveal-pending');
        entry.target.classList.add('is-revealed');
        pending.delete(entry.target);
        from.unobserve(entry.target);
      }
    }
  };
  const observer = new IntersectionObserver((entries) => lift(entries, observer), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  const scenes = new IntersectionObserver((entries) => lift(entries, scenes), { rootMargin: '0px 0px -10% 0px', threshold: 0.25 });

  const fold = window.innerHeight * 0.95;
  for (const item of items) {
    if (item.getBoundingClientRect().top > fold) {
      item.classList.add('reveal-pending');
      pending.add(item);
      (item.classList.contains('scene') ? scenes : observer).observe(item);
    }
  }

  const showEverything = () => {
    for (const item of pending) {
      item.classList.remove('reveal-pending');
    }
    pending.clear();
    observer.disconnect();
    scenes.disconnect();
  };

  // If the visitor switches reduced motion on while the page is open, stop hiding things.
  onMotionPreferenceChange((reduced) => {
    if (reduced) {
      showEverything();
    }
  });
  // Printing must never produce blank sections.
  window.addEventListener('beforeprint', showEverything);
}
