/* TTC — Infobulles natives des récompenses.
   Le span natif est déplacé temporairement dans body : aucun clone, aucun panneau parallèle.
   Les médaillons et leur grille ne sont jamais modifiés par ce script. */
(function () {
  "use strict";

  var selector = ".ttc-topic-page .post_profile .post_tabs .post_tab_content[id^='content4-'] #list_awards .award";
  var active = null;
  var closeTimer = null;

  function clearCloseTimer() {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function restore() {
    clearCloseTimer();
    if (!active) return;

    var state = active;
    active = null;

    if (state.tooltip.parentNode === document.body) {
      if (state.next && state.next.parentNode === state.parent) {
        state.parent.insertBefore(state.tooltip, state.next);
      } else {
        state.parent.appendChild(state.tooltip);
      }
    }

    state.tooltip.classList.remove("ttc-award-tooltip-portal");
    if (state.originalStyle === null) state.tooltip.removeAttribute("style");
    else state.tooltip.setAttribute("style", state.originalStyle);
  }

  function place() {
    if (!active) return;

    var anchor = active.award.getBoundingClientRect();
    var tooltip = active.tooltip;
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var box = tooltip.getBoundingClientRect();

    var left = Math.max(12, Math.min(anchor.left, vw - box.width - 12));
    var top = anchor.bottom + 8;
    if (top + box.height > vh - 12) top = anchor.top - box.height - 8;
    top = Math.max(12, Math.min(top, vh - box.height - 12));

    tooltip.style.setProperty("transform", "none", "important");
    tooltip.style.setProperty("left", Math.round(left) + "px", "important");
    tooltip.style.setProperty("top", Math.round(top) + "px", "important");
  }

  function show(award) {
    var tooltip = award.querySelector(".award_tooltiptext");
    if (!tooltip) return;

    clearCloseTimer();

    if (active && active.award === award) {
      place();
      return;
    }

    restore();

    active = {
      award: award,
      tooltip: tooltip,
      parent: tooltip.parentNode,
      next: tooltip.nextSibling,
      originalStyle: tooltip.getAttribute("style")
    };

    tooltip.classList.add("ttc-award-tooltip-portal");
    document.body.appendChild(tooltip);
    tooltip.style.setProperty("position", "fixed", "important");
    tooltip.style.setProperty("display", "block", "important");
    tooltip.style.setProperty("transform", "none", "important");
    tooltip.style.setProperty("width", "180px", "important");
    tooltip.style.setProperty("max-width", "calc(100vw - 24px)", "important");
    tooltip.style.setProperty("box-sizing", "border-box", "important");
    tooltip.style.setProperty("overflow", "visible", "important");
    tooltip.style.setProperty("z-index", "100000", "important");
    tooltip.style.setProperty("pointer-events", "none", "important");
    place();
  }

  /* Le déplacement du span hors du médaillon peut provoquer un mouseleave
     artificiel dans certains navigateurs. On attend puis on vérifie l'état
     réel du pointeur/focus avant de fermer l'infobulle. */
  function scheduleRestore(award) {
    clearCloseTimer();
    closeTimer = window.setTimeout(function () {
      closeTimer = null;
      if (!active || active.award !== award) return;

      var pointerStillOverAward = false;
      try {
        pointerStillOverAward = award.matches(":hover");
      } catch (error) {}

      var focusStillInsideAward = award.contains(document.activeElement);
      if (pointerStillOverAward || focusStillInsideAward) {
        place();
        return;
      }

      restore();
    }, 60);
  }

  function init() {
    document.querySelectorAll(selector).forEach(function (award) {
      if (award.dataset.ttcAwardTooltipReady === "1") return;
      award.dataset.ttcAwardTooltipReady = "1";

      award.addEventListener("mouseenter", function () {
        show(award);
      });
      award.addEventListener("mouseleave", function () {
        scheduleRestore(award);
      });
      award.addEventListener("focusin", function () {
        show(award);
      });
      award.addEventListener("focusout", function () {
        scheduleRestore(award);
      });
    });

    document.addEventListener("pointermove", function () {
      if (active && !active.award.matches(":hover") &&
          !active.award.contains(document.activeElement)) {
        scheduleRestore(active.award);
      }
    }, { passive: true });

    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") restore();
    });
    window.addEventListener("blur", restore);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
