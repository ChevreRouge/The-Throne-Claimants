/* THE THRONE CLAIMANTS — Effectifs des cinq groupes du QEEL
   Une seule requête vers /groups récupère les cinq compteurs natifs Forumactif. */
(function () {
  "use strict";

  /* Identifiants relevés directement dans les liens des cinq factions du template QEEL. */
  var groupCounters = [
    { groupId: 2, counterId: "count-bleus" },
    { groupId: 10, counterId: "count-roses" },
    { groupId: 7, counterId: "count-rouges" },
    { groupId: 3, counterId: "count-verts" },
    { groupId: 8, counterId: "count-violets" }
  ];

  function updateGroupCounters() {
    var factionGrid = document.querySelector(".ttc-qeel-faction-grid");
    if (!factionGrid || factionGrid.dataset.groupCountersLoading === "1" ||
        factionGrid.dataset.groupCountersReady === "1") return;

    factionGrid.dataset.groupCountersLoading = "1";

    fetch(new URL("/groups", window.location.origin).href, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    })
      .then(function (response) {
        if (!response.ok) throw new Error("Page /groups inaccessible (" + response.status + ")");
        return response.text();
      })
      .then(function (html) {
        var groupDocument = new DOMParser().parseFromString(html, "text/html");
        var groupList = groupDocument.querySelector(".group_list");
        if (!groupList) throw new Error("Liste des groupes Forumactif introuvable sur /groups");

        var updated = 0;

        groupCounters.forEach(function (group) {
          var source = groupList.querySelector("#nb-users-g" + group.groupId) ||
            groupDocument.querySelector("#nb-users-g" + group.groupId);
          var target = document.getElementById(group.counterId);
          if (!source || !target) return;

          var match = (source.textContent || "").replace(/\u00a0/g, " ").match(/\d[\d\s.,]*/);
          if (!match) return;

          var count = match[0].replace(/\D/g, "");
          if (!count) return;

          var numericCount = parseInt(count, 10);
          target.textContent = numericCount < 10 ? "0" + numericCount : String(numericCount);
          updated++;
        });

        if (updated === groupCounters.length) {
          factionGrid.dataset.groupCountersReady = "1";
        } else {
          console.warn("[TTC QEEL] Effectifs récupérés partiellement :", updated + "/" + groupCounters.length);
        }
      })
      .catch(function (error) {
        console.warn("[TTC QEEL] Impossible de récupérer les effectifs des groupes :", error);
      })
      .then(function () {
        delete factionGrid.dataset.groupCountersLoading;
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", updateGroupCounters, { once: true });
  } else {
    updateGroupCounters();
  }
})();
