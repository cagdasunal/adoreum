/* Adoreum motion (ADR-146, ADR-148; .team/ADR/manager/plan-motion-2026-12-10.md). Readable source; build.sh minifies it to
   shared/adoreum-motion.min.js. ONE head script, loaded WITHOUT defer: the loader layer shows from the first paint.

   ADR-148 (one head script, v3 live): the three local helpers are folded in, so the live Webflow site needs nothing else.
   - The script builds the loader markup itself (the markup of the former partial, now docs/archive/loader.html: same classes, same layers, same images) as the
     FIRST child of the body, the moment the body exists, only for the layer it will play (nothing when the layer is `off`). A page that
     already carries a .loader_component (an old local page) uses it and the script creates nothing.
   - The former motion.css class rules (now docs/archive/motion.css) are element styles set by this script on the elements it creates (no style element, no CSS rule, no CSS variables).
     The panel colour comes from the page path (the LOADER_COLOURS pairs of cms/build-site.py; an unknown path is grey).
   - The images come from the folder of this script's own URL (live: the splash-*.svg files next to it; local: shared/ -> ../assets/).
   - Fail open: nothing is hidden before this script runs; if the play throws, the loader is removed and every hold cleared.
   - The scroll reveals (they were in shared/runtime-preview.js) run from here, once the document is parsed.

   What it does:
   1. Decides the layer once, before the body is read: `splash` on the first page of a visit and on a reload (the referrer is not this site,
      and the page was not reached with back/forward), `page` on every later page, `off` under "reduce motion" or without element.animate. No cookie
      and no storage: the decision is written to the html element only (data-adr-motion), so the cookie table does not change.
   2. Watches the document as it is parsed; the moment the body exists it builds the loader (or finds the page's own) and shows the
      chosen layer (.loader_splash or .loader_page); a visitor or crawler without JavaScript, or with reduced motion, gets no layer at all.
   3. Plays that layer: no style element and no CSS rule are written. Splash (ADR-147 round 4): the page's own nav on the panel's centre
      line as Figma 1:1023 draws it, the big logo above it in its centre column; every letter a free body (falls, bounces, rolls, hops home,
      reacts to the pointer on its own); then the nav slides up, the big logo flies into the nav logo and the panel closes into the nav bar
      (7.8 s). Page transitions: leaving fades the content out (0.34 s); arriving, the page panel fades away as the content rises (0.9 s),
      the nav standing still. A click (pointer down), any key or the wheel ends the splash or the panel at once.
      The loader is removed when it ends. The nav logo on every page is drawn live (SVG, letters as mask holes) with the same free letters.
      ADR-168 (v6, BugHerd #9, #10): the nav logo's letters react to the pointer only while it is over the nav bar (.nav_bar), and a letter that has
      settled is set exactly home (x, y and angle 0); the splash letters stop drifting and ease exactly home in the last SPLASH_REST ms before the fly-up.
      ADR-169 (v7, BugHerd #10): the splash holds 1.5 s longer for people to play with the letters: the fly-up starts at 6.4 s (exitAt), not 4.9 s.
      Per-frame values are runtime values: SVG transform attributes, and element.animate holds on the nav while the splash runs.
   4. Starts Lenis (bundled below, MIT licence kept): wheel only (lerp 0.1), touch stays native, anchor links stay with webflow.js
      (anchors off), nested scroll areas (the open nav room, dropdown lists) keep their own scroll (allowNestedScroll).
   5. Scroll reveals (moved here from runtime-preview.js, ADR-148; Lift since v5, ADR-149 direction C): see startReveals. */
