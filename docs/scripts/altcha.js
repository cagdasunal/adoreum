/*!
 * Visible Cloudflare Turnstile on chosen Webflow forms (tools/altcha widget "turnstile-visible").
 * Rendered by tools/altcha/altcha.py from the turnstile-visible block of forms.js.tmpl; do NOT
 * hand-edit a rendered build. No ALTCHA, no Worker: Webflow's own form spam protection checks
 * the token with Webflow's secret. The box is drawn from the form's OWN data-turnstile-sitekey
 * into a static .form_field-captcha holder; Submit stays disabled until Turnstile hands over a
 * token, and is disabled again when the token errors or expires. A form with no sitekey is
 * left alone.
 */
(function () {
  "use strict";

  if (window.__turnstileVisible_v1) return;
  window.__turnstileVisible_v1 = true;

  const VISIBLE_FORM_SELECTOR = "form#wf-form-Contact, form#wf-form-Register-Form";

  function submitBtn(form) { return form.querySelector('[type="submit"]'); }

  function turnstileSitekey(form) {
    return form.getAttribute("data-turnstile-sitekey") || null;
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

  function visibleLang() {
    return (document.documentElement.lang || "").slice(0, 2).toLowerCase() || "auto";
  }

  function disableSubmit(form) {
    try {
      if (window.jQuery && typeof window.jQuery.data === "function") {
        const st = window.jQuery.data(form, ".w-form");
        if (st) st.turnstileToken = null;
      }
    } catch (e) { /* no-op */ }
    const btn = submitBtn(form);
    if (btn) btn.disabled = true;
  }

  // The form's own .form_field-captcha (placed in the Designer), else one made before Submit.
  function captchaHolder(form) {
    let holder = form.querySelector(".form_field-captcha");
    if (!holder) {
      holder = document.createElement("div");
      holder.className = "form_field-captcha";
      const btn = submitBtn(form);
      if (btn && btn.parentNode) btn.parentNode.insertBefore(holder, btn);
      else form.appendChild(holder);
    }
    return holder;
  }

  function setTokenField(form, token) {
    const fields = form.querySelectorAll('input[name="cf-turnstile-response"]');
    if (!fields.length) {
      const inp = document.createElement("input");
      inp.type = "hidden";
      inp.name = "cf-turnstile-response";
      inp.value = token;
      form.appendChild(inp);
      return;
    }
    for (let i = 0; i < fields.length; i++) fields[i].value = token;
  }

  // Returns false only while window.turnstile has not loaded yet (the caller polls again).
  function renderVisible(form) {
    if (form.__tsVisibleRendered) return true;
    if (!window.turnstile || typeof window.turnstile.render !== "function") return false;
    form.__tsVisibleRendered = true;
    try {
      form.__tsVisibleWidgetId = window.turnstile.render(captchaHolder(form), {
        sitekey: turnstileSitekey(form),
        appearance: "always",
        size: "flexible",
        theme: "light",
        language: visibleLang(),
        callback: function (token) { setTokenField(form, token); enableSubmit(form, token); },
        "error-callback": function () { disableSubmit(form); },
        "expired-callback": function () { disableSubmit(form); },
      });
    } catch (e) { disableSubmit(form); }
    return true;
  }

  // Turnstile tokens are single-use: after Webflow has read the form, ask for a fresh one.
  function resetVisible(form) {
    disableSubmit(form);
    try {
      if (form.__tsVisibleWidgetId != null && window.turnstile && typeof window.turnstile.reset === "function") {
        window.turnstile.reset(form.__tsVisibleWidgetId);
      }
    } catch (e) { /* no-op */ }
  }

  function setupVisible(form) {
    if (form.__tsVisibleReady) return;
    if (!turnstileSitekey(form)) return; // not Turnstile-protected: leave it alone
    form.__tsVisibleReady = true;
    form.setAttribute("data-wf-no-turnstile", ""); // stop Webflow's broken native flow
    captchaHolder(form);
    disableSubmit(form); // no token yet = no Submit
    form.addEventListener("submit", function () {
      setTimeout(function () { resetVisible(form); }, 0);
    });
  }

  // One pass over the chosen forms; true when every form is set up and drawn.
  function visiblePass() {
    const forms = document.querySelectorAll(VISIBLE_FORM_SELECTOR);
    let waiting = 0;
    for (let i = 0; i < forms.length; i++) {
      setupVisible(forms[i]);
      if (forms[i].__tsVisibleReady && !renderVisible(forms[i])) waiting++;
    }
    return forms.length > 0 && !waiting;
  }

  function bootVisible() {
    // First pass NOW, before any timer: data-wf-no-turnstile must be on the forms before
    // Webflow's forms init (DOM ready) runs, or Webflow draws its own second widget.
    if (visiblePass()) return;
    let tries = 0;
    const timer = setInterval(function () {
      tries++;
      if (visiblePass() || tries > 200) clearInterval(timer); // ~20s cap
    }, 100);
  }

  bootVisible();
})();
