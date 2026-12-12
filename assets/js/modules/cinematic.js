/**
 * Light Astra — cinematic (the scripted part of the motion system; the rest is CSS and reveal.js)
 *
 *   [data-parallax="-1..1"]  A layer drifts against the scroll, at most ~60px x factor, as a transform only, while its parent is near the viewport.
 *   [data-ads-login]         A plain click adds html.is-portal-exit (a 180 ms lift and fade of <main>); the browser then navigates as usual. Never
 *                            intercepted; modifier and middle clicks ignored; cleared on a bfcache return or if navigation does not happen.
 *   page transitions         The cross-document View Transition is CSS (animations.css); each page's h1 is named page-title there. On "pageswap" this
 *                            module hands that name to the primary navigation link just clicked (desktop, not Home) and takes it from an h1 that is
 *                            off screen. Only a style property is written; the header is never named (it holds the fixed phone menu sheet).
 *   [data-milk]              A hero's still light layer (three soft fields; nothing drifts since V4, the only continuous animation is the home hero's
 *                            loop-*, pages/index.css, which pauses itself). Its closest section still carries "is-offscreen" while off screen, a hook
 *                            the stylesheet may use; siteConfig.effects.milk === false marks the layers off.
 *
 * Honours effectsAllowed() (reduced motion, data-fx) and siteConfig.effects.cinematic === false; parallax also stands down on touch devices
 * (pointer: coarse) and narrow screens.
 */
import { effectsAllowed, effectsLevel, onMotionPreferenceChange } from './preferences.js';

const PARALLAX_PX = 60;   // travel at factor 1, either way

export function initCinematic(config = {}) {
  const disabled = config.effects && (config.effects.enabled === false || config.effects.cinematic === false);
  initPortalExit(disabled);
  initPageTransitions(disabled);
  if (disabled || !('IntersectionObserver' in window)) {
    return;
  }

  const coarse = window.matchMedia('(pointer: coarse)');
  const layers = Array.from(document.querySelectorAll('[data-parallax]')).map((element) => ({
    element, anchor: element.parentElement || element, factor: clamp(parseFloat(element.dataset.parallax) || 0, -1, 1), onScreen: false, last: '',
  }));
  if (!layers.length) {
    return;
  }

  const calm = () => !effectsAllowed() || effectsLevel() !== 'on' || coarse.matches;
  const parallaxOn = () => !calm() && window.innerWidth >= 760;
  let ticking = false;

  const render = () => {
    ticking = false;
    const vh = window.innerHeight;
    if (parallaxOn()) {
      for (const layer of layers) {
        if (!layer.onScreen) continue;
        const rect = layer.anchor.getBoundingClientRect();
        const p = clamp((rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2), -1, 1);
        const value = `translate3d(0, ${(p * layer.factor * PARALLAX_PX).toFixed(1)}px, 0)`;
        if (value !== layer.last) {
          layer.last = value;
          layer.element.style.transform = value;
        }
      }
    }
  };

  const request = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(render);
    }
  };

  const clearLayers = () => {
    for (const layer of layers) {
      layer.element.style.transform = '';
      layer.last = '';
    }
  };
  const reset = clearLayers;
  const refresh = () => {
    if (!parallaxOn()) clearLayers();
    request();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        for (const item of layers) if (item.anchor === entry.target) item.onScreen = entry.isIntersecting;
      }
      request();
    },
    { rootMargin: '15% 0px' },
  );
  for (const layer of layers) observer.observe(layer.anchor);

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', refresh);
  onMotionPreferenceChange((reduced) => (reduced ? reset() : refresh()));
  coarse.addEventListener?.('change', refresh);
  if ('MutationObserver' in window) {
    new MutationObserver(() => (calm() ? reset() : refresh())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-fx'] });
  }
  request();
}

function initPageTransitions(disabled) {
  if (disabled || !('onpageswap' in window)) {
    return;
  }
  const wide = window.matchMedia('(min-width: 900px)');
  let link = null;
  let at = 0;
  const onScreen = (element) => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  };
  document.addEventListener('click', (event) => {
    link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    at = event.timeStamp;
  }, true);
  window.addEventListener('pageswap', (event) => {
    const heading = document.querySelector('main h1');
    if (!event.viewTransition || !heading || !effectsAllowed() || effectsLevel() !== 'on') {
      return;
    }
    const nav = link && performance.now() - at < 1500 && wide.matches && link.dataset.nav && link.dataset.nav !== 'home' && link.closest('.site-nav__list');
    if (nav && onScreen(link)) {
      heading.style.viewTransitionName = 'none';
      link.style.viewTransitionName = 'page-title';
    } else if (!onScreen(heading)) {
      heading.style.viewTransitionName = 'none';
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      for (const node of document.querySelectorAll('main h1, .site-nav__link')) node.style.viewTransitionName = '';
    }
  });
}

function initPortalExit(disabled) {
  const root = document.documentElement;
  const clear = () => root.classList.remove('is-portal-exit');
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) clear();
  });
  if (disabled) {
    return;
  }
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[data-ads-login]') : null;
    const plain = !event.defaultPrevented && event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (!link || !plain || (link.target && link.target !== '_self') || !effectsAllowed() || effectsLevel() !== 'on') {
      return;
    }
    root.classList.add('is-portal-exit');
    window.setTimeout(clear, 1500);
  });
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Marks a milk-light hero (is-offscreen) while its section is off screen: a hook for the stylesheet, nothing animates it today. */
export function initMilk(config = {}) {
  const layers = Array.from(document.querySelectorAll('[data-milk]'));
  if (!layers.length) {
    return;
  }
  const scopes = new Set(layers.map((layer) => layer.closest('section, header, article, main') || layer));
  const disabled = config.effects && (config.effects.enabled === false || config.effects.milk === false);
  if (disabled || !('IntersectionObserver' in window)) {
    for (const scope of scopes) {
      scope.classList.toggle('is-offscreen', Boolean(disabled));
    }
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
    }
  });
  for (const scope of scopes) {
    observer.observe(scope);
  }
}
