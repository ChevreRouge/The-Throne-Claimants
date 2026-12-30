(function () {
  "use strict";

  function initSwitcherooToggle() {
    var switcheroo = document.querySelector("#switcheroo");
    if (!switcheroo || switcheroo.dataset.ttcToggleReady === "1") return false;

    var squircles = switcheroo.querySelector(".switcheroo__squircles");
    var active = squircles && squircles.querySelector(":scope > .switcheroo__squircle.active");
    if (!squircles || !active) return false;

    var item = document.createElement("li");
    item.className = "ttc-switcheroo-toggle-item";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "ttc-switcheroo-toggle";
    button.textContent = "Multi-comptes";
    button.setAttribute("aria-controls", "switcheroo");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Afficher les comptes associés");

    item.appendChild(button);
    active.insertAdjacentElement("afterend", item);
    switcheroo.dataset.ttcToggleReady = "1";

    function closeAccounts() {
      switcheroo.classList.remove("ttc-switcheroo-open");
      button.setAttribute("aria-expanded", "false");
      button.textContent = "Multi-comptes";
      button.setAttribute("aria-label", "Afficher les comptes associés");
    }

    button.addEventListener("click", function () {
      var isOpen = switcheroo.classList.toggle("ttc-switcheroo-open");
      button.setAttribute("aria-expanded", isOpen ? "true" : "false");
      button.textContent = isOpen ? "Fermer" : "Multi-comptes";
      button.setAttribute(
        "aria-label",
        isOpen ? "Masquer les comptes associés" : "Afficher les comptes associés"
      );
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && switcheroo.classList.contains("ttc-switcheroo-open")) {
        closeAccounts();
      }
    });

    return true;
  }

  function start() {
    if (initSwitcherooToggle()) return;
    var target = document.querySelector(".sidebar_top") || document.body;
    if (!target || target.dataset.ttcToggleObserver === "1") return;
    target.dataset.ttcToggleObserver = "1";
    var observer = new MutationObserver(function () {
      if (initSwitcherooToggle()) observer.disconnect();
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
