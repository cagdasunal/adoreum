/* Adoreum site script, core part (ADR-079). Register site-wide, in the footer: it runs where it is placed, with no ready event.
   It does what local's preview script (shared/runtime-preview.js) does and Webflow cannot do natively:
   1. Membership billing switch: Enter or Space on a .plans_toggle-option clicks it, so the Webflow Interaction runs as for a mouse;
      aria-pressed follows the is-current class the Interaction moves.
   2. Phone picker ([data-phone-picker], contact and register): the visible flag and code follow the chosen option. Flags come from
      flag-icons 4x3 (MIT, the set local uses); gb keeps the page's own image.
   3. List filler: takes the lists the data parts (adoreum-site-phone.js, adoreum-site-countries.js) push to window.adoreumLists,
      in either load order, and fills a select that holds fewer options than the list.
   4. Member multi-choice (register, ADR-102; live only, local runs no Memberstack): Memberstack joins a checkbox group with ",", the app's members hold "|" (the old
      site's profile.js). As there, a hidden field takes the group's data-ms-member and gets the ticked values joined with "|".
   5. Footer newsletter (ADR-105): the Join button (.footer_submit) is hidden at rest in the style sheet; focusing the email input adds its combo
      is-visible (fade and 8px slide are the sheet's). It stays while focus is inside the form or the field holds an address.
      Focusing the input also sets its placeholder to 'Enter your email address' (ADR-132); the placeholder is not put back on blur.
   6. Team member page, "See all our people" (ADR-120): the button (aria-controls names the more-grid) hides the grid's items after the third,
      and a press (click, Enter or Space: it is a role="button" block) shows them in place, a second press hides them again; aria-expanded follows.
      No motion, so nothing to reduce. */
(() => {
  if (window.__adoreumSiteV1) return;
  window.__adoreumSiteV1 = true;

  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const flags = 'https://cdn.jsdelivr.net/npm/flag-icons@7.6.0/flags/4x3/';
  const indicatorA = 0x1F1E6; /* regional indicator letter A: two of them make a flag emoji */

  all('.plans_toggle-option').forEach((option) => {
    const press = () => option.setAttribute('aria-pressed', String(option.classList.contains('is-current')));
    option.setAttribute('tabindex', '0');
    option.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      option.click();
    });
    new MutationObserver(press).observe(option, { attributes: true, attributeFilter: ['class'] });
    press();
  });

  const pickers = all('[data-phone-picker]').map((picker) => {
    const select = picker.querySelector('select');
    const flag = picker.querySelector('[data-phone-flag]');
    const code = picker.querySelector('[data-phone-code]');
    if (!select || !flag || !code) return () => {};
    const own = flag.getAttribute('src'); /* the page's gb image */
    const show = () => {
      const option = select.options[select.selectedIndex];
      if (!option) return;
      const points = Array.from(option.textContent.split(' ')[0], (c) => c.codePointAt(0));
      if (points.length === 2 && points.every((p) => p >= indicatorA && p < indicatorA + 26)) {
        const iso = String.fromCharCode(97 + points[0] - indicatorA, 97 + points[1] - indicatorA);
        flag.removeAttribute('srcset');
        flag.setAttribute('src', iso === 'gb' ? own : flags + iso + '.svg');
      }
      code.textContent = option.value;
    };
    select.addEventListener('change', show);
    show();
    return show;
  });

  /* A list is [kind, codes, local]: kind 'phone' (ISO + dial digits per entry) or 'country' (ISO per entry), in local's order;
     local holds local's text for every name that a browser's Intl.DisplayNames still words differently once "&" reads "and" and a leading
     "St." reads "Saint". The United Kingdom is the default. */
  const fill = ([kind, codes, local]) => {
    const phone = kind === 'phone';
    const items = codes.match(phone ? /[A-Z]{2}\d+/g : /[A-Z]{2}/g);
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    all(phone ? '[data-phone-picker] select' : 'select#country').forEach((select) => {
      if (select.options.length >= items.length) return;
      select.textContent = '';
      items.forEach((item) => {
        const iso = item.slice(0, 2);
        const name = local[iso] || names.of(iso).replace(/&/g, 'and').replace(/^St\. /, 'Saint ');
        const dial = '+' + item.slice(2);
        const emoji = String.fromCodePoint(indicatorA + iso.charCodeAt(0) - 65, indicatorA + iso.charCodeAt(1) - 65);
        const home = iso === 'GB';
        select.add(new Option(phone ? emoji + ' ' + name + ' (' + dial + ')' : name, phone ? dial : name, home, home));
      });
    });
    pickers.forEach((show) => show());
  };

  all('.register_options[data-ms-member]').forEach((group) => {
    const field = document.createElement('input');
    field.type = 'hidden';
    field.setAttribute('data-ms-member', group.getAttribute('data-ms-member'));
    const copy = () => {
      field.value = Array.from(group.querySelectorAll('[data-ms-value]:checked'), (box) => box.getAttribute('data-ms-value')).join('|');
    };
    group.removeAttribute('data-ms-member');
    group.appendChild(field);
    group.addEventListener('change', copy);
    copy();
  });

  const footerInput = document.querySelector('.footer_input');
  const footerSubmit = document.querySelector('.footer_submit');
  if (footerInput && footerSubmit && footerInput.form) {
    const footerForm = footerInput.form;
    if (footerInput.value) footerSubmit.classList.add('is-visible');
    footerInput.addEventListener('focus', () => {
      footerSubmit.classList.add('is-visible');
      footerInput.placeholder = 'Enter your email address';
    });
    footerForm.addEventListener('focusout', () => {
      window.requestAnimationFrame(() => {
        if (footerForm.contains(document.activeElement) || footerInput.value) return;
        footerSubmit.classList.remove('is-visible');
      });
    });
  }

  all('.team-member_see-all[aria-controls]').forEach((button) => {
    const grid = document.getElementById(button.getAttribute('aria-controls'));
    const rest = grid ? Array.from(grid.children).slice(3) : [];
    if (!rest.length) return;
    const show = (open) => {
      rest.forEach((item) => { item.hidden = !open; });
      button.setAttribute('aria-expanded', String(open));
    };
    show(false);
    button.addEventListener('click', () => show(button.getAttribute('aria-expanded') !== 'true'));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      button.click();
    });
  });

  const queue = window.adoreumLists = window.adoreumLists || [];
  queue.forEach(fill);
  queue.push = fill;
})();
