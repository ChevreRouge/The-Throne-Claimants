/* THE THRONE CLAIMANTS — Effectifs des cinq groupes du QEEL
   Les nombres proviennent de la variable native {switch_count_users_group.GROUP_COUNT},
   rendue dans le résumé de chaque page de groupe du forum de test. */
(function () {
  "use strict";

  var testForumGroups = [
    { path: "/g3-scalcairn", counterId: "count-bleus" },
    { path: "/g4-driwyth", counterId: "count-roses" },
    { path: "/g7-le-peuple-libre", counterId: "count-rouges" },
    { path: "/g6-les-guildes", counterId: "count-verts" },
    { path: "/g5-lysara", counterId: "count-violets" }
  ];

  function extractGroupCount(html) {
    var page = new DOMParser().parseFromString(html, "text/html");
    var summaries = page.querySelectorAll(".ttc-group-summary-item");

    for (var i = 0; i < summaries.length; i++) {
      var label = summaries[i].querySelector("span");
      var value = summaries[i].querySelector("strong");
      var labelText = (label && label.textContent || "")
        .replace(/\u00a0/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLocaleLowerCase("fr");

      if (!/nombre de membres dans le groupe/.test(labelText) || !value) continue;

      var match = (value.textContent || "").replace(/\u00a0/g, " ").match(/[\d\s.,]+/);
      if (!match) return null;

      var digits = match[0].replace(/\D/g, "");
      return digits === "" ? null : parseInt(digits, 10);
    }

    return null;
  }

  function updateOneGroup(group) {
    var target = document.getElementById(group.counterId);
    if (!target) return Promise.resolve();

    var url = new URL(group.path, window.location.origin);

    return fetch(url.href, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Page " + group.path + " inaccessible (" + response.status + ")");
        return response.text();
      })
      .then(function (html) {
        var count = extractGroupCount(html);
        if (count === null) throw new Error("Effectif natif introuvable sur " + group.path);
        target.textContent = count < 10 ? "0" + count : String(count);
      })
      .catch(function (error) {
        console.warn("[TTC QEEL] " + group.counterId + " :", error);
      });
  }

  function updateGroupCounters() {
    var factionGrid = document.querySelector(".ttc-qeel-faction-grid");
    if (!factionGrid || factionGrid.dataset.groupCountersStarted === "1") return;

    factionGrid.dataset.groupCountersStarted = "1";
    Promise.all(testForumGroups.map(updateOneGroup));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateGroupCounters, { once: true });
  } else {
    updateGroupCounters();
  }
})();
