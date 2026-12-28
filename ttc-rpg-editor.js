/* TTC RPG editor — champs XP natifs intégrés à la ligne d'expérience correspondante. */
(function () {
  "use strict";

  if (window.location.pathname.replace(/\/$/, "") !== "/rpg_sheet_edit") return;

  function norm(value) {
    return String(value || "")
      .replace(/\u00a0/g, " ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  const xpFields = [
    { key: "siege", label: "XP de Siège" },
    { key: "pied", label: "XP Le combat à pied" },
    { key: "monte", label: "XP Le combat monté" },
    { key: "aerien", label: "XP Le combat aérien" },
    { key: "infiltration", label: "XP L'infiltration" }
  ];

  function statKey(row) {
    const label = norm(row.cells[0] ? row.cells[0].textContent : "");
    if (label.includes("siege")) return "siege";
    if (label.includes("combat a pied")) return "pied";
    if (label.includes("combat monte")) return "monte";
    if (label.includes("combat aerien")) return "aerien";
    if (label.includes("infiltration")) return "infiltration";
    return "";
  }

  function createGaugeRow(statRow, controls) {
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
    const inputs = controls ? controls.inputs : [];
    const currentInput = inputs[0] || null;
    const totalInput = inputs[1] || null;

    if (controls && controls.wrapper && currentInput && totalInput) {
      amount.appendChild(controls.wrapper);
      currentInput.setAttribute("aria-label", "Expérience acquise — " + statRow.cells[0].textContent.trim());
      totalInput.setAttribute("aria-label", "Expérience nécessaire — " + statRow.cells[0].textContent.trim());
    } else {
      amount.textContent = "XP indisponible";
    }

    const percentLabel = document.createElement("span");
    percentLabel.className = "ttc-rpg-xp-percent";

    meta.append(label, amount, percentLabel);

    const track = document.createElement("div");
    track.className = "ttc-rpg-xp-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Progression XP — " + statRow.cells[0].textContent.trim());
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");

    const fill = document.createElement("span");
    fill.className = "ttc-rpg-xp-fill";
    track.appendChild(fill);

    function numericValue(input) {
      if (!input) return 0;
      const parsed = Number(String(input.value || "0").replace(",", "."));
      return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    }

    function updateProgress() {
      const current = numericValue(currentInput);
      const total = numericValue(totalInput);
      const percent = total > 0 ? Math.max(0, Math.min(100, current / total * 100)) : 0;
      const rounded = Math.round(percent);

      percentLabel.textContent = rounded + " %";
      fill.style.width = percent + "%";
      track.setAttribute("aria-valuenow", String(rounded));
    }

    if (currentInput && totalInput) {
      updateProgress();
      currentInput.addEventListener("input", updateProgress);
      totalInput.addEventListener("input", updateProgress);
    } else {
      percentLabel.textContent = "0 %";
      track.setAttribute("aria-valuenow", "0");
    }

    gauge.append(meta, track);
    cell.appendChild(gauge);
    row.appendChild(cell);
    return row;
  }

  function meaningful(node) {
    return Array.from(node.childNodes).some(function (child) {
      if (child.nodeType === Node.TEXT_NODE) return !!child.textContent.trim();
      if (child.nodeType !== Node.ELEMENT_NODE) return false;
      if (child.matches(".corners-top,.corners-bottom,.clear,br")) return false;
      if (child.matches("input,select,textarea,button,a,img,iframe,canvas,svg")) return true;
      return meaningful(child);
    });
  }

  function attrs(source, target) {
    Array.from(source.attributes).forEach(function (attribute) {
      if (
        attribute.name === "id" ||
        attribute.name === "title" ||
        attribute.name.startsWith("aria-") ||
        attribute.name.startsWith("data-")
      ) {
        target.setAttribute(attribute.name, attribute.value);
      }
    });
  }

  function table() {
    const element = document.createElement("table");
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    const statsHeader = document.createElement("th");
    const levelsHeader = document.createElement("th");
    const body = document.createElement("tbody");

    element.className = "ttc-rpg-stats ttc-rpg-editor-stats";
    element.setAttribute("aria-label", "Feuille de personnage — statistiques");

    statsHeader.scope = levelsHeader.scope = "col";
    statsHeader.className = levelsHeader.className = "ttc-rpg-head-cell";
    statsHeader.textContent = "Stats";
    levelsHeader.textContent = "Niveaux/Vies";

    headerRow.append(statsHeader, levelsHeader);
    head.appendChild(headerRow);
    element.append(head, body);

    return { table: element, body: body };
  }

  function inventory() {
    const block = document.createElement("section");
    const heading = document.createElement("h3");
    const content = document.createElement("div");

    block.className = "ttc-rpg-inventory";
    block.setAttribute("aria-label", "Inventaire du personnage");
    heading.className = "ttc-rpg-inventory-title";
    heading.textContent = "Inventaire";
    content.className = "ttc-rpg-inventory-content";

    block.append(heading, content);
    return { block: block, content: content };
  }

  function pair(pairData, body, inv, xpControls) {
    const label = norm(pairData.label.textContent);

    /* Dans l'éditeur natif, « Les Niveaux » peut contenir le tableau RPG
       complet dans son DD. Le laisser comme une valeur unique crée une
       colonne gauche vide et enferme les cinq statistiques à droite.
       On remonte donc ses lignes dans le tableau principal, sans cloner
       les cellules ni leurs éventuels contrôles. */
    if (label === "les niveaux") {
      const nested = pairData.value.querySelector("table#rpg-les-niveaux, table");
      if (nested) {
        const sourceRows = Array.from(nested.rows);
        let inserted = 0;

        sourceRows.forEach(function (sourceRow, index) {
          /* La première ligne du tableau imbriqué n'est qu'un en-tête
             « Les Niveaux | Niveaux/Vies » : elle ne doit pas être affichée
             dans l'éditeur. On conserve directement les cinq statistiques. */
          if (index === 0) return;

          const cells = Array.from(sourceRow.children).filter(function (cell) {
            return cell.matches("th, td");
          });
          if (cells.length < 2) return;

          const row = document.createElement("tr");
          const heading = document.createElement("th");
          const value = document.createElement("td");

          attrs(cells[0], heading);
          attrs(cells[1], value);

          heading.scope = "row";
          heading.className = "ttc-rpg-stat-name";
          value.className = "ttc-rpg-stat-value";

          while (cells[0].firstChild) heading.appendChild(cells[0].firstChild);
          while (cells[1].firstChild) value.appendChild(cells[1].firstChild);

          row.append(heading, value);
          body.appendChild(row);
          inserted += 1;
        });

        if (inserted) {
          nested.remove();
          return true;
        }
      }
    }

    if (label === "inventaire" || label.startsWith("inventaire ")) {
      if (!inv.block) {
        const created = inventory();
        inv.block = created.block;
        inv.content = created.content;
      }
      while (pairData.value.firstChild) {
        inv.content.appendChild(pairData.value.firstChild);
      }
      return;
    }

    const xpField = xpFields.find(function (field) {
      return label === norm(field.label);
    });

    if (xpField) {
      const inputs = Array.from(pairData.value.querySelectorAll("input"))
        .filter(function (input) { return input.type !== "hidden"; });

      if (inputs.length >= 2) {
        const wrapper = document.createElement("span");
        wrapper.className = "ttc-rpg-xp-values";
        const originalText = pairData.value.textContent || "";
        const hasSlash = /\//.test(originalText);
        if (!hasSlash) inputs[1].before(document.createTextNode(" / "));

        inputs.forEach(function (input, index) {
          input.classList.add("ttc-rpg-xp-input");
          if (index === 0 && !input.hasAttribute("aria-label")) {
            input.setAttribute("aria-label", "Expérience acquise");
          }
          if (index === 1 && !input.hasAttribute("aria-label")) {
            input.setAttribute("aria-label", "Expérience nécessaire");
          }
        });

        Array.from(pairData.value.childNodes).forEach(function (node) {
          if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR") return;
          wrapper.appendChild(node);
        });
        if (!/\bXP\b/i.test(originalText)) {
          wrapper.appendChild(document.createTextNode(" XP"));
        }

        xpControls[xpField.key] = { wrapper: wrapper, inputs: inputs };
        return;
      }
    }

    const row = document.createElement("tr");
    const heading = document.createElement("th");
    const value = document.createElement("td");

    attrs(pairData.label, heading);
    attrs(pairData.value, value);

    heading.scope = "row";
    heading.className = "ttc-rpg-stat-name";
    value.className = "ttc-rpg-stat-value";

    while (pairData.label.firstChild) heading.appendChild(pairData.label.firstChild);
    while (pairData.value.firstChild) value.appendChild(pairData.value.firstChild);

    row.append(heading, value);
    body.appendChild(row);
  }

  function move(dl, body, inv, xpControls) {
    const pairs = [];
    let label = null;

    Array.from(dl.children).forEach(function (child) {
      if (child.tagName === "DT") {
        label = child;
      } else if (child.tagName === "DD" && label) {
        pairs.push({ label: label, value: child });
        label = null;
      }
    });

    if (!pairs.length) return false;

    const before = body.lastElementChild;
    let flattenedLevels = false;
    pairs.forEach(function (pairData) {
      if (pair(pairData, body, inv, xpControls) === true) flattenedLevels = true;
    });

    const last = body.lastElementChild;
    const cell = last && last !== before && last.querySelector("td");
    if (cell && !flattenedLevels) {
      Array.from(dl.childNodes).forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
        if (node.nodeType === Node.ELEMENT_NODE && (node.tagName === "DT" || node.tagName === "DD")) return;
        cell.appendChild(node);
      });
    }

    dl.remove();
    return true;
  }

  function cleanup(fieldset) {
    if (fieldset.matches(".submit-buttons") || fieldset.querySelector("input,select,textarea,button,a,img,iframe,canvas,svg")) return;

    const rest = Array.from(fieldset.childNodes).some(function (node) {
      if (node.nodeType === Node.TEXT_NODE) return !!node.textContent.trim();
      if (node.nodeType !== Node.ELEMENT_NODE) return false;
      if (node.matches("legend,.corners-top,.corners-bottom,.clear,br")) return false;
      return meaningful(node) || !!node.textContent.trim();
    });

    if (!rest) fieldset.remove();
  }

  function removeStandalonePnj(main, form) {
    let node = form.previousSibling;
    while (node) {
      const previous = node.previousSibling;
      const isStandalonePnj = node.nodeType === Node.TEXT_NODE
        ? norm(node.textContent) === "pnj"
        : node.nodeType === Node.ELEMENT_NODE
          && !node.matches(".page-title,#tabs")
          && norm(node.textContent) === "pnj";
      if (isStandalonePnj) node.remove();
      node = previous;
    }
  }

  function removeEditorPreamble(form, right) {
    let node = form.firstChild;
    while (node && node !== right) {
      const next = node.nextSibling;

      if (node.nodeType === Node.ELEMENT_NODE && node.matches('input[type="hidden"]')) {
        node = next;
        continue;
      }

      if (node.nodeType === Node.ELEMENT_NODE) {
        Array.from(node.querySelectorAll('input[type="hidden"]')).forEach(function (input) {
          form.insertBefore(input, right);
        });
      }

      node.remove();
      node = next;
    }
  }

  function init() {
    const main = document.querySelector("#cp-main");
    const form = main && main.querySelector(":scope > form");
    if (!form) return;

    const right = form.querySelector(":scope > .panel.panel-right");
    if (!right) return;

    removeStandalonePnj(main, form);
    removeEditorPreamble(form, right);

    /* Le titre de page est déplacé dans le formulaire RPG : il devient
       le bandeau d'en-tête du bloc bleu, au lieu de rester isolé au-dessus. */
    const pageTitle = document.querySelector("#main-content h1.page-title");
    if (pageTitle) {
      pageTitle.classList.add("ttc-rpg-editor-title");
      form.insertBefore(pageTitle, right);
    }

    const inner = right.querySelector(":scope > .inner") || right;
    form.classList.add("ttc-rpg-editor-form");
    right.classList.add("ttc-rpg-editor-panel");

    const left = form.querySelector(":scope > .panel.panel-left");
    if (left && !meaningful(left)) left.classList.add("ttc-rpg-editor-empty");

    if (inner.dataset.ttcRpgEditorBuilt === "1") return;

    const dls = Array.from(inner.querySelectorAll("dl")).filter(function (dl) {
      return !dl.parentElement.closest("dl");
    });
    if (!dls.length) return;

    const state = table();
    const inv = { block: null, content: null };
    const xpControls = {};
    const first = dls[0];
    const fieldset = first.closest("fieldset");
    const anchor = fieldset && inner.contains(fieldset) ? fieldset : first;

    inner.querySelectorAll(":scope > .ttc-rpg-title").forEach(function (title) {
      title.remove();
    });
    inner.insertBefore(state.table, anchor);

    dls.forEach(function (dl) {
      move(dl, state.body, inv, xpControls);
    });

    if (!state.body.children.length) {
      state.table.remove();
    } else {
      if (inv.block) state.table.insertAdjacentElement("afterend", inv.block);

      Array.from(state.body.rows).forEach(function (row) {
        const key = statKey(row);
        const field = xpFields.find(function (item) { return item.key === key; });
        if (!field) return;
        row.insertAdjacentElement("afterend", createGaugeRow(row, xpControls[key] || null));
      });
    }

    Array.from(inner.querySelectorAll("fieldset")).reverse().forEach(cleanup);
    inner.querySelectorAll(":scope > .clear").forEach(function (clear) {
      if (!meaningful(clear)) clear.remove();
    });

    inner.dataset.ttcRpgEditorBuilt = "1";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
