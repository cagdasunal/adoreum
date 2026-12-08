/* SOURCE OF THE POLICIES TEMPLATE CALLBACK (ADR-067; OL-118 concept section 6.1). It runs after Finsweet fs-toc has built the contents list.
   Only the minified bytes ship (policy-toc.min.js, built by scripts/site_deploy.py and served by GitHub Pages: site.json serving), on the
   template page before </body>, next to the fs-toc script tag. The 4 jobs:
   1. Reduced motion: a section jump is instant (scroll-behavior auto).
   2. A tap on any link of the contents list closes the dropdown.
   3. A contents link moves focus to its section (tabindex -1, preventScroll).
   4. The current contents link carries aria-current="location", mirrored from Webflow's w--current. */
(function () {
  if (window.__adoreumPolicyTocV1) return;
  window.__adoreumPolicyTocV1 = true;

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

    // Job 4: aria-current follows w--current
    const observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        mirror(record.target);
      });
    });
    document.querySelectorAll('.policy_toc-link').forEach(function (link) {
      observer.observe(link, { attributes: true, attributeFilter: ['class'] });
      mirror(link);
    });
  }]);
})();
