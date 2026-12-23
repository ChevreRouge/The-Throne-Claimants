/* TTC — Récupère le champ de profil « Image de Maison » et l'affiche
   dans le médaillon circulaire à droite du pseudo dans les messages.
   Le champ reste dans les onglets tant que l'image n'a pas réellement chargé. */
(function () {
  "use strict";

  var FIELD_NAME = "image de maison";
  var FIELD_CLASS = "field-image-de-maison";

  function normalizeText(value) {
    return String(value || "")
      .replace(/\u00a0/g, " ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizedLabel(field) {
    var label = field.querySelector(".field_label, .label, dt, label");
    return normalizeText(label ? label.textContent : "")
      .replace(/\s*[:：]\s*$/, "")
      .trim();
  }

  function findHouseField(profile) {
    var fields = Array.from(profile.querySelectorAll(".user_field, ." + FIELD_CLASS));
    return fields.find(function (field) {
      return field.classList.contains(FIELD_CLASS) || normalizedLabel(field) === FIELD_NAME;
    }) || null;
  }

  function absoluteImageUrl(value) {
    var raw = String(value || "").trim();
    if (!raw) return "";

    try {
      var url = new URL(raw, document.baseURI);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
      if (url.protocol === "data:" && /^data:image\//i.test(raw)) return raw;
    } catch (error) {
      return "";
    }
    return "";
  }

  function imageSource(field) {
    var content = field.querySelector(".field_content, .field_uneditable, .field_value") || field;
    var image = content.querySelector("img");

    if (image) {
      var candidates = [
        image.getAttribute("data-src"),
        image.getAttribute("data-original"),
        image.getAttribute("data-lazy-src"),
        image.getAttribute("src"),
        image.currentSrc
      ];
      for (var i = 0; i < candidates.length; i++) {
        var imageUrl = absoluteImageUrl(candidates[i]);
        if (imageUrl) return imageUrl;
      }

      var srcset = image.getAttribute("data-srcset") || image.getAttribute("srcset");
      if (srcset) {
        var firstCandidate = srcset.split(",")[0].trim().split(/\s+/)[0];
        var srcsetUrl = absoluteImageUrl(firstCandidate);
        if (srcsetUrl) return srcsetUrl;
      }
    }

    var linkedImage = content.querySelector("a[href]");
    if (linkedImage) {
      var linkedUrl = absoluteImageUrl(linkedImage.getAttribute("href"));
      if (linkedUrl && /\.(?:png|jpe?g|gif|webp|svg)(?:[?#].*)?$/i.test(linkedUrl)) {
        return linkedUrl;
      }
    }

    var background = content.querySelector("[style*='background-image']");
    if (background) {
      var styleValue = background.style.backgroundImage || background.getAttribute("style") || "";
      var backgroundMatch = styleValue.match(/url\([\s"']*(.*?)[\s"']*\)/i);
      if (backgroundMatch) {
        var backgroundUrl = absoluteImageUrl(backgroundMatch[1]);
        if (backgroundUrl) return backgroundUrl;
      }
    }

    /* Certains rendus Forumactif exposent l'URL comme texte brut. */
    var value = (content.textContent || "").trim();
    var match = value.match(/https?:\/\/[^\s"'<>]+/i);
    return match ? absoluteImageUrl(match[0].replace(/[),.;]+$/, "")) : "";
  }

  function processProfile(profile) {
    var badge = profile.querySelector(".post-identity__name .post-house-image, .post-house-image");
    if (!badge) return;

    var field = findHouseField(profile);
    if (!field) return;

    var src = imageSource(field);

    /* Ne jamais masquer le champ d'origine si son image n'est pas exploitable. */
    if (!src) return;

    if (badge.dataset.houseImageSrc === src && badge.querySelector("img")) {
      badge.hidden = false;
      field.remove();
      return;
    }

    /* Évite de lancer plusieurs chargements identiques pendant les mutations. */
    if (badge.dataset.houseImagePending === src) return;
    badge.dataset.houseImagePending = src;

    var image = new Image();
    image.alt = "Image de Maison";
    image.decoding = "async";

    function clearPending() {
      if (badge.dataset.houseImagePending === src) {
        delete badge.dataset.houseImagePending;
      }
    }

    image.addEventListener("load", function () {
      if (!profile.isConnected || !badge.isConnected) {
        clearPending();
        return;
      }

      badge.replaceChildren(image);
      badge.dataset.houseImageSrc = src;
      badge.hidden = false;
      clearPending();

      /* Le champ ne quitte les onglets qu'après le chargement effectif. */
      if (field.isConnected) field.remove();
    }, { once: true });

    image.addEventListener("error", function () {
      clearPending();
      badge.hidden = true;
    }, { once: true });

    image.src = src;

    /* Prend aussi en charge les images déjà présentes dans le cache. */
    if (image.complete) {
      if (image.naturalWidth > 0) {
        image.dispatchEvent(new Event("load"));
      } else {
        image.dispatchEvent(new Event("error"));
      }
    }
  }

  function init() {
    document.querySelectorAll("#main-content .ttc-topic-page .post_profile").forEach(function (profile) {
      processProfile(profile);
      if (profile.dataset.ttcHouseImageObserver === "1") return;

      profile.dataset.ttcHouseImageObserver = "1";
      new MutationObserver(function () {
        processProfile(profile);
      }).observe(profile, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["src", "data-src", "data-original", "data-lazy-src", "srcset", "data-srcset", "href", "style"]
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
