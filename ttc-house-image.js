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
    var content = field.querySelector(".field_content");
    if (!content) return "";

    var image = content.querySelector("img");
    if (image && image.getAttribute("src")) return image.getAttribute("src").trim();

    var linkedImage = content.querySelector("a[href]");
    if (linkedImage && /\\.(?:png|jpe?g|gif|webp|svg)(?:[?#].*)?$/i.test(linkedImage.href)) {
      return linkedImage.href;
    }

    var value = (content.textContent || "").trim();
    var match = value.match(/https?:\\/\\/[^\\s"'<>]+/i);
    return match ? match[0] : "";
  }

  function processProfile(profile) {
    var badge = profile.querySelector(".post-house-image");
    if (!badge) return;

    var field = Array.from(profile.querySelectorAll(".user_field"))
      .find(function (item) { return normalizedLabel(item) === FIELD_NAME; });

    if (!field) return;

    var src = imageSource(field);
    if (src && !badge.dataset.houseImageSrc) {
      var image = document.createElement("img");
      image.src = src;
      image.alt = "Image de Maison";
      image.loading = "lazy";
      image.decoding = "async";
      badge.replaceChildren(image);
      badge.hidden = false;
      badge.dataset.houseImageSrc = src;
    }

    /* Le champ est réservé au médaillon : il ne doit pas rester en doublon
       dans l'un des onglets du profil. */
    field.remove();
  }

  function init() {
    document.querySelectorAll("#main-content .ttc-topic-page .post_profile").forEach(function (profile) {
      processProfile(profile);
      if (profile.dataset.ttcHouseImageObserver === "1") return;
      profile.dataset.ttcHouseImageObserver = "1";
      new MutationObserver(function () { processProfile(profile); })
        .observe(profile, { childList: true, subtree: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
