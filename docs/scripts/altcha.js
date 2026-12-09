/*!
 * ALTCHA box on chosen Webflow forms + Webflow Turnstile on every Turnstile form (tools/altcha
 * option "box_forms"). Rendered by tools/altcha/altcha.py from the altcha-box block of
 * forms.js.tmpl; do NOT hand-edit a rendered build. Generalized from Bright Valley's glue
 * (sites/brightvalley/scripts/src/altcha.js, BVM-095):
 * - a box form shows a VISIBLE ALTCHA checkbox in .form_field-altcha (the form's own, else one
 *   made before Submit). The challenge is made HERE, in the browser (option "challenge":
 *   "browser"): no Worker, no server call. The visitor ticks it, the widget solves it and the
 *   submit is held until the solution checks out against the challenge this page issued (single
 *   use; no expiry, so a tick at any time after load sends); a "no" refuses the send and re-arms the box with a fresh challenge. The send
 *   goes on without ALTCHA only when the engine does not load or the browser has no Web Crypto.
 * - every other Webflow form with a Turnstile sitekey gets the Turnstile half only (no ALTCHA).
 * - ALTCHA's own inputs never reach Webflow (Webflow reads every input in a form): the box leaves
 *   its form for the synchronous length of the send.
 * - English only; the engine loads only on a page with a box form.
 * Turnstile functions are copied from the glue above by altcha.py.
 * Engine: https://cagdasunal.github.io/adoreum/scripts/altcha-engine.min.js?v=7713a882 (SRI-pinned to tools/altcha/altcha.min.js)
 */
