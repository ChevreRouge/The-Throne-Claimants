(function () {
  "use strict";

  var FORM_SELECTOR = 'form[action*="search_id=favouritesearch"]';
  var MAX_VISIBLE_ROWS = 3;

  function normalize(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function findPageRoot(form) {
    var main = document.querySelector("#main-content");
    if (main) {
      var children = Array.prototype.slice.call(main.children);
      for (var i = 0; i < children.length; i++) {
        if (children[i].contains(form)) return children[i];
      }
    }
    return form.closest(".container, .panel") || form.parentElement;
  }

  function markNativeActions(root) {
    Array.prototype.slice.call(root.querySelectorAll("a")).forEach(function (link) {
      var label = normalize(link.textContent).replace(/[.!:]+$/g, "");
      if (label !== "tout sélectionner" && label !== "tout selectionner" &&
          label !== "tout désélectionner" && label !== "tout deselectionner") return;

      link.classList.add("ttc-favorites-bulk-action");
      var parent = link.closest(".right-box") || link.parentElement;
      if (parent) parent.classList.add("ttc-favorites-bulk-actions");
    });

    var submitFieldset = root.querySelector("fieldset.submit-buttons");
    if (!submitFieldset) {
      var deleteControl = Array.prototype.slice.call(root.querySelectorAll(
        'input[type="submit"], button[type="submit"]'
      )).find(function (control) {
        return normalize(control.value || control.textContent || control.getAttribute("aria-label"))
          .indexOf("supprimer") !== -1;
      });
      submitFieldset = deleteControl && deleteControl.closest("fieldset");
    }
    if (submitFieldset) submitFieldset.classList.add("ttc-favorites-submit");
  }

  function moveJumpboxOutsidePanel(root, favoritesForm) {
    var scope = root.parentElement || document;
    var selects = Array.prototype.slice.call(scope.querySelectorAll("select"));
    var jumpSelect = selects.find(function (select) {
      if (select.closest("form") === favoritesForm) return false;
      var context = normalize(
        (select.parentElement && select.parentElement.textContent) + " " +
        (select.parentElement && select.parentElement.parentElement &&
          select.parentElement.parentElement.textContent)
      );
      var name = (select.name || "") + " " + (select.id || "");
      return /sauter vers/.test(context) || /selected_id|jumpbox/i.test(name);
    });
    if (!jumpSelect) return;

    var jumpForm = jumpSelect.closest("form");
    var block = jumpForm || jumpSelect.closest(".jumpbox") || jumpSelect.parentElement;
    if (!block || block === favoritesForm) return;

    while (block.parentElement && block.parentElement !== root &&
      block.parentElement !== root.parentElement) {
      block = block.parentElement;
    }

    if (root.contains(block)) {
      root.insertAdjacentElement("afterend", block);
    } else if (block.parentElement === root.parentElement &&
      block.previousElementSibling !== root) {
      root.insertAdjacentElement("afterend", block);
    }
  }

  function measureRows(scroll, table, headerTable, dataRows) {
    scroll.style.setProperty("overflow-x", "hidden", "important");
    scroll.style.setProperty("width", "100%", "important");
    scroll.style.setProperty("max-width", "100%", "important");
    scroll.style.setProperty("overflow-y",
      dataRows.length > MAX_VISIBLE_ROWS ? "scroll" : "hidden", "important");

    var availableWidth = scroll.clientWidth;
    if (availableWidth > 0) {
      table.style.setProperty("width", availableWidth + "px", "important");
      headerTable.style.setProperty("width", availableWidth + "px", "important");
    }

    if (dataRows.length > MAX_VISIBLE_ROWS) {
      var lastVisibleRow = dataRows[MAX_VISIBLE_ROWS - 1];
      var height = lastVisibleRow.getBoundingClientRect().bottom -
        scroll.getBoundingClientRect().top + 1;
      var target = Math.ceil(height);
      scroll.style.setProperty("height", target + "px", "important");
      scroll.style.setProperty("min-height", "0", "important");
      scroll.style.setProperty("max-height", target + "px", "important");
    } else {
      scroll.style.setProperty("height", "auto", "important");
      scroll.style.setProperty("min-height", "0", "important");
      scroll.style.setProperty("max-height", "none", "important");
    }
  }

  function initFavorites() {
    var form = document.querySelector(FORM_SELECTOR);
    if (!form) return false;

    var table = form.querySelector("table");
    if (!table) return false;

    var root = findPageRoot(form);
    if (!root) return false;

    root.classList.add("ttc-favorites-page");
    form.classList.add("ttc-favorites-form");

    // Les wrappers réels (panel / inner / cp-main selon le rendu Forumactif)
    // sont rendus flex sans présumer d'un niveau d'imbrication précis.
    var ancestor = form.parentElement;
    while (ancestor && ancestor !== root) {
      ancestor.classList.add("ttc-favorites-flow");
      ancestor = ancestor.parentElement;
    }

    var title = root.querySelector("h1.page-title, h1");
    if (title) title.classList.add("ttc-favorites-title");

    var rows = Array.prototype.slice.call(table.rows);
    if (rows.length < 2) return false;

    var headerRow = table.tHead && table.tHead.rows.length
      ? table.tHead.rows[0]
      : rows[0];

    var dataRows = rows.filter(function (row) {
      return row !== headerRow && row.querySelector("td, th");
    });

    headerRow.classList.add("ttc-favorites-header-row");
    table.classList.add("ttc-favorites-table");

    var scroll = table.parentElement &&
      table.parentElement.classList.contains("ttc-favorites-rows-scroll")
      ? table.parentElement
      : null;

    if (!scroll) {
      scroll = document.createElement("div");
      scroll.className = "ttc-favorites-rows-scroll";
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "Liste des favoris");
      scroll.tabIndex = 0;
      table.parentNode.insertBefore(scroll, table);
      scroll.appendChild(table);
    }

    var headerTable = root.querySelector("table.ttc-favorites-header-table");
    if (!headerTable) {
      headerTable = document.createElement("table");
      headerTable.className = "ttc-favorites-table ttc-favorites-header-table";
      headerTable.setAttribute("aria-label", "En-tête des favoris");
      var header = document.createElement("thead");
      header.appendChild(headerRow);
      headerTable.appendChild(header);
      scroll.parentNode.insertBefore(headerTable, scroll);
    }

    moveJumpboxOutsidePanel(root, form);
    markNativeActions(root);

    function refresh() {
      measureRows(scroll, table, headerTable, dataRows);
      markNativeActions(root);
    }

    refresh();
    window.requestAnimationFrame(refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener("resize", refresh, { passive: true });

    if (typeof ResizeObserver === "function") {
      var resizeObserver = new ResizeObserver(refresh);
      resizeObserver.observe(headerRow);
      resizeObserver.observe(headerTable);
      dataRows.slice(0, MAX_VISIBLE_ROWS).forEach(function (row) {
        resizeObserver.observe(row);
      });
    }

    form.dataset.ttcFavoritesReady = "1";
    return true;
  }

  function scheduleInit() {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(initFavorites);
    });
  }

  function start() {
    scheduleInit();
    window.addEventListener("load", scheduleInit, { once: true });

    var observer = new MutationObserver(function () {
      var form = document.querySelector(FORM_SELECTOR);
      if (form && form.dataset.ttcFavoritesReady !== "1") scheduleInit();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();