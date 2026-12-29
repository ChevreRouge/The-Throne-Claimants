/* TTC — Organisation ciblée de l'onglet Sujets surveillés.
   Les cartes et leurs liens natifs sont conservés ; seul leur conteneur défile. */
(function () {
  "use strict";
  var MAX_VISIBLE_ROWS = 3;
  function onWatchlistRoute() {
    return new URLSearchParams(window.location.search).get("search_id") === "watchsearch";
  }
  function measure(scroll, rows) {
    scroll.style.setProperty("overflow-x", "hidden", "important");
    scroll.style.setProperty("overflow-y", rows.length > MAX_VISIBLE_ROWS ? "scroll" : "hidden", "important");
    if (rows.length > MAX_VISIBLE_ROWS) {
      var last = rows[MAX_VISIBLE_ROWS - 1];
      var height = Math.ceil(last.getBoundingClientRect().bottom - scroll.getBoundingClientRect().top + 1);
      scroll.style.setProperty("height", height + "px", "important");
      scroll.style.setProperty("max-height", height + "px", "important");
    } else {
      scroll.style.setProperty("height", "auto", "important");
      scroll.style.setProperty("max-height", "none", "important");
    }
  }
  function init() {
    if (!onWatchlistRoute()) return;
    var root = document.querySelector("#main-content .container.ttc-watchlist-page, #main-content .container:has(.topicslist_row)");
    if (!root || root.dataset.ttcWatchlistReady === "1") return;
    var form = root.querySelector("form");
    if (!form) return;
    var rows = Array.prototype.slice.call(form.querySelectorAll(".topicslist_row"));
    if (!rows.length) return;

    document.documentElement.classList.add("ttc-watchlist-route");
    root.classList.add("ttc-watchlist-page");
    var header = form.querySelector(".ttc-watchlist-header");
    if (!header) {
      header = document.createElement("div");
      header.className = "ttc-watchlist-header";
      header.setAttribute("aria-hidden", "true");
      ["Sujets","Réponses / Vues","Derniers Messages","X"].forEach(function(label) {
        var cell = document.createElement("span");
        cell.textContent = label;
        header.appendChild(cell);
      });
      form.insertBefore(header, rows[0]);
    }

    var scroll = form.querySelector(".ttc-watchlist-rows-scroll");
    if (!scroll) {
      scroll = document.createElement("div");
      scroll.className = "ttc-watchlist-rows-scroll";
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "Liste des sujets surveillés");
      scroll.tabIndex = 0;
      form.insertBefore(scroll, rows[0]);
      rows.forEach(function(row) { scroll.appendChild(row); });
    }

    function refresh() { measure(scroll, rows); }
    refresh();
    window.requestAnimationFrame(refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener("resize", refresh, { passive: true });
    if (typeof ResizeObserver === "function") {
      var observer = new ResizeObserver(refresh);
      rows.slice(0, MAX_VISIBLE_ROWS).forEach(function(row) { observer.observe(row); });
    }
    root.dataset.ttcWatchlistReady = "1";
  }
  function schedule() {
    window.requestAnimationFrame(function() { window.requestAnimationFrame(init); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule, { once: true });
  else schedule();
  window.addEventListener("load", schedule, { once: true });
})();
