/* SOURCE OF THE ONE SHIPPED MENU SCRIPT (OL-117, flag F2, ruling 2026-12-05 19:01). Webflow's Navbar drop has one duration and no
   reduced-motion switch: for a visitor who asks for reduced motion this sets data-duration="0" on every Navbar, so the room opens and
   closes at once. Phase 2: served minified by GitHub Pages (site.json serving) as a footer script (before </body>; the Navbar must
   already exist, so it is not a head script); docs/components.md names it as the exception to "no hand-written menu logic ships". */
(function () {
  if (window.__adrNavReducedMotion) return; window.__adrNavReducedMotion = true;
  if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.w-nav').forEach(function (nav) {
    nav.setAttribute('data-duration', '0');
  });
})();
