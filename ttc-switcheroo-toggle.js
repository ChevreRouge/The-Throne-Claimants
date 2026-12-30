(function () {
  "use strict";

  function initSwitcherooMenu() {
    var switcheroo = document.querySelector("#switcheroo");
    if (!switcheroo || switcheroo.dataset.ttcMenuReady === "1") return false;

    var squircles = switcheroo.querySelector(".switcheroo__squircles");
    var active = squircles && squircles.querySelector(":scope > .switcheroo__squircle.active");
    if (!squircles || !active) return false;

    var control = document.createElement("div");
    control.className = "ttc-switcheroo-control";

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "ttc-switcheroo-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "ttc-switcheroo-menu");
    toggle.setAttribute("aria-label", "Afficher les comptes associés");
    toggle.innerHTML =
      '<span class="ttc-switcheroo-toggle-label" aria-hidden="true">' +
      "MULTI-COMPTES".split("").map(function (letter) {
        return "<span>" + letter + "</span>";
      }).join("") +
      '</span><span class="ttc-switcheroo-toggle-arrow" aria-hidden="true"></span>';

    var menu = document.createElement("div");
    menu.className = "ttc-switcheroo-menu";
    menu.id = "ttc-switcheroo-menu";
    menu.setAttribute("role", "region");
    menu.setAttribute("aria-label", "Inventaire des comptes associés");

    var list = document.createElement("ul");
    list.className = "ttc-switcheroo-account-list";
    list.setAttribute("aria-label", "Personnages associés");
    menu.appendChild(list);

    control.appendChild(toggle);
    document.body.appendChild(control);
    document.body.appendChild(menu);

    var accountItems = Array.from(
      squircles.querySelectorAll(':scope > .switcheroo__squircle:not(.active):not(.switcheroo__logo)')
    );

    accountItems.forEach(function (item, index) {
      var nameNode = item.querySelector(".switcheroo__popper-text");
      var username = nameNode ? nameNode.textContent.replace(/\s+/g, " ").trim() : "";
      if (username) {
        item.setAttribute("aria-label", "Changer pour " + username);
        item.title = username;
      }

      if (item.matches('[data-action="switcheroo"]')) {
        item.classList.add("ttc-switcheroo-account");
        item.tabIndex = 0;
        item.style.setProperty("--ttc-account-index", String(index));
        item.addEventListener("keydown", function (event) {
          if ((event.key === "Enter" || event.key === " ") && !event.target.closest(".switcheroo__delete")) {
            event.preventDefault();
            item.click();
          }
        });
      } else if (item.matches('[data-action="open-login"]')) {
        item.classList.add("ttc-switcheroo-add-account");
        item.setAttribute("aria-label", "Associer un personnage");
        item.title = "Ajouter un compte";
      }

      list.appendChild(item);
    });

    function updateLayout() {
      var activeRect = active.getBoundingClientRect();
      var backToTop = document.querySelector(".sidebar_bottom > a[href='#top']");
      var sidebarBottom = document.querySelector(".sidebar_bottom");
      var bottomRect = backToTop
        ? backToTop.getBoundingClientRect()
        : sidebarBottom
          ? sidebarBottom.getBoundingClientRect()
          : { top: window.innerHeight - 70 };
      /* Le déclencheur est affleurant au bord gauche du viewport ;
         le panneau démarre à droite de sa largeur réelle. */
      var sideLeft = 0;

      /* L'ornement occupe le vide vertical entre la bannière active et
         le bouton de retour en haut, dans la colonne latérale gauche. */
      var corridorTop = Math.max(8, activeRect.bottom + 10);
      var corridorBottom = Math.min(window.innerHeight - 8, bottomRect.top - 10);
      var corridorHeight = Math.max(0, corridorBottom - corridorTop);
      var tabWidth = window.innerWidth <= 760 ? 38 : 42;
      var tabHeight = Math.min(260, corridorHeight);
      var gap = 8;
      var tabTop = corridorTop + Math.max(0, (corridorHeight - tabHeight) / 2);
      var menuLeft = sideLeft + tabWidth + gap;
      var panelWidth = Math.max(120, Math.min(228, window.innerWidth - menuLeft - 12));
      var menuHeight = Math.min(corridorHeight, Math.round(window.innerHeight * .62), 460);
      var menuTop = corridorTop + Math.max(0, (corridorHeight - menuHeight) / 2);

      var count = accountItems.filter(function (item) {
        return item.classList.contains("ttc-switcheroo-account");
      }).length;
      var countBasedSize = count <= 3 ? 54 : count <= 6 ? 48 : count <= 9 ? 42 : count <= 12 ? 37 : count <= 15 ? 33 : 29;
      var widthBasedSize = Math.max(20, Math.floor((panelWidth - 34) / 3 - 10));
      var avatarSize = Math.min(countBasedSize, widthBasedSize);

      control.style.height = tabHeight + "px";
      control.style.display = corridorHeight > 0 ? "block" : "none";
      document.documentElement.style.setProperty("--ttc-switcheroo-tab-left", sideLeft + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-tab-top", tabTop + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-tab-height", tabHeight + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-menu-left", menuLeft + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-menu-top", menuTop + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-menu-width", panelWidth + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-menu-height", menuHeight + "px");
      document.documentElement.style.setProperty("--ttc-switcheroo-avatar-size", avatarSize + "px");
    }

    function setToggleState(isOpen) {
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggle.setAttribute("aria-label", isOpen ? "Fermer l'inventaire des comptes" : "Afficher l'inventaire des comptes");
      if (isOpen) {
        updateLayout();
        menu.classList.remove("is-closing");
        menu.classList.add("is-open");
      } else {
        menu.classList.remove("is-open");
        menu.classList.add("is-closing");
        window.setTimeout(function () {
          if (!menu.classList.contains("is-open")) menu.classList.remove("is-closing");
        }, 320);
      }
    }

    toggle.addEventListener("click", function () {
      setToggleState(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setToggleState(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      if (menu.contains(event.target) || control.contains(event.target)) return;
      setToggleState(false);
    });

    window.addEventListener("resize", updateLayout, { passive: true });
    window.addEventListener("scroll", updateLayout, { passive: true, capture: true });

    var observer = new MutationObserver(function () {
      var currentCount = list.querySelectorAll(".ttc-switcheroo-account").length;
      var addItem = list.querySelector(".ttc-switcheroo-add-account");
      if (currentCount !== accountItems.filter(function (item) {
        return item.classList.contains("ttc-switcheroo-account");
      }).length || !addItem) updateLayout();
    });
    observer.observe(list, { childList: true });

    updateLayout();
    switcheroo.dataset.ttcMenuReady = "1";
    return true;
  }

  function start() {
    if (initSwitcherooMenu()) return;
    var target = document.querySelector(".sidebar_top") || document.body;
    if (!target || target.dataset.ttcMenuObserver === "1") return;
    target.dataset.ttcMenuObserver = "1";
    var observer = new MutationObserver(function () {
      if (initSwitcherooMenu()) observer.disconnect();
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
