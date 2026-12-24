/* THE THRONE CLAIMANTS — Page de confirmation Forumactif.
   Repère uniquement la page native de confirmation d'envoi et lui applique
   une présentation dédiée, sans modifier les liens ni le flux Forumactif. */
(function () {
  "use strict";

  function normalize(value) {
    return (value || "").replace(/\\s+/g, " ").trim().toLocaleLowerCase("fr");
  }

  function decorateConfirmationPage() {
    var links = Array.from(document.querySelectorAll("a"));
    var viewLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour voir votre message") === 0;
    });
    var forumLink = links.find(function (link) {
      return normalize(link.textContent).indexOf("cliquez ici pour retourner au forum") === 0;
    });

    if (!viewLink || !forumLink) return;

    var title = Array.from(document.querySelectorAll("h1, h2, h3, .h3, .page-title"))
      .find(function (element) {
        return normalize(element.textContent) === "informations";
      });
    if (!title) return;

    var card = viewLink.parentElement;
    while (card && card !== document.body &&
      (!card.contains(forumLink) || !card.contains(title))) {
      card = card.parentElement;
    }
    if (!card || card === document.body || card === document.documentElement) return;

    document.body.classList.add("ttc-info-confirmation-page");
    card.classList.add("ttc-info-confirmation-card");
    title.classList.add("ttc-info-confirmation-title");
    viewLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--primary");
    forumLink.classList.add("ttc-info-confirmation-action", "ttc-info-confirmation-action--secondary");

    var status = Array.from(card.querySelectorAll("p, div, span"))
      .filter(function (element) {
        return normalize(element.textContent).indexOf("message enregistré avec succès") !== -1 &&
          !Array.from(element.children).some(function (child) {
            return normalize(child.textContent).indexOf("message enregistré avec succès") !== -1;
          });
      })[0];
    if (status) status.classList.add("ttc-info-confirmation-status");

    card.setAttribute("role", "status");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", decorateConfirmationPage, { once: true });
  } else {
    decorateConfirmationPage();
  }
})();
