/* THE THRONE CLAIMANTS — Activation ciblée de la mise en page Sujets surveillés.
   Le template search_results_topics ne contient pas #tabs : la route est identifiée
   par son paramètre natif search_id=watchsearch, puis confirmée par la liste de sujets. */
(function () {
  'use strict';
  var params = new URLSearchParams(window.location.search);
  if (params.get('search_id') !== 'watchsearch') return;
  if (!document.querySelector('.topicslist_row')) return;
  document.documentElement.classList.add('ttc-watchlist-page');
})();
