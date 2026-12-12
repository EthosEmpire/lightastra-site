/*
 * Light Astra — boot
 *
 * A tiny classic script loaded in <head>. It marks the document as script-enabled before
 * the first paint, so the mobile menu starts closed without a flash.
 *
 * It also keeps a view transition the browser abandons (the window resized mid-way, say) from
 * logging an unhandled rejection: "pagereveal" fires before the deferred modules run, so the one
 * handler that has to be early lives here.
 *
 * Safety net: if main.js never finishes starting (network error, very old browser), the
 * mark is removed after a few seconds and the page falls back to its no-script layout,
 * where the navigation is simply always visible.
 */
(function (root) {
  'use strict';
  root.classList.add('js');
  window.addEventListener('pagereveal', function (event) {
    var transition = event.viewTransition;
    if (transition) {
      [transition.ready, transition.finished, transition.updateCallbackDone].forEach(function (promise) {
        promise.catch(function () {});
      });
    }
  });
  window.setTimeout(function () {
    if (!root.classList.contains('js-ready')) {
      root.classList.remove('js');
    }
  }, 6000);
})(document.documentElement);
