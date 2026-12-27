(function () {
  "use strict";

  var DRAFT_MESSAGE_URL = "/search?search_id=draftsearch";
  var DRAFT_TOPIC_URL = "/search?search_id=topicdraftsearch";
  var DRAFT_PATHS = ["draftsearch", "topicdraftsearch"];

  function getSearchId() {
    try {
      return new URL(window.location.href).searchParams.get("search_id");
    } catch (error) {
      return null;
    }
  }

  function updateDraftTab() {
    var tabs = document.querySelector("#tabs ul");
    if (!tabs) return;

    var links = Array.prototype.slice.call(tabs.querySelectorAll("a"));
    var messageLink = links.find(function (link) {
      return /search_id=draftsearch/.test(link.href);
    });
    var topicLink = links.find(function (link) {
      return /search_id=topicdraftsearch/.test(link.href);
    });
    var isDraftPage = DRAFT_PATHS.indexOf(getSearchId()) !== -1;

    if (messageLink) {
      var label = messageLink.querySelector("span") || messageLink;
      label.textContent = "Brouillons";
      messageLink.href = DRAFT_MESSAGE_URL;
      messageLink.setAttribute("aria-label", "Brouillons");

      if (isDraftPage) {
        tabs.querySelectorAll("li").forEach(function (item) {
          item.classList.remove("activetab");
        });
        var messageItem = messageLink.closest("li");
        if (messageItem) messageItem.classList.add("activetab");
      } else {
        var inactiveItem = messageLink.closest("li");
        if (inactiveItem) inactiveItem.classList.remove("activetab");
      }
    }

    if (topicLink) {
      var topicItem = topicLink.closest("li");
      if (topicItem) topicItem.remove();
    }
  }

  function getResultsRoot(doc, type) {
    var selector = type === "messages"
      ? ".post_search, form table.table1, table.table1"
      : ".topicslist_row, form table.table1, table.table1";
    var containers = Array.prototype.slice.call(
      doc.querySelectorAll("#main-content .container, #main-content #cp-main, .container, #cp-main")
    );
    return containers.find(function (container) {
      return container.querySelector(selector);
    }) || containers.find(function (container) {
      return container.querySelector(".page-title");
    }) || containers[0] || doc.body;
  }

  function appendPagination(root, target) {
    var pagination = root.querySelector(".pagination");
    if (pagination && pagination.textContent.trim()) {
      target.appendChild(pagination.cloneNode(true));
    }
  }

  /* Transforme le tableau ModernBB réel des brouillons de messages en cartes.
     Les liens, cases à cocher, sélecteurs globaux et bouton submit restent natifs. */
  function transformMessageDraftForm(form) {
    var table = form.querySelector("table.table1");
    if (!table) return false;

    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody > tr"));
    var dataRows = rows.filter(function (row) {
      return !!row.querySelector('input[type="checkbox"][name^="delete_draft["]');
    });

    if (!dataRows.length) {
      var emptyCell = table.querySelector("tbody td[colspan]");
      if (emptyCell && /aucun brouillon/i.test(emptyCell.textContent)) return "empty";
      return false;
    }

    var cards = document.createElement("div");
    cards.className = "ttc-drafts-post-cards";

    dataRows.forEach(function (row) {
      var cells = Array.prototype.slice.call(row.children).filter(function (cell) {
        return cell.tagName === "TD";
      });
      if (cells.length < 6) return;

      var titleLink = cells[1].querySelector("a.topictitle") ||
        row.querySelector(".mobile-visible a.topictitle");
      var forumLink = cells[2].querySelector("a") ||
        row.querySelector(".mobile-visible a[href^='/f']");
      var dateText = (cells[3].textContent || "").trim();
      var editLink = cells[4].querySelector("a[href]") ||
        row.querySelector(".mobile-visible a[href*='mode=editpostdraft']");
      var checkbox = cells[5].querySelector('input[type="checkbox"][name^="delete_draft["]') ||
        row.querySelector('input[type="checkbox"][name^="delete_draft["]');

      if (!titleLink || !editLink || !checkbox) return;

      var preview = Array.prototype.slice.call(cells[0].childNodes)
        .filter(function (node) { return node.nodeType === 3; })
        .map(function (node) { return node.textContent; })
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      var card = document.createElement("article");
      card.className = "ttc-drafts-post-card";

      var header = document.createElement("div");
      header.className = "ttc-drafts-post-card-header";
      var title = titleLink.cloneNode(true);
      title.classList.add("ttc-drafts-post-card-title");
      header.appendChild(title);

      var date = document.createElement("time");
      date.className = "ttc-drafts-post-card-date";
      date.textContent = dateText;
      header.appendChild(date);
      card.appendChild(header);

      if (preview) {
        var excerpt = document.createElement("p");
        excerpt.className = "ttc-drafts-post-card-preview";
        excerpt.textContent = preview;
        card.appendChild(excerpt);
      }

      var footer = document.createElement("div");
      footer.className = "ttc-drafts-post-card-footer";
      var forum = document.createElement("div");
      forum.className = "ttc-drafts-post-card-forum";
      if (forumLink) {
        forum.appendChild(document.createTextNode("Forum : "));
        forum.appendChild(forumLink.cloneNode(true));
      } else {
        forum.textContent = "Forum : " + (cells[2].textContent || "").trim();
      }
      footer.appendChild(forum);

      var actions = document.createElement("div");
      actions.className = "ttc-drafts-post-card-actions";
      var edit = editLink.cloneNode(true);
      edit.classList.add("ttc-drafts-post-card-edit");
      actions.appendChild(edit);

      var deleteLabel = document.createElement("label");
      deleteLabel.className = "ttc-drafts-post-card-delete";
      var deleteInput = checkbox.cloneNode(true);
      if (!deleteInput.getAttribute("aria-label")) {
        deleteInput.setAttribute("aria-label", "Sélectionner ce brouillon pour suppression");
      }
      deleteLabel.appendChild(deleteInput);
      deleteLabel.appendChild(document.createTextNode("Sélectionner"));
      actions.appendChild(deleteLabel);

      footer.appendChild(actions);
      card.appendChild(footer);
      cards.appendChild(card);
    });

    if (!cards.children.length) return false;

    var nativePanel = table.closest(".panel");
    if (!nativePanel) return false;
    var bulkActions = nativePanel.querySelector("p.right-box");
    if (bulkActions) cards.appendChild(bulkActions);
    nativePanel.replaceWith(cards);

    var countHeading = form.querySelector("h1.page-title");
    if (countHeading) {
      var count = document.createElement("p");
      count.className = "ttc-drafts-count";
      count.textContent = countHeading.textContent.trim();
      countHeading.replaceWith(count);
    }

    return true;
  }

  function extractDraftContent(doc, type) {
    var root = getResultsRoot(doc, type);
    if (!root) return { empty: true };

    if (type === "messages") {
      var postCards = Array.prototype.slice.call(root.querySelectorAll(".post_search"));
      if (postCards.length) {
        var posts = document.createElement("div");
        posts.className = "ttc-drafts-list ttc-drafts-list--posts";
        postCards.forEach(function (card) {
          posts.appendChild(card.cloneNode(true));
        });
        appendPagination(root, posts);
        return posts;
      }
    }

    if (type === "topics" && root.querySelector(".topicslist_row")) {
      var nativeForm = root.querySelector("form");
      if (nativeForm) {
        var formClone = nativeForm.cloneNode(true);
        formClone.classList.add("ttc-drafts-native-form");
        return formClone;
      }

      var topics = document.createElement("div");
      topics.className = "ttc-drafts-native-content";
      Array.prototype.slice.call(root.querySelectorAll(".topicslist_row")).forEach(function (row) {
        topics.appendChild(row.cloneNode(true));
      });
      appendPagination(root, topics);
      return topics;
    }

    /* ModernBB rend actuellement les brouillons de messages dans un tableau natif.
       On transforme ses lignes en cartes, mais on conserve le formulaire et ses contrôles. */
    var table = root.querySelector("form table.table1, table.table1");
    if (table) {
      var tableForm = table.closest("form");
      if (type === "messages" && tableForm) {
        var messageForm = tableForm.cloneNode(true);
        messageForm.classList.add("ttc-drafts-native-form");
        var transformed = transformMessageDraftForm(messageForm);
        if (transformed === "empty") return { empty: true };
        if (transformed) return messageForm;
      }

      if (type === "topics") {
        var emptyCell = table.querySelector("tbody td[colspan]");
        if (emptyCell && /aucun brouillon/i.test(emptyCell.textContent)) {
          return { empty: true };
        }
      }

      var tableClone = tableForm ? tableForm.cloneNode(true) : table.cloneNode(true);
      if (tableClone.classList) tableClone.classList.add("ttc-drafts-native-form");
      return tableClone;
    }

    return { empty: true };
  }

  function makeMessage(className, message) {
    var panel = document.createElement("div");
    panel.className = className;
    panel.textContent = message;
    return panel;
  }

  function makeSection(title, result, kind) {
    var section = document.createElement("section");
    section.className = "ttc-drafts-section ttc-drafts-section--" + kind;

    var heading = document.createElement("h2");
    heading.className = "ttc-drafts-heading";
    heading.id = "ttc-drafts-heading-" + kind;
    section.setAttribute("aria-labelledby", heading.id);
    heading.textContent = title;
    section.appendChild(heading);

    if (result && result.nodeType === 1) {
      section.appendChild(result);
    } else if (result && result.empty) {
      section.appendChild(makeMessage("ttc-drafts-empty", "Aucun brouillon enregistré dans cette catégorie."));
    } else {
      section.appendChild(makeMessage("ttc-drafts-error", "Impossible de charger cette liste de brouillons. Recharge la page pour réessayer."));
    }

    return section;
  }

  function fetchDraftPage(url, type) {
    return fetch(url, { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        return extractDraftContent(doc, type);
      })
      .catch(function (error) {
        console.error("[TTC Brouillons] Chargement impossible :", url, error);
        return null;
      });
  }

  function loadDrafts() {
    var main = document.querySelector("#main-content");
    if (!main || DRAFT_PATHS.indexOf(getSearchId()) === -1) return;

    var page = main.querySelector(":scope > .container") ||
      main.querySelector(".container") ||
      main.querySelector("#cp-main");
    if (!page || main.dataset.ttcDraftsReady === "1") return;
    main.dataset.ttcDraftsReady = "1";
    page.classList.add("ttc-drafts-page");

    var title = document.createElement("h2");
    title.className = "ttc-drafts-title";
    title.textContent = "Brouillons";

    var scroll = document.createElement("div");
    scroll.className = "ttc-drafts-scroll";

    var loading = makeMessage("ttc-drafts-loading", "Chargement de tes brouillons…");
    scroll.appendChild(loading);
    page.replaceChildren(title, scroll);

    Promise.all([
      fetchDraftPage(DRAFT_MESSAGE_URL, "messages"),
      fetchDraftPage(DRAFT_TOPIC_URL, "topics")
    ]).then(function (results) {
      var wrapper = document.createElement("div");
      wrapper.className = "ttc-drafts-wrapper";
      wrapper.appendChild(makeSection("Brouillons de messages", results[0], "messages"));
      wrapper.appendChild(makeSection("Brouillons de sujets", results[1], "topics"));
      loading.replaceWith(wrapper);
    }).catch(function (error) {
      console.error("[TTC Brouillons] Erreur de préparation :", error);
      loading.className = "ttc-drafts-error";
      loading.textContent = "Les brouillons n'ont pas pu être affichés. Recharge la page pour réessayer.";
    });
  }

  function init() {
    updateDraftTab();
    loadDrafts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
