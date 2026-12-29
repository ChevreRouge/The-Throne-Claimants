(function () {
  "use strict";

  function initFavoritesScroll() {
    var forms = document.querySelectorAll('form[action*="favouritesearch"]');
    forms.forEach(function (form) {
      if (form.dataset.ttcFavoritesScroll === "ready") return;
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
      form.insertBefore(scroll, table);
      scroll.appendChild(table);

      function updateHeight() {
        var visibleRows = dataRows.slice(0, 3);
        var height = headerRow.getBoundingClientRect().height;
        visibleRows.forEach(function (row) {
          height += row.getBoundingClientRect().height;
        });
        // border-spacing vertical du tableau : 6px entre les quatre rangées.
        height += 6 * (visibleRows.length + 1) + 2;
        if (dataRows.length > 3) {
          scroll.style.height = Math.ceil(height) + "px";
          scroll.style.maxHeight = Math.ceil(height) + "px";
          scroll.style.overflowY = "auto";
        } else {
          scroll.style.height = "auto";
          scroll.style.maxHeight = "none";
          scroll.style.overflowY = "hidden";
        }
      }

      updateHeight();
      window.requestAnimationFrame(updateHeight);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(updateHeight);
      }
      window.addEventListener("resize", updateHeight);
      form.dataset.ttcFavoritesScroll = "ready";
      form.classList.add("ttc-favorites-scroll-ready");
    });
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

  // Forumactif peut injecter le contenu du profil après le chargement initial.
  var observer = new MutationObserver(function () {
    if (!document.querySelector('form[data-ttc-favorites-scroll="ready"]')) {
      scheduleInit();
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();