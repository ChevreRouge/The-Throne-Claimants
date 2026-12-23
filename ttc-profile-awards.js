/* TTC — Positionnement des infobulles des récompenses de l'onglet ★.
   Les fenêtres explicatives restent liées à leur récompense, mais sont
   positionnées dans la fenêtre du navigateur pour ne pas créer de scrollbars. */
(function () {
  "use strict";

  const awardSelector =
    ".ttc-topic-page .post_profile .post_tabs .post_tab_content[id^='content4-'] #list_awards .award";

  let activeAward = null;
  let positionFrame = 0;

  function getTooltip(award) {
    return award ? award.querySelector(".award_tooltiptext") : null;
  }

  function positionTooltip(award) {
    const tooltip = getTooltip(award);
    if (!tooltip || !award.isConnected) return;

    tooltip.classList.add("ttc-award-tooltip-fixed");
    tooltip.style.setProperty("visibility", "hidden", "important");
    tooltip.style.setProperty("left", "0px", "important");
    tooltip.style.setProperty("top", "0px", "important");

    const anchor = award.getBoundingClientRect();
    const panel = tooltip.getBoundingClientRect();
    if (!panel.width || !panel.height) {
      tooltip.style.removeProperty("visibility");
      return;
    }

    const margin = 8;
    const gap = 8;
    const maxLeft = Math.max(margin, window.innerWidth - panel.width - margin);
    let left = anchor.right + gap;

    if (left > maxLeft) {
      left = anchor.left - panel.width - gap;
    }
    if (left < margin || left > maxLeft) {
      left = anchor.left + (anchor.width - panel.width) / 2;
    }
    left = Math.max(margin, Math.min(left, maxLeft));

    const maxTop = Math.max(margin, window.innerHeight - panel.height - margin);
    let top = anchor.top + (anchor.height - panel.height) / 2;
    top = Math.max(margin, Math.min(top, maxTop));

    tooltip.style.setProperty("left", Math.round(left) + "px", "important");
    tooltip.style.setProperty("top", Math.round(top) + "px", "important");
    tooltip.style.removeProperty("visibility");
  }

  function schedulePosition() {
    if (!activeAward || positionFrame) return;
    positionFrame = window.requestAnimationFrame(function () {
      positionFrame = 0;
      if (activeAward) positionTooltip(activeAward);
    });
  }

  function hideTooltip(award) {
    const tooltip = getTooltip(award);
    if (tooltip) {
      tooltip.classList.remove("ttc-award-tooltip-fixed");
      tooltip.style.removeProperty("left");
      tooltip.style.removeProperty("top");
      tooltip.style.removeProperty("visibility");
    }
    if (activeAward === award) activeAward = null;
  }

  document.addEventListener("pointerover", function (event) {
    const award = event.target && event.target.closest
      ? event.target.closest(awardSelector)
      : null;
    if (!award || award.contains(event.relatedTarget)) return;

    if (activeAward && activeAward !== award) hideTooltip(activeAward);
    activeAward = award;
    schedulePosition();
  });

  document.addEventListener("pointerout", function (event) {
    const award = event.target && event.target.closest
      ? event.target.closest(awardSelector)
      : null;
    if (!award || award.contains(event.relatedTarget)) return;
    hideTooltip(award);
  });

  document.addEventListener("focusin", function (event) {
    const award = event.target && event.target.closest
      ? event.target.closest(awardSelector)
      : null;
    if (!award) return;

    if (activeAward && activeAward !== award) hideTooltip(activeAward);
    activeAward = award;
    schedulePosition();
  });

  document.addEventListener("focusout", function (event) {
    const award = event.target && event.target.closest
      ? event.target.closest(awardSelector)
      : null;
    if (!award || award.contains(event.relatedTarget)) return;
    hideTooltip(award);
  });

  window.addEventListener("scroll", schedulePosition, true);
  window.addEventListener("resize", schedulePosition);
})();
