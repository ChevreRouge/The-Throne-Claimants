/* TTC — Positionnement des infobulles de récompenses.
   Le panneau est fixé à la fenêtre pour échapper au clipping du scroll des onglets. */
(function () {
  var selector = ".ttc-topic-page .post_profile .post_tabs .post_tab_content[id^='content4-'] #list_awards .award";

  function positionTooltip(award) {
    var tooltip = award.querySelector(".award_tooltiptext");
    if (!tooltip) return;
    tooltip.style.setProperty("position", "fixed", "important");
    tooltip.style.setProperty("width", "180px", "important");
    tooltip.style.setProperty("max-width", "calc(100vw - 24px)", "important");
    tooltip.style.setProperty("max-height", "calc(100vh - 24px)", "important");
    tooltip.style.setProperty("overflow-y", "auto", "important");
    tooltip.style.setProperty("box-sizing", "border-box", "important");
    tooltip.style.setProperty("z-index", "100000", "important");

    var anchor = award.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var box = tooltip.getBoundingClientRect();
    var left = Math.max(12, Math.min(anchor.left, vw - box.width - 12));
    var top = anchor.bottom + 8;
    if (top + box.height > vh - 12) top = anchor.top - box.height - 8;
    top = Math.max(12, Math.min(top, vh - box.height - 12));
    tooltip.style.setProperty("left", Math.round(left) + "px", "important");
    tooltip.style.setProperty("top", Math.round(top) + "px", "important");
    tooltip.style.setProperty("right", "auto", "important");
    tooltip.style.setProperty("bottom", "auto", "important");
  }

  function init() {
    document.querySelectorAll(selector).forEach(function (award) {
      if (award.dataset.ttcAwardTooltipReady === "1") return;
      award.dataset.ttcAwardTooltipReady = "1";
      award.addEventListener("mouseenter", function () {
        requestAnimationFrame(function () {
          positionTooltip(award);
          requestAnimationFrame(function () { positionTooltip(award); });
        });
      });
      award.addEventListener("focusin", function () {
        requestAnimationFrame(function () { positionTooltip(award); });
      });
    });
    document.addEventListener("scroll", function () {
      var active = document.querySelector(selector + ":hover");
      if (active) positionTooltip(active);
    }, true);
    window.addEventListener("resize", function () {
      var active = document.querySelector(selector + ":hover");
      if (active) positionTooltip(active);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
