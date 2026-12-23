/* TTC — Ajustement automatique des titres de rang dans les profils des sujets.
   Le script ne touche qu'au texte : les images et la présentation de groupe restent natives. */
(function () {
  "use strict";

  const selector = ".ttc-topic-page .post_profile .post_rank";
  const textClass = "ttc-rank-fit-text";
  const observers = [];

  function wrapRankText(rank) {
    const walker = document.createTreeWalker(rank, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;

    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      if (node.parentElement && node.parentElement.classList.contains(textClass)) continue;
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      const span = document.createElement("span");
      span.className = textClass;
      span.style.display = "inline-block";
      span.style.whiteSpace = "nowrap";
      textNode.parentNode.insertBefore(span, textNode);
      span.appendChild(textNode);
      const base = parseFloat(getComputedStyle(span).fontSize) || 14;
      span.dataset.ttcBaseFontSize = String(base);
    });
  }

  function fitRank(rank) {
    wrapRankText(rank);

    const spans = Array.from(rank.querySelectorAll("." + textClass));
    if (!spans.length) return;

    const parent = rank.parentElement;
    if (!parent) return;

    const parentWidth = parent.clientWidth || rank.closest(".post_profile")?.clientWidth || 0;
    if (!parentWidth) return;

    const rankStyle = getComputedStyle(rank);
    const horizontalSpace =
      (parseFloat(rankStyle.paddingLeft) || 0) +
      (parseFloat(rankStyle.paddingRight) || 0) +
      (parseFloat(rankStyle.borderLeftWidth) || 0) +
      (parseFloat(rankStyle.borderRightWidth) || 0);

    let fixedWidth = 0;
    rank.querySelectorAll("img, svg").forEach(function (media) {
      const rect = media.getBoundingClientRect();
      const style = getComputedStyle(media);
      fixedWidth += rect.width +
        (parseFloat(style.marginLeft) || 0) +
        (parseFloat(style.marginRight) || 0);
    });

    spans.forEach(function (span) {
      const base = parseFloat(span.dataset.ttcBaseFontSize) || 14;
      span.style.fontSize = base + "px";
    });

    const spanTextWidth = spans.reduce(function (sum, span) {
      return sum + span.getBoundingClientRect().width;
    }, 0);
    /* scrollWidth inclut aussi les espaces du balisage entre le texte et
       une éventuelle image de rang ; le fallback couvre les moteurs qui
       plafonnent cette mesure à la largeur maximale du rang. */
    const intrinsicTextWidth = Math.max(
      spanTextWidth,
      rank.scrollWidth - horizontalSpace - fixedWidth
    );

    const available = Math.max(0, parentWidth - horizontalSpace - fixedWidth);
    if (!intrinsicTextWidth || intrinsicTextWidth <= available) return;

    const scale = available / intrinsicTextWidth;
    spans.forEach(function (span) {
      const base = parseFloat(span.dataset.ttcBaseFontSize) || 14;
      span.style.fontSize = Math.max(1, base * scale) + "px";
    });
  }

  function initialise() {
    document.querySelectorAll(selector).forEach(function (rank) {
      const update = function () { fitRank(rank); };
      update();

      if ("ResizeObserver" in window) {
        const resizeObserver = new ResizeObserver(update);
        resizeObserver.observe(rank);
        if (rank.parentElement) resizeObserver.observe(rank.parentElement);
        observers.push(resizeObserver);
      }

      const mutationObserver = new MutationObserver(function () {
        update();
      });
      mutationObserver.observe(rank, {
        childList: true,
        characterData: true,
        subtree: true
      });
      observers.push(mutationObserver);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }

  window.addEventListener("resize", function () {
    document.querySelectorAll(selector).forEach(fitRank);
  }, { passive: true });
})();
