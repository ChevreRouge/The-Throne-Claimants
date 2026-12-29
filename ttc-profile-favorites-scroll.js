(function () {
  "use strict";

  function normalizeText(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function initFavoritesScroll() {
    var form = document.querySelector('form[action*="search_id=favouritesearch"]');
    if (!form || form.dataset.ttcFavoritesScroll === "ready") return;

    var table = form.querySelector("table");
    if (!table) return;

    // Le DOM confirmé sur le forum contient six lignes : la première est
    // l'en-tête, les suivantes sont les favoris. Ne pas déduire l'en-tête
    // depuis textContent : Forumactif concatène parfois les cellules sans espace.
    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    if (rows.length < 1) return;

    var headerRow = rows[0];
    var dataRows = rows.slice(1).filter(function (row) {
      return row.querySelector("td, th");
    });

    headerRow.classList.add("ttc-favorites-header-row");

    var tableWidth = Math.ceil(table.getBoundingClientRect().width);
    var scroll = document.createElement("div");
    scroll.className = "ttc-favorites-rows-scroll";
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "Liste des favoris");
    scroll.tabIndex = 0;
    scroll.style.width = (tableWidth + 8) + "px";
    scroll.style.maxWidth = "none";
    scroll.style.boxSizing = "border-box";
    scroll.style.overflowX = "hidden";
    scroll.style.overflowY = dataRows.length > 3 ? "auto" : "hidden";

    // Le conteneur entoure exclusivement le tableau. Le fieldset natif
    // (dont le bouton Supprimer) reste après lui, dans le même formulaire
    // et dans le panneau bleu. Aucun contrôle n'est déplacé ou modifié.
    form.insertBefore(scroll, table);
    scroll.appendChild(table);

    function applyThreeRowLimit() {
      var headerHeight = headerRow.getBoundingClientRect().height;
      var visibleRows = dataRows.slice(0, 3);
      var visibleHeight = visibleRows.reduce(function (total, row) {
        return total + row.getBoundingClientRect().height;
      }, 0);
      var spacing = 6 * (visibleRows.length + 1);
      var targetHeight = Math.ceil(headerHeight + visibleHeight + spacing + 2);

      scroll.style.height = dataRows.length > 3 ? targetHeight + "px" : "auto";
      scroll.style.maxHeight = dataRows.length > 3 ? targetHeight + "px" : "none";
      scroll.style.overflowY = dataRows.length > 3 ? "auto" : "hidden";
    }

    applyThreeRowLimit();
    window.requestAnimationFrame(applyThreeRowLimit);

    form.dataset.ttcFavoritesScroll = "ready";
    form.classList.add("ttc-favorites-scroll-ready");
  }

  function startAfterLayout() {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(initFavoritesScroll);
    });
  }

  if (document.readyState === "complete") {
    startAfterLayout();
  } else {
    window.addEventListener("load", startAfterLayout, { once: true });
  }
}());
