(function () {
  "use strict";

  function normalizeText(value) {
    return (value || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function initFavoritesScroll() {
    var form = document.querySelector('form[action*="search_id=favouritesearch"]');
    if (!form || form.dataset.ttcFavoritesScroll === "ready") return;

    var table = form.querySelector("table");
    if (!table) return;

    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    var headerRow = rows.find(function (row) {
      var text = normalizeText(row.textContent);
      return row.querySelector("th") ||
        (text.indexOf("sujet") !== -1 && text.indexOf("rechercher dans") !== -1);
    });
    if (!headerRow) return;

    var dataRows = rows.filter(function (row) {
      return row !== headerRow && row.querySelector("td");
    });

    // Conserver le tableau natif et sa ligne d'en-tête : aucune copie,
    // aucun déplacement de cellules et aucune reconstruction des colonnes.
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

    // Seul le tableau est enveloppé : les commandes natives qui le suivent
    // restent dans le formulaire, à l'intérieur du panneau de fond.
    form.insertBefore(scroll, table);
    scroll.appendChild(table);

    var visibleRows = dataRows.slice(0, 3);
    var headerHeight = headerRow.getBoundingClientRect().height;
    var visibleHeight = visibleRows.reduce(function (total, row) {
      return total + row.getBoundingClientRect().height;
    }, 0);
    var rowGap = 6;
    var visibleSpacing = Math.max(0, visibleRows.length) * rowGap;
    scroll.style.maxHeight = Math.ceil(headerHeight + visibleHeight + visibleSpacing + 2) + "px";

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
