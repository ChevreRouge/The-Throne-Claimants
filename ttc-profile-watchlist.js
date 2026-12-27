/* THE THRONE CLAIMANTS — Activation ciblée de la mise en page Sujets surveillés.
   Le template search_results_topics peut varier selon la version réellement publiée.
   La route et la structure native sont vérifiées avant d'ajouter la classe au conteneur. */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  if (params.get('search_id') !== 'watchsearch') return;

  function activateWatchlist() {
    var row = document.querySelector('.topicslist_row');
    if (!row) return;

    var container = row.closest('.container');
    if (!container) return;

    container.classList.add('ttc-watchlist-page');
    document.documentElement.classList.add('ttc-watchlist-page');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', activateWatchlist, { once: true });
  } else {
    activateWatchlist();
  }
})();
