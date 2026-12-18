/* SOURCE OF THE ONE SHIPPED MENU SCRIPT (OL-117, flag F2, ruling 2026-12-05 19:01; ADR-166, BugHerd #12). Two jobs on the Webflow Navbar:
   1) On a phone, a menu link to a section of the page already open (same path plus a #hash: /#whos-at-the-table on home, /membership#plans
      on membership) closes the open menu, then the browser's own jump runs. Webflow's own hash-link close only knows a plain #id href, so
      these full-path links left the open menu covering the section. One click listener on the document (capture phase); when the menu is open
      it clicks the burger, the same tap that opens it, so Webflow's navbar code does the closing. Links to other pages and plain # links are untouched.
   2) Webflow's Navbar drop has one duration and no reduced-motion switch: for a visitor who asks for reduced motion this sets data-duration="0"
      on every Navbar, so the room opens and closes at once.
   Phase 2: served minified by GitHub Pages (site.json serving) as a footer script (before </body>; the Navbar must
   already exist, so it is not a head script); docs/components.md names it as the exception to "no hand-written menu logic ships". */
(function () {
  if (window.__adrNavReducedMotionV2) return; window.__adrNavReducedMotionV2 = true;
  document.addEventListener('click', function (event) {
    const link = event.target.closest && event.target.closest('.w-nav-menu a[href]');
    if (!link || !link.hash || link.origin !== location.origin) return;
    if (link.pathname.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '')) return;
    const nav = link.closest('.w-nav');
    const button = nav && nav.querySelector('.w-nav-button');
    if (button && button.classList.contains('w--open')) button.click();
  }, true);
  if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.w-nav').forEach(function (nav) {
    nav.setAttribute('data-duration', '0');
  });
})();
