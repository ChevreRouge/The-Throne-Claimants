/* TTC — Ajustement automatique des titres de rang dans les profils des sujets.
   Le texte est limité à la largeur commune du profil, de l'avatar et des blocs associés.
   Les images de rang et la présentation de groupe restent natives. */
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

  function getElementWidth(element) {
    return element ? element.getBoundingClientRect().width : 0;
  }

  function getProfileContentWidth(profile) {
    if (!profile) return 0;

    const style = getComputedStyle(profile);
    const horizontalPadding =
      (parseFloat(style.paddingLeft) || 0) +
      (parseFloat(style.paddingRight) || 0);

    return Math.max(0, profile.clientWidth - horizontalPadding);
  }

  function getReferenceWidth(rank, parent) {
    const profile = rank.closest(".post_profile");
    if (!profile) return parent.clientWidth || 0;

    const widths = [
      parent.clientWidth,
      getProfileContentWidth(profile),
      getElementWidth(profile.querySelector(":scope > .post_avatar")),
      getElementWidth(profile.querySelector(":scope > .post_tabs"))
    ].filter(function (width) {
      return Number.isFinite(width) && width > 0;
    });

    const moi = profile.querySelector(":scope > .post_moi");
    if (moi && getComputedStyle(moi).display !== "none") {
      const moiWidth = getElementWidth(moi);
      if (moiWidth > 0) widths.push(moiWidth);
    }

    return widths.length ? Math.min.apply(null, widths) : 0;
  }

  function fitRank(rank) {
    wrapRankText(rank);

    const parent = rank.parentElement;
    if (!parent) return;

    const referenceWidth = getReferenceWidth(rank, parent);
    if (!referenceWidth) return;

    /* Le cadre du rang lui-même ne peut pas dépasser les blocs de référence. */
    rank.style.maxWidth = referenceWidth + "px";

    const spans = Array.from(rank.querySelectorAll("." + textClass));
    if (!spans.length) return;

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

    const available = Math.max(0, referenceWidth - horizontalSpace - fixedWidth);
    if (!intrinsicTextWidth || intrinsicTextWidth <= available) return;

    const scale = available / intrinsicTextWidth;
    spans.forEach(function (span) {
      const base = parseFloat(span.dataset.ttcBaseFontSize) || 14;
      span.style.fontSize = Math.max(1, base * scale) + "px";
    });
  }

  function initialise() {
    document.querySelectorAll(selector).forEach(function (rank) {
      const profile = rank.closest(".post_profile");
      const update = function () { fitRank(rank); };
      update();

      if ("ResizeObserver" in window) {
        const resizeObserver = new ResizeObserver(update);
        const observed = [
          rank,
          rank.parentElement,
          profile,
          profile && profile.querySelector(":scope > .post_avatar"),
          profile && profile.querySelector(":scope > .post_tabs"),
          profile && profile.querySelector(":scope > .post_moi")
        ];

        observed.forEach(function (element) {
          if (element) resizeObserver.observe(element);
        });
        observers.push(resizeObserver);
      }

      const mutationObserver = new MutationObserver(update);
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
