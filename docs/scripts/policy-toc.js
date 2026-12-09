/* SOURCE OF THE POLICIES TEMPLATE CALLBACK (ADR-067; OL-118 concept section 6.1). It runs after Finsweet fs-toc has built the contents list.
   Only the minified bytes ship (policy-toc.min.js, built by scripts/site_deploy.py and served by GitHub Pages: site.json serving), on the
   template page before </body>, next to the fs-toc script tag. The 4 jobs:
   1. Reduced motion: a section jump is instant (scroll-behavior auto).
   2. A tap on any link of the contents list closes the dropdown.
   3. A contents link moves focus to its section (tabindex -1, preventScroll).
   4. The current contents link carries aria-current="location", mirrored from Webflow's w--current.
   5. Exactly one contents link is current (ADR-124): Webflow's links scroll-spy marks every section it counts as in view, so several links
      went current at once. The one current link is the last section whose top has reached the sticky nav's bottom edge (plus 1.5rem); above
      the first section it is the first link, at the page end the last. Whenever Webflow or a scroll changes the classes, w--current is set
      on that link only (idempotent, so the class observer settles after one pass). */
(function () {
  if (window.__adoreumPolicyTocV2) return;
  window.__adoreumPolicyTocV2 = true;

  const mirror = function (link) {
    if (link.classList.contains('w--current')) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  };

  window.FinsweetAttributes ||= [];
  window.FinsweetAttributes.push(['toc', function () {
    // Job 1: reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.style.scrollBehavior = 'auto';
    }

    // Jobs 2 and 3. Capture phase: it runs before a handler on the list can stop the click
    document.addEventListener('click', function (event) {
      const link = event.target.closest('.policy_toc-list a');
      if (!link) return;
      // Job 2: close the dropdown through Webflow's own event
      window.jQuery(link.closest('.w-dropdown')).triggerHandler('w-close.w-dropdown');
      // Job 3: focus the section (the contents links only, not "Back to top")
      if (!link.classList.contains('policy_toc-link')) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }, true);

    // Job 5: one current link
    const links = Array.prototype.slice.call(document.querySelectorAll('.policy_toc-link'));
    const sections = links.map(function (link) {
      return document.getElementById(decodeURIComponent(link.hash.slice(1)));
    });
    const nav = document.querySelector('.nav_sticky');
    const pick = function () {
      const root = document.documentElement;
      if (window.scrollY + window.innerHeight >= root.scrollHeight - 2) return links.length - 1;
      const line = (nav ? nav.getBoundingClientRect().bottom : 0) + 24;
      let index = 0;
      sections.forEach(function (section, i) {
        if (section && section.getBoundingClientRect().top <= line) index = i;
      });
      return index;
    };
    const enforce = function () {
      if (!links.length) return;
      const index = pick();
      links.forEach(function (link, i) {
        if (link.classList.contains('w--current') !== (i === index)) link.classList.toggle('w--current', i === index);
      });
    };
    // Called straight from the events, not through requestAnimationFrame: a background tab does not run frames, and Webflow's spy still
    // toggles classes there. Eleven rect reads per event are cheap.
    window.addEventListener('scroll', enforce, { passive: true });
    window.addEventListener('resize', enforce);

    // Job 4: aria-current follows w--current; any class change (Webflow's spy included) re-runs Job 5
    const observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        mirror(record.target);
      });
      enforce();
    });
    links.forEach(function (link) {
      observer.observe(link, { attributes: true, attributeFilter: ['class'] });
      mirror(link);
    });
    enforce();
  }]);
})();