(function () {
  if (window.__adoreumMotionLiveV7) return;
  window.__adoreumMotionLiveV7 = true;
  /* The script's own URL, read now: document.currentScript is only set while the script runs its first synchronous pass. */
  const scriptSrc = (document.currentScript && document.currentScript.src) || '';

  const root = document.documentElement;
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const canAnimate = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

  const fromThisSite = function () {
    if (!document.referrer) return false;
    try {
      return new URL(document.referrer).origin === window.location.origin;
    } catch (e) {
      return false;
    }
  };

  const navigationType = function () {
    const entries = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation') : [];
    return entries.length ? entries[0].type : 'navigate';
  };

  const decide = function () {
    if (reduced || !canAnimate) return 'off';
    const type = navigationType();
    /* ADR-147 round 5: a reload plays the splash again (his review reloads), whatever page it came from (a reload keeps its first
       referrer); back/forward and links inside the site get the page panel. */
    if (type === 'reload') return 'splash';
    if (fromThisSite() || type === 'back_forward') return 'page';
    return 'splash';
  };

  const state = decide();
  root.setAttribute('data-adr-motion', state);
  if (state === 'off') return;

  const LAYER = { splash: 'loader_splash', page: 'loader_page' };
  const EASE_LIFT = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const COLOUR = { 'is-pink': '#ec489c', 'is-grey': '#e9e9e9', 'is-brown': '#3a2828', 'is-white': '#ffffff' };

  /* The Figma logo (splash-logo-01.svg) split into its triangle and its 7 letters. In the 3 Figma arrangements every letter is the same shape,
     only shifted (fitted from splash-logo-01/02/03.svg: rotation 0, error under 0.002 units), so `poses` holds each letter's shift for 01, 02, 03
     and `p` the letter's centre in 01. */
  const LOGO = {
    w: 239.753,
    h: 210.469,
    triangle: 'M110.621 5.34375C114.735 -1.78115 125.019 -1.78135 129.133 5.34375L238.306 194.437C242.419 201.562 237.276 210.469 229.049 210.469H10.7041C2.47654 210.469 -2.66554 201.562 1.44824 194.437L110.621 5.34375Z',
    letters: [
      { d: 'M98.1123 44.2129L106.874 45.7598L110.896 39.126L124.858 41.5908L126.365 49.2012L135.268 50.7725L127.661 15.3193L117.307 13.4912L98.1123 44.2129Z M123.277 33.5811L115.125 32.1416L121.054 22.3662L123.277 33.5811Z', p: [117.553, 35.797], poses: [[0.0, 0.0], [-21.11, 67.87], [35.89, 64.87]] },
      { d: 'M117.365 69.7627C113.728 60.559 104.917 56.7759 95.3154 60.5703L83.501 65.2393L95.7412 96.2139L107.556 91.5449C117.158 87.7504 121.002 78.9664 117.365 69.7627Z M97.6709 67.8252C102.671 65.8494 107.089 67.8377 109.135 73.0146C111.181 78.1918 109.316 82.6637 104.315 84.6396L100.775 86.0381L94.1309 69.2236L97.6709 67.8252Z', p: [105.38, 74.013], poses: [[0.0, 0.0], [-40.5, 61.73], [27.5, 58.73]] },
      { d: 'M143.424 55.3174C133.337 53.9284 124.749 60.1421 123.412 69.8516C122.075 79.5611 128.664 87.8647 138.75 89.2539C148.648 90.6169 157.095 84.3842 158.433 74.6748C159.77 64.9652 153.322 56.6805 143.424 55.3174Z M132.367 71.085C133.101 65.7589 137.076 62.7043 142.308 63.4248C147.351 64.1194 150.21 68.1154 149.477 73.4414C148.743 78.7672 144.91 81.8417 139.867 81.1475C134.635 80.427 131.634 76.4111 132.367 71.085Z', p: [140.737, 71.573], poses: [[0.0, 0.0], [-1.07, 56.12], [39.93, 66.12]] },
      { d: 'M61.2334 122.747L69.2441 123.867L70.667 113.689L73.8242 114.131L79.1387 125.251L88.8457 126.607L82.5977 113.916C87.298 112.94 90.4306 109.774 91.1289 104.779C92.0773 97.9941 87.8023 92.8328 79.9805 91.7393L65.8447 89.7627L61.2334 122.747Z M77.8027 99.0732C81.4779 99.5871 83.2118 101.271 82.8232 104.051C82.4346 106.831 80.2985 108.022 76.623 107.508L71.6289 106.81L72.8076 98.375L77.8027 99.0732Z', p: [78.73, 107.735], poses: [[0.0, 0.0], [-41.23, 77.24], [11.77, 25.24]] },
      { d: 'M93.2422 107.592L100.164 140.17L121.852 135.562L120.27 128.115L106.68 131.003L105.444 125.186L118.242 122.466L116.749 115.438L103.951 118.157L102.923 113.317L116.512 110.43L114.93 102.983L93.2422 107.592Z', p: [108.785, 119.847], poses: [[0.0, 0.0], [-36.24, 56.02], [0.76, 59.02]] },
      { d: 'M126.382 111.314C122.418 118.582 125.031 126.511 132.8 130.748C140.569 134.985 148.649 132.889 152.613 125.621L162.091 108.244L154.446 104.075L145.106 121.201C143.307 124.501 140.06 125.386 136.719 123.563C133.377 121.741 132.362 118.532 134.162 115.232L143.502 98.1064L135.858 93.9375L126.382 111.314Z', p: [138.728, 118.236], poses: [[0.0, 0.0], [-29.68, 53.06], [10.32, 62.06]] },
      { d: 'M170.275 120.38L176.354 142.19L157.533 129.634L148.909 135.896L168.479 162.845L175.024 158.092L161.688 139.729L179.017 151.606L179.006 151.673L184.55 147.646L178.449 127.263L191.925 145.818L198.47 141.065L178.899 114.117L170.275 120.38Z', p: [174.59, 139.222], poses: [[0.0, 0.0], [-18.91, 41.88], [27.09, 42.88]] }
    ]
  };

  /* Round 4 (ADR-147; his notes 00:2x: "the letters move all together but each of the letters must move free. Like they are rolling etc.
     Also the splash must show the top navigation as it is on Figma. Splash must run smoother and slower").
     The splash IS the page's own nav, placed as Figma 1:1023 draws it: the nav row on the screen's centre line (links left, account right),
     its bar see-through and its small logo hidden, and the big logo in the centre column with its centre 28 of 1080 px above the row's.
     Every letter is a free body with its own weight, bounce and rolling radius (CHAR): it falls into the triangle under gravity and bounces on
     the triangle's floor (Figma arrangement 02), rolls along the floor to arrangement 03 turning as it rolls, then hops up into the logo
     (arrangement 01), some with a flip, and settles. Near the pointer a letter is knocked away and rolls; every letter leans towards the
     pointer at its own pace. At 6.4 s, on time, the nav slides up to its place, the big logo flies into the small logo's box and the panel
     closes upwards into the nav bar (1.4 s): 7.8 s in all (ADR-169, the longer hold of BugHerd #10; round 7, his 01:47 "The letters must appear
     faster": the first letter falls at 0.15 s, 0.11 s apart; round 6: reach 95 units, push 60, pointer speed 3.4x, leans 0.9x / 1.5x). The nav logo on every page uses the same free letters while the page is used.
     The pointer effect needs a fine pointer that can hover (touch screens keep the image logo); reduced motion gets none of it. */
  const SPLASH = { fadeIn: 700, dropAt: 150, dropGap: 110, rollAt: 1900, rollGap: 90, hopAt: 3100, hopGap: 90, exitAt: 6400, exitMs: 1400 };
  /* ADR-168 (BugHerd #10): in this last stretch before the fly-up the splash letters stop drifting and reacting and ease exactly home (SPLASH above is unchanged). */
  const SPLASH_REST = 700;
  const EASE_EXIT = 'cubic-bezier(0.45, 0, 0.15, 1)';
  const GRAVITY = 1500;
  /* Each letter's body, A D O R E U M: spring stiffness and damping ratio (how it settles), bounce (restitution on the floor), rolling
     radius in logo units, lean (how far it leans to the pointer, logo units), flip (+1 / -1: one turn on the hop home, 0: none), and its order in the drop, the roll and the hop. */
  const CHAR = [
    { stiff: 110, zeta: 0.45, bounce: 0.42, radius: 17, flip: 1, drop: 1, roll: 6, hop: 0, lean: 18 },
    { stiff: 85, zeta: 0.38, bounce: 0.5, radius: 19, flip: 0, drop: 5, roll: 4, hop: 2, lean: 10 },
    { stiff: 70, zeta: 0.32, bounce: 0.55, radius: 18, flip: -1, drop: 2, roll: 5, hop: 1, lean: 26 },
    { stiff: 150, zeta: 0.6, bounce: 0.3, radius: 16, flip: 0, drop: 3, roll: 0, hop: 4, lean: 12 },
    { stiff: 130, zeta: 0.55, bounce: 0.36, radius: 15, flip: 0, drop: 6, roll: 2, hop: 3, lean: 8 },
    { stiff: 95, zeta: 0.42, bounce: 0.46, radius: 18, flip: 1, drop: 4, roll: 1, hop: 5, lean: 20 },
    { stiff: 160, zeta: 0.66, bounce: 0.28, radius: 21, flip: 0, drop: 0, roll: 3, hop: 6, lean: 14 }
  ];
  const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  const clamp = function (v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  };

  /* The pointer, shared by the splash and the nav logo: viewport coordinates and when it last moved; null once it leaves the window. */
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, on: false, at: -Infinity };
  const listeners = [];
  if (fine) {
    window.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      const now = performance.now();
      const gap = Math.max(8, now - pointer.at);
      if (pointer.on && gap < 120) {
        pointer.vx += ((event.clientX - pointer.x) / gap * 1000 - pointer.vx) * 0.5;
        pointer.vy += ((event.clientY - pointer.y) / gap * 1000 - pointer.vy) * 0.5;
      } else {
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.on = true;
      pointer.at = now;
      listeners.forEach(function (fn) {
        fn();
      });
    }, { passive: true });
    document.addEventListener('mouseout', function (event) {
      if (!event.relatedTarget) pointer.on = false;
    }, { passive: true });
  }

  /* The logo as an SVG: the triangle in the logo colour with the 7 letters as real holes (an SVG mask), so it works on any background. */
  let masks = 0;
  const drawLogo = function (ink, className) {
    masks += 1;
    const id = 'adr-logo-holes-' + masks;
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '0 0 ' + LOGO.w + ' ' + LOGO.h);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const mask = document.createElementNS(SVGNS, 'mask');
    mask.setAttribute('id', id);
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    ['x', 'y', 'width', 'height'].forEach(function (k, n) {
      mask.setAttribute(k, String([-120, -240, 480, 560][n]));
    });
    const sheet = document.createElementNS(SVGNS, 'rect');
    ['x', 'y', 'width', 'height'].forEach(function (k, n) {
      sheet.setAttribute(k, String([-120, -240, 480, 560][n]));
    });
    sheet.setAttribute('fill', '#ffffff');
    mask.appendChild(sheet);
    const letters = LOGO.letters.map(function (l, i) {
      const el = document.createElementNS(SVGNS, 'path');
      el.setAttribute('d', l.d);
      el.setAttribute('fill', '#000000');
      el.setAttribute('fill-rule', 'evenodd');
      mask.appendChild(el);
      return { el: el, l: l, i: i, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, lag: 0.55 + ((i * 3) % 7) / 7 };
    });
    const defs = document.createElementNS(SVGNS, 'defs');
    defs.appendChild(mask);
    svg.appendChild(defs);
    const tri = document.createElementNS(SVGNS, 'path');
    tri.setAttribute('d', LOGO.triangle);
    tri.setAttribute('fill', ink);
    tri.setAttribute('mask', 'url(#' + id + ')');
    svg.appendChild(tri);
    return { svg: svg, letters: letters };
  };

  const render = function (s) {
    const cx = s.l.p[0];
    const cy = s.l.p[1];
    s.el.setAttribute('transform', 'translate(' + (s.x + cx).toFixed(2) + ' ' + (s.y + cy).toFixed(2) + ') rotate(' + s.r.toFixed(2) + ') translate(' + (-cx) + ' ' + (-cy) + ')');
  };
  /* ADR-168: a letter exactly home. Written without render's 2-decimal rounding, so translate(cx cy) and translate(-cx -cy) cancel exactly (x, y, angle 0). */
  const rest = function (s) {
    const cx = s.l.p[0];
    const cy = s.l.p[1];
    s.el.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') rotate(0) translate(' + (-cx) + ' ' + (-cy) + ')');
  };
  const upright = function (s) {
    return Math.round(s.r / 360) * 360;
  };

  /* The pointer in a logo's units (position and speed), or null when there is none. */
  const pointerIn = function (box) {
    if (!pointer.on || !box.width) return null;
    const k = LOGO.w / box.width;
    const fresh = Math.max(0, 1 - (performance.now() - pointer.at) / 160);
    return { x: (pointer.x - box.left) * k, y: (pointer.y - box.top) * LOGO.h / box.height, vx: pointer.vx * k * fresh, vy: pointer.vy * k * fresh };
  };

  /* A letter at home, free: a spring to its place with its own stiffness and damping; within reach of the pointer it is knocked away and
     takes some of the pointer's speed, otherwise it leans towards the pointer by its own amount. Its angle rolls with its sideways speed
     and springs back upright. `amp` scales the lean (the nav logo is small, so it leans further in logo units). Returns true while it moves. */
  const settle = function (s, c, p, dt, amp, drift, t) {
    let ax = 0;
    let ay = 0;
    if (drift) {
      ax += Math.sin(t / (820 + s.i * 90) + s.i * 2.1) * 1.8;
      ay += Math.cos(t / (700 + s.i * 70) + s.i * 1.3) * 1.5;
    }
    if (p) {
      const dx = s.l.p[0] + s.x - p.x;
      const dy = s.l.p[1] + s.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const reach = 95;
      if (d < reach) {
        const f = (1 - d / reach) * (1 - d / reach);
        ax += dx / d * f * 60;
        ay += dy / d * f * 60;
        s.vx += p.vx * f * 3.4 * dt;
        s.vy += p.vy * f * 3.4 * dt;
      } else {
        ax -= dx / d * c.lean * amp;
        ay -= dy / d * c.lean * amp * 0.7;
      }
    }
    const b = 2 * c.zeta * Math.sqrt(c.stiff);
    s.vx += (c.stiff * (ax - s.x) - b * s.vx) * dt;
    s.vy += (c.stiff * (ay - s.y) - b * s.vy) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const roll = s.vx / c.radius * 57.3;
    s.vr += ((roll - s.vr) * 9 + (upright(s) - s.r) * 26) * dt;
    s.r += s.vr * dt;
    const moving = Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vr) > 0.05 || Math.abs(ax - s.x) + Math.abs(ay - s.y) > 0.05;
    /* ADR-168: with nothing pulling it (no pointer, no drift) a letter that has stopped is set exactly home, not left a fraction off. */
    if (!moving && !p && !drift) {
      s.x = 0;
      s.y = 0;
      s.r = 0;
      s.vx = 0;
      s.vy = 0;
      s.vr = 0;
      rest(s);
      return false;
    }
    render(s);
    return moving;
  };

  /* The nav logo, live on every page: the image is swapped for the drawn logo, whose free letters lean towards the pointer, get knocked
     when it passes over them, and roll. The loop runs only while something moves. */
  const navLogo = { live: null, held: false };
  const liveNavLogo = function (nav) {
    if (!fine) return;
    const link = nav.querySelector('.nav_logo-link');
    const img = link && link.querySelector('.nav_logo');
    if (!img) return;
    /* The ink follows the image the page shows: the brown bars use logo-nav-on-brown.svg (pink ink). Live, the link has Webflow variant
       classes, not is-pink, so the class cannot tell. */
    const ink = /on-brown/.test(img.getAttribute('src') || '') ? COLOUR['is-pink'] : COLOUR['is-brown'];
    const logo = drawLogo(ink, 'nav_logo');
    /* The link keeps its accessible name: the image's alt moves to the link before the image is hidden (the drawn logo is aria-hidden). */
    if (!link.getAttribute('aria-label')) link.setAttribute('aria-label', img.getAttribute('alt') || 'Adoreum');
    img.hidden = true;
    link.appendChild(logo.svg);
    let raf = 0;
    let prev = 0;
    /* ADR-168 (BugHerd #9): the letters react only while the pointer is over the nav bar; anywhere else the logo is still and holds its exact form. */
    const bar = nav.querySelector('.nav_bar') || nav;
    const overBar = function () {
      if (!pointer.on) return false;
      const box = bar.getBoundingClientRect();
      return pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom;
    };
    const frame = function (now) {
      const dt = Math.min(0.034, (now - prev) / 1000);
      prev = now;
      const p = navLogo.held || !overBar() ? null : pointerIn(logo.svg.getBoundingClientRect());
      let moving = false;
      logo.letters.forEach(function (s) {
        if (settle(s, CHAR[s.i], p, dt, 1.5, false, now)) moving = true;
      });
      raf = moving || performance.now() - pointer.at < 250 ? requestAnimationFrame(frame) : 0;
    };
    const wake = function () {
      if (raf) return;
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    };
    listeners.push(wake);
    document.addEventListener('mouseout', wake, { passive: true });
    navLogo.live = { link: link, svg: logo.svg, wake: wake };
  };

  /* ADR-148: the loader built by the script (the markup of the former partial, now docs/archive/loader.html; the motion.css rules, now docs/archive/motion.css, as element styles). */
  const PANEL = { pink: 'is-pink', grey: 'is-grey', brown: 'is-brown', white: 'is-white' };
  /* The page path: a live path ('/about', '/team/ben-whattam') or a local one ('/sites/adoreum/pages/about/index.html'). */
  const pagePath = function () {
    let path = window.location.pathname.replace(/\/index\.html$/, '');
    const at = path.indexOf('/pages/');
    if (at >= 0) path = path.slice(at + 6);
    path = path.replace(/\/+$/, '');
    return path || '/';
  };
  /* The pairs of the former LOADER_COLOURS (ADR-093), by live path (docs/sitemap.md) and local folder; an unknown path is grey.
     The live 404 answers any unknown URL, so it is known by its Webflow page id (the html element's data-wf-page, set before this runs). */
  const PAGE_404 = '6b13a967a1de8eb0a011aedf';
  const loaderColour = function () {
    const path = pagePath();
    if (root.getAttribute('data-wf-page') === PAGE_404) return 'pink';
    if (['/', '/home', '/404'].indexOf(path) >= 0) return 'pink';
    const brown = ['/contact', '/register', '/login', '/loginpass', '/forgotten-password', '/reset-password', '/password-updated'];
    if (brown.indexOf(path) >= 0 || path.indexOf('/password/') === 0) return 'brown';
    if (path === '/style-guide') return 'white';
    return 'grey';
  };
  /* The folder of this script; the local copy sits in shared/, whose images are in the sibling assets/ folder. */
  const imageBase = function () {
    try {
      const base = new URL('.', scriptSrc || window.location.href).href;
      return /\/shared\/$/.test(base) ? new URL('../assets/', base).href : base;
    } catch (e) {
      return '';
    }
  };
  const styled = function (tag, className, rules) {
    const el = document.createElement(tag);
    if (className) el.setAttribute('class', className);
    Object.keys(rules || {}).forEach(function (name) {
      el.style.setProperty(name, rules[name]);
    });
    return el;
  };
  const FILL = { position: 'fixed', top: '0px', right: '0px', bottom: '0px', left: '0px', 'z-index': '99', display: 'block' };
  /* Only the layer that will play is made: the splash (3 logo images) or the page panel (1). Under the nav (z-index 100). */
  const buildLoader = function () {
    const colour = loaderColour();
    const suffix = colour === 'brown' ? '-pink' : '';
    const base = imageBase();
    const phone = window.matchMedia ? window.matchMedia('(max-width: 479px)') : null;
    const small = !!(phone && phone.matches);
    const component = styled('div', 'loader_component', { position: 'relative' });
    component.setAttribute('aria-hidden', 'true');
    const isPage = state === 'page';
    const rules = isPage ? Object.assign({ 'pointer-events': 'none' }, FILL) : FILL;
    const layer = styled('div', isPage ? 'loader_page' : 'loader_splash', rules);
    const panel = styled('div', 'loader_panel is-' + colour, {
      display: 'flex', width: '100%', height: '100%', 'justify-content': 'center', 'align-items': 'center', 'background-color': COLOUR['is-' + colour]
    });
    const logo = styled('div', 'loader_logo', { position: 'relative', width: small ? '10rem' : '15rem', height: small ? '8.75rem' : '13.125rem' });
    for (let n = 1; n <= (isPage ? 1 : 3); n += 1) {
      const img = styled('img', 'loader_logo-image' + (n > 1 ? ' is-next' : ''), {
        position: 'absolute', top: '0px', left: '0px', width: '100%', height: '100%'
      });
      if (n > 1) img.style.setProperty('opacity', '0');
      img.setAttribute('src', base + 'splash-logo-0' + n + suffix + '.svg');
      img.setAttribute('width', '240');
      img.setAttribute('height', '210');
      img.setAttribute('alt', '');
      logo.appendChild(img);
    }
    panel.appendChild(logo);
    layer.appendChild(panel);
    component.appendChild(layer);
    document.body.insertBefore(component, document.body.firstChild);
    /* The logo size follows the 479px edge while the loader is there, as the old motion.css rule did on a resize. */
    if (phone) {
      const resize = function () {
        if (!component.isConnected) {
          if (phone.removeEventListener) phone.removeEventListener('change', resize);
          else if (phone.removeListener) phone.removeListener(resize);
          return;
        }
        logo.style.setProperty('width', phone.matches ? '10rem' : '15rem');
        logo.style.setProperty('height', phone.matches ? '8.75rem' : '13.125rem');
      };
      if (phone.addEventListener) phone.addEventListener('change', resize);
      else if (phone.addListener) phone.addListener(resize);
    }
    return component;
  };

  /* The splash: the panel and the big logo from the first paint; the nav joins as soon as it is parsed (veiled), and is placed in the
     first animation frame. */
  const playSplash = function (layer) {
    const panel = layer.querySelector('.loader_panel');
    const big = layer.querySelector('.loader_logo');
    let colour = 'is-pink';
    Object.keys(COLOUR).forEach(function (c) {
      if (panel && panel.classList.contains(c)) colour = c;
    });
    const ink = colour === 'is-brown' ? COLOUR['is-pink'] : COLOUR['is-brown'];
    const held = [];
    const moving = [];
    let raf = 0;
    let finish = null;
    const done = new Promise(function (resolve) {
      finish = resolve;
    });
    let nav = null;
    let pending = null;
    let veil = null;
    let navY = 0;
    let fit = 1;
    let shift = 0;
    let exiting = false;

    let logo = null;
    if (big) {
      logo = drawLogo(ink, 'loader_logo-art');
      [['position', 'absolute'], ['top', '0px'], ['left', '0px'], ['width', '100%'], ['height', '100%'], ['overflow', 'visible']].forEach(function (rule) {
        logo.svg.style.setProperty(rule[0], rule[1]);
      });
      logo.letters.forEach(function (s) {
        s.x = s.l.poses[1][0] + (((s.i * 37) % 61) - 30);
        s.y = -230 - s.i * 12;
        s.vr = (s.i % 2 ? 1 : -1) * 140;
        s.phase = 'wait';
        render(s);
      });
      big.querySelectorAll('.loader_logo-image').forEach(function (img) {
        img.hidden = true;
      });
      big.appendChild(logo.svg);
      moving.push(logo.svg.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: SPLASH.fadeIn, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }));
    }

    const hold = function (el, frames) {
      const a = el.animate([frames, frames], { duration: 1, fill: 'forwards' });
      held.push(a);
      return a;
    };
    /* At parse time the nav is only veiled: its place is measured in the first animation frame, when the page's stylesheets apply (the
       browser runs no frame before them), and set before that frame is painted. */
    const attachNav = function (navEl) {
      if (exiting || nav || pending) return;
      pending = navEl;
      veil = hold(navEl, { opacity: 0 });
    };
    /* Figma 1:1023: the nav row on the screen's centre line; the big logo in the centre column, its centre 0.133 of its height above the row's
       (28 of 210 px), sized to the free space between the links and the account (2.5rem clear each side) and to half the screen's height;
       where that space is under 80% of the logo, the logo sits just above the row instead. */
    const placeNav = function (navEl) {
      if (exiting || nav) return;
      const link = navEl.querySelector('.nav_logo-link');
      const bar = navEl.querySelector('.nav_bar');
      if (!link || !bar) return;
      nav = navEl;
      const row = bar.getBoundingClientRect();
      navY = Math.round(window.innerHeight / 2 - (row.top + row.height / 2));
      hold(nav, { transform: 'translateY(' + navY + 'px)' });
      hold(bar, { backgroundColor: 'transparent' });
      hold(link, { opacity: 0 });
      if (big) {
        const cx = window.innerWidth / 2;
        const seen = function (el) {
          const r = el ? el.getBoundingClientRect() : null;
          return r && r.width ? r : null;
        };
        const links = seen(navEl.querySelector('.nav_links'));
        const account = seen(navEl.querySelector('.nav_account-links')) || seen(navEl.querySelector('.nav_button'));
        const half = Math.min(links ? cx - links.right : cx, account ? account.left - cx : cx) - 40;
        const own = big.getBoundingClientRect();
        const side = 2 * half / own.width;
        if (side >= 0.8) {
          fit = Math.min(1, side, window.innerHeight * 0.5 / own.height);
          shift = -Math.round(own.height * fit * 0.133);
        } else {
          /* Too little room beside the links (a narrow screen): the logo keeps its size and sits just above the row instead. */
          fit = clamp(window.innerHeight * 0.36 / own.height, 0.5, 1);
          shift = -Math.round(own.height * fit / 2 + row.height / 2 + 16);
        }
        hold(big, { transform: 'translate(0px, ' + shift + 'px) scale(' + fit.toFixed(4) + ')' });
      }
      [navEl.querySelector('.nav_start'), navEl.querySelector('.nav_account')].forEach(function (part, n) {
        if (!part) return;
        moving.push(part.animate([{ opacity: 0, transform: 'translateY(0.5rem)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 1000, delay: 150 + n * 120, fill: 'backwards', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }));
      });
    };

    /* The exit: the nav slides up to its place, the big logo flies into the small logo's box, the panel closes up into the nav bar band. */
    const exit = function () {
      exiting = true;
      startHero(350);
      const out = [];
      const opts = { duration: SPLASH.exitMs, fill: 'forwards', easing: EASE_EXIT };
      if (nav) {
        const link = nav.querySelector('.nav_logo-link');
        const target = (link.querySelector('svg.nav_logo') || link.querySelector('.nav_logo') || link).getBoundingClientRect();
        const bar = nav.querySelector('.nav_bar').getBoundingClientRect();
        out.push(nav.animate([{ transform: 'translateY(' + navY + 'px)' }, { transform: 'translateY(0px)' }], opts));
        out.push(layer.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: 'inset(0px 0px ' + Math.max(0, window.innerHeight - (bar.bottom - navY)) + 'px 0px)' }], opts));
        if (big) {
          const from = big.getBoundingClientRect();
          const dx = target.left + target.width / 2 - (from.left + from.width / 2);
          const dy = target.top - navY + target.height / 2 - (from.top + from.height / 2);
          const end = target.width / (from.width / fit);
          out.push(big.animate([{ transform: 'translate(0px, ' + shift + 'px) scale(' + fit.toFixed(4) + ')' },
            { transform: 'translate(' + dx.toFixed(1) + 'px, ' + (shift + dy).toFixed(1) + 'px) scale(' + end.toFixed(4) + ')' }], opts));
        }
      } else {
        out.push(layer.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: SPLASH.exitMs, fill: 'forwards', easing: EASE_LIFT }));
      }
      moving.push.apply(moving, out);
      out[0].finished.then(finish, function () {});
    };

    /* One letter of the splash at time t: wait above the triangle, fall under gravity and bounce on the floor (arrangement 02), roll along
       the floor to arrangement 03 turning as it rolls, hop home (arrangement 01) on an arc, some with a flip, then settle free. */
    const fly = function (s, c, t, dt, p) {
      const at = {
        drop: SPLASH.dropAt + c.drop * SPLASH.dropGap,
        roll: SPLASH.rollAt + c.roll * SPLASH.rollGap,
        hop: SPLASH.hopAt + c.hop * SPLASH.hopGap
      };
      const p2 = s.l.poses[1];
      const p3 = s.l.poses[2];
      if (t < at.drop) return;
      if (t < at.hop) {
        const rolling = t >= at.roll;
        const tx = rolling ? p3[0] : p2[0];
        const k = rolling ? 8 + c.stiff * 0.045 : c.stiff * 0.3;
        const b = 2 * (rolling ? 0.95 : 0.7) * Math.sqrt(k);
        s.vx += (k * (tx - s.x) - b * s.vx) * dt;
        s.x += s.vx * dt;
        const span = p3[0] - p2[0];
        const floor = rolling && span ? p2[1] + (p3[1] - p2[1]) * clamp((s.x - p2[0]) / span, 0, 1) : p2[1];
        s.vy += GRAVITY * dt;
        s.y += s.vy * dt;
        if (s.y >= floor) {
          s.y = floor;
          if (s.vy > 0) s.vy = s.vy > 70 ? -s.vy * c.bounce : 0;
        }
        if (s.y >= floor - 0.5) {
          s.vr = s.vx / c.radius * 57.3;
        } else {
          s.vr *= 1 - Math.min(1, dt * 0.6);
        }
        s.r += s.vr * dt;
        s.phase = 'floor';
        render(s);
        return;
      }
      if (s.phase !== 'fly' && s.phase !== 'home') {
        const T = 0.8 + (s.i % 3) * 0.08;
        s.phase = 'fly';
        s.land = t + T * 1000;
        s.vx = -s.x / T;
        s.vy = (-s.y - 0.5 * GRAVITY * T * T) / T;
        s.vr = (upright(s) + c.flip * 360 - s.r) / T;
      }
      if (s.phase === 'fly') {
        s.vy += GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += s.vr * dt;
        if (t >= s.land) s.phase = 'home';
        render(s);
        return;
      }
      if (t >= SPLASH.exitAt - SPLASH_REST) {
        const home = upright(s);
        const k = 1 - Math.exp(-dt * 24);
        s.x -= s.x * k;
        s.y -= s.y * k;
        s.r -= (s.r - home) * k;
        s.vx = 0;
        s.vy = 0;
        s.vr = 0;
        if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.r - home) < 0.05) {
          s.x = 0;
          s.y = 0;
          s.r = 0;
          rest(s);
        } else {
          render(s);
        }
        return;
      }
      settle(s, c, exiting ? null : p, dt, 0.9, !exiting && (!pointer.on || performance.now() - pointer.at > 1000), t);
    };

    let start = null;
    let prev = 0;
    const frame = function (now) {
      try {
      if (start === null) {
        start = now;
        prev = now;
      }
      const t = now - start;
      const dt = Math.min(0.034, (now - prev) / 1000);
      prev = now;
      if (pending) {
        placeNav(pending);
        pending = null;
        if (veil) veil.cancel();
      }
      if (logo) {
        const p = pointerIn(logo.svg.getBoundingClientRect());
        logo.letters.forEach(function (s) {
          fly(s, CHAR[s.i], t, dt, p);
        });
      }
      if (!exiting && t >= SPLASH.exitAt) exit();
      raf = requestAnimationFrame(frame);
      } catch (e) {
        /* Fail open: a frame that throws ends the splash (the loader is removed, the holds cleared). */
        finish();
      }
    };
    raf = requestAnimationFrame(frame);

    return {
      done: done,
      attachNav: attachNav,
      stop: function () {
        cancelAnimationFrame(raf);
        moving.concat(held).forEach(function (a) {
          a.cancel();
        });
      }
    };
  };
  /* Page transitions (ADR-147 round 5, his 01:0x: "I also want page transitions but very smooth and ux friendly"): a soft fade-through
     with the nav standing still. Leaving: a click on a link to another page of the site fades the page's content (main and footer) out and
     lifts it 0.75rem (0.34 s), then goes. Arriving: the page panel (the page's hero colour, under the nav) fades away (0.7 s) while the
     content rises 1.25rem into place (0.9 s); no logo on it, the nav's own logo stays in view. */
  const playPage = function (layer) {
    const logo = layer.querySelector('.loader_logo');
    if (logo) logo.hidden = true;
    const out = [layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 60, fill: 'both', easing: 'cubic-bezier(0.33, 1, 0.68, 1)' })];
    startHero(150);
    requestAnimationFrame(function () {
      [document.querySelector('.main-wrapper'), document.querySelector('.footer_component')].forEach(function (el) {
        if (el) out.push(el.animate([{ transform: 'translateY(1.25rem)' }, { transform: 'translateY(0)' }], { duration: 900, fill: 'backwards', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }));
      });
    });
    return {
      done: out[0].finished,
      stop: function () {
        out.forEach(function (a) {
          a.cancel();
        });
      }
    };
  };

  const leaving = [];
  const leave = function (href) {
    [document.querySelector('.main-wrapper'), document.querySelector('.footer_component')].forEach(function (el) {
      if (el) leaving.push(el.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-0.75rem)' }], { duration: 340, fill: 'forwards', easing: 'cubic-bezier(0.5, 0, 0.75, 0)' }));
    });
    let gone = false;
    const go = function () {
      if (gone) return;
      gone = true;
      window.location.href = href;
      /* A navigation that never replaces this page (a cancelled "leave site?" prompt): the content comes back after 2 s. */
      setTimeout(function () {
        leaving.splice(0).forEach(function (a) {
          a.cancel();
        });
      }, 2000);
    };
    if (leaving.length) leaving[0].finished.then(go, go);
    setTimeout(go, 420);
  };
  /* Which clicks leave with the fade: a plain left click on a link to another page of this site, in this tab. Anchors on the same page,
     new tabs, downloads, other sites, mail and phone links, and Memberstack actions go as they always did. */
  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download') || link.hasAttribute('data-ms-action')) return;
    if (link.target && link.target !== '_self') return;
    let url = null;
    try {
      url = new URL(link.getAttribute('href'), window.location.href);
    } catch (e) {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    leave(url.href);
  });
  /* Back to a page kept in the browser's memory: show its content again. */
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    leaving.splice(0).forEach(function (a) {
      a.cancel();
    });
  });

  /* The hero on page load (ADR-147, his 01:30 notes on Membership: "1. You must animate these illustrations on page load. 2. same for
     titles"): the page's title (the main's first h1) rises 2.5rem out of a 12px blur (1.2 s), and its illustration (.hero_illustration, or
     .team-member_drawing on a team page) rises 3rem, turning from -6 degrees and growing from 90% with a small settle (1.5 s, 0.18 s after
     the title). Both are held at their start from the moment they are parsed, so they never show before they move, and play as the splash
     hands over to the nav, as a new page fades in, or at once when the splash is skipped. Style-guide specimens are left still. */
  const heroAnims = [];
  let heroStarted = false;
  let heroSeen = false;
  const holdHero = function () {
    if (heroSeen) return;
    const main = document.querySelector('.main-wrapper');
    if (!main) return;
    const free = function (el) {
      return el && !el.closest('.fs-styleguide_item') ? el : null;
    };
    const title = free(main.querySelector('h1'));
    const art = free(main.querySelector('.hero_illustration, .team-member_drawing'));
    if (!title || (!art && document.readyState === 'loading' && !main.nextSibling)) return;
    heroSeen = true;
    heroAnims.push(title.animate([{ opacity: 0, transform: 'translateY(2.5rem)', filter: 'blur(12px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }],
      { duration: 1200, fill: 'both', easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }));
    if (art) {
      heroAnims.push(art.animate([{ opacity: 0, transform: 'translateY(3rem) rotate(-6deg) scale(0.9)' }, { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)' }],
        { duration: 1500, delay: 180, fill: 'both', easing: 'cubic-bezier(0.34, 1.15, 0.64, 1)' }));
    }
    heroAnims.forEach(function (a) {
      a.pause();
      a.currentTime = 0;
    });
    /* A safety net: whatever happens to the loader, the hero never stays held. */
    setTimeout(function () {
      startHero(0);
    }, 12000);
    if (heroStarted) {
      heroStarted = false;
      startHero(0);
    }
  };
  const startHero = function (wait) {
    if (heroStarted) return;
    heroStarted = true;
    heroAnims.forEach(function (a) {
      a.effect.updateTiming({ delay: (a.effect.getTiming().delay || 0) + wait });
      a.play();
      a.finished.then(function () { a.cancel(); }, function () {});
    });
  };

  const SKIP = ['pointerdown', 'keydown', 'wheel'];
  let run = null;
  const play = function (loader) {
    const layer = loader.querySelector('.' + LAYER[state]);
    if (!layer) {
      loader.remove();
      startHero(0);
      return;
    }
    let ended = false;
    let safety = 0;
    /* The end, also the fail-open path: the loader goes, every hold is cleared, the hero and the nav logo are released. */
    const end = function () {
      if (ended) return;
      ended = true;
      clearTimeout(safety);
      SKIP.forEach(function (type) {
        window.removeEventListener(type, end, true);
      });
      if (run) {
        try {
          run.stop();
        } catch (e) {}
        run = null;
      }
      loader.remove();
      startHero(0);
      navLogo.held = false;
      if (navLogo.live) navLogo.live.wake();
    };
    try {
      layer.style.setProperty('display', 'block');
      run = state === 'splash' ? playSplash(layer) : playPage(layer);
      navLogo.held = state === 'splash';
      SKIP.forEach(function (type) {
        window.addEventListener(type, end, { capture: true, passive: true });
      });
      safety = setTimeout(end, 15000);
      run.done.then(end, end);
    } catch (e) {
      end();
    }
  };

  let lenisStarted = false;
  const startLenis = function () {
    if (lenisStarted) return;
    lenisStarted = true;
    const Lenis = createLenis();
    window.adoreumLenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      anchors: false,
      autoRaf: true,
      allowNestedScroll: true
    });
  };

  /* Scroll reveals: Lift (his pick 2026-12-12 14:11, "Lift is better", ADR-149 direction C; v5). A restrained fade and lift, long and quiet:
   - section headings (h2, h3, h4) move as a whole, rising 1.5rem over 1.8 s (in the policy bodies, rich text: 1rem over 1.3 s);
   - illustrations rise 2.5rem over 2 s; photos and cards rise 2rem over 1.8 s;
   - paragraphs, list items and buttons rise 1rem over 1.6 s (rich text: 0.75rem over 1.2 s), 0.16 s after their slot.
   All ease cubic-bezier(0.25, 1, 0.5, 1); no blur, no mask, no bounce, no parallax. Each plays once, when 12% into the screen; a batch
   entering together follows one after another, 160 ms apart (at most 800 ms). A piece the page jumps past (a fast flick, an anchor link)
   never enters the screen, so on scroll anything already above the screen plays at once. Only what starts below the first screen moves.
   The start state is set here, immediately before observing, and only where IntersectionObserver exists; if anything throws, the reveals
   are cancelled and the page shows (one reveal that throws as it plays is cancelled alone). This script returns at the top for reduced
   motion, so none of this runs there. The nav, the footer, forms, small icons and style-guide specimens stay still. */
  let revealsStarted = false;
  const startReveals = function () {
    if (revealsStarted || document.readyState === 'loading') return;
    revealsStarted = true;
    if (!('IntersectionObserver' in window)) return;
    const main = document.querySelector('.main-wrapper');
    if (!main) return;
    const reveals = new Map();
    let observer = null;
    let onScroll = null;
    try {
      const cards = '.team-card_component, .plans_column';
      const rich = '.w-richtext, .text-rich-text, .policy_body';
      const skip = '.w-form, .fs-styleguide_item, .policy_toc';
      const isHeading = function (el) {
        return /^H[2-4]$/.test(el.tagName);
      };
      const isArt = function (el) {
        return el.tagName === 'IMG' && /illustration|drawing/.test(el.className);
      };
      const targets = Array.from(main.querySelectorAll('h2, h3, h4, img, p, li, .button, ' + cards)).filter(function (el) {
        if (el.closest(skip)) return false;
        if (el.parentElement && el.parentElement.closest(cards)) return false;
        if (el.tagName === 'IMG' && (el.getAttribute('width') || 0) < 48 && el.getBoundingClientRect().width < 48) return false;
        if ((el.tagName === 'P' || el.tagName === 'LI') && el.closest('a, .button')) return false;
        if (el.tagName === 'P' && el.parentElement && el.parentElement.closest('li')) return false;
        if (isHeading(el) && el.parentElement && el.parentElement.closest('h1, h2, h3, h4')) return false;
        return el.getBoundingClientRect().top > window.innerHeight;
      });
      if (!targets.length) return;

      const EASE = 'cubic-bezier(0.25, 1, 0.5, 1)';
      const GAP = 160;
      const lift = function (rem) {
        return [{ opacity: 0, transform: 'translateY(' + rem + 'rem)' }, { opacity: 1, transform: 'translateY(0)' }];
      };
      const plan = function (el) {
        const inRich = !!el.closest(rich);
        if (isHeading(el)) return inRich ? { frames: lift(1), time: 1300, after: 0 } : { frames: lift(1.5), time: 1800, after: 0 };
        if (isArt(el)) return { frames: lift(2.5), time: 2000, after: 0 };
        if (el.tagName === 'IMG' || el.matches(cards)) return { frames: lift(2), time: 1800, after: 0 };
        return inRich ? { frames: lift(0.75), time: 1200, after: 160 } : { frames: lift(1), time: 1600, after: 160 };
      };

      /* Plays one piece; base = its slot in the batch that arrived together. A throw cancels that one reveal, so it shows. */
      const trigger = function (el, base) {
        const reveal = reveals.get(el);
        reveals.delete(el);
        if (!reveal) return;
        try {
          observer.unobserve(el);
          reveal.anim.effect.updateTiming({ delay: base + reveal.after });
          reveal.anim.play();
          reveal.anim.finished.then(function () { reveal.anim.cancel(); }, function () {});
        } catch (e) {
          try {
            reveal.anim.cancel();
          } catch (err) {}
        }
        if (!reveals.size && onScroll) window.removeEventListener('scroll', onScroll);
      };
      observer = new IntersectionObserver(function (entries) {
        let n = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || !reveals.has(entry.target)) return;
          trigger(entry.target, Math.min(n, 5) * GAP);
          n += 1;
        });
      }, { rootMargin: '0px 0px -12% 0px' });
      /* The start state (element.animate, paused at 0) is set right before each element is observed. */
      targets.forEach(function (el) {
        const p = plan(el);
        const anim = el.animate(p.frames, { duration: p.time, easing: EASE, fill: 'both' });
        anim.pause();
        anim.currentTime = 0;
        reveals.set(el, { anim: anim, after: p.after });
        observer.observe(el);
      });

      /* The fast-scroll sweep: once a frame while the page scrolls, anything whose bottom is above the screen plays at once. */
      let sweeping = false;
      const sweep = function () {
        sweeping = false;
        reveals.forEach(function (reveal, el) {
          if (el.getBoundingClientRect().bottom < 0) trigger(el, 0);
        });
      };
      onScroll = function () {
        if (sweeping) return;
        sweeping = true;
        requestAnimationFrame(sweep);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    } catch (e) {
      /* Fail open: nothing stays hidden. */
      if (observer) observer.disconnect();
      if (onScroll) window.removeEventListener('scroll', onScroll);
      reveals.forEach(function (reveal) {
        try {
          reveal.anim.cancel();
        } catch (err) {}
      });
      reveals.clear();
    }
  };

  /* True once there is nothing more to wait for: the loader is complete (the parser has written something after it, or the script built
     it itself), the nav is complete, or the document is parsed. Mutation callbacks run before the next paint, so the panel and the nav's
     place are set before they show. */
  let played = false;
  let navSeen = false;
  let made = null;
  const check = function () {
    const parsed = document.readyState !== 'loading';
    let loader = document.querySelector('.loader_component');
    if (!loader && !made && !played && document.body) {
      try {
        made = buildLoader();
        loader = made;
      } catch (e) {
        made = null;
        return false;
      }
    } else if (made && loader === made) {
      /* A loader of the page's own that arrived after ours: ours plays, the later one goes. */
      document.querySelectorAll('.loader_component').forEach(function (other) {
        if (other !== made) other.remove();
      });
    }
    if (loader && !played && (loader === made || loader.nextSibling || parsed)) {
      played = true;
      play(loader);
    }
    const nav = document.querySelector('.nav_sticky');
    if (nav && !navSeen && (nav.nextSibling || parsed)) {
      navSeen = true;
      liveNavLogo(nav);
      if (run && run.attachNav) run.attachNav(nav);
    }
    holdHero();
    if (document.body && (played || parsed)) startLenis();
    if (parsed) startReveals();
    return (played || parsed) && (navSeen || parsed) && (heroSeen || parsed) && lenisStarted && revealsStarted;
  };

  if (!check()) {
    const observer = new MutationObserver(function () {
      if (check()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
    /* A page without a loader: the last check runs when parsing ends. */
    document.addEventListener('readystatechange', function () {
      if (check()) observer.disconnect();
    });
  }

  /* Lenis, bundled (plan v4: one head file). */
  function createLenis() {
/*! @license Lenis 1.3.30 (https://github.com/darkroomengineering/lenis)
The MIT License

Copyright (c) 2024 darkroom.engineering

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
Bundled unchanged from lenis/dist/lenis.js, except: its 6 top-level `var` are `let`, and it returns the class instead of setting globalThis.Lenis. */

// package.json
	let version = "1.3.30";

// packages/core/src/maths.ts
/**
	* Clamp a value between a minimum and maximum value
	*
	* @param min Minimum value
	* @param input Value to clamp
	* @param max Maximum value
	* @returns Clamped value
	*/
	function clamp(min, input, max) {
		return Math.max(min, Math.min(input, max));
	}
	/**
	*  Linearly interpolate between two values using an amount (0 <= t <= 1)
	*
	* @param x First value
	* @param y Second value
	* @param t Amount to interpolate (0 <= t <= 1)
	* @returns Interpolated value
	*/
	function lerp(x, y, t) {
		return (1 - t) * x + t * y;
	}
	/**
	* Damp a value over time using a damping factor
	* {@link http://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/}
	*
	* @param x Initial value
	* @param y Target value
	* @param lambda Damping factor
	* @param dt Time elapsed since the last update
	* @returns Damped value
	*/
	function damp(x, y, lambda, deltaTime) {
		return lerp(x, y, 1 - Math.exp(-lambda * deltaTime));
	}
	/**
	* Calculate the modulo of the dividend and divisor while keeping the result within the same sign as the divisor
	* {@link https://anguscroll.com/just/just-modulo}
	*
	* @param n Dividend
	* @param d Divisor
	* @returns Modulo
	*/
	function modulo(n, d) {
		return (n % d + d) % d;
	}

// packages/core/src/animate.ts
	const EPSILON = .05;
	/**
	* Animate class to handle value animations with lerping or easing
	*
	* @example
	* const animate = new Animate()
	* animate.fromTo(0, 100, { duration: 1, easing: (t) => t })
	* animate.advance(0.5) // 50
	*/
	let Animate = class {
		isRunning = false;
		value = 0;
		from = 0;
		to = 0;
		currentTime = 0;
		lerp;
		duration;
		easing;
		onUpdate;
		/**
		* Advance the animation by the given delta time
		*
		* @param deltaTime - The time in seconds to advance the animation
		*/
		advance(deltaTime) {
			if (!this.isRunning) return;
			let completed = false;
			if (this.duration && this.easing) {
				this.currentTime += deltaTime;
				const linearProgress = clamp(0, this.currentTime / this.duration, 1);
				completed = linearProgress >= 1;
				const easedProgress = completed ? 1 : this.easing(linearProgress);
				this.value = this.from + (this.to - this.from) * easedProgress;
			} else if (this.lerp) {
				this.value = damp(this.value, this.to, this.lerp * 60, deltaTime);
				if (Math.abs(this.to - this.value) < EPSILON) {
					this.value = this.to;
					completed = true;
				}
			} else {
				this.value = this.to;
				completed = true;
			}
			if (completed) this.stop();
			this.onUpdate?.(this.value, completed);
		}
		/** Stop the animation */
		stop() {
			this.isRunning = false;
		}
		/**
		* Set up the animation from a starting value to an ending value
		* with optional parameters for lerping, duration, easing, and onUpdate callback
		*
		* @param from - The starting value
		* @param to - The ending value
		* @param options - Options for the animation
		*/
		fromTo(from, to, { lerp, duration, easing, onStart, onUpdate }) {
			this.from = this.value = from;
			this.to = to;
			this.lerp = lerp;
			this.duration = duration;
			this.easing = easing;
			this.currentTime = 0;
			this.isRunning = true;
			onStart?.();
			this.onUpdate = onUpdate;
		}
	};

// packages/core/src/debounce.ts
	function debounce(callback, delay) {
		let timer;
		return function(...args) {
			clearTimeout(timer);
			timer = setTimeout(() => {
				timer = void 0;
				callback.apply(this, args);
			}, delay);
		};
	}

// packages/core/src/dimensions.ts
/**
	* Dimensions class to handle the size of the content and wrapper
	*
	* @example
	* const dimensions = new Dimensions(wrapper, content)
	* dimensions.on('resize', (e) => {
	*   console.log(e.width, e.height)
	* })
	*/
	let Dimensions = class {
		wrapper;
		content;
		width = 0;
		height = 0;
		scrollHeight = 0;
		scrollWidth = 0;
		debouncedResize;
		wrapperResizeObserver;
		contentResizeObserver;
		constructor(wrapper, content, { autoResize = true, debounce: debounceValue = 250 } = {}) {
			this.wrapper = wrapper;
			this.content = content;
			if (autoResize) {
				this.debouncedResize = debounce(this.resize, debounceValue);
				if (this.wrapper instanceof Window) window.addEventListener("resize", this.debouncedResize);
				else {
					this.wrapperResizeObserver = new ResizeObserver(this.debouncedResize);
					this.wrapperResizeObserver.observe(this.wrapper);
				}
				this.contentResizeObserver = new ResizeObserver(this.debouncedResize);
				this.contentResizeObserver.observe(this.content);
			}
			this.resize();
		}
		destroy() {
			this.wrapperResizeObserver?.disconnect();
			this.contentResizeObserver?.disconnect();
			if (this.wrapper === window && this.debouncedResize) window.removeEventListener("resize", this.debouncedResize);
		}
		resize = () => {
			this.onWrapperResize();
			this.onContentResize();
		};
		onWrapperResize = () => {
			if (this.wrapper instanceof Window) {
				this.width = window.innerWidth;
				this.height = window.innerHeight;
			} else {
				this.width = this.wrapper.clientWidth;
				this.height = this.wrapper.clientHeight;
			}
		};
		onContentResize = () => {
			if (this.wrapper instanceof Window) {
				this.scrollHeight = this.content.scrollHeight;
				this.scrollWidth = this.content.scrollWidth;
			} else {
				this.scrollHeight = this.wrapper.scrollHeight;
				this.scrollWidth = this.wrapper.scrollWidth;
			}
		};
		get limit() {
			return {
				x: this.scrollWidth - this.width,
				y: this.scrollHeight - this.height
			};
		}
	};

// packages/core/src/emitter.ts
/**
	* Emitter class to handle events
	* @example
	* const emitter = new Emitter()
	* emitter.on('event', (data) => {
	*   console.log(data)
	* })
	* emitter.emit('event', 'data')
	*/
	let Emitter = class {
		events = {};
		/**
		* Emit an event with the given data
		* @param event Event name
		* @param args Data to pass to the event handlers
		*/
		emit(event, ...args) {
			const callbacks = this.events[event] || [];
			for (let i = 0, length = callbacks.length; i < length; i++) callbacks[i]?.(...args);
		}
		/**
		* Add a callback to the event
		* @param event Event name
		* @param cb Callback function
		* @returns Unsubscribe function
		*/
		on(event, cb) {
			if (this.events[event]) this.events[event].push(cb);
			else this.events[event] = [cb];
			return () => {
				this.events[event] = this.events[event]?.filter((i) => cb !== i);
			};
		}
		/**
		* Remove a callback from the event
		* @param event Event name
		* @param callback Callback function
		*/
		off(event, callback) {
			this.events[event] = this.events[event]?.filter((i) => callback !== i);
		}
		/**
		* Remove all event listeners and clean up
		*/
		destroy() {
			this.events = {};
		}
	};

// packages/core/src/virtual-scroll.ts
	const LINE_HEIGHT = 100 / 6;
	const listenerOptions = { passive: false };
	function getDeltaMultiplier(deltaMode, size) {
		if (deltaMode === 1) return LINE_HEIGHT;
		if (deltaMode === 2) return size;
		return 1;
	}
	let VirtualScroll = class {
		element;
		options;
		touchStart = {
			x: 0,
			y: 0
		};
		lastDelta = {
			x: 0,
			y: 0
		};
		window = {
			width: 0,
			height: 0
		};
		emitter = new Emitter();
		constructor(element, options = {
			wheelMultiplier: 1,
			touchMultiplier: 1
		}) {
			this.element = element;
			this.options = options;
			window.addEventListener("resize", this.onWindowResize);
			this.onWindowResize();
			this.element.addEventListener("wheel", this.onWheel, listenerOptions);
			this.element.addEventListener("touchstart", this.onTouchStart, listenerOptions);
			this.element.addEventListener("touchmove", this.onTouchMove, listenerOptions);
			this.element.addEventListener("touchend", this.onTouchEnd, listenerOptions);
		}
		/**
		* Add an event listener for the given event and callback
		*
		* @param event Event name
		* @param callback Callback function
		*/
		on(event, callback) {
			return this.emitter.on(event, callback);
		}
		/** Remove all event listeners and clean up */
		destroy() {
			this.emitter.destroy();
			window.removeEventListener("resize", this.onWindowResize);
			this.element.removeEventListener("wheel", this.onWheel, listenerOptions);
			this.element.removeEventListener("touchstart", this.onTouchStart, listenerOptions);
			this.element.removeEventListener("touchmove", this.onTouchMove, listenerOptions);
			this.element.removeEventListener("touchend", this.onTouchEnd, listenerOptions);
		}
		/**
		* Event handler for 'touchstart' event
		*
		* @param event Touch event
		*/
		onTouchStart = (event) => {
			const { clientX, clientY } = event.targetTouches ? event.targetTouches[0] : event;
			this.touchStart.x = clientX;
			this.touchStart.y = clientY;
			this.lastDelta = {
				x: 0,
				y: 0
			};
			this.emitter.emit("scroll", {
				deltaX: 0,
				deltaY: 0,
				event
			});
		};
		/** Event handler for 'touchmove' event */
		onTouchMove = (event) => {
			const { clientX, clientY } = event.targetTouches ? event.targetTouches[0] : event;
			const deltaX = -(clientX - this.touchStart.x) * this.options.touchMultiplier;
			const deltaY = -(clientY - this.touchStart.y) * this.options.touchMultiplier;
			this.touchStart.x = clientX;
			this.touchStart.y = clientY;
			this.lastDelta = {
				x: deltaX,
				y: deltaY
			};
			this.emitter.emit("scroll", {
				deltaX,
				deltaY,
				event
			});
		};
		onTouchEnd = (event) => {
			this.emitter.emit("scroll", {
				deltaX: this.lastDelta.x,
				deltaY: this.lastDelta.y,
				event
			});
		};
		/** Event handler for 'wheel' event */
		onWheel = (event) => {
			let { deltaX, deltaY, deltaMode } = event;
			const multiplierX = getDeltaMultiplier(deltaMode, this.window.width);
			const multiplierY = getDeltaMultiplier(deltaMode, this.window.height);
			deltaX *= multiplierX;
			deltaY *= multiplierY;
			deltaX *= this.options.wheelMultiplier;
			deltaY *= this.options.wheelMultiplier;
			this.emitter.emit("scroll", {
				deltaX,
				deltaY,
				event
			});
		};
		onWindowResize = () => {
			this.window = {
				width: window.innerWidth,
				height: window.innerHeight
			};
		};
	};

// packages/core/src/lenis.ts
	const defaultEasing = (t) => Math.min(1, 1.001 - 2 ** (-10 * t));
	const instancesRegistry = /* @__PURE__ */ new WeakMap();
	let Lenis = class Lenis {
		_isScrolling = false;
		_isStopped = false;
		_isLocked = false;
		_isManuallyLocked = false;
		_preventNextNativeScrollEvent = false;
		_resetVelocityTimeout = null;
		_rafId = null;
		_isDraggingSelection = false;
		nestedInstances = /* @__PURE__ */ new Set();
		_nestedSweepFrame = 0;
		_adopter = null;
		reducedMotionMediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
		/**
		* Whether or not the user is touching the screen
		*/
		isTouching;
		/**
		* Whether or not the device is running iOS
		*/
		isIos;
		/**
		* The time in ms since the lenis instance was created
		*/
		time = 0;
		/**
		* User data that will be forwarded through the scroll event
		*
		* @example
		* lenis.scrollTo(100, {
		*   userData: {
		*     foo: 'bar'
		*   }
		* })
		*/
		userData = {};
		/**
		* The last velocity of the scroll
		*/
		lastVelocity = 0;
		/**
		* The current velocity of the scroll
		*/
		velocity = 0;
		/**
		* The direction of the scroll
		*/
		direction = 0;
		/**
		* The options passed to the lenis instance
		*/
		options;
		/**
		* The target scroll value
		*/
		targetScroll;
		/**
		* The animated scroll value
		*/
		animatedScroll;
		animate = new Animate();
		emitter = new Emitter();
		dimensions;
		virtualScroll;
		/**
		* The Lenis instance mounted on `element`, created manually or adopted via
		* `allowNestedScroll: 'smooth'`, if any
		*
		* @param element The wrapper element (use `document.documentElement` for the window instance)
		*/
		static get(element) {
			return instancesRegistry.get(element);
		}
		constructor({ wrapper = window, content = document.documentElement, eventsTarget = wrapper, smoothWheel = true, syncTouch = false, syncTouchLerp = .075, touchInertiaExponent = 1.7, duration, easing, lerp = .1, infinite = false, orientation = "vertical", gestureOrientation = orientation === "horizontal" ? "both" : "vertical", touchMultiplier = 1, wheelMultiplier = 1, autoResize = true, prevent, virtualScroll, overscroll = true, autoRaf = false, anchors = false, autoToggle = false, allowNestedScroll = false, __experimental__naiveDimensions = false, naiveDimensions = __experimental__naiveDimensions, stopInertiaOnNavigate = false, respectReducedMotion = true } = {}) {
			window.lenisVersion = version;
			if (!window.lenis) window.lenis = {};
			window.lenis.version = version;
			if (orientation === "horizontal") window.lenis.horizontal = true;
			if (syncTouch === true) window.lenis.touch = true;
			this.isIos = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
			if (!wrapper || wrapper === document.documentElement) wrapper = window;
			if (typeof duration === "number" && typeof easing !== "function") easing = defaultEasing;
			else if (typeof easing === "function" && typeof duration !== "number") duration = 1;
			this.options = {
				wrapper,
				content,
				eventsTarget,
				smoothWheel,
				syncTouch,
				syncTouchLerp,
				touchInertiaExponent,
				duration,
				easing,
				lerp,
				infinite,
				gestureOrientation,
				orientation,
				touchMultiplier,
				wheelMultiplier,
				autoResize,
				prevent,
				virtualScroll,
				overscroll,
				autoRaf,
				anchors,
				autoToggle,
				allowNestedScroll,
				naiveDimensions,
				stopInertiaOnNavigate,
				respectReducedMotion
			};
			this.dimensions = new Dimensions(wrapper, content, { autoResize });
			this.updateClassName();
			this.targetScroll = this.animatedScroll = this.actualScroll;
			this.options.wrapper.addEventListener("scroll", this.onNativeScroll);
			this.options.wrapper.addEventListener("scrollend", this.onScrollEnd, { capture: true });
			if (this.options.anchors || this.options.stopInertiaOnNavigate) this.options.wrapper.addEventListener("click", this.onClick);
			this.options.wrapper.addEventListener("pointerdown", this.onPointerDown);
			this.virtualScroll = new VirtualScroll(eventsTarget, {
				touchMultiplier,
				wheelMultiplier
			});
			this.virtualScroll.on("scroll", this.onVirtualScroll);
			if (this.options.autoToggle) {
				this.checkOverflow();
				this.rootElement.addEventListener("transitionend", this.onTransitionEnd);
			}
			instancesRegistry.set(this.rootElement, this);
		}
		/**
		* Destroy the lenis instance, remove all event listeners and clean up the class name
		*/
		destroy() {
			for (const child of this.nestedInstances) child.destroy();
			this.nestedInstances.clear();
			if (instancesRegistry.get(this.rootElement) === this) instancesRegistry.delete(this.rootElement);
			this.emitter.destroy();
			if (this._resetVelocityTimeout !== null) {
				clearTimeout(this._resetVelocityTimeout);
				this._resetVelocityTimeout = null;
			}
			this.options.wrapper.removeEventListener("scroll", this.onNativeScroll);
			this.options.wrapper.removeEventListener("scrollend", this.onScrollEnd, { capture: true });
			this.options.wrapper.removeEventListener("pointerdown", this.onPointerDown);
			if (this.options.anchors || this.options.stopInertiaOnNavigate) this.options.wrapper.removeEventListener("click", this.onClick);
			if (this.options.autoToggle) this.rootElement.removeEventListener("transitionend", this.onTransitionEnd);
			this.virtualScroll.destroy();
			this.dimensions.destroy();
			this.cleanUpClassName();
			if (this._rafId) cancelAnimationFrame(this._rafId);
		}
		on(event, callback) {
			return this.emitter.on(event, callback);
		}
		off(event, callback) {
			return this.emitter.off(event, callback);
		}
		onScrollEnd = (e) => {
			if (!(e instanceof CustomEvent)) {
				if (this.isScrolling === "smooth" || this.isScrolling === false) e.stopPropagation();
			}
		};
		dispatchScrollendEvent = () => {
			this.options.wrapper.dispatchEvent(new CustomEvent("scrollend", {
				bubbles: this.options.wrapper === window,
				detail: { lenisScrollEnd: true }
			}));
		};
		get overflow() {
			const property = this.isHorizontal ? "overflow-x" : "overflow-y";
			return getComputedStyle(this.rootElement)[property];
		}
		checkOverflow() {
			if (["hidden", "clip"].includes(this.overflow)) this.internalStop();
			else this.internalStart();
		}
		onTransitionEnd = (event) => {
			if (event.propertyName?.includes("overflow") && event.target === this.rootElement) this.checkOverflow();
		};
		setScroll(scroll) {
			if (this.isHorizontal) this.options.wrapper.scrollTo({
				left: scroll,
				behavior: "instant"
			});
			else this.options.wrapper.scrollTo({
				top: scroll,
				behavior: "instant"
			});
		}
		onClick = (event) => {
			const linkElementsUrls = event.composedPath().filter((node) => node instanceof HTMLAnchorElement && node.href).map((element) => new URL(element.href));
			const currentUrl = new URL(window.location.href);
			if (this.options.anchors) {
				const anchorElementUrl = linkElementsUrls.find((targetUrl) => currentUrl.host === targetUrl.host && currentUrl.pathname === targetUrl.pathname && targetUrl.hash);
				if (anchorElementUrl) {
					const options = typeof this.options.anchors === "object" && this.options.anchors ? this.options.anchors : void 0;
					const target = decodeURIComponent(anchorElementUrl.hash);
					this.scrollTo(target, options);
					return;
				}
			}
			if (this.options.stopInertiaOnNavigate) {
				if (linkElementsUrls.some((targetUrl) => currentUrl.host === targetUrl.host && currentUrl.pathname !== targetUrl.pathname)) {
					this.internalReset();
					return;
				}
			}
		};
		onPointerDown = (event) => {
			if (event.button === 1) this.internalReset();
		};
		isTouchOnSelectionHandle(event) {
			const selection = window.getSelection();
			if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
			const touch = event.targetTouches[0] ?? event.changedTouches[0];
			if (!touch) return false;
			const rects = selection.getRangeAt(0).getClientRects();
			if (rects.length === 0) return false;
			const first = rects[0];
			const last = rects[rects.length - 1];
			const HANDLE_RADIUS = 40;
			const nearStart = Math.hypot(touch.clientX - first.left, touch.clientY - first.top) <= HANDLE_RADIUS;
			const nearEnd = Math.hypot(touch.clientX - last.right, touch.clientY - last.bottom) <= HANDLE_RADIUS;
			return nearStart || nearEnd;
		}
		onVirtualScroll = (data) => {
			if (typeof this.options.virtualScroll === "function" && this.options.virtualScroll(data) === false) return;
			const { deltaX, deltaY, event } = data;
			this.emitter.emit("virtual-scroll", {
				deltaX,
				deltaY,
				event
			});
			if (event.ctrlKey) return;
			if (event.lenisStopPropagation) return;
			const isTouch = event.type.includes("touch");
			const isWheel = event.type.includes("wheel");
			if (isTouch && this.isIos) {
				if (event.type === "touchstart") this._isDraggingSelection = this.isTouchOnSelectionHandle(event);
				if (this._isDraggingSelection) {
					if (event.type === "touchend") this._isDraggingSelection = false;
					return;
				}
			}
			this.isTouching = event.type === "touchstart" || event.type === "touchmove";
			const isClickOrTap = deltaX === 0 && deltaY === 0;
			if (this.options.syncTouch && isTouch && event.type === "touchstart" && isClickOrTap && !this.isStopped && !this.isLocked) {
				this.internalReset();
				return;
			}
			const isUnknownGesture = this.options.gestureOrientation === "vertical" && deltaY === 0 || this.options.gestureOrientation === "horizontal" && deltaX === 0;
			const isSmoothNested = this.options.allowNestedScroll === "smooth";
			if (isClickOrTap) return;
			if (isUnknownGesture && !isSmoothNested) return;
			const gestureOrientation = Math.abs(deltaX) >= Math.abs(deltaY) ? "horizontal" : "vertical";
			if (this._adopter && gestureOrientation !== (this.isHorizontal ? "horizontal" : "vertical")) return;
			let composedPath = event.composedPath();
			composedPath = composedPath.slice(0, composedPath.indexOf(this.rootElement));
			const prevent = this.options.prevent;
			const isPrevented = (node) => typeof prevent === "function" && prevent?.(node) || node.hasAttribute?.("data-lenis-prevent") || gestureOrientation === "vertical" && node.hasAttribute?.("data-lenis-prevent-vertical") || gestureOrientation === "horizontal" && node.hasAttribute?.("data-lenis-prevent-horizontal") || isTouch && node.hasAttribute?.("data-lenis-prevent-touch") || isWheel && node.hasAttribute?.("data-lenis-prevent-wheel");
			const nestedNode = composedPath.find((node) => node instanceof HTMLElement && (isPrevented(node) || this.options.allowNestedScroll && this.hasNestedScroll(node, {
				deltaX,
				deltaY
			})));
			if (nestedNode) {
				if (isSmoothNested && (isWheel && this.options.smoothWheel || isTouch && this.options.syncTouch) && !composedPath.slice(composedPath.indexOf(nestedNode)).some((node) => node instanceof HTMLElement && isPrevented(node)) && this.isNestedAdoptable(nestedNode)) this.adoptNestedScroller(nestedNode, data);
				return;
			}
			if (isUnknownGesture) return;
			const isSmooth = this.options.syncTouch && isTouch || this.options.smoothWheel && isWheel;
			const isNativePan = !isSmooth && event.type === "touchmove" && !event.cancelable;
			if (this.isStopped || this.isLocked && !isNativePan) {
				if (event.cancelable) event.preventDefault();
				return;
			}
			if (!isSmooth) {
				this.isScrolling = "native";
				this.isLocked = false;
				this.animate.stop();
				this.settleNativeScrollLater();
				event.lenisStopPropagation = true;
				return;
			}
			let delta = deltaY;
			if (this.options.gestureOrientation === "both") delta = Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
			else if (this.options.gestureOrientation === "horizontal") delta = deltaX;
			if (!this.options.overscroll || this.options.infinite || this.options.wrapper !== window && this.limit > 0 && (this.animatedScroll > 0 && this.animatedScroll < this.limit || this.animatedScroll === 0 && (this._adopter ? delta : deltaY) > 0 || this.animatedScroll === this.limit && (this._adopter ? delta : deltaY) < 0)) event.lenisStopPropagation = true;
			if (event.cancelable) event.preventDefault();
			const isSyncTouch = isTouch && this.options.syncTouch;
			const hasTouchInertia = isTouch && event.type === "touchend";
			if (hasTouchInertia) delta = Math.sign(delta) * Math.abs(this.velocity) ** this.options.touchInertiaExponent;
			this.scrollTo(this.targetScroll + delta, {
				programmatic: false,
				...isSyncTouch ? { lerp: hasTouchInertia ? this.options.syncTouchLerp : 1 } : {
					lerp: this.options.lerp,
					duration: this.options.duration,
					easing: this.options.easing
				}
			});
		};
		/**
		* Force lenis to recalculate the dimensions
		*/
		resize() {
			this.sweepNestedInstances();
			this.dimensions.resize();
			this.animatedScroll = this.targetScroll = this.actualScroll;
			this.emit();
		}
		emit() {
			this.emitter.emit("scroll", this);
		}
		onNativeScroll = () => {
			if (this._resetVelocityTimeout !== null) {
				clearTimeout(this._resetVelocityTimeout);
				this._resetVelocityTimeout = null;
			}
			if (this._preventNextNativeScrollEvent) {
				this._preventNextNativeScrollEvent = false;
				return;
			}
			if (this.isScrolling === false || this.isScrolling === "native") {
				const lastScroll = this.animatedScroll;
				this.animatedScroll = this.targetScroll = this.actualScroll;
				this.lastVelocity = this.velocity;
				this.velocity = this.animatedScroll - lastScroll;
				this.direction = Math.sign(this.animatedScroll - lastScroll);
				if (!this.isStopped) this.isScrolling = "native";
				this.emit();
				this.settleNativeScrollLater();
			}
		};
		/**
		* End a native scroll 400ms after the last native scroll event or
		* non-smoothed gesture
		*/
		settleNativeScrollLater() {
			if (this._resetVelocityTimeout !== null) clearTimeout(this._resetVelocityTimeout);
			this._resetVelocityTimeout = setTimeout(() => {
				this._resetVelocityTimeout = null;
				if (this.isScrolling === "smooth") return;
				if (this.isScrolling === false && this.velocity === 0) return;
				this.lastVelocity = this.velocity;
				this.velocity = 0;
				this.isScrolling = false;
				this.emit();
			}, 400);
		}
		internalReset() {
			this.isLocked = false;
			this.isScrolling = false;
			this.animatedScroll = this.targetScroll = this.actualScroll;
			this.lastVelocity = this.velocity = 0;
			this.animate.stop();
		}
		/**
		* Stop the current scroll animation where it is and sync Lenis to the page
		*
		* Call it before something else scrolls the page, like a client-side router
		* on navigation, so Lenis doesn't carry on toward its previous target.
		*/
		reset() {
			this.internalReset();
			this.emit();
		}
		/**
		* Start lenis scroll after it has been stopped
		*/
		start() {
			if (!this.isStopped) return;
			if (this.options.autoToggle) {
				this.rootElement.style.removeProperty("overflow");
				return;
			}
			this.internalStart();
		}
		internalStart() {
			if (!this.isStopped) return;
			this.internalReset();
			this.isStopped = false;
			this.emit();
		}
		/**
		* Stop lenis scroll
		*/
		stop() {
			if (this.isStopped) return;
			if (this.options.autoToggle) {
				this.rootElement.style.setProperty("overflow", "clip");
				return;
			}
			this.internalStop();
		}
		internalStop() {
			if (this.isStopped) return;
			this.internalReset();
			this.isStopped = true;
			this.emit();
		}
		/**
		* Block wheel and touch gestures until `unlock()`, like
		* `scrollTo(target, { lock: true })` does for the length of its scroll
		*
		* Unlike `stop()`, the page stays scrollable: `scrollTo` and native scrolling
		* (keyboard, scrollbar, a native touch pan already under way) still run.
		*/
		lock() {
			this._isManuallyLocked = true;
			this.updateClassName();
		}
		/**
		* Release the lock
		*/
		unlock() {
			this._isManuallyLocked = false;
			this._isLocked = false;
			this.updateClassName();
		}
		/**
		* RequestAnimationFrame for lenis
		*
		* @param time The time in ms from an external clock like `requestAnimationFrame` or Tempus
		*/
		raf = (time) => {
			const lastTime = this.time || time;
			this.time = time;
			this.animate.advance((time - lastTime) * .001);
			if (this.nestedInstances.size > 0) {
				for (const child of this.nestedInstances) {
					child.time = lastTime;
					child.raf(time);
				}
				if (++this._nestedSweepFrame >= 60) {
					this._nestedSweepFrame = 0;
					this.sweepNestedInstances();
				}
			}
			if (this.options.autoRaf) this._rafId = this.isAnimating ? requestAnimationFrame(this.raf) : null;
		};
		/** Whether this instance or one it adopted has an animation running */
		get isAnimating() {
			if (this.animate.isRunning) return true;
			for (const child of this.nestedInstances) if (child.isAnimating) return true;
			return false;
		}
		/** Start the `autoRaf` loop if it is idle */
		startRaf() {
			if (this._adopter) return this._adopter.startRaf();
			if (!this.options.autoRaf || this._rafId !== null) return;
			this._rafId = requestAnimationFrame((time) => {
				this.time = time - 1e3 / 60;
				this.raf(time);
			});
		}
		/**
		* Scroll to a target value
		*
		* @param target The target value to scroll to
		* @param options The options for the scroll
		*
		* @example
		* lenis.scrollTo(100, {
		*   offset: 100,
		*   duration: 1,
		*   easing: (t) => 1 - Math.cos((t * Math.PI) / 2),
		*   lerp: 0.1,
		*   onStart: () => {
		*     console.log('onStart')
		*   },
		*   onComplete: () => {
		*     console.log('onComplete')
		*   },
		* })
		*/
		scrollTo(_target, { offset = 0, immediate = false, lock = false, programmatic = true, lerp = programmatic ? this.options.lerp : void 0, duration = programmatic ? this.options.duration : void 0, easing = programmatic ? this.options.easing : void 0, onStart, onComplete, force = false, userData } = {}) {
			if (this.prefersReducedMotion) {
				if (programmatic) immediate = true;
				else {
					lerp = 1;
					duration = void 0;
					easing = void 0;
				}
			}
			if ((this.isStopped || this._isLocked) && !force) return;
			let target = _target;
			let adjustedOffset = offset;
			if (typeof target === "string" && [
				"top",
				"left",
				"start",
				"#"
			].includes(target)) target = 0;
			else if (typeof target === "string" && [
				"bottom",
				"right",
				"end"
			].includes(target)) target = this.limit;
			else {
				let node = null;
				if (typeof target === "string") {
					node = target.startsWith("#") ? document.getElementById(target.slice(1)) : document.querySelector(target);
					if (!node) {
						if (target === "#top") target = 0;
						else console.warn("Lenis: Target not found", target);
					}
				} else if (target instanceof Element) node = target;
				if (node) {
					if (this.options.wrapper !== window) {
						const wrapperRect = this.rootElement.getBoundingClientRect();
						adjustedOffset -= this.isHorizontal ? wrapperRect.left : wrapperRect.top;
					}
					const rect = node.getBoundingClientRect();
					const targetStyle = getComputedStyle(node);
					const scrollMargin = this.isHorizontal ? Number.parseFloat(targetStyle.scrollMarginLeft) : Number.parseFloat(targetStyle.scrollMarginTop);
					const containerStyle = getComputedStyle(this.rootElement);
					const scrollPadding = this.isHorizontal ? Number.parseFloat(containerStyle.scrollPaddingLeft) : Number.parseFloat(containerStyle.scrollPaddingTop);
					target = (this.isHorizontal ? rect.left : rect.top) + this.animatedScroll - (Number.isNaN(scrollMargin) ? 0 : scrollMargin) - (Number.isNaN(scrollPadding) ? 0 : scrollPadding);
				}
			}
			if (typeof target !== "number") return;
			target += adjustedOffset;
			if (this.options.infinite) {
				if (programmatic) {
					this.targetScroll = this.animatedScroll = this.scroll;
					const distance = target - this.animatedScroll;
					if (distance > this.limit / 2) target -= this.limit;
					else if (distance < -this.limit / 2) target += this.limit;
				}
			} else target = clamp(0, target, this.limit);
			if (target === this.targetScroll) {
				onStart?.(this);
				onComplete?.(this);
				return;
			}
			this.userData = userData ?? {};
			if (immediate) {
				this.animatedScroll = this.targetScroll = target;
				this.setScroll(this.scroll);
				this.internalReset();
				this.preventNextNativeScrollEvent();
				this.emit();
				onComplete?.(this);
				this.userData = {};
				requestAnimationFrame(() => {
					this.dispatchScrollendEvent();
				});
				return;
			}
			if (!programmatic) this.targetScroll = target;
			if (typeof duration === "number" && typeof easing !== "function") easing = defaultEasing;
			else if (typeof easing === "function" && typeof duration !== "number") duration = 1;
			this.animate.fromTo(this.animatedScroll, target, {
				duration,
				easing,
				lerp,
				onStart: () => {
					if (lock) this.isLocked = true;
					this.isScrolling = "smooth";
					onStart?.(this);
				},
				onUpdate: (value, completed) => {
					this.isScrolling = "smooth";
					this.lastVelocity = this.velocity;
					this.velocity = value - this.animatedScroll;
					this.direction = Math.sign(this.velocity);
					this.animatedScroll = value;
					this.setScroll(this.scroll);
					if (programmatic) this.targetScroll = value;
					if (!completed) this.emit();
					if (completed) {
						this.internalReset();
						this.emit();
						onComplete?.(this);
						this.userData = {};
						requestAnimationFrame(() => {
							this.dispatchScrollendEvent();
						});
						this.preventNextNativeScrollEvent();
					}
				}
			});
			this.startRaf();
		}
		preventNextNativeScrollEvent() {
			this._preventNextNativeScrollEvent = true;
			requestAnimationFrame(() => {
				this._preventNextNativeScrollEvent = false;
			});
		}
		/**
		* Destroy adopted instances whose element left the DOM. `destroy` cascades,
		* so the adopted instances of an unmounted subtree go with it.
		*/
		sweepNestedInstances() {
			for (const child of this.nestedInstances) if (!child.rootElement.isConnected) {
				this.nestedInstances.delete(child);
				child.destroy();
			}
		}
		/** Whether a nested scroller can be adopted by `allowNestedScroll: 'smooth'` */
		isNestedAdoptable(element) {
			if (instancesRegistry.has(element)) return false;
			if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement || element.isContentEditable) return false;
			return true;
		}
		/**
		* `allowNestedScroll: 'smooth'`: mount a Lenis instance on the nested scroller
		* the user just scrolled, with this instance's config (including
		* `allowNestedScroll`, so it recurses), and hand it the in-flight gesture.
		* The child is advanced by this instance's raf and destroyed with it.
		*/
		adoptNestedScroller(element, data) {
			const style = getComputedStyle(element);
			const isScrollableX = [
				"auto",
				"overlay",
				"scroll"
			].includes(style.overflowX) && element.scrollWidth > element.clientWidth;
			const isScrollableY = [
				"auto",
				"overlay",
				"scroll"
			].includes(style.overflowY) && element.scrollHeight > element.clientHeight;
			const orientation = isScrollableX && !isScrollableY ? "horizontal" : "vertical";
			const isPageHorizontal = window.lenis?.horizontal;
			const child = new Lenis({
				wrapper: element,
				content: element.firstElementChild ?? element,
				eventsTarget: element,
				orientation,
				gestureOrientation: orientation,
				smoothWheel: this.options.smoothWheel,
				syncTouch: this.options.syncTouch,
				syncTouchLerp: this.options.syncTouchLerp,
				touchInertiaExponent: this.options.touchInertiaExponent,
				duration: this.options.duration,
				easing: this.options.easing,
				lerp: this.options.lerp,
				touchMultiplier: this.options.touchMultiplier,
				wheelMultiplier: this.options.wheelMultiplier,
				autoResize: this.options.autoResize,
				prevent: this.options.prevent,
				overscroll: this.options.overscroll,
				allowNestedScroll: this.options.allowNestedScroll,
				naiveDimensions: this.options.naiveDimensions,
				respectReducedMotion: this.options.respectReducedMotion,
				infinite: false,
				anchors: false,
				autoToggle: false,
				stopInertiaOnNavigate: false,
				autoRaf: false
			});
			child._adopter = this;
			if (window.lenis) window.lenis.horizontal = isPageHorizontal;
			this.nestedInstances.add(child);
			if (data.event.type.includes("touch")) {
				child.virtualScroll.touchStart.x = this.virtualScroll.touchStart.x;
				child.virtualScroll.touchStart.y = this.virtualScroll.touchStart.y;
				child.virtualScroll.lastDelta.x = this.virtualScroll.lastDelta.x;
				child.virtualScroll.lastDelta.y = this.virtualScroll.lastDelta.y;
			}
			child.onVirtualScroll(data);
		}
		hasNestedScroll(node, { deltaX, deltaY }) {
			const time = Date.now();
			if (!node._lenis) node._lenis = {};
			const cache = node._lenis;
			let hasOverflowX;
			let hasOverflowY;
			let isScrollableX;
			let isScrollableY;
			let hasOverscrollBehaviorX;
			let hasOverscrollBehaviorY;
			let scrollWidth;
			let scrollHeight;
			let clientWidth;
			let clientHeight;
			if (time - (cache.time ?? 0) > 2e3) {
				cache.time = Date.now();
				const computedStyle = window.getComputedStyle(node);
				cache.computedStyle = computedStyle;
				hasOverflowX = [
					"auto",
					"overlay",
					"scroll"
				].includes(computedStyle.overflowX);
				hasOverflowY = [
					"auto",
					"overlay",
					"scroll"
				].includes(computedStyle.overflowY);
				hasOverscrollBehaviorX = ["auto"].includes(computedStyle.overscrollBehaviorX);
				hasOverscrollBehaviorY = ["auto"].includes(computedStyle.overscrollBehaviorY);
				cache.hasOverflowX = hasOverflowX;
				cache.hasOverflowY = hasOverflowY;
				if (!(hasOverflowX || hasOverflowY)) return false;
				scrollWidth = node.scrollWidth;
				scrollHeight = node.scrollHeight;
				clientWidth = node.clientWidth;
				clientHeight = node.clientHeight;
				isScrollableX = scrollWidth > clientWidth;
				isScrollableY = scrollHeight > clientHeight;
				cache.isScrollableX = isScrollableX;
				cache.isScrollableY = isScrollableY;
				cache.scrollWidth = scrollWidth;
				cache.scrollHeight = scrollHeight;
				cache.clientWidth = clientWidth;
				cache.clientHeight = clientHeight;
				cache.hasOverscrollBehaviorX = hasOverscrollBehaviorX;
				cache.hasOverscrollBehaviorY = hasOverscrollBehaviorY;
			} else {
				isScrollableX = cache.isScrollableX;
				isScrollableY = cache.isScrollableY;
				hasOverflowX = cache.hasOverflowX;
				hasOverflowY = cache.hasOverflowY;
				scrollWidth = cache.scrollWidth;
				scrollHeight = cache.scrollHeight;
				clientWidth = cache.clientWidth;
				clientHeight = cache.clientHeight;
				hasOverscrollBehaviorX = cache.hasOverscrollBehaviorX;
				hasOverscrollBehaviorY = cache.hasOverscrollBehaviorY;
			}
			if (!(hasOverflowX && isScrollableX || hasOverflowY && isScrollableY)) return false;
			const orientation = Math.abs(deltaX) >= Math.abs(deltaY) ? "horizontal" : "vertical";
			let scroll;
			let maxScroll;
			let delta;
			let hasOverflow;
			let isScrollable;
			let hasOverscrollBehavior;
			if (orientation === "horizontal") {
				scroll = Math.round(node.scrollLeft);
				maxScroll = scrollWidth - clientWidth;
				delta = deltaX;
				hasOverflow = hasOverflowX;
				isScrollable = isScrollableX;
				hasOverscrollBehavior = hasOverscrollBehaviorX;
			} else if (orientation === "vertical") {
				scroll = Math.round(node.scrollTop);
				maxScroll = scrollHeight - clientHeight;
				delta = deltaY;
				hasOverflow = hasOverflowY;
				isScrollable = isScrollableY;
				hasOverscrollBehavior = hasOverscrollBehaviorY;
			} else return false;
			if (!hasOverscrollBehavior && (scroll >= maxScroll || scroll <= 0)) return true;
			return (delta > 0 ? scroll < maxScroll : scroll > 0) && hasOverflow && isScrollable;
		}
		/**
		* The root element on which lenis is instanced
		*/
		get rootElement() {
			return this.options.wrapper === window ? document.documentElement : this.options.wrapper;
		}
		/**
		* The limit which is the maximum scroll value
		*/
		get limit() {
			if (this.options.naiveDimensions) {
				if (this.isHorizontal) return this.rootElement.scrollWidth - this.rootElement.clientWidth;
				return this.rootElement.scrollHeight - this.rootElement.clientHeight;
			}
			return this.dimensions.limit[this.isHorizontal ? "x" : "y"];
		}
		/**
		* Whether or not the scroll is horizontal
		*/
		get isHorizontal() {
			return this.options.orientation === "horizontal";
		}
		/**
		* The actual scroll value
		*/
		get actualScroll() {
			const wrapper = this.options.wrapper;
			return this.isHorizontal ? wrapper.scrollX ?? wrapper.scrollLeft : wrapper.scrollY ?? wrapper.scrollTop;
		}
		/**
		* The current scroll value
		*/
		get scroll() {
			return this.options.infinite ? modulo(this.animatedScroll, this.limit) : this.animatedScroll;
		}
		/**
		* The progress of the scroll relative to the limit
		*/
		get progress() {
			return this.limit === 0 ? 1 : this.scroll / this.limit;
		}
		/**
		* Current scroll state
		*/
		get isScrolling() {
			return this._isScrolling;
		}
		set isScrolling(value) {
			if (this._isScrolling !== value) {
				this._isScrolling = value;
				this.updateClassName();
			}
		}
		/**
		* Check if lenis is stopped
		*/
		get isStopped() {
			return this._isStopped;
		}
		set isStopped(value) {
			if (this._isStopped !== value) {
				this._isStopped = value;
				this.updateClassName();
			}
		}
		/**
		* Check if lenis is locked
		*/
		get isLocked() {
			return this._isLocked || this._isManuallyLocked;
		}
		set isLocked(value) {
			if (this._isLocked !== value) {
				this._isLocked = value;
				this.updateClassName();
			}
		}
		/**
		* Check if lenis is smooth scrolling
		*/
		get isSmooth() {
			return this.isScrolling === "smooth";
		}
		/**
		* Whether the user prefers reduced motion and lenis is honoring it (see `respectReducedMotion` option)
		*/
		get prefersReducedMotion() {
			return this.options.respectReducedMotion && this.reducedMotionMediaQuery.matches;
		}
		/**
		* The class name applied to the wrapper element
		*/
		get className() {
			let className = "lenis";
			if (this.options.autoToggle) className += " lenis-autoToggle";
			if (this.isStopped) className += " lenis-stopped";
			if (this.isLocked) className += " lenis-locked";
			if (this.isScrolling) className += " lenis-scrolling";
			if (this.isScrolling === "smooth") className += " lenis-smooth";
			return className;
		}
		updateClassName() {
			this.cleanUpClassName();
			this.className.split(" ").forEach((className) => {
				this.rootElement.classList.add(className);
			});
		}
		cleanUpClassName() {
			for (const className of Array.from(this.rootElement.classList)) if (className === "lenis" || className.startsWith("lenis-")) this.rootElement.classList.remove(className);
		}
	};
	return Lenis;
  }
})();
