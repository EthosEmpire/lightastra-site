/**
 * Light Astra — the inquiry forms' entry (quote.html and support.html only)
 *
 * A page module (front matter "js"), loaded as its own deferred module script beside main.js, so the form starts in the same turn as
 * before it was taken out of the shared entry: before DOMContentLoaded and so before the browser scrolls to a hash such as
 * /quote.html#business-app (a form that started after that scroll would change the layout under it and move the target). Every other page
 * never fetches the form stack (contact-form, support-message, inquiry-message, quote-record: 42 KB).
 */
import { siteConfig } from '../../site-config.js';
import { initContactForm } from '../contact-form.js';
import { supportProfile } from '../support-message.js';

try {
  initContactForm(siteConfig, { support: supportProfile });
} catch (error) {
  console.error('[light-astra] "contact form" could not start', error);
  // The stylesheet stops relying on scripts for anything optional (the form's conditional parts).
  document.documentElement.classList.add('js-degraded');
}
