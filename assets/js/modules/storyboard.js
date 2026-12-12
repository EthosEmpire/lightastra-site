/**
 * Light Astra — the Ads storyboard (ads.html only, on demand)
 *
 * The four illustrations are four calm cards in the markup. With motion allowed this lifts them onto one stage and plays them once (about 12 s)
 * when the stage is on screen, then stops on the last scene: nothing loops. Replay and the scene chips are buttons; a visitor's choice cancels
 * the pending autoplay. The live region is polite and empty until the visitor asks. The shared motion system animates (.scene, [data-step]).
 */
import { effectsAllowed, effectsLevel } from './preferences.js';

const AT = [0, 2600, 5800, 9000];   // when each scene starts, ms

export function initStory(config = {}) {
  const root = document.querySelector('[data-story]');
  const off = config.effects && (config.effects.enabled === false || config.effects.story === false);
  if (!root || off || !effectsAllowed() || effectsLevel() !== 'on' || !('IntersectionObserver' in window)) {
    return;
  }
  const stage = root.querySelector('[data-story-stage]');
  const steps = Array.from(root.querySelectorAll('[data-scene]'));
  const visuals = steps.map((step) => step.querySelector('.story__visual'));
  const chips = Array.from(root.querySelectorAll('[data-story-go]'));
  const caption = root.querySelector('[data-story-caption]');
  const now = root.querySelector('[data-story-now]');
  let watch = null;
  let timers = [];

  for (const visual of visuals) {
    visual.classList.add('scene', 'reveal-pending');
    stage.append(visual);
  }
  root.classList.add('story--live');
  root.querySelector('[data-story-bar]').hidden = false;

  // Restarting an animation needs one rendered frame between taking a class off and putting it back: two frames, never a forced layout.
  const later = (fn) => window.requestAnimationFrame(() => window.requestAnimationFrame(fn));
  let seq = 0;
  const show = (i, asked) => {
    const token = ++seq;
    root.dataset.at = i;
    visuals.forEach((visual, k) => {
      visual.classList.toggle('is-current', k === i);
      if (k === i) {
        visual.classList.remove('is-revealed');
        visual.classList.add('reveal-pending');
      }
    });
    steps.forEach((step) => step.classList.remove('is-current'));
    later(() => {
      if (token === seq) {
        visuals[i].classList.remove('reveal-pending');
        visuals[i].classList.add('is-revealed');
        steps[i].classList.add('is-current');
      }
    });
    chips.forEach((chip, k) => chip.setAttribute('aria-pressed', String(k === i)));
    now.firstElementChild.textContent = steps[i].querySelector('h3').textContent;
    now.lastElementChild.textContent = steps[i].querySelector('.story__text').textContent;
    caption.textContent = asked ? steps[i].querySelector('h3').textContent + '. ' + steps[i].querySelector('.story__text').textContent : '';
  };
  const stop = () => {
    timers.forEach(window.clearTimeout);
    timers = [];
  };
  const play = (asked) => {
    stop();
    AT.forEach((ms, i) => timers.push(window.setTimeout(() => show(i, asked && i === 0), ms)));
  };

  // A visitor's choice wins: it takes the pending autoplay away for good, whether or not the stage was ever in view.
  const chosen = () => watch && watch.disconnect();
  root.querySelector('[data-story-replay]').addEventListener('click', () => {
    chosen();
    play(true);
  });
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chosen();
    stop();
    show(Number(chip.dataset.storyGo), true);
  }));
  watch = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      watch.disconnect();
      play(false);
    }
  }, { threshold: 0.4 });
  watch.observe(stage);
  now.firstElementChild.textContent = steps[0].querySelector('h3').textContent;
  now.lastElementChild.textContent = steps[0].querySelector('.story__text').textContent;
}
