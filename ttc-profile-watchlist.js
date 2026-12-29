(function () {
  "use strict";

  var FORM_SELECTOR = 'form[action*="search_id=watchsearch"]';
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

      link.classList.add("ttc-watchlist-bulk-action");
      var parent = link.closest(".right-box") || link.parentElement;
      if (parent) parent.classList.add("ttc-watchlist-bulk-actions");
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
    if (submitFieldset) submitFieldset.classList.add("ttc-watchlist-submit");
  }

  function moveJumpboxOutsidePanel(root, watchlistForm) {
    // Ne cherche que dans le panneau Sujets surveillés : un autre select de la page
    // (profil, navigation ou formulaire voisin) ne doit jamais être déplacé.
    var selects = Array.prototype.slice.call(root.querySelectorAll("select"));
    var jumpSelect = selects.find(function (select) {
      if (select.closest("form") === watchlistForm) return false;
      var context = normalize(
        (select.parentElement && select.parentElement.textContent) + " " +
        (select.parentElement && select.parentElement.parentElement &&
          select.parentElement.parentElement.textContent)
      );
      var name = (select.name || "") + " " + (select.id || "");
      return /sauter vers/.test(context) || /selected_id|jumpbox/i.test(name);
    });
    if (!jumpSelect) return;

    // Le formulaire JUMPBOX est l'unique bloc déplacé. Surtout, ne jamais
    // remonter dans ses ancêtres : ils peuvent contenir toute la page.
    var block = jumpSelect.closest("form");
    if (!block || block === watchlistForm ||
        block.contains(watchlistForm) || block.contains(root) ||
        !root.contains(block)) return;

    root.insertAdjacentElement("afterend", block);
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


  function ensureSelectionActions(root, form) {
    var submit = form.querySelector('input[type="submit"][name="valid"]');
    if (!submit || form.querySelector(".ttc-watchlist-bulk-actions")) return;
    var actions = document.createElement("div");
    actions.className = "ttc-watchlist-bulk-actions";
    [
      { label: "Tout sélectionner", checked: true },
      { label: "Tout désélectionner", checked: false }
    ].forEach(function (item) {
      var link = document.createElement("a");
      link.href = "#";
      link.className = "ttc-watchlist-bulk-action";
      link.textContent = item.label;
      link.addEventListener("click", function (event) {
        event.preventDefault();
        form.querySelectorAll('input[type="checkbox"][name^="mark"]').forEach(function (box) {
          box.checked = item.checked;
        });
      });
      actions.appendChild(link);
    });
    submit.parentNode.insertBefore(actions, submit);
  }

  function initWatchlist() {
    var form = document.querySelector(FORM_SELECTOR);
    if (!form) return false;

    var table = form.querySelector("table");
    if (!table) return false;

    var root = findPageRoot(form);
    if (!root) return false;

    root.classList.add("ttc-watchlist-page");
    form.classList.add("ttc-watchlist-form");

    // Les wrappers réels (panel / inner / cp-main selon le rendu Forumactif)
    // sont rendus flex sans présumer d'un niveau d'imbrication précis.
    var ancestor = form.parentElement;
    while (ancestor && ancestor !== root) {
      ancestor.classList.add("ttc-watchlist-flow");
      ancestor = ancestor.parentElement;
    }

    var title = root.querySelector("h1.page-title, h1");
    if (title) title.classList.add("ttc-watchlist-title");

    var rows = Array.prototype.slice.call(table.rows);
    if (rows.length < 2) return false;

    var headerRow = table.tHead && table.tHead.rows.length
      ? table.tHead.rows[0]
      : rows[0];

    var dataRows = rows.filter(function (row) {
      return row !== headerRow && row.querySelector("td, th");
    });

    headerRow.classList.add("ttc-watchlist-header-row");
    table.classList.add("ttc-watchlist-table");

    var scroll = table.parentElement &&
      table.parentElement.classList.contains("ttc-watchlist-rows-scroll")
      ? table.parentElement
      : null;

    if (!scroll) {
      scroll = document.createElement("div");
      scroll.className = "ttc-watchlist-rows-scroll";
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "Liste des sujets surveillés");
      scroll.tabIndex = 0;
      table.parentNode.insertBefore(scroll, table);
      scroll.appendChild(table);
    }

    var headerTable = root.querySelector("table.ttc-watchlist-header-table");
    if (!headerTable) {
      headerTable = document.createElement("table");
      headerTable.className = "ttc-watchlist-table ttc-watchlist-header-table";
      headerTable.setAttribute("aria-label", "En-tête des sujets surveillés");
      var header = document.createElement("thead");
      header.appendChild(headerRow);
      headerTable.appendChild(header);
      scroll.parentNode.insertBefore(headerTable, scroll);
    }

    moveJumpboxOutsidePanel(root, form);
    ensureSelectionActions(root, form);
    markNativeActions(root);

    function refresh() {
      measureRows(scroll, table, headerTable, dataRows);
      ensureSelectionActions(root, form);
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

    form.dataset.ttcWatchlistReady = "1";
    return true;
  }

  function scheduleInit() {
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(initWatchlist);
    });
  }

  function start() {
    scheduleInit();
    window.addEventListener("load", scheduleInit, { once: true });

    var observer = new MutationObserver(function () {
      var form = document.querySelector(FORM_SELECTOR);
      if (form && form.dataset.ttcWatchlistReady !== "1") scheduleInit();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();