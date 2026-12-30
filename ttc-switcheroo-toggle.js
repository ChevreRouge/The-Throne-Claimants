(function () {
  "use strict";

  var previewTimer = null;
  var profileCache = new Map();
  var currentPreviewId = null;
  var currentPreviewItem = null;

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
    toggle.innerHTML = '<span class="ttc-switcheroo-toggle-icon" aria-hidden="true"><i class="bi bi-people-fill"></i></span><span class="ttc-switcheroo-toggle-label">Multi-comptes</span><span class="ttc-switcheroo-toggle-chevron" aria-hidden="true">⌄</span>';

    var menu = document.createElement("div");
    menu.className = "ttc-switcheroo-menu";
    menu.id = "ttc-switcheroo-menu";
    menu.setAttribute("aria-label", "Comptes associés");

    var list = document.createElement("ul");
    list.className = "ttc-switcheroo-account-list";
    list.setAttribute("aria-label", "Personnages associés");

    var preview = document.createElement("section");
    preview.className = "ttc-switcheroo-preview";
    preview.setAttribute("aria-live", "polite");
    preview.setAttribute("aria-hidden", "true");
    preview.innerHTML =
      '<div class="ttc-switcheroo-preview-portrait-wrap"><img class="ttc-switcheroo-preview-portrait" alt=""></div>' +
      '<div class="ttc-switcheroo-preview-name"></div>' +
      '<div class="ttc-switcheroo-preview-rank"></div>';

    control.appendChild(toggle);
    menu.appendChild(list);
    switcheroo.appendChild(control);
    switcheroo.appendChild(menu);
    document.body.appendChild(preview);

    var accountItems = Array.from(
      squircles.querySelectorAll(':scope > .switcheroo__squircle:not(.active):not(.switcheroo__logo)')
    );

    accountItems.forEach(function (item, index) {
      item.style.setProperty("--ttc-account-index", String(index));
      var nameNode = item.querySelector(".switcheroo__popper-text");
      var username = nameNode ? nameNode.textContent.replace(/\s+/g, " ").trim() : "";
      if (username) {
        item.setAttribute("aria-label", "Changer pour " + username);
        item.title = username;
      }

      if (item.matches('[data-action="switcheroo"]')) {
        item.classList.add("ttc-switcheroo-account");
        item.tabIndex = 0;
        item.addEventListener("keydown", function (event) {
          if ((event.key === "Enter" || event.key === " ") && !event.target.closest(".switcheroo__delete")) {
            event.preventDefault();
            item.click();
          }
        });
        item.addEventListener("mouseenter", function () { showPreview(item); });
        item.addEventListener("mouseleave", schedulePreviewHide);
        item.addEventListener("focusin", function () { showPreview(item); });
        item.addEventListener("focusout", schedulePreviewHide);
      } else if (item.matches('[data-action="open-login"]')) {
        item.classList.add("ttc-switcheroo-add-account");
        item.setAttribute("aria-label", "Associer un personnage");
      }

      list.appendChild(item);
    });

    function setToggleState(isOpen) {
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggle.querySelector(".ttc-switcheroo-toggle-label").textContent = isOpen ? "Fermer" : "Multi-comptes";
      toggle.querySelector(".ttc-switcheroo-toggle-chevron").textContent = isOpen ? "⌃" : "⌄";
      toggle.setAttribute("aria-label", isOpen ? "Fermer la liste des comptes" : "Afficher les comptes associés");

      if (isOpen) {
        menu.classList.remove("is-closing");
        menu.classList.add("is-open");
      } else {
        menu.classList.remove("is-open");
        menu.classList.add("is-closing");
        window.setTimeout(function () {
          if (!menu.classList.contains("is-open")) menu.classList.remove("is-closing");
        }, 320);
        hidePreview();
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

    preview.addEventListener("mouseenter", function () {
      if (previewTimer) window.clearTimeout(previewTimer);
    });
    preview.addEventListener("mouseleave", schedulePreviewHide);

    function showPreview(item) {
      if (previewTimer) window.clearTimeout(previewTimer);
      var image = item.querySelector(".switcheroo__avatar img");
      var nameNode = item.querySelector(".switcheroo__popper-text");
      var username = nameNode ? nameNode.textContent.replace(/\s+/g, " ").trim() : "";
      var id = item.dataset.id;
      if (!image || !username) return;
      currentPreviewId = id;
      currentPreviewItem = item;

      var portrait = preview.querySelector(".ttc-switcheroo-preview-portrait");
      var name = preview.querySelector(".ttc-switcheroo-preview-name");
      var rank = preview.querySelector(".ttc-switcheroo-preview-rank");
      portrait.src = image.currentSrc || image.src;
      portrait.alt = "Portrait de " + username;
      name.textContent = username;
      rank.textContent = "";
      rank.hidden = true;
      preview.classList.add("is-visible");
      preview.setAttribute("aria-hidden", "false");

      if (!id) return;
      if (profileCache.has(id)) {
        applyProfilePreview(profileCache.get(id), id, preview);
        return;
      }

      fetch("/u" + encodeURIComponent(id), {
        credentials: "same-origin",
        cache: "force-cache"
      }).then(function (response) {
        if (!response.ok) throw new Error("Profil indisponible");
        return response.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var titleNode = doc.querySelector(".wombat-character-subtitle");
        var usernameNode = doc.querySelector(".profile-username");
        var color = "";
        if (usernameNode) {
          var inlineColor = (usernameNode.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
          if (inlineColor) color = inlineColor[1].trim();
        }
        var data = {
          title: titleNode ? titleNode.textContent.replace(/\s+/g, " ").trim() : "",
          color: color
        };
        profileCache.set(id, data);
        applyProfilePreview(data, id, preview);
      }).catch(function () {
        /* Le portrait et le pseudo restent utilisables si le profil ne répond pas. */
      });
    }

    function applyProfilePreview(data, id, target) {
      if (!target.classList.contains("is-visible") || currentPreviewId !== id) return;
      var rank = target.querySelector(".ttc-switcheroo-preview-rank");
      if (data.color && window.CSS && CSS.supports("color", data.color)) {
        target.style.setProperty("--ttc-account-color", data.color);
        if (currentPreviewItem) currentPreviewItem.style.setProperty("--ttc-account-color", data.color);
      }
      rank.textContent = data.title || "";
      rank.hidden = !data.title;
    }

    function schedulePreviewHide() {
      if (previewTimer) window.clearTimeout(previewTimer);
      previewTimer = window.setTimeout(hidePreview, 180);
    }

    function hidePreview() {
      if (previewTimer) window.clearTimeout(previewTimer);
      preview.classList.remove("is-visible");
      preview.setAttribute("aria-hidden", "true");
    }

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