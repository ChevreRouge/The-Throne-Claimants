(function () {
  "use strict";

  function initFavoritesScroll() {
    var form = document.querySelector('form[action*="search_id=favouritesearch"]');
    if (!form || form.dataset.ttcFavoritesScroll === "ready") return;

    var table = form.querySelector("table");
    if (!table) return;

    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    var headerRow = rows.find(function (row) {
      var text = (row.textContent || "").replace(/\\s+/g, " ").trim().toLowerCase();
      return row.querySelector("th") || (text.indexOf("sujet") !== -1 && text.indexOf("rechercher dans") !== -1);
    });
    if (!headerRow) return;

    var cells = Array.prototype.slice.call(headerRow.children);
    if (!cells.length) return;

    var measuredWidths = cells.map(function (cell) {
      return Math.max(1, cell.getBoundingClientRect().width);
    });
    var tableWidth = Math.max(table.getBoundingClientRect().width, measuredWidths.reduce(function (a, b) { return a + b; }, 0));
    var dataRows = rows.filter(function (row) { return row !== headerRow && row.querySelector("td"); });
    if (!dataRows.length) return;

    var headerTable = table.cloneNode(false);
    headerTable.removeAttribute("id");
    headerTable.classList.add("ttc-favorites-header-table");
    headerTable.setAttribute("aria-label", "En-tête des favoris");
    headerTable.style.width = tableWidth + "px";
    headerTable.style.minWidth = tableWidth + "px";
    headerTable.style.maxWidth = "none";

    var headerGroup = document.createElement("thead");
    headerGroup.appendChild(headerRow);
    headerTable.appendChild(headerGroup);

    function applyMeasuredColumns(targetTable) {
      var oldGroup = targetTable.querySelector("colgroup");
      if (oldGroup) oldGroup.remove();
      var group = document.createElement("colgroup");
      measuredWidths.forEach(function (width) {
        var col = document.createElement("col");
        col.style.width = width + "px";
        group.appendChild(col);
      });
      targetTable.insertBefore(group, targetTable.firstChild);
      targetTable.style.tableLayout = "fixed";
      targetTable.style.width = tableWidth + "px";
      targetTable.style.minWidth = tableWidth + "px";
    }

    applyMeasuredColumns(headerTable);
    applyMeasuredColumns(table);

    var scroll = document.createElement("div");
    scroll.className = "ttc-favorites-rows-scroll";
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "Liste des favoris");
    scroll.tabIndex = 0;

    table.parentNode.insertBefore(headerTable, table);
    table.parentNode.insertBefore(scroll, table);
    scroll.appendChild(table);

    var visibleRows = dataRows.slice(0, 3);
    var visibleHeight = visibleRows.reduce(function (total, row) {
      return total + row.getBoundingClientRect().height;
    }, 0);
    var spacing = Math.max(0, visibleRows.length - 1) * 6;
    scroll.style.width = tableWidth + "px";
    scroll.style.maxWidth = "none";
    scroll.style.boxSizing = "border-box";
    scroll.style.maxHeight = Math.ceil(visibleHeight + spacing + 2) + "px";
    scroll.style.overflowY = dataRows.length > 3 ? "auto" : "hidden";
    scroll.style.overflowX = "hidden";

    form.dataset.ttcFavoritesScroll = "ready";
    form.classList.add("ttc-favorites-scroll-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFavoritesScroll, { once: true });
  } else {
    initFavoritesScroll();
  }
  window.addEventListener("load", initFavoritesScroll, { once: true });
}());