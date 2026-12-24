/* TTC — Sortir la fenêtre Rechercher de la barre de navigation.
   Forumactif génère #search_menu dans le DOM de la navigation ; le déplacer
   directement sous body lui permet d'avoir son propre z-index, sans relever
   toute la barre et sans perturber les éléments qui la chevauchent. */
(function () {
  "use strict";

  function detachSearchPopup() {
    var popup = document.getElementById("search_menu");
    if (popup && document.body && popup.parentElement !== document.body) {
      document.body.appendChild(popup);
    }
  }

  function init() {
    detachSearchPopup();

    var observer = new MutationObserver(function () {
      detachSearchPopup();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
