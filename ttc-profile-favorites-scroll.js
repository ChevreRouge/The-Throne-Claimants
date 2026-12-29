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

    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    var headerRow = rows.find(function (row) {
      var text = normalizeText(row.textContent);
      return row.querySelector("th") ||
        (text.indexOf("sujet") !== -1 && text.indexOf("rechercher dans") !== -1);
    });
    if (!headerRow) return;

    var headerCells = Array.prototype.slice.call(headerRow.children);
    if (!headerCells.length) return;

    // Mesurer le tableau natif avant de déplacer sa ligne d'en-tête.
    var measuredWidths = headerCells.map(function (cell) {
      return Math.max(1, cell.getBoundingClientRect().width);
    });
    var measuredTableWidth = table.getBoundingClientRect().width;
    var tableWidth = Math.ceil(Math.max(
      measuredTableWidth,
      measuredWidths.reduce(function (total, width) { return total + width; }, 0)
    ));

    var dataRows = rows.filter(function (row) {
      return row !== headerRow && row.querySelector("td");
    });

    var headerTable = table.cloneNode(false);
    headerTable.removeAttribute("id");
    headerTable.classList.add("ttc-favorites-header-table");
    headerTable.setAttribute("aria-label", "En-tête des favoris");
    headerTable.style.width = tableWidth + "px";
    headerTable.style.minWidth = tableWidth + "px";
    headerTable.style.maxWidth = "none";
    headerTable.style.margin = "0";

    var headerGroup = document.createElement("thead");
    headerGroup.appendChild(headerRow);
    headerTable.appendChild(headerGroup);

    function applyMeasuredColumns(targetTable) {
      var previousGroup = targetTable.querySelector("colgroup");
      if (previousGroup) previousGroup.remove();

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
      targetTable.style.maxWidth = "none";
      targetTable.style.margin = "0";
    }

    applyMeasuredColumns(headerTable);
    applyMeasuredColumns(table);

    var shell = document.createElement("div");
    shell.className = "ttc-favorites-table-shell";
    shell.style.width = (tableWidth + 16) + "px";
    shell.style.maxWidth = "none";
    shell.style.overflow = "visible";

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

    // La ligne d'en-tête devient une table sœur ; seule la table de données défile.
    form.insertBefore(shell, table);
    shell.appendChild(headerTable);
    shell.appendChild(scroll);
    scroll.appendChild(table);

    var visibleRows = dataRows.slice(0, 3);
    var visibleHeight = visibleRows.reduce(function (total, row) {
      return total + row.getBoundingClientRect().height;
    }, 0);
    var rowGap = 6;
    var visibleSpacing = Math.max(0, visibleRows.length - 1) * rowGap;
    scroll.style.maxHeight = Math.ceil(visibleHeight + visibleSpacing + 2) + "px";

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