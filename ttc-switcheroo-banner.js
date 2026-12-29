(function () {
  "use strict";

  var fallbackColor = "#858585";
  var activeSelector = "#switcheroo .switcheroo__squircle.active";

  function validColor(value) {
    if (!value || !window.CSS || !CSS.supports("color", value)) return null;
    return value;
  }

  function colorFromElement(element) {
    if (!element) return null;
    var inlineStyle = element.getAttribute("style") || "";
    var match = inlineStyle.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    return validColor((match && match[1].trim()) || (element.style && element.style.color));
  }

  function matchingProfileColor(profileDocument, userId, username) {
    var candidates = [];
    var profileName = profileDocument.querySelector(".profile-username");
    if (profileName) candidates.push(profileName);

    var ownProfileLinks = profileDocument.querySelectorAll(
      'a[href="/u' + userId + '"], a[href^="/u' + userId + '-"]'
    );
    ownProfileLinks.forEach(function (link) {
      candidates.push(link);
      link.querySelectorAll(".usr_grp_clr").forEach(function (node) {
        candidates.push(node);
      });
    });

    profileDocument.querySelectorAll(".usr_grp_clr").forEach(function (node) {
      var text = (node.textContent || "").replace(/\s+/g, " ").trim().toLocaleLowerCase();
      if (username && text === username.toLocaleLowerCase()) candidates.push(node);
    });

    for (var i = 0; i < candidates.length; i++) {
      var color = colorFromElement(candidates[i]);
      if (color) return color;
    }

    return null;
  }

  async function applyFactionColor() {
    var activeAvatar = document.querySelector(activeSelector);
    if (!activeAvatar) return;

    activeAvatar.style.setProperty("--ttc-switcheroo-banner-color", fallbackColor);
    activeAvatar.setAttribute("data-ttc-banner-color", "fallback");

    var userId = window._userdata && window._userdata.user_id;
    var username = window._userdata && window._userdata.username;
    if (!/^\d+$/.test(String(userId || ""))) return;

    try {
      var response = await fetch("/u" + userId, {
        credentials: "same-origin",
        cache: "no-store"
      });
      if (!response.ok) return;

      var profileHtml = await response.text();
      var profileDocument = new DOMParser().parseFromString(profileHtml, "text/html");
      var factionColor = matchingProfileColor(profileDocument, String(userId), String(username || ""));
      if (!factionColor || !activeAvatar.isConnected) return;

      activeAvatar.style.setProperty("--ttc-switcheroo-banner-color", factionColor);
      activeAvatar.setAttribute("data-ttc-banner-color", "detected");
    } catch (error) {
      /* En cas de profil inaccessible ou de couleur absente, le gris reste affiché. */
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyFactionColor, { once: true });
  } else {
    applyFactionColor();
  }
})();
