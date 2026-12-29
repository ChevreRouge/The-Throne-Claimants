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

  function decorateSearchNativeBulkActions() {
    var searchForms = [
      'form[action="/search?search_id=watchsearch"]',
      'form[action="/search?search_id=favouritesearch"]'
    ];
    if (!searchForms.some(function (selector) {
      return document.querySelector(selector);
    })) return;

    Array.from(document.querySelectorAll("#cp-main a")).forEach(function (link) {
      var label = normalize(link.textContent).replace(/[.!:]+$/g, "");
      if (label === "tout sélectionner" || label === "tout selectionner") {
        link.classList.add("ttc-notification-bulk-action", "ttc-notification-bulk-action--select");
      } else if (label === "tout désélectionner" || label === "tout deselectionner") {
        link.classList.add("ttc-notification-bulk-action", "ttc-notification-bulk-action--deselect");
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

  function decorateDraftConfirmation() {
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalize(element.textContent) === "informations";
      });

    var draftPhrases = [
      "votre message vient d'être enregistré en tant que brouillon",
      "votre message vient d’etre enregistré en tant que brouillon",
      "votre message vient d'etre enregistre en tant que brouillon",
      "votre message vient d’etre enregistre en tant que brouillon"
    ];
    var status = Array.from(document.querySelectorAll("p, div, span"))
      .filter(function (element) {
        var content = normalize(element.textContent);
        var matches = draftPhrases.some(function (phrase) {
          return content.indexOf(phrase) !== -1;
        });
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          var childContent = normalize(child.textContent);
          return draftPhrases.some(function (phrase) {
            return childContent.indexOf(phrase) !== -1;
          });
        });
        return matches && !childAlreadyMatches;
      })[0];

    if (!title || !status) return false;

    var links = Array.from(document.querySelectorAll("a"));
    var draftListLink = links.find(function (link) {
      var label = normalize(link.textContent);
      var href = link.getAttribute("href") || "";
      return label.indexOf("liste de vos brouillons") !== -1 ||
        /search_id=draftsearch(?:[&#]|$)/i.test(href);
    });
    var subjectLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour retourner au sujet de discussion") === 0;
    });
    var forumLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour retourner au forum") === 0;
    });

    if (!draftListLink || !subjectLink || !forumLink) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) ||
       !card.contains(draftListLink) ||
       !card.contains(subjectLink) ||
       !card.contains(forumLink))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status");

    draftListLink.classList.add("ttc-info-confirmation-inline-link");
    subjectLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    forumLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--tertiary");

    card.setAttribute("role", "status");
    return true;
  }


  function normalizeForMatch(value) {
    return normalize(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function decorateDraftDeletionConfirmation() {
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalize(element.textContent) === "informations";
      });
    if (!title) return false;

    var phrase = "etes-vous sur de vouloir supprimer tous les brouillons selectionnes";
    var status = Array.from(document.querySelectorAll("p, div, span, td, strong"))
      .filter(function (element) {
        var content = normalizeForMatch(element.textContent);
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          return normalizeForMatch(child.textContent).indexOf(phrase) !== -1;
        });
        return content.indexOf(phrase) !== -1 && !childAlreadyMatches;
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];
    if (!status) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || card === title)) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--draft-delete");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--draft-delete");

    var controls = Array.from(card.querySelectorAll(
      'input[type="submit"], input[type="button"], button[type="submit"], button:not([type]), a'
    )).filter(function (control) {
      return control.offsetParent !== null || control.type === "submit" || control.type === "button";
    });

    var primaryAssigned = false;
    controls.forEach(function (control) {
      var label = normalizeForMatch(
        control.value || control.textContent || control.getAttribute("aria-label") || ""
      );
      var isCancel = /^(non|annuler|retour|cancel)\b/.test(label);
      var isConfirm = /^(oui|confirmer|supprimer|valider)\b/.test(label);

      control.classList.add("ttc-info-confirmation-action");
      if (isCancel) {
        control.classList.add("ttc-info-confirmation-action--secondary");
      } else if (isConfirm || !primaryAssigned) {
        control.classList.add("ttc-info-confirmation-action--primary");
        primaryAssigned = true;
      } else {
        control.classList.add("ttc-info-confirmation-action--secondary");
      }
    });

    card.setAttribute("role", "group");
    return true;
  }


  function decorateFavoritesRemovalConfirmation() {
    var phrase = "etes-vous sur de vouloir supprimer tous les favoris selectionnes";
    var bodyText = normalizeForMatch(document.body ? document.body.textContent : "");
    if (bodyText.indexOf(phrase) === -1) return false;

    /* Le titre et le message sont décorés indépendamment :
       Forumactif ne les place pas nécessairement dans le même panneau. */
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });

    /* Recherche du nœud le plus précis contenant réellement la phrase,
       sans supposer que Forumactif utilise p/div/span/td. */
    var status = Array.from(document.querySelectorAll("body *"))
      .filter(function (element) {
        if (element === document.body || element === document.documentElement) return false;
        var content = normalizeForMatch(element.textContent);
        if (content.indexOf(phrase) === -1) return false;
        return !Array.from(element.children).some(function (child) {
          return normalizeForMatch(child.textContent).indexOf(phrase) !== -1;
        });
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];
    if (!status) return false;

    /* Le panneau du message reçoit la carte. Le titre reste stylé même
       lorsqu'il est rendu dans un conteneur frère par le template natif. */
    var card = status.closest(".panel") ||
      status.closest("#main-content") ||
      status.closest("#content") ||
      status.parentElement;
    if (!card || card === document.body || card === document.documentElement) {
      card = status.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--favorites-delete");

    if (title) {
      title.classList.add("ttc-info-confirmation-title");
      wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    }
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--favorites-delete");

    /* Les boutons reçoivent uniquement des classes visuelles.
       Type, valeur, formulaire, action et soumission restent natifs. */
    var controls = Array.from(card.querySelectorAll(
      'input[type="submit"], input[type="button"], button[type="submit"], button:not([type]), a'
    )).filter(function (control) {
      return control.offsetParent !== null || control.type === "submit" || control.type === "button";
    });

    var primaryAssigned = false;
    controls.forEach(function (control) {
      var label = normalizeForMatch(
        control.value || control.textContent || control.getAttribute("aria-label") || ""
      );
      var isCancel = /^(non|annuler|retour|cancel)\\b/.test(label);
      var isConfirm = /^(oui|confirmer|supprimer|valider)\\b/.test(label);

      control.classList.add("ttc-info-confirmation-action");
      if (isCancel) {
        control.classList.add("ttc-info-confirmation-action--secondary");
      } else if (isConfirm || !primaryAssigned) {
        control.classList.add("ttc-info-confirmation-action--primary");
        primaryAssigned = true;
      } else {
        control.classList.add("ttc-info-confirmation-action--secondary");
      }
    });

    card.setAttribute("role", "group");
    return true;
  }

  function decorateWatchlistRemovalConfirmation() {
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalize(element.textContent) === "informations";
      });
    if (!title) return false;

    var phrase = "etes-vous sur de vouloir arreter de surveiller tous les sujets selectionnes";
    var status = Array.from(document.querySelectorAll("p, div, span, td, strong"))
      .filter(function (element) {
        var content = normalizeForMatch(element.textContent);
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          return normalizeForMatch(child.textContent).indexOf(phrase) !== -1;
        });
        return content.indexOf(phrase) !== -1 && !childAlreadyMatches;
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];
    if (!status) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || card === title)) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--watchlist-delete");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--watchlist-delete");

    var controls = Array.from(card.querySelectorAll(
      'input[type="submit"], input[type="button"], button[type="submit"], button:not([type]), a'
    )).filter(function (control) {
      return control.offsetParent !== null || control.type === "submit" || control.type === "button";
    });

    var primaryAssigned = false;
    controls.forEach(function (control) {
      var label = normalizeForMatch(
        control.value || control.textContent || control.getAttribute("aria-label") || ""
      );
      var isCancel = /^(non|annuler|retour|cancel)\b/.test(label);
      var isConfirm = /^(oui|confirmer|arreter|supprimer|valider)\b/.test(label);

      control.classList.add("ttc-info-confirmation-action");
      if (isCancel) {
        control.classList.add("ttc-info-confirmation-action--secondary");
      } else if (isConfirm || !primaryAssigned) {
        control.classList.add("ttc-info-confirmation-action--primary");
        primaryAssigned = true;
      } else {
        control.classList.add("ttc-info-confirmation-action--secondary");
      }
    });

    card.setAttribute("role", "group");
    return true;
  }

  function decorateConfirmationPage() {
    if (decorateFavoritesRemovalConfirmation()) return;
    if (decorateWatchlistRemovalConfirmation()) return;
    if (decorateDraftDeletionConfirmation()) return;
    if (decorateDraftConfirmation()) return;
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
      "vient d'etre ajoute a vos favoris",
      "vous suivez désormais le tag",
      "suppression effectuée avec succès",
      "suppression effectuée avec succés",
      "suppression effectuee avec succes"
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
    var statusText = normalize(status && status.textContent);
    var hasProfileUpdate = !!(status &&
      (statusText.indexOf("profil a été mis à jour") !== -1 ||
       statusText.indexOf("préférences ont été mises à jour") !== -1 ||
       statusText.indexOf("paramètres ont été mis à jour") !== -1));
    var statusTextForMatch = normalizeForMatch(status && status.textContent);
    var hasTagFollow = !!(status && statusText.indexOf("vous suivez désormais le tag") !== -1);
    var hasTagDeletionSuccess = !!(status &&
      statusTextForMatch.indexOf("suppression effectuee avec succes") !== -1);
    if (!hasActionLinks && !hasProfileUpdate && !hasTagFollow && !hasTagDeletionSuccess) return;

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
    if (status) {
      status.classList.add("ttc-info-confirmation-status");
      if (hasTagFollow) {
        status.classList.add("ttc-info-confirmation-status--tag-follow");
      }
    }

    if (hasActionLinks) {
      primaryLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
      secondaryLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    }

    card.setAttribute("role", "status");
  }

  function init() {
    decorateNotificationBulkActions();
    decorateSearchNativeBulkActions();
    decorateNotificationsTitle();
    decorateConfirmationPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
