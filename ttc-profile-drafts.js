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
    var currentSearchId = getSearchId();
    var isDraftPage = DRAFT_PATHS.indexOf(currentSearchId) !== -1;

    if (messageLink) {
      var label = messageLink.querySelector("span") || messageLink;
      label.textContent = "Brouillons";
      messageLink.href = DRAFT_MESSAGE_URL;
      messageLink.setAttribute("aria-label", "Brouillons");

      /* L'onglet Brouillons n'est actif que sur l'une des deux pages de brouillons.
         Sur les autres onglets, on laisse Forumactif gérer l'onglet sélectionné. */
      if (isDraftPage) {
        tabs.querySelectorAll("li").forEach(function (item) {
          item.classList.remove("activetab");
        });
        var messageItem = messageLink.closest("li");
        if (messageItem) messageItem.classList.add("activetab");
      } else {
        var messageItem = messageLink.closest("li");
        if (messageItem) messageItem.classList.remove("activetab");
      }
    }

    if (topicLink) {
      var topicItem = topicLink.closest("li");
      if (topicItem) topicItem.remove();
    }
  }

  function makeSection(title, panel) {
    var section = document.createElement("section");
    section.className = "ttc-drafts-section";

    var heading = document.createElement("h2");
    heading.className = "ttc-drafts-heading";
    heading.textContent = title;
    section.appendChild(heading);

    if (panel) {
      section.appendChild(panel);
    } else {
      var emptyPanel = document.createElement("div");
      emptyPanel.className = "panel";
      var inner = document.createElement("div");
      inner.className = "inner";
      var message = document.createElement("p");
      message.className = "ttc-drafts-error";
      message.textContent = "Impossible de charger cette liste de brouillons. Recharge la page pour réessayer.";
      inner.appendChild(message);
      emptyPanel.appendChild(inner);
      section.appendChild(emptyPanel);
    }

    return section;
  }

  function extractPanel(doc) {
    var table = doc.querySelector("#main-content table.table1, #cp-main table.table1, table.table1");
    if (!table) return null;

    var panel = table.closest(".panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "panel";
      panel.appendChild(table.cloneNode(true));
      return panel;
    }
    return panel.cloneNode(true);
  }

  function loadDrafts() {
    var main = document.querySelector("#main-content");
    if (!main || DRAFT_PATHS.indexOf(getSearchId()) === -1) return;

    var title = main.querySelector(".page-title");
    var currentPanel = main.querySelector(".panel");
    if (!currentPanel) return;

    var originalTitle = title ? title.textContent.trim() : "";
    if (main.dataset.ttcDraftsReady === "1") return;
    main.dataset.ttcDraftsReady = "1";

    var loading = document.createElement("p");
    loading.className = "ttc-drafts-loading";
    loading.textContent = "Chargement des brouillons…";

    if (title) title.remove();
    currentPanel.replaceWith(loading);

    Promise.all([
      fetch(DRAFT_MESSAGE_URL, { credentials: "same-origin" }).then(function (response) {
        if (!response.ok) throw new Error("messages " + response.status);
        return response.text();
      }),
      fetch(DRAFT_TOPIC_URL, { credentials: "same-origin" }).then(function (response) {
        if (!response.ok) throw new Error("sujets " + response.status);
        return response.text();
      })
    ]).then(function (htmlPages) {
      var docs = htmlPages.map(function (html) {
        return new DOMParser().parseFromString(html, "text/html");
      });

      var messagesPanel = extractPanel(docs[0]);
      var topicsPanel = extractPanel(docs[1]);
      var wrapper = document.createElement("div");
      wrapper.className = "ttc-drafts-wrapper";
      wrapper.appendChild(makeSection("Brouillons de messages", messagesPanel));
      wrapper.appendChild(makeSection("Brouillons de sujets", topicsPanel));

      loading.replaceWith(wrapper);
    }).catch(function (error) {
      console.error("[TTC Brouillons] Chargement impossible :", error);
      loading.textContent = "Les brouillons n'ont pas pu être chargés. Recharge la page pour réessayer.";
      loading.classList.add("ttc-drafts-error");
    });
  }

  function init() {
    updateDraftTab();
    loadDrafts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();