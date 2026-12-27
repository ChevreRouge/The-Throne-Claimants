/* TTC — Reproduction de l'onglet RPG des profils de message dans Wombat.
   Les statistiques viennent du profil natif ; XP et inventaire sont lus
   dans la feuille publique propre au membre /u{id}rpgsheet. */
(function () {
  "use strict";

  const xpFields = [
    { key: "siege", label: "XP de Siège" },
    { key: "pied", label: "XP Le combat à pied" },
    { key: "monte", label: "XP Le combat monté" },
    { key: "aerien", label: "XP Le combat aérien" },
    { key: "infiltration", label: "XP L'infiltration" }
  ];
  const requests = new Map();

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function isUnwantedRpgText(value) {
    const text = normalize(value);
    if (!text) return false;

    const unwantedLabels = [
      "commentaires",
      "mes biens",
      "mes liens",
      "la course au cadeau"
    ];
    if (unwantedLabels.some(label => text === label || text.includes(label))) return true;

    /* Les cinq compteurs de la Course au Cadeau peuvent être rendus
       dans des lignes distinctes, sans reprendre le titre de la rubrique. */
    return /(?:^|\\s)(?:\\d+\\s*)?(?:rose|coupe de vin|oeuf de dragon|ecaille de dragon|une piece d or)(?:\\s|$)/.test(text);
  }

  function parseRatio(container) {
    if (!container) return null;
    for (const image of Array.from(container.querySelectorAll("img[alt]"))) {
      const match = image.alt.match(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/);
      if (match) return { current: match[1], total: match[2] };
    }
    const match = (container.textContent || "").match(/\(?\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\)?/);
    return match ? { current: match[1], total: match[2] } : null;
  }

  function extractXp(doc, field) {
    const expected = normalize(field.label);
    const candidates = Array.from(doc.querySelectorAll("fieldset, dl"))
      .filter(el => normalize(el.textContent).includes(expected))
      .sort((a, b) => a.textContent.length - b.textContent.length);
    for (const candidate of candidates) {
      const ratio = parseRatio(candidate);
      if (ratio) return ratio;
    }
    const labels = Array.from(doc.querySelectorAll("span.gen, label, dt"))
      .filter(el => normalize(el.textContent).includes(expected));
    for (const label of labels) {
      const ratio = parseRatio(label.closest("fieldset, dl"));
      if (ratio) return ratio;
    }
    const body = doc.body ? (doc.body.innerText || doc.body.textContent || "") : "";
    const pos = body.toLocaleLowerCase("fr").indexOf(field.label.toLocaleLowerCase("fr"));
    if (pos !== -1) {
      const after = body.slice(pos + field.label.length, pos + field.label.length + 140);
      const match = after.match(/\(?\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\)?/);
      if (match) return { current: match[1], total: match[2] };
    }
    return null;
  }

  function readSheet(memberId) {
    if (!memberId) return Promise.resolve(null);
    if (requests.has(memberId)) return requests.get(memberId);
    const request = fetch("/u" + memberId + "rpgsheet", { credentials: "same-origin" })
      .then(response => {
        if (!response.ok) throw new Error("Feuille RPG inaccessible (" + response.status + ")");
        return response.text();
      })
      .then(html => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const inventoryField = doc.querySelector("#rpg-inventaire");
        const xp = {};
        xpFields.forEach(field => { xp[field.key] = extractXp(doc, field); });
        return {
          inventory: inventoryField ? String(inventoryField.value || inventoryField.textContent || "").trim() : "",
          inventoryAvailable: Boolean(inventoryField),
          xp: xp
        };
      })
      .catch(error => {
        console.warn("[TTC Wombat RPG] Lecture de la feuille impossible :", error);
        return null;
      });
    requests.set(memberId, request);
    return request;
  }

  function statKey(row) {
    const label = normalize(row.cells[0] ? row.cells[0].textContent : "");
    if (label.includes("siege")) return "siege";
    if (label.includes("combat a pied")) return "pied";
    if (label.includes("combat monte")) return "monte";
    if (label.includes("combat aerien")) return "aerien";
    if (label.includes("infiltration")) return "infiltration";
    return "";
  }

  function createGaugeRow(field, value, statName) {
    const row = document.createElement("tr");
    row.className = "ttc-rpg-xp-row";
    const cell = document.createElement("td");
    cell.colSpan = 2;

    const gauge = document.createElement("div");
    gauge.className = "ttc-rpg-xp-gauge";
    const meta = document.createElement("div");
    meta.className = "ttc-rpg-xp-meta";

    const label = document.createElement("span");
    label.className = "ttc-rpg-xp-label";
    label.textContent = "Expérience";

    const amount = document.createElement("strong");
    const available = Boolean(value);
    amount.textContent = available ? value.current + " / " + value.total + " XP" : "XP indisponible";

    const current = available ? Number(String(value.current).replace(",", ".")) : 0;
    const total = available ? Number(String(value.total).replace(",", ".")) : 0;
    const percent = total > 0 ? Math.max(0, Math.min(100, current / total * 100)) : 0;

    const percentLabel = document.createElement("span");
    percentLabel.className = "ttc-rpg-xp-percent";
    percentLabel.textContent = Math.round(percent) + " %";
    meta.append(label, amount, percentLabel);

    const track = document.createElement("div");
    track.className = "ttc-rpg-xp-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Progression XP — " + statName);
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(Math.round(percent)));

    const fill = document.createElement("span");
    fill.className = "ttc-rpg-xp-fill";
    fill.style.width = percent + "%";
    track.appendChild(fill);
    gauge.append(meta, track);
    cell.appendChild(gauge);
    row.appendChild(cell);
    return row;
  }

  function flattenNestedStatsTable(table) {
    if (!table || table.dataset.ttcWombatRpgFlattened === "1") return table;

    /* Le profil Wombat entoure la véritable feuille Forumactif d'un tableau
       à deux cellules : « Les Niveaux » à gauche et toute la feuille à droite.
       On conserve l'en-tête Wombat, mais on remonte les lignes du tableau natif
       directement dans son tbody pour retrouver les deux colonnes pleine largeur. */
    const nested = table.querySelector("table#rpg-les-niveaux, table.ttc-topic-rpg-stats");
    if (!nested || nested === table) {
      table.dataset.ttcWombatRpgFlattened = "1";
      return table;
    }

    const sourceBody = nested.tBodies && nested.tBodies[0];
    const sourceRows = sourceBody
      ? Array.from(sourceBody.rows)
      : Array.from(nested.querySelectorAll("tr")).filter(row => !row.closest("thead"));

    if (!sourceRows.length) return table;

    let targetBody = table.tBodies && table.tBodies[0];
    if (!targetBody) targetBody = table.createTBody();
    targetBody.replaceChildren(...sourceRows.map(row => row.cloneNode(true)));
    table.dataset.ttcWombatRpgFlattened = "1";
    return table;
  }

  function removeUnwantedRpgFields(root) {
    const panel = root.querySelector("#wombat-profile-content-rpg");
    if (!panel) return;

    panel.querySelectorAll(".wombat-profile-field-list .profile_field, .wombat-profile-field-list .user_field").forEach(field => {
      const label = field.querySelector("label, .field_label, .field-label, .label, dt");
      const labelText = label ? label.textContent : "";
      if (
        field.classList.contains("field-la-course-au-cadeau") ||
        isUnwantedRpgText(labelText) ||
        isUnwantedRpgText(field.textContent)
      ) {
        field.remove();
      }
    });
  }

  function prepareTable(table) {
    if (table.dataset.ttcWombatRpgPrepared === "1") return;
    const head = table.querySelector("thead tr");
    if (head) {
      const cells = Array.from(head.children).filter(el => el.matches("th, td"));
      if (cells[0]) cells[0].textContent = "Stats";
      if (cells[1]) cells[1].textContent = "Niveaux/Vies";
    }
    table.classList.add("ttc-rpg-stats");
    table.setAttribute("aria-label", "Feuille de personnage — statistiques");

    Array.from(table.querySelectorAll("tbody tr")).forEach(row => {
      /* Examiner toute la ligne : certaines rubriques et les compteurs
         sont rendus dans la cellule de valeur, pas dans la cellule du titre. */
      if (isUnwantedRpgText(row.textContent)) {
        row.remove();
        return;
      }
      Array.from(row.cells).forEach((cell, index) => {
        cell.classList.add(index === 0 ? "ttc-rpg-stat-name" : "ttc-rpg-stat-value");
      });
    });

    if (!table.previousElementSibling || !table.previousElementSibling.classList.contains("ttc-rpg-title")) {
      const title = document.createElement("h3");
      title.className = "ttc-rpg-title";
      title.textContent = "Feuille de personnage";
      table.insertAdjacentElement("beforebegin", title);
    }
    table.dataset.ttcWombatRpgPrepared = "1";
  }

  function addInventoryFallback(inventory, data) {
    if (!inventory) return;
    if (data && data.inventoryAvailable) {
      inventory.textContent = data.inventory || "Inventaire vide.";
    } else if (!inventory.textContent.trim()) {
      inventory.textContent = "Inventaire indisponible.";
    }
  }

  function getMemberId(aside, root) {
    const direct = [
      aside && aside.dataset && aside.dataset.ttcProfileId,
      root && root.dataset && root.dataset.ttcProfileId
    ].find(value => /^\d+$/.test(String(value || "")));
    if (direct) return String(direct);

    const candidates = [];
    [root, aside].filter(Boolean).forEach(scope => {
      scope.querySelectorAll("a[href], form[action]").forEach(element => {
        candidates.push(element.getAttribute("href") || element.getAttribute("action") || "");
      });
    });

    for (const candidate of candidates) {
      try {
        const url = new URL(candidate, window.location.href);
        const pathMatch = url.pathname.match(/\/u(\d+)(?:\/|$)/i);
        if (pathMatch) return pathMatch[1];

        for (const key of ["u", "userid", "user_id", "member_id"]) {
          const value = url.searchParams.get(key);
          if (value && /^\d+$/.test(value)) return value;
        }
      } catch (error) {
        /* Un lien atypique n'empêche pas d'examiner les suivants. */
      }
    }
    return "";
  }

  window.initWombatRpgTable = function (aside) {
    const root = aside && aside.querySelector("#wombat");
    if (!root) return;
    const table = root.querySelector(".wombat-rpg-stats");
    if (!table || table.dataset.ttcWombatRpgStarted === "1") return;
    table.dataset.ttcWombatRpgStarted = "1";
    removeUnwantedRpgFields(root);
    flattenNestedStatsTable(table);
    prepareTable(table);

    const inventory = root.querySelector(".wombat-rpg-inventory-content");
    const memberId = getMemberId(aside, root);
    if (!memberId) {
      console.warn("[TTC Wombat RPG] Identifiant du membre introuvable dans le contenu du profil.");
    }

    readSheet(memberId).then(data => {
      if (!table.isConnected) return;
      const bodyRows = Array.from(table.querySelectorAll("tbody tr"));
      bodyRows.forEach(row => {
        const key = statKey(row);
        const field = xpFields.find(item => item.key === key);
        if (!field || row.nextElementSibling?.classList.contains("ttc-rpg-xp-row")) return;
        row.insertAdjacentElement("afterend", createGaugeRow(field, data ? data.xp[key] : null, row.cells[0].textContent.trim()));
      });
      addInventoryFallback(inventory, data);
      table.dataset.ttcWombatRpgEnhanced = "1";
    });
  };
})();
