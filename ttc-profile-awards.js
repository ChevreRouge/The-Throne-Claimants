/* TTC — Infobulles des récompenses.
   Le span natif est déplacé temporairement dans body : aucun clone, aucun panneau parallèle.
   Les médaillons et leur grille ne sont jamais modifiés par ce script. */
(function () {
  "use strict";

  var selector = ".ttc-topic-page .post_profile .post_tabs .post_tab_content[id^='content4-'] #list_awards .award";
  var active = null;

  function restore() {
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
    if (!tooltip || (active && active.award === award)) return;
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
    tooltip.style.setProperty("max-height", "calc(100vh - 24px)", "important");
    tooltip.style.setProperty("box-sizing", "border-box", "important");
    tooltip.style.setProperty("overflow-x", "hidden", "important");
    tooltip.style.setProperty("overflow-y", "auto", "important");
    tooltip.style.setProperty("z-index", "100000", "important");
    place();
  }

  function init() {
    document.querySelectorAll(selector).forEach(function (award) {
      if (award.dataset.ttcAwardTooltipReady === "1") return;
      award.dataset.ttcAwardTooltipReady = "1";
      award.addEventListener("mouseenter", function () { show(award); });
      award.addEventListener("mouseleave", function () {
        if (active && active.award === award) restore();
      });
      award.addEventListener("focusin", function () { show(award); });
      award.addEventListener("focusout", function () {
        if (active && active.award === award) restore();
      });
    });

    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") restore();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
