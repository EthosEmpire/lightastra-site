/**
 * Light Astra — Ads fee estimator (ads.html only, on demand)
 *
 * Integer cents: any whole-dollar total from $50 to $50,000; fee = 7% of the total (exactly 7 cents a dollar, half-up only as a defensive rule);
 * allocation = the rest. Four periods (daily, weekly, monthly, one-time). The markup is a readable worked example; this reveals the two controls
 * and keeps it live. Nothing is sent anywhere.
 */
const MIN = 5000;
const MAX = 5000000;
const NOUN = { daily: 'day', weekly: 'week', monthly: 'month' };
const MESSAGE = 'Enter a whole-dollar amount from $50 to $50,000.';
const AMOUNT = /^\$?(?:[1-9][0-9]{0,4}|[1-9][0-9]{0,1},[0-9]{3})(?:\.0{1,2})?$/;

/** '$1,237' -> 123700; null unless a WHOLE-dollar amount ('57', '57.00', standard grouping only): the rules of the app's server (services/budget_policy.py). */
export function parseCents(text) {
  const clean = String(text).replace(/^[ \t]+|[ \t]+$/g, '');
  return clean.length <= 16 && AMOUNT.test(clean) ? Number(clean.replace('$', '').split('.')[0].replace(',', '')) * 100 : null;
}

export const splitBudget = (total) => {
  const fee = Math.floor((total * 700 + 5000) / 10000);
  return { fee, allocation: total - fee };
};

export const money = (c) => `$${Math.floor(c / 100).toLocaleString('en-US')}.${String(c % 100).padStart(2, '0')}`;

/** { error } with a friendly message, or { total, fee, allocation } in cents. */
export function estimate(text) {
  const total = parseCents(text);
  if (total === null || total < MIN || total > MAX) return { error: MESSAGE };
  return { total, ...splitBudget(total) };
}

export function initEstimator() {
  const root = document.querySelector('[data-estimator]');
  if (!root) return;
  const $ = (n) => root.querySelector(`[data-est-${n}]`);
  const [input, period] = [$('in'), $('period')];
  const paint = () => {
    const r = estimate(input.value);
    const noun = NOUN[period.value];
    $('msg').hidden = !r.error;
    $('nums').hidden = $('note').hidden = !!r.error;
    $('msg').textContent = r.error || '';
    input.setAttribute('aria-invalid', String(!!r.error));
    $('cap').textContent = 'Your estimate';
    if (r.error) return;
    $('total').textContent = money(r.total);
    $('fee').textContent = money(r.fee);
    $('alloc').textContent = money(r.allocation);
    $('per').textContent = noun ? `per ${noun}` : 'one time';
    $('note').textContent = `The fee is charged through Stripe ${noun ? `for each ${noun} of advertising.` : 'once, up front, for the whole campaign.'}`;
  };
  input.addEventListener('input', paint);
  period.addEventListener('change', paint);
  $('fields').hidden = false;
  paint();
}
