/**
 * Light Astra — stage (the home hero's 3D illustration)
 *
 * The hero stage ([data-stage]) is CSS 3D: its settled turn and its entrance are CSS (pages/index.css). This module adds two small things:
 *   1. a hidden tab pauses the ambient loop (html.is-tab-hidden); off-screen pausing is cinematic.js's (.is-offscreen on the section);
 *   2. on a desktop with a fine pointer that can hover, the stage leans very slightly toward the pointer: at most MAX_DEG degrees of
 *      rotation and MAX_PX of travel on [data-tilt], and the opposite shift (light and shadow, [data-counter]) on the layers that carry
 *      it. Transform only, once per animation frame, never a layout property; CSS eases it back to rest (transition) when the pointer
 *      leaves. Touch devices, reduced motion, data-fx other than "on" and narrow screens get the static composition and no listeners
 *      do any work. The stage itself has pointer-events: none: it never takes a click.
 */
import { effectsAllowed, effectsLevel } from './preferences.js';

const MAX_DEG = 6;
const MAX_PX = 12;

export function initStage(config = {}) {
  const stage = document.querySelector('[data-stage]');
  if (!stage || (config.effects && (config.effects.enabled === false || config.effects.stage === false))) {
    return;
  }
  const root = document.documentElement;
  const markHidden = () => root.classList.toggle('is-tab-hidden', document.hidden);
  document.addEventListener('visibilitychange', markHidden);
  markHidden();

  const tilt = stage.querySelector('[data-tilt]');
  const counters = Array.from(stage.querySelectorAll('[data-counter]'));
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const wide = window.matchMedia('(min-width: 900px)');
  const hero = stage.closest('section') || stage;
  let x = 0;
  let y = 0;
  let queued = false;

  const paint = () => {
    queued = false;
    const rest = !x && !y;
    if (tilt) {
      tilt.style.transform = rest ? '' : `translate3d(${(x * MAX_PX).toFixed(1)}px, ${(y * MAX_PX).toFixed(1)}px, 0) rotateX(${(-y * MAX_DEG).toFixed(2)}deg) rotateY(${(x * MAX_DEG).toFixed(2)}deg)`;
    }
    for (const node of counters) {
      const k = parseFloat(node.dataset.counter) || 1;
      node.style.transform = rest ? '' : `translate3d(${(-x * MAX_PX * k).toFixed(1)}px, ${(-y * MAX_PX * k).toFixed(1)}px, 0)`;
    }
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      window.requestAnimationFrame(paint);
    }
  };
  const capable = () => fine.matches && wide.matches && effectsAllowed() && effectsLevel() === 'on';

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !capable()) {
      return;
    }
    const rect = stage.getBoundingClientRect();
    x = clamp((event.clientX - rect.left - rect.width / 2) / (window.innerWidth / 2), -1, 1);
    y = clamp((event.clientY - rect.top - rect.height / 2) / (window.innerHeight / 2), -1, 1);
    queue();
  });
  hero.addEventListener('pointerleave', () => {
    x = 0;
    y = 0;
    queue();
  });
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
