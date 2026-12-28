/* TTC — Éditeur RPG : reprend la structure de lecture des profils de sujet
   et de la fenêtre Profil, sans recréer ni remplacer les contrôles Forumactif. */
(function () {
  "use strict";

  if (document.documentElement.dataset.colorScheme !== "dark") return;
  if (window.location.pathname.replace(/\/$/, "") !== "/rpg_sheet_edit") return;

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("fr")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function copySafeAttributes(source, target) {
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

  function makeCell(tagName, source) {
    const cell = document.createElement(tagName);
    if (source) copySafeAttributes(source, cell);
    return cell;
  }

  function hasMeaningfulContent(node) {
    return Array.from(node.childNodes).some(function (child) {
      if (child.nodeType === Node.TEXT_NODE) return Boolean(child.textContent.trim());
      if (child.nodeType !== Node.ELEMENT_NODE) return false;
      if (child.matches(".corners-top, .corners-bottom, .clear, br")) return false;
      if (child.matches("input, select, textarea, button, a, img, iframe, canvas, svg")) return true;
      return hasMeaningfulContent(child);
    });
  }

  function makeInventoryBlock() {
    const block = document.createElement("section");
    block.className = "ttc-rpg-inventory";
    block.setAttribute("aria-label", "Inventaire du personnage");

    const title = document.createElement("h3");
    title.className = "ttc-rpg-inventory-title";
    title.textContent = "Inventaire";

    const content = document.createElement("div");
    content.className = "ttc-rpg-inventory-content";

    block.append(title, content);
    return { block: block, content: content };
  }

  function moveField(dl, tbody, inventoryState) {
    const children = Array.from(dl.children);
    const pairs = [];
    let currentLabel = null;

    children.forEach(function (child) {
      if (child.tagName === "DT") {
        currentLabel = child;
      } else if (child.tagName === "DD" && currentLabel) {
        pairs.push({ label: currentLabel, value: child });
        currentLabel = null;
      }
    });

    if (!pairs.length) return false;

    pairs.forEach(function (pair) {
      const labelText = normalize(pair.label.textContent);
      const isInventory = labelText === "inventaire" || labelText.startsWith("inventaire ");

      if (isInventory) {
        if (!inventoryState.block) {
          const inventory = makeInventoryBlock();
          inventoryState.block = inventory.block;
          inventoryState.content = inventory.content;
        }
        while (pair.value.firstChild) {
          inventoryState.content.appendChild(pair.value.firstChild);
        }
        return;
      }

      const row = document.createElement("tr");
      const heading = makeCell("th", pair.label);
      const value = makeCell("td", pair.value);
      heading.scope = "row";
      heading.classList.add("ttc-rpg-stat-name");
      value.classList.add("ttc-rpg-stat-value");

      while (pair.label.firstChild) heading.appendChild(pair.label.firstChild);
      while (pair.value.firstChild) value.appendChild(pair.value.firstChild);

      row.append(heading, value);
      tbody.appendChild(row);
    });

    /* Les éventuels nœuds non dt/dd (aide, séparateurs) sont conservés dans
       la cellule de valeur de la dernière paire, sans dupliquer les contrôles. */
    const lastRow = tbody.lastElementChild;
    const lastValue = lastRow && lastRow.querySelector("td");
    if (lastValue) {
      Array.from(dl.childNodes).forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
        if (node.nodeType === Node.ELEMENT_NODE && (node.tagName === "DT" || node.tagName === "DD")) return;
        lastValue.appendChild(node);
      });
    }

    dl.remove();
    return true;
  }

  function makeTable() {
    const table = document.createElement("table");
    table.className = "ttc-rpg-stats ttc-rpg-editor-stats";
    table.setAttribute("aria-label", "Feuille de personnage — statistiques");

    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    const stats = document.createElement("th");
    const values = document.createElement("th");

    stats.scope = "col";
    stats.textContent = "Stats";
    stats.classList.add("ttc-rpg-head-cell");
    values.scope = "col";
    values.textContent = "Niveaux/Vies";
    values.classList.add("ttc-rpg-head-cell");

    headerRow.append(stats, values);
    head.appendChild(headerRow);

    const body = document.createElement("tbody");
    table.append(head, body);
    return { table: table, body: body };
  }

  function transformGroup(group, dls, state) {
    if (!dls.length) return;

    const tableState = makeTable();
    const firstDl = dls[0];
    const title = document.createElement("h3");
    title.className = "ttc-rpg-title";
    title.textContent = "Feuille de personnage";

    firstDl.parentNode.insertBefore(title, firstDl);
    firstDl.parentNode.insertBefore(tableState.table, firstDl);

    dls.forEach(function (dl) {
      moveField(dl, tableState.body, state.inventory);
    });

    if (state.inventory.block) {
      tableState.table.insertAdjacentElement("afterend", state.inventory.block);
      state.inventory.block = null;
      state.inventory.content = null;
    }

    group.classList.add("ttc-rpg-editor-group");
    if (!tableState.body.children.length) {
      tableState.table.remove();
      title.remove();
    }
  }

  function initialise() {
    const main = document.querySelector("#cp-main");
    const form = main && main.querySelector(":scope > form");
    if (!form) return;

    const right = form.querySelector(":scope > .panel.panel-right");
    if (!right) return;

    const inner = right.querySelector(":scope > .inner") || right;
    form.classList.add("ttc-rpg-editor-form");
    right.classList.add("ttc-rpg-editor-panel");

    const left = form.querySelector(":scope > .panel.panel-left");
    if (left) {
      if (!hasMeaningfulContent(left)) left.classList.add("ttc-rpg-editor-empty");
    }

    if (inner.dataset.ttcRpgEditorBuilt === "1") return;

    const dls = Array.from(inner.querySelectorAll("dl")).filter(function (dl) {
      return !dl.parentElement.closest("dl");
    });
    if (!dls.length) return;

    const groups = new Map();
    dls.forEach(function (dl) {
      const fieldset = dl.closest("fieldset");
      const group = fieldset && inner.contains(fieldset) ? fieldset : inner;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(dl);
    });

    groups.forEach(function (items, group) {
      transformGroup(group, items, { inventory: { block: null, content: null } });
    });

    inner.dataset.ttcRpgEditorBuilt = "1";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
