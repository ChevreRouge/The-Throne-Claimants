/* TTC — Récupère le champ de profil « Image de Maison » et l'affiche
   dans le petit médaillon à droite du pseudo dans les messages. */
(function () {
  "use strict";

  var FIELD_NAME = "image de maison";

  function normalizedLabel(field) {
    var label = field.querySelector(".field_label, .label");
    return label ? label.textContent.replace(/\\s*:\\s*$/, "").trim().toLocaleLowerCase("fr") : "";
  }

  function imageSource(field) {
    var content = field.querySelector(".field_content, .field_uneditable, .field_value") || field;
    var image = content.querySelector("img");
    if (image) {
      var imageUrl = image.currentSrc || image.getAttribute("src") || image.getAttribute("data-src");
      if (imageUrl) return imageUrl.trim();
    }

    var linkedImage = content.querySelector("a[href]");
    if (linkedImage && (linkedImage.querySelector("img") || /\\.(?:png|jpe?g|gif|webp|svg)(?:[?#].*)?$/i.test(linkedImage.href))) {
      return linkedImage.href.trim();
    }

    /* Certains rendus Forumactif exposent l'URL comme texte brut. */
    var value = (content.textContent || "").trim();
    var match = value.match(/https?:\\/\\/[^\\s"'<>]+/i);
    return match ? match[0].replace(/[),.;]+$/, "") : "";
  }

  function processProfile(profile) {
    var badge = profile.querySelector(".post-house-image");
    if (!badge) return;

    var fields = Array.from(profile.querySelectorAll(".user_field"));
    var field = fields.find(function (item) {
      return normalizedLabel(item) === FIELD_NAME;
    });
    if (!field) return;

    var src = imageSource(field);

    /* Ne surtout pas supprimer le champ tant qu'une source exploitable
       n'a pas été trouvée : cela permet aux mutations ultérieures de
       compléter le rendu sans perdre la donnée dans les onglets. */
    if (!src) return;

    if (badge.dataset.houseImageSrc !== src) {
      var image = document.createElement("img");
      image.src = src;
      image.alt = "Image de Maison";
      image.loading = "lazy";
      image.decoding = "async";
      badge.replaceChildren(image);
      badge.hidden = false;
      badge.dataset.houseImageSrc = src;
    }

    /* Une fois l'image récupérée, le champ est réservé au médaillon
       et ne doit pas apparaître en doublon dans les onglets. */
    field.remove();
  }

  function init() {
    document.querySelectorAll("#main-content .ttc-topic-page .post_profile").forEach(function (profile) {
      processProfile(profile);
      if (profile.dataset.ttcHouseImageObserver === "1") return;
      profile.dataset.ttcHouseImageObserver = "1";
      new MutationObserver(function () { processProfile(profile); })
        .observe(profile, { childList: true, subtree: true, attributes: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
