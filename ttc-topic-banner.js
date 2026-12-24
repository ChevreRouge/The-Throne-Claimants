/* THE THRONE CLAIMANTS — Bandeau de sujet et fenêtre des participants.
   Les données proviennent de POSTERS_LIST et des profils déjà rendus dans les messages. */
(function () {
  "use strict";

  function initializeTopicBanner() {
    var page = document.querySelector("#main-content .ttc-topic-page");
    if (!page) return;

    function syncThemeAssets() {
      var isLight = document.documentElement.getAttribute("data-color-scheme") === "light";
      page.querySelectorAll("[data-light-src][data-dark-src]").forEach(function (image) {
        var nextSrc = isLight ? image.getAttribute("data-light-src") : image.getAttribute("data-dark-src");
        if (nextSrc && image.getAttribute("src") !== nextSrc) image.setAttribute("src", nextSrc);
      });
    }
    syncThemeAssets();

    if (!page.dataset.themeAssetsObserver && "MutationObserver" in window) {
      var themeObserver = new MutationObserver(syncThemeAssets);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-color-scheme"] });
      page.dataset.themeAssetsObserver = "1";
    }

    var banner = page.querySelector(".ttc-topic-banner");
    var title = page.querySelector(".ttc-topic-banner__title");
    var source = page.querySelector(".ttc-topic-participants-source");
    var trigger = page.querySelector(".ttc-topic-participants-trigger");
    var preview = page.querySelector(".ttc-topic-participants-preview");
    var label = page.querySelector(".ttc-topic-participants-label");
    var dialog = page.querySelector(".ttc-topic-dialog");
    var list = dialog && dialog.querySelector(".ttc-topic-dialog__list");
    var closeButton = dialog && dialog.querySelector(".ttc-topic-dialog__close");

    if (!banner || !title || !source || !trigger || !preview || !label || !dialog || !list || !closeButton) return;

    /* Limiter le titre visible à 50 caractères pour qu'il ne passe pas sous
       l'illustration d'écailles. Le titre complet reste accessible au survol. */
    var fullTopicTitle = title.textContent.trim();
    var visibleTopicTitle = Array.from(fullTopicTitle).length > 50
      ? Array.from(fullTopicTitle).slice(0, 47).join("") + "..."
      : fullTopicTitle;

    title.textContent = visibleTopicTitle;
    title.setAttribute("title", fullTopicTitle);

    var fallbackTitle = page.querySelector(".ttc-topic-title-fallback");
    if (fallbackTitle) {
      fallbackTitle.textContent = visibleTopicTitle;
      fallbackTitle.setAttribute("title", fullTopicTitle);
    }


    var participants = new Map();

    function profilePath(rawHref) {
      if (!rawHref) return "";
      try {
        var url = new URL(rawHref, window.location.href);
        if (url.origin !== window.location.origin || !/^\/u\d+(?:\/|$)/i.test(url.pathname)) return "";
        return url.pathname.replace(/\/$/, "");
      } catch (error) {
        return "";
      }
    }

    function avatarFromPoster(poster) {
      var value = poster.style.getPropertyValue("--poster-avatar") ||
        window.getComputedStyle(poster).getPropertyValue("--poster-avatar") ||
        window.getComputedStyle(poster).backgroundImage || "";
      var match = value.match(/url\((?:"|')?(.*?)(?:"|')?\)/i);
      return match ? match[1] : "";
    }

    function addParticipant(data) {
      var href = profilePath(data.href);
      if (!href) return;

      var current = participants.get(href);
      if (!current) {
        participants.set(href, {
          href: href,
          name: data.name || "",
          avatar: data.avatar || "",
          pseudo: data.pseudo || null
        });
        return;
      }

      if (!current.name && data.name) current.name = data.name;
      if (!current.avatar && data.avatar) current.avatar = data.avatar;
      if (data.pseudo) current.pseudo = data.pseudo;
    }

    /* Source native Forumactif : avatars et liens des participants. */
    source.querySelectorAll(".poster-list .poster:not(.poster-more)").forEach(function (poster) {
      var link = poster.querySelector("a[href]");
      if (!link) return;
      addParticipant({
        href: link.getAttribute("href"),
        name: poster.getAttribute("title") || link.textContent.trim(),
        avatar: avatarFromPoster(poster)
      });
    });

    /* Certaines variantes de la liste native rangent les participants restants dans une liste déroulante. */
    source.querySelectorAll(".poster-more-list a[href]").forEach(function (link) {
      addParticipant({
        href: link.getAttribute("href"),
        name: link.textContent.trim()
      });
    });

    /* Complément fiable : profils déjà présents dans les messages chargés sur cette page.
       Le clone de .post_pseudo conserve le span .usr_grp_clr et sa couleur de groupe source. */
    page.querySelectorAll(".post_profile").forEach(function (profile) {
      var pseudo = profile.querySelector(".post_pseudo");
      var profileLink = pseudo && pseudo.querySelector("a[href^='/u']");
      if (!profileLink) return;

      var avatar = profile.querySelector(".post_avatar img");
      addParticipant({
        href: profileLink.getAttribute("href"),
        name: pseudo.textContent.trim(),
        avatar: avatar ? (avatar.currentSrc || avatar.getAttribute("src") || "") : "",
        pseudo: pseudo.cloneNode(true)
      });
    });

    var participantList = Array.from(participants.values());
    var nativeCountText = source.querySelector(".poster-count");
    var nativeCountMatch = nativeCountText && nativeCountText.textContent.match(/\d+/);
    var participantCount = nativeCountMatch ? Number(nativeCountMatch[0]) : participantList.length;

    if (!participantCount) participantCount = participantList.length;
    var countLabel = participantCount + (participantCount > 1 ? " participants au sujet" : " participant au sujet");
    label.textContent = countLabel;
    trigger.setAttribute("aria-label", "Afficher la liste des " + countLabel);
    trigger.hidden = participantList.length === 0;

    function createAvatar(src, name, className) {
      var wrapper = document.createElement("span");
      wrapper.className = className;
      wrapper.setAttribute("aria-hidden", "true");

      if (src) {
        var image = document.createElement("img");
        image.src = src;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        wrapper.appendChild(image);
      } else {
        wrapper.textContent = (name || "?").trim().charAt(0).toUpperCase() || "?";
      }

      return wrapper;
    }

    /* Aperçu de trois avatars maximum, comme sur la référence. */
    participantList.slice(0, 3).forEach(function (participant) {
      preview.appendChild(createAvatar(
        participant.avatar,
        participant.name,
        "ttc-topic-preview-avatar"
      ));
    });

    /* Liste détaillée : avatar circulaire et véritable lien de profil. */
    participantList.forEach(function (participant) {
      var row = document.createElement("div");
      row.className = "ttc-topic-participant-row";

      row.appendChild(createAvatar(
        participant.avatar,
        participant.name,
        "ttc-topic-participant-avatar"
      ));

      if (participant.pseudo) {
        var pseudo = participant.pseudo.cloneNode(true);
        pseudo.classList.add("ttc-topic-participant-name");
        row.appendChild(pseudo);
      } else {
        var link = document.createElement("a");
        link.className = "ttc-topic-participant-link";
        link.href = participant.href;
        link.textContent = participant.name || "Profil du participant";
        row.appendChild(link);
      }

      list.appendChild(row);
    });

    if (participantList.length) {
      page.classList.add("ttc-topic-banner-ready");
    }

    function getTitleLineCount() {
      var range = document.createRange();
      range.selectNodeContents(title);

      var tops = [];
      Array.from(range.getClientRects()).forEach(function (rect) {
        if (!rect.width || !rect.height) return;
        if (!tops.some(function (top) { return Math.abs(top - rect.top) < 2; })) {
          tops.push(rect.top);
        }
      });

      if (tops.length) return tops.length;

      var style = window.getComputedStyle(title);
      var lineHeight = parseFloat(style.lineHeight) || (parseFloat(style.fontSize) || 48);
      return Math.max(1, Math.round(title.scrollHeight / lineHeight));
    }

    function fitTitle() {
      /* Repartir de la taille CSS normale à chaque recalcul : un titre court
         ne conserve jamais une réduction appliquée à une largeur précédente. */
      title.style.removeProperty("font-size");
      var size = parseFloat(window.getComputedStyle(title).fontSize) || 48;
      var lineCount = getTitleLineCount();

      /* Deux lignes maximum, sans exception : la police diminue par demi-pixel
         jusqu'à ce que le texte complet tienne. setProperty(..., important)
         est nécessaire car la règle CSS de la police est elle-même !important. */
      while (lineCount > 2 && size > 6) {
        size = Math.max(6, size - 0.5);
        title.style.setProperty("font-size", size + "px", "important");
        lineCount = getTitleLineCount();
      }

      /* La classe ne sert qu'à adapter la hauteur du bandeau et le centrage
         des décorations ; le nombre de lignes est déjà limité à deux. */
      banner.classList.toggle("ttc-topic-banner--multiline", lineCount > 1);
    }

    fitTitle();
    if ("ResizeObserver" in window) {
      var resizeObserver = new ResizeObserver(fitTitle);
      resizeObserver.observe(banner);
      resizeObserver.observe(title);
    } else {
      window.addEventListener("resize", fitTitle);
    }

    var closeTimer = null;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function openDialog() {
      if (dialog.open) return;
      if (closeTimer) window.clearTimeout(closeTimer);
      dialog.showModal();
      trigger.setAttribute("aria-expanded", "true");
      window.requestAnimationFrame(function () {
        dialog.classList.add("is-visible");
        closeButton.focus();
      });
    }

    function closeDialog() {
      if (!dialog.open) return;
      dialog.classList.remove("is-visible");
      trigger.setAttribute("aria-expanded", "false");

      if (closeTimer) window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        if (dialog.open) dialog.close();
        trigger.focus();
      }, reduceMotion ? 0 : 240);
    }

    trigger.addEventListener("click", openDialog);
    closeButton.addEventListener("click", closeDialog);

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog();
    });

    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeDialog();
    });

    dialog.addEventListener("close", function () {
      dialog.classList.remove("is-visible");
      trigger.setAttribute("aria-expanded", "false");
      if (closeTimer) window.clearTimeout(closeTimer);
      closeTimer = null;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeTopicBanner, { once: true });
  } else {
    initializeTopicBanner();
  }
})();
