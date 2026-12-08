/* Adoreum site script, country list part (ADR-079): the 194 countries of local's register select, as ISO codes in local's order.
   The core part (adoreum-site.js) names each entry with Intl.DisplayNames('en'); the table holds local's text wherever that differs.
   Register on /register only, in the footer. */
(() => {
  if (window.__adoreumCountryListV1) return;
  window.__adoreumCountryListV1 = true;
  (window.adoreumLists = window.adoreumLists || []).push(['country', 'GBAFALDZADAOAGARAMAUATAZBSBHBDBBBYBEBZBJBTBABWBRBNBGBFBICICVKHCMCACFTDCLCNCOKMCGCRHRCUCYCZCDDKDJDMDOECEGSVGQEREESZETFJFIFRGAGMGEDEGHGRGDGTGNGWGYHTVAHNHUISINIDIRIQIEILITJMJPJOKZKEKIKWKGLALVLBLSLRLYLILTLUMGMWMYMVMLMTMHMRMUMXFMMDMCMNMEMAMZMMNANRNPNLNZNINENGKPMKNOOMPKPWPSPAPGPYPEPHPLPTQARORURWKNLCVCWSSMSTSASNRSSCSLSGSKSISBSOZAKRSSESLKSDSRSECHSYTJTZTHTLTGTOTTTNTRTMTVUGUAAEUSUYUZVUVEVNYEZMZW', {
    CI: 'Côte d\'Ivoire',
    CV: 'Cabo Verde',
    CN: 'China',
    CG: 'Congo (Congo-Brazzaville)',
    CZ: 'Czechia (Czech Republic)',
    CD: 'Democratic Republic of the Congo',
    SZ: 'Eswatini (fmr. "Swaziland")',
    VA: 'Holy See',
    MM: 'Myanmar',
    PS: 'Palestine State',
    VC: 'Saint Vincent and the Grenadines',
    ST: 'Sao Tome and Principe',
    TR: 'Turkey',
    US: 'United States of America'
  }]);
})();
