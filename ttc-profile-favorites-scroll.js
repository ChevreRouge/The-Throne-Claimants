(function () {
  "use strict";

  function initFavoritesScroll() {
    var form = document.querySelector('form[action*="search_id=favouritesearch"]');
    if (!form || form.dataset.ttcFavoritesScroll === "ready") return;

    var table = form.querySelector("table");
    if (!table) return;

    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    if (rows.length < 2) return;

    var headerRow = rows[0];
    var dataRows = rows.slice(1).filter(function (row) {
      return row.querySelector("td, th");
    });
    if (!dataRows.length) return;

    var scroll = document.createElement("div");
    scroll.className = "ttc-favorites-rows-scroll";
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "Liste des favoris");
    scroll.tabIndex = 0;
    headerRow.classList.add("ttc-favorites-header-row");

    // Seul le tableau est enveloppé : les fieldsets de sélection et de
    // suppression restent après lui, dans le formulaire et le panneau.
    form.insertBefore(scroll, table);
    scroll.appendChild(table);

    function sizeRowsViewport() {
      var height = headerRow.getBoundingClientRect().height;
      dataRows.slice(0, 3).forEach(function (row) {
        height += row.getBoundingClientRect().height;
      });
      // Le tableau utilise border-spacing vertical de 6px.
      height += 6 * (Math.min(dataRows.length, 3) + 1) + 2;

      if (dataRows.length > 3) {
        scroll.style.setProperty("height", Math.ceil(height) + "px", "important");
        scroll.style.setProperty("min-height", "0", "important");
        scroll.style.setProperty("max-height", Math.ceil(height) + "px", "important");
        scroll.style.setProperty("overflow-y", "scroll", "important");
      } else {
        scroll.style.setProperty("height", "auto", "important");
        scroll.style.setProperty("max-height", "none", "important");
        scroll.style.setProperty("overflow-y", "hidden", "important");
      }
    }

    sizeRowsViewport();
    window.requestAnimationFrame(sizeRowsViewport);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(sizeRowsViewport);
    }
    window.addEventListener("resize", sizeRowsViewport);

    form.dataset.ttcFavoritesScroll = "ready";
    form.classList.add("ttc-favorites-scroll-ready");
  }

  function scheduleInit() {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(initFavoritesScroll);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleInit, { once: true });
  } else {
    scheduleInit();
  }
  window.addEventListener("load", scheduleInit, { once: true });

  // Relance si Forumactif insère le formulaire après le chargement initial.
  var observer = new MutationObserver(function () {
    var form = document.querySelector('form[action*="search_id=favouritesearch"]');
    if (form && form.dataset.ttcFavoritesScroll !== "ready") scheduleInit();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();