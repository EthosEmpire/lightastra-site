/**
 * Light Astra — main entry (shared by every page)
 *
 * Loads the site configuration and starts each feature, each in its own module and independently: a problem in one never stops the
 * others, and a module whose markup is not on the page returns at once. The page reads fully without any of this.
 *
 * On-demand modules load only on the pages that carry their markup (business-apps, storyboard, stage, estimator). The inquiry forms start from
 * their own page module (modules/pages/forms.js, front matter "js") on quote.html and support.html. Each page preloads what it uses
 * (front matter "preload").
 */
import { siteConfig } from './site-config.js';
import { initNav } from './modules/nav.js';
import { initReveal } from './modules/reveal.js';
import { initDepth } from './modules/depth.js';
import { initCinematic, initMilk } from './modules/cinematic.js';
import { initClipboard } from './modules/clipboard.js';
import { initSocial } from './modules/social.js';

const features = [
  ['navigation', initNav],
  ['social links', initSocial],
  ['clipboard', initClipboard],
  ['reveal on scroll', initReveal],
  ['milk light', initMilk],
  ['depth', initDepth],
  ['cinematic motion', initCinematic],
  ['footer year', initYear],
];

// Loaded only where their markup exists: [selector, name, start(config)].
const onDemand = [
  ['[data-apps]', 'business apps atmosphere', async (config) => (await import('./modules/business-apps.js')).initBusinessApps(config)],
  ['[data-story]', 'ads storyboard', async (config) => (await import('./modules/storyboard.js')).initStory(config)],
  ['[data-stage]', 'hero stage', async (config) => (await import('./modules/stage.js')).initStage(config)],
  ['[data-estimator]', 'ads fee estimator', async () => (await import('./modules/estimator.js')).initEstimator()],
];

const degrade = (name, error) => {
  console.error(`[light-astra] "${name}" could not start`, error);
  // The stylesheet stops relying on scripts for anything optional (e.g. the form's conditional parts).
  document.documentElement.classList.add('js-degraded');
};

for (const [name, start] of features) {
  try {
    start(siteConfig);
  } catch (error) {
    degrade(name, error);
  }
}

const loading = onDemand
  .filter(([selector]) => document.querySelector(selector))
  .map(([, name, start]) => start(siteConfig).catch((error) => degrade(name, error)));

// Tells boot.js (and the CSS) that scripting is fully up (the page's on-demand modules included).
Promise.all(loading).then(() => document.documentElement.classList.add('js-ready'));

/** Keeps the copyright year current: <span data-year>2026</span>. */
function initYear() {
  const year = String(new Date().getFullYear());
  for (const node of document.querySelectorAll('[data-year]')) {
    node.textContent = year;
  }
}
