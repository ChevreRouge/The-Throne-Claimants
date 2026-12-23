/* TTC — Infobulles natives des récompenses.
   Le span natif reste dans .award : le script ne casse jamais
   le sélecteur Forumactif .award:hover .award_tooltiptext. */
(function () {
  "use strict";

  var selector = ".ttc-topic-page .post_profile .post_tabs .post_tab_content[id^='content4-'] #list_awards .award";
  var active = null;

  function restore(award) {
    if (!active || (award && active.award !== award)) return;

    var state = active;
    active = null;

    if (state.originalStyle === null) {
      state.tooltip.removeAttribute("style");
    } else {
      state.tooltip.setAttribute("style", state.originalStyle);
    }
  }

  function place() {
    if (!active) return;

    var award = active.award;
    var tooltip = active.tooltip;
    var anchor = award.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var box = tooltip.getBoundingClientRect();
    var gap = 8;

    var left = anchor.right + gap;
    if (left + box.width > vw - 12) {
      left = anchor.left - box.width - gap;
    }
    left = Math.max(12, Math.min(left, vw - box.width - 12));

    var top = anchor.top;
    if (top + box.height > vh - 12) {
      top = anchor.bottom - box.height;
    }
    top = Math.max(12, Math.min(top, vh - box.height - 12));

    tooltip.style.setProperty("left", Math.round(left) + "px", "important");
    tooltip.style.setProperty("top", Math.round(top) + "px", "important");
  }

  function show(award) {
    var tooltip = award.querySelector(".award_tooltiptext");
    if (!tooltip) return;

    if (active && active.award === award) {
      place();
      return;
    }

    restore();

    active = {
      award: award,
      tooltip: tooltip,
      originalStyle: tooltip.getAttribute("style")
    };

    /* Aucun déplacement DOM : l'infobulle reste un descendant de .award.
       Le display forcé ne dure que pendant le survol/focus et est restauré
       à la sortie, ce qui permet des survols répétés sans état bloqué. */
    tooltip.style.setProperty("display", "block", "important");
    tooltip.style.setProperty("position", "fixed", "important");
    tooltip.style.setProperty("width", "180px", "important");
    tooltip.style.setProperty("max-width", "calc(100vw - 24px)", "important");
    tooltip.style.setProperty("box-sizing", "border-box", "important");
    tooltip.style.setProperty("overflow", "visible", "important");
    tooltip.style.setProperty("transform", "none", "important");
    tooltip.style.setProperty("z-index", "100000", "important");
    tooltip.style.setProperty("pointer-events", "none", "important");

    place();
  }

  function leave(award) {
    if (!active || active.award !== award) return;
    if (award.matches(":hover") || award.contains(document.activeElement)) return;
    restore(award);
  }

  function init() {
    /* Le script natif des récompenses clone aussi l'infobulle sur mouseover
       et l'ajoute à body. On neutralise uniquement ses deux événements
       jQuery sur les médaillons de l'onglet ★ de la page sujet. */
    if (window.jQuery) {
      window.jQuery(selector).off("mouseover mouseout");
    }

    document.querySelectorAll(selector).forEach(function (award) {
      if (award.dataset.ttcAwardTooltipReady === "1") return;
      award.dataset.ttcAwardTooltipReady = "1";

      award.addEventListener("mouseenter", function () {
        show(award);
      });
      award.addEventListener("mouseleave", function () {
        leave(award);
      });
      award.addEventListener("focusin", function () {
        show(award);
      });
      award.addEventListener("focusout", function () {
        leave(award);
      });
    });

    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("change", function (event) {
      if (event.target.matches(".post_tabs input[type='radio']")) {
        restore();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") restore();
    });
    window.addEventListener("blur", function () {
      restore();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