(function () {
  "use strict";

  if (window.__altchaBoxForms_v1) return;
  window.__altchaBoxForms_v1 = true;

  // No Worker: the engine comes from the site's script host, pinned by SRI.
  const ALTCHA_LIB = "https://cagdasunal.github.io/adoreum/scripts/altcha-engine.min.js?v=7713a882";
  const ENGINE_SRI = "sha384-o8wsExRs3yBsfUXfISpwUcHEvaS/tyfoZwqP04geB2c3ZVL5zTzZOIQWRCCpiNPl";
  const MAX_NUMBER = 100000; // proof of work: the widget tries 0..MAX_NUMBER
  const BOX_FORM_SELECTOR = "form#wf-form-Contact, form#wf-form-Register-Form";
  // A later step of the same send (config "box_skip_when"): a box form holding a match sends without
  // asking the box again (its solution is single-use).
  const BOX_SKIP_WHEN = "[data-ms-member=\"token\"][required]";
  // The glue's own FORM_SELECTOR: the Webflow forms whose server wants a cf-turnstile-response.
  const TS_FORM_SELECTOR = ".w-form form[data-turnstile-sitekey]";
  const TIMEOUT_MS = 8000;
  const ENGINE_WAIT_MS = 20000;
  // The box in the site's look: ALTCHA's own CSS custom properties, set on the widget (config "box_vars").
  const BOX_VARS = {
    "--altcha-max-width": "100%",
    "--altcha-border-radius": "0",
    "--altcha-border-width": "1px",
    "--altcha-border-color": "#ec489c",
    "--altcha-color-base": "transparent",
    "--altcha-color-base-content": "#ec489c",
    "--altcha-color-neutral-content": "#ec489c",
    "--altcha-checkbox-border-color": "#ec489c",
    "--altcha-checkbox-border-radius": "0.125rem",
    "--altcha-checkbox-border-width": "1px",
    "--altcha-color-success": "#ec489c",
    "--altcha-color-success-content": "#ffffff",
    "--altcha-input-background-color": "transparent",
    "--altcha-color-primary": "#ec489c",
    "--altcha-color-primary-content": "#3a2828",
    "--altcha-checkbox-size": "0.8125rem",
    "font-family": "\"Publicotextmono Romanno 2 Trial\", \"Courier New\", Courier, monospace",
    "font-size": "0.75rem",
    "font-weight": "400",
    "letter-spacing": "0.0625rem",
    "text-transform": "uppercase"
  };
  // The tick's own look (config "box_tick"): the engine's rules hard-code the border style ("solid") and the
  // gap between the tick and its label (0.5rem) and have no variable for either.
  const BOX_TICK = {"borderStyle": "dashed", "gap": "0.4375rem"};

  const boxForms = [];

  function submitBtn(form) { return form.querySelector('[type="submit"]'); }

  function turnstileSitekey(form) {
    return form.getAttribute("data-turnstile-sitekey") || null;
  }

  function renderTurnstile(form) {
    if (form.__altchaTsRendered) return;
    const sitekey = turnstileSitekey(form);
    if (!sitekey) return;
    if (!window.turnstile || typeof window.turnstile.render !== "function") return;
    let holder = form.querySelector(".altcha-turnstile-holder");
    if (!holder) {
      holder = document.createElement("div");
      holder.className = "altcha-turnstile-holder";
      holder.style.cssText = "position:fixed;right:0;bottom:0;opacity:0;pointer-events:none;z-index:-1;";
      form.appendChild(holder);
    }
    try {
      form.__altchaTsWidgetId = window.turnstile.render(holder, {
        sitekey: sitekey,
        callback: function (token) { form.__altchaTsToken = token; enableSubmit(form, token); },
        "error-callback": function () { form.__altchaTsToken = null; },
        "expired-callback": function () { form.__altchaTsToken = null; },
      });
      form.__altchaTsRendered = true;
    } catch (e) { /* no-op — fail open */ }
  }

  function waitForTurnstileToken(form) {
    return new Promise(function (resolve) {
      if (form.__altchaTsToken) return resolve(form.__altchaTsToken);
      let n = 0;
      const t = setInterval(function () {
        n++;
        if (form.__altchaTsToken) { clearInterval(t); resolve(form.__altchaTsToken); }
        else if (n >= 80) { clearInterval(t); resolve(form.__altchaTsToken || null); } // ~8s cap
      }, 100);
    });
  }

  function attachTurnstileToken(form) {
    if (!turnstileSitekey(form)) return Promise.resolve(); // not Turnstile-protected
    renderTurnstile(form); // ensure the widget exists (idempotent)
    return waitForTurnstileToken(form).then(function (token) {
      if (!token) return; // FAIL-OPEN: submit without it (no worse than the broken default)
      let inp = form.querySelector('input[name="cf-turnstile-response"]');
      if (!inp) {
        inp = document.createElement("input");
        inp.type = "hidden";
        inp.name = "cf-turnstile-response";
        form.appendChild(inp);
      }
      inp.value = token;
    });
  }

  function refreshTurnstile(form) {
    form.__altchaTsToken = null;
    try {
      if (form.__altchaTsWidgetId != null && window.turnstile && typeof window.turnstile.reset === "function") {
        window.turnstile.reset(form.__altchaTsWidgetId);
      }
    } catch (e) { /* no-op */ }
  }

  function enableSubmit(form, token) {
    try {
      if (window.jQuery && typeof window.jQuery.data === "function") {
        const st = window.jQuery.data(form, ".w-form");
        if (st) st.turnstileToken = token || st.turnstileToken || true;
      }
    } catch (e) { /* no-op */ }
    const btn = submitBtn(form);
    if (btn) { btn.disabled = false; btn.classList.remove("w-form-loading"); }
  }

  function prepareTurnstile(form) {
    if (!turnstileSitekey(form)) return;
    form.setAttribute("data-wf-no-turnstile", ""); // stop Webflow's broken native flow
    enableSubmit(form); // undo Webflow's init button-disable so the user can submit
    const onFocus = function () { // pre-solve on first interaction so the token is ready by submit
      form.removeEventListener("focusin", onFocus);
      enableSubmit(form);
      renderTurnstile(form);
    };
    form.addEventListener("focusin", onFocus);
  }

  const issued = Object.create(null); // challenge hex -> its salt, until used once

  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  async function sha256Hex(text) {
    return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  }
  // A fresh challenge in ALTCHA's v1 form, made in the page: sha256(salt + number), the number
  // secret. No `?expires=` in the salt: with no server it adds nothing to "issued here, used once",
  // and the engine would solve a stale one, show verified and the send be refused (ADR-099 rework).
  // Nothing is fetched; the signature is unused (no server).
  async function makeChallenge() {
    const r = new Uint32Array(1);
    const s = new Uint8Array(12);
    crypto.getRandomValues(r);
    crypto.getRandomValues(s);
    const salt = toHex(s);
    const challenge = await sha256Hex(salt + (r[0] % (MAX_NUMBER + 1)));
    issued[challenge] = salt;
    return JSON.stringify({ algorithm: "SHA-256", challenge: challenge, maxnumber: MAX_NUMBER, salt: salt, signature: "" });
  }
  // A new challenge on the form's box (after an expiry or a refused send).
  function rearm(form) {
    makeChallenge().then(function (c) {
      form.__abChallenge = c;
      const w = widgetOf(form);
      if (w) w.setAttribute("challenge", c);
    }, function () { altchaDown(form); });
  }
  // "ok" only for a solution of a challenge this page issued, used once.
  async function verifyPayload(payload) {
    let p = null;
    try { p = JSON.parse(atob(payload)); } catch (e) { return "fail"; }
    if (!p || typeof p.challenge !== "string" || typeof p.salt !== "string") return "fail";
    if (issued[p.challenge] !== p.salt) return "fail";
    delete issued[p.challenge]; // single use
    if (p.algorithm !== "SHA-256" || !Number.isInteger(p.number)) return "fail";
    return (await sha256Hex(p.salt + p.number)) === p.challenge ? "ok" : "fail";
  }

  function loadAltcha() {
    if (window.customElements && customElements.get("altcha-widget")) return;
    if (document.querySelector("script[data-altcha-lib]")) return;
    const s = document.createElement("script");
    s.src = ALTCHA_LIB;
    s.integrity = ENGINE_SRI;
    s.crossOrigin = "anonymous";
    s.defer = true;
    s.setAttribute("data-altcha-lib", "");
    s.addEventListener("error", function () { boxForms.forEach(altchaDown); });
    (document.head || document.documentElement).appendChild(s);
  }

  function widgetOf(form) { return form.__abWidget || null; }
  function stateOf(form) {
    const w = widgetOf(form);
    const el = w && w.querySelector(".altcha[data-state]");
    return el ? el.getAttribute("data-state") : null;
  }
  function payloadOf(form) {
    const w = widgetOf(form);
    if (stateOf(form) === "expired") return null; // the engine keeps the stale value in its field
    const field = w && w.querySelector('input[name="altcha"]');
    return field && field.value ? field.value : null;
  }
  function boxCheckbox(form) {
    const w = widgetOf(form);
    return w ? w.querySelector('input[type="checkbox"]') : null;
  }

  function waitFor(cond, ms) {
    return new Promise(function (resolve) {
      if (cond()) return resolve(true);
      let n = 0;
      const t = setInterval(function () {
        n += 100;
        if (cond()) { clearInterval(t); resolve(true); }
        else if (n >= ms) { clearInterval(t); resolve(false); }
      }, 100);
    });
  }

  // The engine never answered, or the widget got no challenge from the Worker: ALTCHA can't be
  // solved, so it stops blocking (the box's required checkbox and the engine's "Verifying..."
  // custom validity are released) and the send goes on with Turnstile only.
  function altchaDown(form) {
    form.__abDown = true;
    const cb = boxCheckbox(form);
    if (cb) {
      cb.required = false;
      try { cb.setCustomValidity(""); } catch (e) { /* no-op */ }
    }
  }

  // Sets the box's tick (border style) and its row (gap) as configured, now and whenever the engine draws them again.
  function tickLook(w) {
    const apply = function () {
      const cb = w.querySelector('input[type="checkbox"]');
      if (cb && BOX_TICK.borderStyle && cb.style.borderStyle !== BOX_TICK.borderStyle) cb.style.borderStyle = BOX_TICK.borderStyle;
      const row = w.querySelector(".altcha-checkbox-wrap");
      if (row && BOX_TICK.gap && row.style.gap !== BOX_TICK.gap) row.style.gap = BOX_TICK.gap;
    };
    apply();
    if (window.MutationObserver) new MutationObserver(apply).observe(w, { childList: true, subtree: true });
  }

  function injectBox(form) {
    if (form.__abWidget) return;
    const w = document.createElement("altcha-widget");
    w.setAttribute("challenge", form.__abChallenge); // made in this page (makeChallenge)
    w.setAttribute("name", "altcha");
    w.setAttribute("configuration", JSON.stringify({ hideFooter: true, type: "checkbox", hideLogo: true }));
    for (const k in BOX_VARS) w.style.setProperty(k, BOX_VARS[k]);
    // No class "altcha" on the element: the engine's own .altcha rule hides anything with that
    // class that has no data-visible, which would hide the box.
    w.addEventListener("statechange", function (e) {
      const st = e && e.detail && e.detail.state;
      if (st === "error") altchaDown(form);
      else if (st === "expired") rearm(form); // the next tick solves a fresh challenge
      else if (st === "verified" && form.__abDown) {
        form.__abDown = false;
        const cb = boxCheckbox(form);
        if (cb) cb.required = true;
      }
    });
    let holder = form.querySelector(".form_field-altcha");
    if (!holder) {
      holder = document.createElement("div");
      holder.className = "form_field-altcha";
      const btn = submitBtn(form);
      if (btn && btn.parentNode) btn.parentNode.insertBefore(holder, btn);
      else form.appendChild(holder);
    }
    holder.appendChild(w);
    tickLook(w);
    form.__abBox = holder;
    form.__abWidget = w;
  }

  // "send" / "open" (the Worker or the engine did not answer) / "refuse".
  async function altchaCheck(form) {
    if (form.querySelector(BOX_SKIP_WHEN)) return "send";
    if (!widgetOf(form)) return form.__abDown ? "open" : "refuse"; // the engine is still loading
    let payload = payloadOf(form);
    if (!payload && stateOf(form) === "verifying") {
      await waitFor(function () { return stateOf(form) !== "verifying"; }, TIMEOUT_MS);
      payload = payloadOf(form);
    }
    if (!payload) return form.__abDown ? "open" : "refuse";
    const result = await verifyPayload(payload);
    if (result === "ok") return "send";
    if (result === "timeout") return "open";
    // The Worker said no (forged or expired): the box is ticked again by the visitor.
    const w = widgetOf(form);
    try { if (w && typeof w.reset === "function") w.reset(); } catch (err) { /* no-op */ }
    rearm(form);
    return "refuse";
  }

  function pointAtBox(form) {
    const cb = boxCheckbox(form);
    if (cb) { try { cb.focus(); cb.reportValidity(); } catch (e) { /* no-op */ } }
  }

  // Our own re-submit, in a new task (a requestSubmit() from a microtask during a real click is
  // ignored). The box leaves the form for the synchronous length of the submit event, where
  // Webflow's handler reads the fields; the widget keeps its state across the move.
  function send(form) {
    setTimeout(function () {
      const box = form.__abBox || null;
      const home = box ? box.parentNode : null;
      const anchor = box ? box.nextSibling : null;
      try {
        // A move that fails leaves the box in the form: the send still goes and the form is freed.
        try { if (box && form.parentNode) form.parentNode.insertBefore(box, form); } catch (e) { /* no-op */ }
        form.__abPassed = true;
        if (typeof form.requestSubmit === "function") form.requestSubmit(submitBtn(form) || undefined);
        else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      } finally {
        form.__abPassed = false;
        form.__abHeld = false;
        if (box) restoreBox(form, box, home, anchor);
        refreshTurnstile(form); // invalidate the single-use token just sent
      }
    }, 0);
  }

  // Back where it was: in its old parent, before its old next sibling; if that parent is no longer
  // in the form, at the form's end. Never throws: the Turnstile refresh after it has to run.
  function restoreBox(form, box, home, anchor) {
    try {
      if (home && (home === form || form.contains(home))) {
        home.insertBefore(box, anchor && anchor.parentNode === home ? anchor : null);
      } else {
        form.appendChild(box);
      }
    } catch (e) { /* no-op */ }
  }

  function gate(form) {
    form.addEventListener(
      "submit",
      function (e) {
        if (form.__abPassed) return; // our own re-submit: let Webflow handle it
        e.preventDefault();
        e.stopImmediatePropagation();
        if (form.__abHeld) return; // already checking: a second click must not send twice
        form.__abHeld = true;
        (async function () {
          let verdict = "send";
          try { if (form.__abBoxForm) verdict = await altchaCheck(form); } catch (err) { verdict = "open"; }
          if (verdict === "refuse") { form.__abHeld = false; pointAtBox(form); return; }
          try { await attachTurnstileToken(form); } catch (err) { /* fail open */ }
          send(form); // releases __abHeld once the submit has gone through
        })();
      },
      true, // capture: runs before webflow.js's submit handler
    );
  }

  // box: true = the ALTCHA box + Turnstile; false = Turnstile only.
  function setupForm(form, box) {
    if (form.__abReady) return;
    form.__abReady = true;
    form.__abBoxForm = box;
    if (!box && !turnstileSitekey(form)) return;
    prepareTurnstile(form);
    gate(form); // held from the start; an unticked box never sends
    if (!box) return;
    boxForms.push(form);
    loadAltcha();
    rearm(form); // the first challenge: the box is drawn once it and the engine are ready
    let waited = 0;
    const timer = setInterval(function () {
      waited += 100;
      if (window.customElements && customElements.get("altcha-widget") && form.__abChallenge) {
        clearInterval(timer);
        injectBox(form);
      } else if (form.__abDown || waited >= ENGINE_WAIT_MS) {
        clearInterval(timer);
        altchaDown(form); // the engine never came: Turnstile only
      }
    }, 100);
  }

  function boot() {
    const box = document.querySelectorAll(BOX_FORM_SELECTOR);
    for (let i = 0; i < box.length; i++) setupForm(box[i], true);
    const ts = document.querySelectorAll(TS_FORM_SELECTOR);
    for (let i = 0; i < ts.length; i++) setupForm(ts[i], false);
  }

  boot();
})();
