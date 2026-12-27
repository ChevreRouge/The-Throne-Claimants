/* THE THRONE CLAIMANTS — Pages de confirmation Forumactif.
   Gère les confirmations de message et les confirmations de mise à jour du profil,
   sans modifier les liens ni le flux natif Forumactif. */
(function () {
  "use strict";

  function normalize(value) {
    return (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function wrapMetallicTitle(element, className) {
    if (!element) return;
    element.classList.add(className);
    if (element.querySelector(":scope > .ttc-metallic-title-text")) return;

    var text = document.createElement("span");
    text.className = "ttc-metallic-title-text";
    while (element.firstChild) text.appendChild(element.firstChild);
    element.appendChild(text);
  }

  function decorateNotificationBulkActions() {
    if (!document.querySelector("table#checkboxes")) return;

    Array.from(document.querySelectorAll("a")).forEach(function (link) {
      var label = normalize(link.textContent).replace(/[.!:]+$/g, "");
      if (label === "tout sélectionner" || label === "tout selectionner") {
        link.classList.add("ttc-notification-bulk-action", "ttc-notification-bulk-action--select");
      } else if (label === "tout désélectionner" || label === "tout deselectionner") {
        link.classList.add("ttc-notification-bulk-action", "ttc-notification-bulk-action--deselect");
      }
    });
  }

  function decorateSearchBulkActions() {
    var searchForms = [
      'form[action="/search?search_id=watchsearch"]',
      'form[action="/search?search_id=favouritesearch"]'
    ];

    searchForms.forEach(function (selector) {
      var form = document.querySelector(selector);
      if (!form || form.querySelector(".ttc-search-bulk-actions")) return;

      var checkboxes = Array.from(form.querySelectorAll('input[type="checkbox"]'))
        .filter(function (input) {
          var row = input.closest("tr");
          return !input.disabled && row && row.querySelector("a.topictitle");
        });
      if (!checkboxes.length) return;

      var actions = document.createElement("div");
      actions.className = "ttc-search-bulk-actions";
      actions.setAttribute("role", "group");
      actions.setAttribute("aria-label", "Sélection des sujets");

      function makeAction(label, checked) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "ttc-search-bulk-action";
        button.textContent = label;
        button.addEventListener("click", function () {
          checkboxes.forEach(function (input) {
            if (input.checked !== checked) {
              input.checked = checked;
              input.dispatchEvent(new Event("change", { bubbles: true }));
            }
          });
        });
        return button;
      }

      actions.appendChild(makeAction("Tout sélectionner", true));
      actions.appendChild(makeAction("Tout désélectionner", false));

      var table = form.querySelector("table");
      if (table && table.parentNode) {
        table.parentNode.insertBefore(actions, table);
      } else {
        form.insertBefore(actions, form.firstChild);
      }
    });
  }

  function decorateNotificationsTitle() {
    if (!document.querySelector("table#checkboxes")) return;
    var candidates = Array.from(document.querySelectorAll("h1.page-title, h2"));
    var title = candidates.find(function (element) {
      return normalize(element.textContent) === "options";
    });
    if (!title) return;
    wrapMetallicTitle(title, "ttc-notifications-title");
  }

  function decorateConfirmationPage() {
    var links = Array.from(document.querySelectorAll("a"));
    var primaryLink = links.find(function (link) {
      var label = normalize(link.textContent);
      return label.indexOf("cliquez ici pour voir votre message") === 0 ||
        label.indexOf("cliquez ici pour retourner à la liste de vos favoris") === 0 ||
        label.indexOf("cliquez ici pour retourner a la liste de vos favoris") === 0;
    });
    var secondaryLink = links.find(function (link) {
      var label = normalize(link.textContent);
      return label.indexOf("cliquez ici pour retourner au forum") === 0 ||
        label.indexOf("cliquez ici pour retourner au sujet de discussion") === 0;
    });

    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        var label = normalize(element.textContent);
        return label === "informations" || label === "favoris";
      });
    if (!title) return;

    var successPhrases = [
      "message enregistré avec succès",
      "votre profil a été mis à jour",
      "vos préférences ont été mises à jour",
      "vos paramètres ont été mis à jour",
      "vient d'être ajouté à vos favoris",
      "vient d’etre ajouté à vos favoris",
      "vient d'etre ajoute a vos favoris"
    ];
    var status = Array.from(document.querySelectorAll("p, div, span"))
      .filter(function (element) {
        var content = normalize(element.textContent);
        var matches = successPhrases.some(function (phrase) {
          return content.indexOf(phrase) !== -1;
        });
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          var childContent = normalize(child.textContent);
          return successPhrases.some(function (phrase) {
            return childContent.indexOf(phrase) !== -1;
          });
        });
        return matches && !childAlreadyMatches;
      })[0];

    var hasActionLinks = !!(primaryLink && secondaryLink);
    var hasProfileUpdate = !!(status &&
      (normalize(status.textContent).indexOf("profil a été mis à jour") !== -1 ||
       normalize(status.textContent).indexOf("préférences ont été mises à jour") !== -1 ||
       normalize(status.textContent).indexOf("paramètres ont été mis à jour") !== -1));
    if (!hasActionLinks && !hasProfileUpdate) return;

    var card = hasActionLinks ? primaryLink.parentElement : title.parentElement;
    while (card && card !== document.body &&
      (!card.contains(title) ||
       (hasActionLinks && !card.contains(secondaryLink)) ||
       (status && !card.contains(status)))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    if (status) status.classList.add("ttc-info-confirmation-status");

    if (hasActionLinks) {
      primaryLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
      secondaryLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    }

    card.setAttribute("role", "status");
  }

  function init() {
    decorateNotificationBulkActions();
    decorateSearchBulkActions();
    decorateNotificationsTitle();
    decorateConfirmationPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
