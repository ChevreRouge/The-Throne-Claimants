/* TTC — Refonte du tableau RPG dans les profils des messages.
   Préserve les données Forumactif ; ne touche qu'au rendu de #rpg-les-niveaux. */
(function () {
  "use strict";

  const paneSelector = ".ttc-topic-page .post_profile .post_tab_content";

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

    /* Les GIF vides de Forumactif ne portent aucune donnée : les libellés
       textuels qui les accompagnent sont conservés. */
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

  function transformPane(pane) {
    const table = pane.querySelector("table#rpg-les-niveaux");
    if (!table) return;

    pane.classList.add("ttc-rpg-pane");
    removeNativeSheetLink(pane);

    const nativeTitle = Array.from(pane.querySelectorAll("span.gen")).find(function (span) {
      return span.textContent.trim().replace(/\s*:\s*$/, "").toLocaleLowerCase() === "les niveaux";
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
