/* TTC — Tableau RPG des profils de message.
   Les valeurs de statistiques restent natives ; XP et inventaire sont lus
   dans la feuille publique /u…rpgsheet du membre concerné. */
(function () {
  "use strict";

  const paneSelector = ".ttc-topic-page .post_profile .post_tab_content";
  const memberRequests = new Map();

  const xpFields = [
    { key: "siege", label: "XP de Siège" },
    { key: "pied", label: "XP Le combat à pied" },
    { key: "monte", label: "XP Le combat monté" },
    { key: "aerien", label: "XP Le combat aérien" },
    { key: "infiltration", label: "XP L'infiltration" }
  ];

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function removeAdjacentBreaks(node) {
    const previous = node.previousSibling;
    if (previous && previous.nodeType === Node.ELEMENT_NODE && previous.tagName === "BR") {
      previous.remove();
    }

    const next = node.nextSibling;
    if (next && next.nodeType === Node.ELEMENT_NODE && next.tagName === "BR") {
      next.remove();
    }
  }

  function removeNativeSheetLink(pane) {
    pane.querySelectorAll('a[href*="rpgsheet"]').forEach(function (link) {
      if (!/\/u\d+rpgsheet(?:[/?#]|$)/i.test(link.getAttribute("href") || "")) return;
      removeAdjacentBreaks(link);
      link.remove();
    });
  }

  function removeCourseField(pane) {
    pane.querySelectorAll(".user_field").forEach(function (field) {
      const label = field.querySelector(".field_label, .field-label, .label");
      const labelText = normalize(label ? label.textContent : "");
      if (
        field.classList.contains("field-la-course-au-cadeau") ||
        labelText.startsWith("la course au cadeau")
      ) {
        field.remove();
      }
    });
  }

  function removeNativeRpgFields(pane) {
    /* Dans le rendu réel de POSTER_RPG, l'inventaire natif est injecté
       directement dans l'onglet : libellé .gen, texte « : », textarea,
       puis <br>. Il ne possède pas de wrapper .user_field. */
    const inventoryLabel = Array.from(pane.querySelectorAll("span.gen")).find(function (label) {
      return normalize(label.textContent.replace(/\s*:\s*$/, "")) === "inventaire";
    });
    const inventoryInput = pane.querySelector("#rpg-inventaire");

    if (inventoryLabel && inventoryInput) {
      let cursor = inventoryLabel;
      let inputIsAfterLabel = false;

      while (cursor && cursor.parentNode === pane) {
        if (cursor === inventoryInput) {
          inputIsAfterLabel = true;
          break;
        }
        cursor = cursor.nextSibling;
      }

      if (inputIsAfterLabel) {
        removeAdjacentBreaks(inventoryLabel);
        cursor = inventoryLabel;
        while (cursor) {
          const next = cursor.nextSibling;
          const reachedInput = cursor === inventoryInput;
          cursor.remove();
          if (reachedInput) {
            if (next && next.nodeType === Node.ELEMENT_NODE && next.tagName === "BR") {
              next.remove();
            }
            break;
          }
          cursor = next;
        }
      }
    }

    /* Les anciennes jauges Forumactif sont également des nœuds natifs
       frères directs : span.gen, images de barre, compteur rpg-xp-… .
       On retire chaque séquence complète sans toucher aux nouvelles
       jauges créées dans le tableau ni au bloc inventaire personnalisé. */
    const xpLabels = new Set(xpFields.map(function (field) {
      return normalize(field.label);
    }));

    Array.from(pane.querySelectorAll("span.gen")).forEach(function (label) {
      if (!xpLabels.has(normalize(label.textContent.replace(/\s*:\s*$/, "")))) return;

      let counter = label.nextSibling;
      while (counter && counter.parentNode === pane) {
        if (
          counter.nodeType === Node.ELEMENT_NODE &&
          counter.matches('span[id^="rpg-xp-"]')
        ) break;
        counter = counter.nextSibling;
      }
      if (!counter || counter.parentNode !== pane) return;

      removeAdjacentBreaks(label);
      let cursor = label;
      while (cursor) {
        const next = cursor.nextSibling;
        const reachedCounter = cursor === counter;
        cursor.remove();
        if (reachedCounter) {
          if (next && next.nodeType === Node.ELEMENT_NODE && next.tagName === "BR") {
            next.remove();
          }
          break;
        }
        cursor = next;
      }
    });
  }

  function promoteHeaderCell(cell, label) {
    const header = document.createElement("th");
    Array.from(cell.attributes).forEach(function (attribute) {
      header.setAttribute(attribute.name, attribute.value);
    });
    header.scope = "col";
    header.classList.add("ttc-rpg-head-cell");
    header.textContent = label;
    cell.replaceWith(header);
  }

  function transformTable(table) {
    if (table.dataset.ttcRpgStyled === "true") return;

    const firstRow = table.querySelector("tr");
    if (!firstRow) return;

    const firstCells = Array.from(firstRow.children).filter(function (cell) {
      return cell.matches("td, th");
    });
    if (firstCells.length < 2) return;

    table.querySelectorAll('img[src*="empty.gif"]').forEach(function (image) {
      image.remove();
    });

    promoteHeaderCell(firstCells[0], "Stats");
    const secondHeader = firstCells[1];
    secondHeader.querySelectorAll("img").forEach(function (image) {
      image.remove();
    });
    secondHeader.scope = "col";
    secondHeader.classList.add("ttc-rpg-head-cell");

    table.classList.add("ttc-rpg-stats");
    table.setAttribute("aria-label", "Feuille de personnage — statistiques");
    table.dataset.ttcRpgStyled = "true";

    Array.from(table.rows).forEach(function (row, rowIndex) {
      row.classList.toggle("ttc-rpg-header-row", rowIndex === 0);
      Array.from(row.cells).forEach(function (cell, cellIndex) {
        cell.classList.add(cellIndex === 0 ? "ttc-rpg-stat-name" : "ttc-rpg-stat-value");
      });
    });
  }

  function getMemberPath(profile) {
    const link = Array.from(profile.querySelectorAll("a[href]")).find(function (anchor) {
      try {
        const url = new URL(anchor.getAttribute("href"), window.location.href);
        return url.origin === window.location.origin && /^\/u\d+\/?$/i.test(url.pathname);
      } catch (error) {
        return false;
      }
    });

    if (!link) return "";
    return new URL(link.getAttribute("href"), window.location.href).pathname.replace(/\/$/, "");
  }

  function parseRatio(container) {
    if (!container) return null;

    const images = Array.from(container.querySelectorAll('img[alt]'));
    for (const image of images) {
      const match = image.alt.match(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/);
      if (match) return { current: match[1], total: match[2] };
    }

    const text = container.textContent || "";
    const match = text.match(/\(?\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\)?/);
    return match ? { current: match[1], total: match[2] } : null;
  }

  function extractXp(doc, field) {
    const expected = normalize(field.label);
    const candidates = Array.from(doc.querySelectorAll("fieldset, dl"))
      .filter(function (element) {
        return normalize(element.textContent).includes(expected);
      })
      .sort(function (a, b) {
        return a.textContent.length - b.textContent.length;
      });

    for (const candidate of candidates) {
      const ratio = parseRatio(candidate);
      if (ratio) return ratio;
    }

    /* Repli sur le bloc de formulaire qui contient le libellé exact. */
    const labels = Array.from(doc.querySelectorAll("span.gen, label, dt"))
      .filter(function (element) {
        return normalize(element.textContent).includes(expected);
      });

    for (const label of labels) {
      const container = label.closest("fieldset, dl");
      const ratio = parseRatio(container);
      if (ratio) return ratio;
    }

    /* Dernier repli : la feuille publique affiche aussi les valeurs sous la forme (actuel/total). */
    const bodyText = doc.body ? (doc.body.innerText || doc.body.textContent || "") : "";
    const labelPosition = bodyText.toLocaleLowerCase("fr").indexOf(field.label.toLocaleLowerCase("fr"));
    if (labelPosition !== -1) {
      const afterLabel = bodyText.slice(labelPosition + field.label.length, labelPosition + field.label.length + 140);
      const bodyMatch = afterLabel.match(/\(?\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\)?/);
      if (bodyMatch) return { current: bodyMatch[1], total: bodyMatch[2] };
    }

    return null;
  }

  function readMemberSheet(memberPath) {
    if (!memberPath) return Promise.resolve(null);
    if (memberRequests.has(memberPath)) return memberRequests.get(memberPath);

    const request = fetch(memberPath + "rpgsheet", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("Feuille RPG inaccessible (" + response.status + ")");
        return response.text();
      })
      .then(function (html) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const inventoryField = doc.querySelector("#rpg-inventaire");
        const inventory = inventoryField
          ? String(inventoryField.value || inventoryField.textContent || "").trim()
          : "";

        const xp = {};
        xpFields.forEach(function (field) {
          xp[field.key] = extractXp(doc, field);
        });

        return { inventory: inventory, inventoryAvailable: Boolean(inventoryField), xp: xp };
      })
      .catch(function (error) {
        console.warn("[TTC RPG] Impossible de lire la feuille de personnage :", memberPath, error);
        return null;
      });

    memberRequests.set(memberPath, request);
    return request;
  }

  function createGaugeRow(statRow, field, value) {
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
    const currentText = available ? value.current : "—";
    const totalText = available ? value.total : "—";
    amount.textContent = available ? currentText + " / " + totalText + " XP" : "XP indisponible";

    const current = available ? Number(String(value.current).replace(",", ".")) : 0;
    const total = available ? Number(String(value.total).replace(",", ".")) : 0;
    const percent = total > 0 ? Math.max(0, Math.min(100, (current / total) * 100)) : 0;

    const percentLabel = document.createElement("span");
    percentLabel.className = "ttc-rpg-xp-percent";
    percentLabel.textContent = Math.round(percent) + " %";

    meta.append(label, amount, percentLabel);

    const track = document.createElement("div");
    track.className = "ttc-rpg-xp-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Progression XP — " + statRow.cells[0].textContent.trim());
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

  function statKey(row) {
    const label = normalize(row.cells[0] ? row.cells[0].textContent : "");
    if (label.includes("siege")) return "siege";
    if (label.includes("combat a pied")) return "pied";
    if (label.includes("combat monte")) return "monte";
    if (label.includes("combat aerien")) return "aerien";
    if (label.includes("infiltration")) return "infiltration";
    return "";
  }

  function addInventory(pane, text, available) {
    if (pane.querySelector(".ttc-rpg-inventory")) return;

    const block = document.createElement("section");
    block.className = "ttc-rpg-inventory";
    block.setAttribute("aria-label", "Inventaire du personnage");

    const title = document.createElement("h3");
    title.className = "ttc-rpg-inventory-title";
    title.textContent = "Inventaire";

    const content = document.createElement("div");
    content.className = "ttc-rpg-inventory-content";
    content.textContent = available ? (text || "Inventaire vide.") : "Inventaire indisponible.";

    block.append(title, content);
    const table = pane.querySelector("table#rpg-les-niveaux");
    if (table) table.insertAdjacentElement("afterend", block);
  }

  function enhanceRpgPane(pane, profile) {
    const table = pane.querySelector("table#rpg-les-niveaux");
    if (!table || table.dataset.ttcRpgEnhanced === "true") return;

    const memberPath = getMemberPath(profile);
    readMemberSheet(memberPath).then(function (data) {
      if (!pane.isConnected || table.dataset.ttcRpgEnhanced === "true") return;

      const rows = Array.from(table.rows).slice(1);
      rows.forEach(function (row) {
        const key = statKey(row);
        const field = xpFields.find(function (item) { return item.key === key; });
        if (!field) return;

        const gaugeRow = createGaugeRow(row, field, data ? data.xp[key] : null);
        row.insertAdjacentElement("afterend", gaugeRow);
      });

      addInventory(pane, data ? data.inventory : "", Boolean(data && data.inventoryAvailable));
      table.dataset.ttcRpgEnhanced = "true";
    });
  }

  function transformPane(pane) {
    const table = pane.querySelector("table#rpg-les-niveaux");
    if (!table) return;

    pane.classList.add("ttc-rpg-pane");
    removeNativeSheetLink(pane);
    removeNativeRpgFields(pane);
    removeCourseField(pane);

    const nativeTitle = Array.from(pane.querySelectorAll("span.gen")).find(function (span) {
      return normalize(span.textContent.replace(/\s*:\s*$/, "")) === "les niveaux";
    });

    if (nativeTitle) {
      nativeTitle.textContent = "Feuille de personnage";
      nativeTitle.classList.add("ttc-rpg-title");

      const followingText = nativeTitle.nextSibling;
      if (followingText && followingText.nodeType === Node.TEXT_NODE) {
        followingText.nodeValue = followingText.nodeValue.replace(/^\s*:\s*/, " ");
      }
    }

    transformTable(table);
    enhanceRpgPane(pane, pane.closest(".post_profile"));

    if (!pane.dataset.ttcCourseObserver) {
      const observer = new MutationObserver(function () {
        removeNativeRpgFields(pane);
        removeCourseField(pane);
      });
      observer.observe(pane, { childList: true, subtree: true });
      pane.dataset.ttcCourseObserver = "true";
    }
  }

  function initialise() {
    document.querySelectorAll(paneSelector).forEach(transformPane);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
