/* THE THRONE CLAIMANTS — Pages de confirmation Forumactif.
   Gère les confirmations de message et les confirmations de mise à jour du profil,
   sans modifier les liens ni le flux natif Forumactif. */
(function () {
  "use strict";

  /* Le script peut être présent temporairement dans l'ancien footer et le header.
     Empêche une double initialisation pendant le remplacement des templates. */
  if (window.__TTC_INFO_CONFIRMATION_LOADED__) return;
  window.__TTC_INFO_CONFIRMATION_LOADED__ = true;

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
      "votre message vient d’etre enregistre en tant que brouillon",
      "votre sujet vient d'être enregistré en tant que brouillon",
      "votre sujet vient d’etre enregistré en tant que brouillon",
      "votre sujet vient d'etre enregistre en tant que brouillon",
      "votre sujet vient d’etre enregistre en tant que brouillon"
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
        /search_id=(?:draftsearch|topicdraftsearch)(?:[&#]|$)/i.test(href);
    });
    var subjectLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour retourner au sujet de discussion") === 0;
    });
    var forumLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour retourner au forum") === 0;
    });

    /* Les brouillons de message ont un retour vers le sujet ; les brouillons
       de sujet n'ont que le lien de retour au forum. Les deux parcours sont valides. */
    if (!draftListLink || !forumLink) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) ||
       !card.contains(draftListLink) ||
       !card.contains(forumLink) ||
       (subjectLink && !card.contains(subjectLink)))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status");

    draftListLink.classList.add("ttc-info-confirmation-inline-link");
    if (subjectLink) {
      subjectLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    }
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

    /* Structure constatée dans le diagnostic Forumactif :
       /search?search_id=favouritesearch > .panel > .inner > h1 + form */
    var favoriteForm = Array.from(document.forms).find(function (form) {
      var action = form.getAttribute("action") || "";
      return action.indexOf("search_id=favouritesearch") !== -1 &&
        form.querySelector('input[name^="delete_favourite["]');
    });

    if (favoriteForm) {
      var message = Array.from(favoriteForm.querySelectorAll("p")).find(function (element) {
        return normalizeForMatch(element.textContent).indexOf(phrase) !== -1;
      });
      var panel = favoriteForm.closest(".panel");
      var title = panel && panel.querySelector("h1.page-title, h1, h2, h3");

      if (message && panel && title) {
        document.body.classList.add("ttc-info-confirmation-page");
        panel.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--favorites-delete");
        title.classList.add("ttc-info-confirmation-title");
        wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
        message.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--favorites-delete");

        var confirm = favoriteForm.querySelector('input[type="submit"][name="confirm"]');
        var cancel = favoriteForm.querySelector('input[type="submit"][name="cancel"]');
        if (confirm) confirm.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
        if (cancel) cancel.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
        return true;
      }
    }

    /* Repli si Forumactif modifie ultérieurement l'URL ou le nom du champ :
       la détection textuelle générique reste limitée à la phrase exacte. */
    var bodyText = normalizeForMatch(document.body ? document.body.textContent : "");
    if (bodyText.indexOf(phrase) === -1) return false;

    var status = Array.from(document.querySelectorAll("p"))
      .find(function (element) {
        return normalizeForMatch(element.textContent).indexOf(phrase) !== -1;
      });
    if (!status) return false;

    var card = status.closest(".panel");
    var heading = card && card.querySelector("h1.page-title, h1, h2, h3");
    if (!card || !heading) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--favorites-delete");
    heading.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(heading, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--favorites-delete");

    var fallbackConfirm = card.querySelector('input[type="submit"][name="confirm"]');
    var fallbackCancel = card.querySelector('input[type="submit"][name="cancel"]');
    if (fallbackConfirm) fallbackConfirm.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    if (fallbackCancel) fallbackCancel.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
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

  function decorateMessageDeletionConfirmation() {
    var phrase = "etes-vous sur de vouloir supprimer ce message";
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });
    if (!title) return false;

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

    var scope = status.closest("form") || status.parentElement;
    var controls = Array.from((scope || document).querySelectorAll(
      'input[type="submit"], input[type="button"], button[type="submit"], button:not([type]), a'
    )).filter(function (control) {
      return control.offsetParent !== null || control.type === "submit" || control.type === "button";
    });
    if (!controls.length) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || !controls.every(function (control) { return card.contains(control); }))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--message-delete");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--message-delete");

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

  function decorateMessageDeletionSuccess() {
    var phrase = "message supprime avec succes";
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });
    if (!title) return false;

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

    var links = Array.from(document.querySelectorAll("a"));
    var subjectLink = links.find(function (link) {
      return normalizeForMatch(link.textContent)
        .indexOf("cliquez ici pour retourner au sujet de discussion") === 0;
    });
    var forumLink = links.find(function (link) {
      return normalizeForMatch(link.textContent)
        .indexOf("cliquez ici pour retourner au forum") === 0;
    });
    if (!subjectLink || !forumLink) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || !card.contains(subjectLink) || !card.contains(forumLink))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--message-delete-success");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--message-delete-success");
    subjectLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    forumLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    card.setAttribute("role", "status");
    return true;
  }

  function decorateTopicWatchConfirmation() {
    var phrases = [
      "vous surveillez ce sujet a present",
      "vous ne surveillez plus ce sujet"
    ];
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });
    if (!title) return false;

    var status = Array.from(document.querySelectorAll("p, div, span, td, strong"))
      .filter(function (element) {
        var content = normalizeForMatch(element.textContent);
        var matches = phrases.some(function (phrase) {
          return content.indexOf(phrase) !== -1;
        });
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          var childContent = normalizeForMatch(child.textContent);
          return phrases.some(function (phrase) {
            return childContent.indexOf(phrase) !== -1;
          });
        });
        return matches && !childAlreadyMatches;
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];
    if (!status) return false;

    var subjectLink = Array.from(document.querySelectorAll("a")).find(function (link) {
      return normalizeForMatch(link.textContent)
        .indexOf("cliquez ici pour retourner au sujet de discussion") === 0;
    });
    if (!subjectLink) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || !card.contains(subjectLink))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card", "ttc-info-confirmation-card--topic-watch");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--topic-watch");
    subjectLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    card.setAttribute("role", "status");
    return true;
  }

  function decorateRequiredProfileFieldsError() {
    var phrase = "vous devez completer les champs obligatoires";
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

    var links = Array.from(document.querySelectorAll("a"));
    var returnLink = links.find(function (link) {
      return normalizeForMatch(link.textContent)
        .indexOf("cliquez ici pour retourner sur votre profil") === 0;
    });
    var profileLink = links.find(function (link) {
      return normalizeForMatch(link.textContent) === "voir mon profil";
    });
    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalize(element.textContent) === "informations";
      });
    if (!title || !returnLink || !profileLink) return false;

    /* Reprendre la composition commune des autres confirmations :
       une carte unique contenant le titre, le message et les deux actions. */
    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || !card.contains(returnLink) || !card.contains(profileLink))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-info-confirmation-status--profile-required");
    status.setAttribute("role", "alert");
    returnLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");
    profileLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    return true;
  }

  function isRegistrationRoute() {
    var path = (window.location.pathname || "").toLocaleLowerCase("fr");
    var query = (window.location.search || "").toLocaleLowerCase("fr");
    return /(?:^|\/)register(?:\/|$)/.test(path) ||
      /(?:^|[?&])mode=(?:register|registration|activate|activation)(?:&|$)/.test(query);
  }

  function registrationMessagePhrases() {
    return [
      "compte a ete cree",
      "votre compte a ete cree",
      "votre compte a bien ete cree",
      "votre compte vient d'etre cree",
      "votre compte est maintenant cree",
      "votre compte a ete active",
      "compte a ete active",
      "votre compte vient d'etre active",
      "votre compte est maintenant actif",
      "votre compte est actif",
      "votre inscription est validee",
      "inscription reussie",
      "enregistrement reussi",
      "inscription est terminee",
      "votre inscription a ete enregistree",
      "votre inscription a ete prise en compte",
      "un email contenant les instructions d'activation",
      "un e-mail contenant les instructions d'activation",
      "un courriel contenant les instructions d'activation",
      "un email a ete envoye",
      "un e-mail a ete envoye",
      "vous devez activer votre compte",
      "votre compte doit etre active",
      "votre compte est en attente de validation",
      "attendre l'approbation d'un administrateur",
      "attendre l'approbation de l'administrateur",
      "l'administrateur doit activer votre compte",
      "les administrateurs ont interdit l'inscription",
      "l'administrateur a interdit l'inscription",
      "inscription est interdite",
      "inscription est fermee",
      "vous ne pouvez pas vous inscrire",
      "inscription n'est pas autorisee",
      "echec de l'inscription",
      "erreur lors de l'inscription",
      "l'inscription a echoue",
      "enregistrement a echoue",
      "l'inscription a ete refusee",
      "votre inscription a ete refusee",
      "l'inscription est impossible",
      "impossible de creer votre compte",
      "cle d'activation invalide",
      "cle d'activation incorrecte",
      "lien d'activation invalide",
      "lien d'activation est invalide",
      "lien d'activation incorrect",
      "lien d'activation est incorrect",
      "lien d'activation a expire",
      "cle d'activation est invalide",
      "cle d'activation est incorrecte",
      "cle d'activation a expire",
      "activation de votre compte a echoue",
      "impossible d'activer votre compte",
      "votre compte n'a pas pu etre active",
      "ce compte est deja actif",
      "ce compte a deja ete active"
    ];
  }

  function matchingRegistrationPhrase(value) {
    var content = normalizeForMatch(value);
    return registrationMessagePhrases().some(function (phrase) {
      return content.indexOf(phrase) !== -1;
    });
  }

  function decorateRegistrationFlow() {
    var agreement = document.querySelector("#frmAgreement");
    var registrationForm = document.querySelector("#ucp");
    var registrationRoute = isRegistrationRoute();
    var bodyText = normalizeForMatch(document.body && document.body.textContent);
    var hasRegistrationNotice = matchingRegistrationPhrase(bodyText);
    var registrationConfirmForm = document.querySelector("#form_confirm");
    var hasRegistrationContext = !!agreement ||
      (registrationRoute && !!registrationConfirmForm) ||
      (registrationRoute && !!registrationForm) ||
      (registrationRoute && !!document.querySelector("#preview.error, .errorbox, #error_box")) ||
      hasRegistrationNotice;

    if (!hasRegistrationContext) return;

    document.body.classList.add("ttc-registration-flow");

    if (registrationConfirmForm && registrationRoute) {
      registrationConfirmForm.classList.add("ttc-registration-confirm-form");
    }

    if (agreement) {
      var explanation = document.querySelector("#fb_explain");
      var explanationPanel = explanation && explanation.closest(".panel");
      if (explanationPanel) explanationPanel.classList.add("ttc-registration-explain");
    }

    if (registrationForm && registrationRoute) {
      registrationForm.classList.add("ttc-registration-form");
      var informationPanel = registrationForm.querySelector(".ttc-profile-information");
      if (informationPanel) informationPanel.classList.add("ttc-registration-information");

      /* {ERROR_BOX} est placé avant .container dans profile_add_body.
         On décore uniquement le message précédent qui ressemble à une erreur de formulaire. */
      var formContainer = registrationForm.closest(".container");
      var previous = formContainer && formContainer.previousElementSibling;
      var checked = 0;
      while (previous && checked < 3) {
        var previousText = normalizeForMatch(previous.textContent);
        var previousClasses = (previous.className || "").toString().toLowerCase();
        var looksLikeError = /error|erreur|alert/.test(previousClasses) ||
          /erreur|incorrect|invalide|obligatoire|doit etre|deja utilise|non autorise|veuillez/.test(previousText);
        if (previousText && looksLikeError) {
          previous.classList.add("ttc-registration-error");
          previous.setAttribute("role", "alert");
        }
        previous = previous.previousElementSibling;
        checked += 1;
      }
    }

    var errorNodes = Array.from(document.querySelectorAll("#preview.error, .errorbox, #error_box"));
    errorNodes.forEach(function (element) {
      if (registrationRoute || matchingRegistrationPhrase(element.textContent)) {
        element.classList.add("ttc-registration-error");
        element.setAttribute("role", "alert");
      }
    });

    if (registrationRoute && document.querySelector("#preview.error")) {
      document.body.classList.add("ttc-registration-error-page");
    }

    if (!hasRegistrationNotice) return;

    var status = Array.from(document.querySelectorAll("p, div, span, td, strong"))
      .filter(function (element) {
        if (!matchingRegistrationPhrase(element.textContent)) return false;
        return !Array.from(element.children).some(function (child) {
          return matchingRegistrationPhrase(child.textContent);
        });
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];

    if (!status) return;

    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return /^(informations|inscription|enregistrement)$/.test(normalizeForMatch(element.textContent));
      });

    var card = status.closest(".panel") || status.parentElement;
    while (card && card !== document.body && title && !card.contains(title)) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return;

    card.classList.add("ttc-registration-result-card", "ttc-info-confirmation-card");
    document.body.classList.add("ttc-info-confirmation-page");
    status.classList.add("ttc-info-confirmation-status");
    status.setAttribute("role", /echec|echoue|interdit|fermee|pas autorisee|refus|rejete|invalide|incorrect|impossible|pas pu|expire/.test(normalizeForMatch(status.textContent)) ? "alert" : "status");

    if (title) {
      title.classList.add("ttc-info-confirmation-title");
      wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    }

    Array.from(card.querySelectorAll("a")).forEach(function (link) {
      var label = normalizeForMatch(link.textContent);
      if (/connecter|activer|validation|confirmer/.test(label)) {
        link.classList.add("ttc-registration-result-action");
      } else if (/retour|forum|accueil/.test(label)) {
        link.classList.add("ttc-registration-result-action");
      } else {
        link.classList.add("ttc-registration-result-link");
      }
    });
  }

  function decorateLoginFailureConfirmation() {
    var failurePhrase = "vous avez specifie un nom d'utilisateur incorrect ou inactif ou un mot de passe invalide";
    var bodyText = normalizeForMatch(document.body ? document.body.textContent : "");
    if (bodyText.indexOf(failurePhrase) === -1) return false;

    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });
    var status = Array.from(document.querySelectorAll("p, div, span"))
      .filter(function (element) {
        var content = normalizeForMatch(element.textContent);
        var childAlreadyMatches = Array.from(element.children).some(function (child) {
          return normalizeForMatch(child.textContent).indexOf(failurePhrase) !== -1;
        });
        return content.indexOf(failurePhrase) !== -1 && !childAlreadyMatches;
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      })[0];

    var links = Array.from(document.querySelectorAll("a"));
    var retryLink = links.find(function (link) {
      return normalizeForMatch(link.textContent).indexOf("cliquez ici pour reessayer") === 0;
    });
    var indexLink = links.find(function (link) {
      return normalizeForMatch(link.textContent).indexOf("cliquez ici pour retourner a l'index") === 0;
    });

    if (!title || !status || !retryLink || !indexLink) return false;

    var card = status;
    while (card && card !== document.body &&
      (!card.contains(title) || !card.contains(retryLink) || !card.contains(indexLink))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page", "ttc-login-failure-confirmation");
    card.classList.add("ttc-info-confirmation-card", "ttc-login-failure-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-login-failure-status");
    retryLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    indexLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");

    card.setAttribute("role", "alert");
    return true;
  }

  function decoratePasswordRecoveryEmailError() {
    var phrase = "l'adresse e-mail que vous avez fournie ne correspond pas avec celle qui a ete utilisee pour ce nom d'utilisateur";
    var bodyText = normalizeForMatch(document.body ? document.body.textContent : "");
    if (bodyText.indexOf(phrase) === -1) return false;

    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalizeForMatch(element.textContent) === "informations";
      });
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
    if (!title || !status) return false;

    var card = status;
    while (card && card !== document.body && (!card.contains(title) || !card.contains(status))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return false;

    document.body.classList.add("ttc-info-confirmation-page", "ttc-password-recovery-error-confirmation");
    card.classList.add("ttc-info-confirmation-card", "ttc-password-recovery-error-card");
    title.classList.add("ttc-info-confirmation-title");
    wrapMetallicTitle(title, "ttc-info-confirmation-title--wrapped");
    status.classList.add("ttc-info-confirmation-status", "ttc-password-recovery-error-status");

    /* Si Forumactif affiche des liens d'action sur cette variante, les conserver
       et les habiller sans réécrire leurs destinations ni leurs libellés. */
    var actionLinks = Array.from(card.querySelectorAll("a"));
    actionLinks.forEach(function (link, index) {
      link.classList.add("ttc-info-confirmation-action");
      link.classList.add(index === 0 ? "ttc-info-confirmation-action--primary" : "ttc-info-confirmation-action--secondary");
    });

    card.setAttribute("role", "alert");
    return true;
  }

  function decorateConfirmationPage() {
    if (decoratePasswordRecoveryEmailError()) return;
    if (decorateLoginFailureConfirmation()) return;
    if (decorateTopicWatchConfirmation()) return;
    if (decorateMessageDeletionSuccess()) return;
    if (decorateMessageDeletionConfirmation()) return;
    if (decorateRequiredProfileFieldsError()) return;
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

  function decorateLoginFlow() {
    var path = (window.location.pathname || "").toLocaleLowerCase("fr");
    var query = new URLSearchParams(window.location.search || "");
    var mode = (query.get("mode") || "").toLocaleLowerCase("fr");
    var isLoginRoute = path === "/login" || path.indexOf("/login/") === 0;
    var isPasswordRecoveryRoute = path === "/profile" &&
      ["sendpassword", "reset", "resetpassword", "resetpass"].indexOf(mode) !== -1;

    if (!isLoginRoute && !isPasswordRecoveryRoute) return;

    document.body.classList.add("ttc-login-flow");

    if (isLoginRoute) {
      var loginPanel = document.querySelector(".login-tabbed");
      if (loginPanel) {
        loginPanel.classList.add("ttc-login-panel");
        Array.from(loginPanel.querySelectorAll(".login-body > form")).forEach(function (form) {
          form.classList.add("ttc-login-method");
        });
      }
    }

    if (isPasswordRecoveryRoute) {
      document.body.classList.add("ttc-password-recovery-flow");

      /* Ne jamais prendre un formulaire global (recherche, connexion, etc.).
         La récupération est recherchée uniquement dans le contenu principal, avec
         un indice explicite dans son action, ses libellés ou ses champs. */
      var recoveryRoot = document.querySelector("#main-content") || document.querySelector("#page-body");
      var recoveryForm = recoveryRoot ? Array.from(recoveryRoot.querySelectorAll("form")).find(function (form) {
        var action = (form.getAttribute("action") || "").toLocaleLowerCase("fr");
        var formText = normalizeForMatch(form.textContent);
        var fieldHints = Array.from(form.querySelectorAll("input, select, textarea")).map(function (field) {
          return [
            field.getAttribute("name") || "",
            field.getAttribute("id") || "",
            field.getAttribute("placeholder") || "",
            field.getAttribute("type") || ""
          ].join(" ");
        }).join(" ").toLocaleLowerCase("fr");
        return /sendpassword|resetpassword|resetpass/.test(action) ||
          /e-?mail|courriel|adresse electronique|nom d'utilisateur|pseudo|identifiant/.test(formText + " " + fieldHints);
      }) : null;
      if (recoveryForm) {
        recoveryForm.classList.add("ttc-password-recovery-form");
        var recoveryCard = recoveryForm.closest(".panel, #cp-main, #ucp") || recoveryForm.parentElement;
        if (recoveryCard && recoveryCard !== document.body && recoveryCard !== document.documentElement) {
          recoveryCard.classList.add("ttc-password-recovery-card");
          var recoveryTitle = recoveryCard.querySelector("h1, h2, h3, .h3, .page-title");
          if (recoveryTitle) recoveryTitle.classList.add("ttc-password-recovery-title");
        }
      }

      var feedbackNodes = Array.from(document.querySelectorAll("#preview:not(.error), .message, .info"));
      feedbackNodes.forEach(function (element) {
        var content = normalizeForMatch(element.textContent);
        if (/email|e-mail|courriel/.test(content) &&
            /envoye|transmis|instruction|demande|mot de passe/.test(content)) {
          element.classList.add("ttc-password-recovery-status");
          element.setAttribute("role", "status");
          var feedbackCard = element.closest(".panel");
          if (feedbackCard) feedbackCard.classList.add("ttc-password-recovery-card");
        }
      });
    }

    var errors = Array.from(document.querySelectorAll("#preview.error, .errorbox, #error_box"));
    if (!errors.length) return;

    document.body.classList.add("ttc-login-error-page");
    errors.forEach(function (element) {
      element.classList.add("ttc-login-error");
      element.setAttribute("role", "alert");

      var card = element.closest(".panel");
      if (card && !card.classList.contains("login-tabbed")) {
        card.classList.add(isPasswordRecoveryRoute ? "ttc-password-recovery-card" : "ttc-login-error-card");
      }
    });
  }

  function init() {
    decorateNotificationBulkActions();
    decorateSearchNativeBulkActions();
    decorateNotificationsTitle();
    decorateLoginFlow();
    decorateRegistrationFlow();
    decorateConfirmationPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
