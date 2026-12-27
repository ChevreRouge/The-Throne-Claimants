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

    /* Les deux routes peuvent employer un tableau natif selon le rendu Forumactif.
       On ne réutilise jamais les cartes .post_search dans la section des sujets,
       ni les .topicslist_row dans celle des messages. */
    var table = root.querySelector("form table.table1, table.table1");
    if (table) {
      var tableForm = table.closest("form");
      var tableClone = tableForm ? tableForm.cloneNode(true) : table.cloneNode(true);
      tableClone.classList.add("ttc-drafts-native-form");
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
    title.className = "page-title ttc-drafts-title";
    var titleText = document.createElement("span");
    titleText.className = "ttc-drafts-title-text";
    titleText.textContent = "Brouillons";
    title.appendChild(titleText);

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
