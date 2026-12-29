(function () {
  "use strict";

  var FORM_SELECTOR = 'form[action*="search_id=favouritesearch"]';

  function normalize(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function findBulkLinks(root) {
    return Array.prototype.slice.call(root.querySelectorAll("a")).filter(function (link) {
      var label = normalize(link.textContent).replace(/[.!:]+$/g, "");
      return label === "tout sélectionner" || label === "tout selectionner" ||
        label === "tout désélectionner" || label === "tout deselectionner";
    });
  }

  function findDeleteControl(form) {
    var controls = Array.prototype.slice.call(form.querySelectorAll(
      'input[type="submit"], button[type="submit"]'
    ));
    return controls.find(function (control) {
      var label = normalize(control.value || control.textContent || control.getAttribute("aria-label"));
      var fieldsetText = normalize(control.closest("fieldset") && control.closest("fieldset").textContent);
      return label.indexOf("supprimer") !== -1 ||
        fieldsetText.indexOf("supprimer") !== -1 ||
        /delete|remove/i.test((control.name || "") + " " + (control.id || ""));
    }) || null;
  }

  function moveNativeActions(form, actionBar) {
    var cpMain = form.closest("#cp-main") || form.parentElement;
    findBulkLinks(cpMain).forEach(function (link) {
      if (!actionBar.contains(link)) actionBar.appendChild(link);
    });

    var deleteControl = findDeleteControl(form);
    if (deleteControl && !actionBar.contains(deleteControl)) {
      var fieldset = deleteControl.closest("fieldset");
      if (fieldset && form.contains(fieldset)) {
        actionBar.appendChild(fieldset);
      } else {
        actionBar.appendChild(deleteControl);
      }
    }
    actionBar.classList.toggle("ttc-favorites-actions--empty", !actionBar.children.length);
  }

  function sizeRowsViewport(scroll, headerRow, dataRows) {
    var visibleRows = dataRows.slice(0, 3);
    var height = headerRow.getBoundingClientRect().height;
    visibleRows.forEach(function (row) {
      height += row.getBoundingClientRect().height;
    });
    // 6px de border-spacing vertical, plus les espacements externes du tableau.
    height += 6 * (visibleRows.length + 1) + 2;

    if (dataRows.length > 3) {
      var target = Math.ceil(height);
      scroll.style.setProperty("height", target + "px", "important");
      scroll.style.setProperty("min-height", "0", "important");
      scroll.style.setProperty("max-height", target + "px", "important");
      scroll.style.setProperty("overflow-y", "scroll", "important");
    } else {
      scroll.style.setProperty("height", "auto", "important");
      scroll.style.setProperty("min-height", "0", "important");
      scroll.style.setProperty("max-height", "none", "important");
      scroll.style.setProperty("overflow-y", "hidden", "important");
    }
    scroll.style.setProperty("overflow-x", "hidden", "important");
  }

  function initFavoritesScroll() {
    var form = document.querySelector(FORM_SELECTOR);
    if (!form) return false;

    var table = form.querySelector("table");
    if (!table) return false;

    var rows = Array.prototype.slice.call(table.querySelectorAll("tr"));
    if (rows.length < 2) return false;

    var headerRow = rows[0];
    var dataRows = rows.slice(1).filter(function (row) {
      return row.querySelector("td, th");
    });
    if (!dataRows.length) return false;

    headerRow.classList.add("ttc-favorites-header-row");

    var scroll = form.querySelector(".ttc-favorites-rows-scroll");
    if (!scroll) {
      scroll = document.createElement("div");
      scroll.className = "ttc-favorites-rows-scroll";
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "Liste des favoris");
      scroll.tabIndex = 0;
      form.insertBefore(scroll, table);
      scroll.appendChild(table);
    } else if (table.parentElement !== scroll) {
      scroll.appendChild(table);
    }

    var actionBar = form.querySelector(".ttc-favorites-actions");
    if (!actionBar) {
      actionBar = document.createElement("div");
      actionBar.className = "ttc-favorites-actions";
      actionBar.setAttribute("role", "group");
      actionBar.setAttribute("aria-label", "Actions sur les favoris");
      form.appendChild(actionBar);
    }

    function refresh() {
      sizeRowsViewport(scroll, headerRow, dataRows);
      moveNativeActions(form, actionBar);
    }

    refresh();
    window.requestAnimationFrame(refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener("resize", refresh);
    form.dataset.ttcFavoritesScroll = "ready";
    form.classList.add("ttc-favorites-scroll-ready");
    return true;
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

  // Reprend les contrôles si Forumactif les injecte après le formulaire.
  var observer = new MutationObserver(function () {
    var form = document.querySelector(FORM_SELECTOR);
    if (!form) return;
    if (form.dataset.ttcFavoritesScroll !== "ready") {
      scheduleInit();
      return;
    }
    var actionBar = form.querySelector(".ttc-favorites-actions");
    if (actionBar) moveNativeActions(form, actionBar);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();