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

  /* Transforme les tableaux natifs des brouillons de messages et de sujets
     en cartes communes, tout en conservant les contrôles et actions Forumactif. */
  function transformDraftForm(form, kind) {
    var table = form.querySelector("table.table1");
    if (!table) return false;

    var isTopic = kind === "topics";
    var checkboxName = isTopic ? "delete_topic_draft[" : "delete_draft[";
    var editMode = isTopic ? "mode=edittopicdraft" : "mode=editpostdraft";
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody > tr"));
    var dataRows = rows.filter(function(row) {
      return !!row.querySelector('input[type="checkbox"][name^="' + checkboxName + '"]');
    });

    if (!dataRows.length) {
      var emptyCell = table.querySelector("tbody td[colspan]");
      if (emptyCell && /aucun brouillon/i.test(emptyCell.textContent)) return "empty";
      return "empty";
    }

    var cards = document.createElement("div");
    cards.className = "ttc-drafts-post-cards";

    dataRows.forEach(function(row) {
      var cells = Array.prototype.slice.call(row.children).filter(function(cell) {
        return cell.tagName === "TD";
      });
      if (cells.length < 6) return;

      var mobileCell = row.querySelector(".mobile-visible");
      var titleLink = cells[1].querySelector("a.topictitle") ||
        (mobileCell && mobileCell.querySelector("a.topictitle"));
      var forumLink = cells[2].querySelector("a") ||
        (mobileCell && mobileCell.querySelector("a[href^='/f']"));
      var dateText = (cells[3].textContent || "").trim();
      var editLink = cells[4].querySelector("a[href]") ||
        (mobileCell && mobileCell.querySelector("a[href*='" + editMode + "']"));
      var checkbox = cells[5].querySelector('input[type="checkbox"][name^="' + checkboxName + '"]') ||
        row.querySelector('input[type="checkbox"][name^="' + checkboxName + '"]');

      if (!titleLink || !editLink || !checkbox) return;

      var preview = "";
      if (!isTopic) {
        preview = Array.prototype.slice.call(cells[0].childNodes)
          .filter(function(node) { return node.nodeType === 3; })
          .map(function(node) { return node.textContent; })
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      }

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
        postCards.forEach(function(card) {
          posts.appendChild(card.cloneNode(true));
        });
        appendPagination(root, posts);
        return posts;
      }
    }

    var table = root.querySelector("form table.table1, table.table1");
    if (table) {
      var tableForm = table.closest("form");
      if (tableForm) {
        var draftForm = tableForm.cloneNode(true);
        draftForm.classList.add("ttc-drafts-native-form");
        var transformed = transformDraftForm(draftForm, type);
        if (transformed === "empty" || (transformed && transformed.empty)) return { empty: true };
        if (transformed) return draftForm;
      }

      var emptyCell = table.querySelector("tbody td[colspan]");
      if (emptyCell && /aucun brouillon/i.test(emptyCell.textContent)) {
        return { empty: true };
      }

      var tableClone = tableForm ? tableForm.cloneNode(true) : table.cloneNode(true);
      if (tableClone.classList) tableClone.classList.add("ttc-drafts-native-form");
      return tableClone;
    }

    if (type === "topics" && root.querySelector(".topicslist_row")) {
      var nativeForm = root.querySelector("form");
      if (nativeForm) {
        var formClone = nativeForm.cloneNode(true);
        formClone.classList.add("ttc-drafts-native-form");
        return formClone;
      }
    }

    return { empty: true };
  }

  function makeMessage(className, message) {
    var panel = document.createElement("div");
    panel.className = className;
    panel.textContent = message;
    return panel;
  }

  function countDraftItems(result, kind) {
    if (!result || result.empty || result.nodeType !== 1) return 0;

    var cards = result.querySelectorAll(".ttc-drafts-post-card");
    if (cards.length) return cards.length;

    if (kind === "messages") {
      var messageCards = result.querySelectorAll(".post_search");
      if (messageCards.length) return messageCards.length;
      return result.querySelectorAll('input[type="checkbox"][name^="delete_draft["]').length;
    }

    var topicRows = result.querySelectorAll(".topicslist_row");
    if (topicRows.length) return topicRows.length;
    return result.querySelectorAll('input[type="checkbox"][name^="delete_topic_draft["]').length;
  }

  function makeSection(title, result, kind, count, active) {
    var section = document.createElement("section");
    section.className = "ttc-drafts-section ttc-drafts-section--" + kind;
    section.id = "ttc-drafts-section-" + kind;
    section.hidden = !active;

    var heading = document.createElement("h2");
    heading.className = "ttc-drafts-heading";
    heading.id = "ttc-drafts-heading-" + kind;
    heading.textContent = title;

    var countLabel = document.createElement("span");
    countLabel.className = "ttc-drafts-heading-count";
    countLabel.textContent = count + (count > 1 ? " éléments" : " élément");
    heading.appendChild(countLabel);
    section.setAttribute("aria-labelledby", heading.id);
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

  function attachDraftBulkActions(result, sidebar, kind) {
    if (!result || result.nodeType !== 1 || !result.matches("form")) return null;

    var cards = result.querySelector(".ttc-drafts-post-cards");
    if (!cards) return null;

    var bulkLinks = cards.querySelector(":scope > p.right-box");
    var submitFieldset = result.querySelector(":scope > fieldset.submit-buttons");
    if (!bulkLinks && !submitFieldset) return null;

    var actionGroup = document.createElement("div");
    actionGroup.className = "ttc-drafts-sidebar-actions";
    actionGroup.setAttribute("aria-label", "Actions sur les brouillons");

    var divider = document.createElement("div");
    divider.className = "ttc-drafts-sidebar-divider";
    divider.setAttribute("role", "separator");
    sidebar.appendChild(divider);

    if (bulkLinks) {
      var links = Array.prototype.slice.call(bulkLinks.querySelectorAll("a[href]"));
      links.forEach(function(link) {
        var label = (link.textContent || "").normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase("fr")
          .replace(/\s+/g, " ")
          .trim();
        link.classList.add("ttc-drafts-bulk-action");
        if (label.indexOf("tout selectionner") !== -1) {
          link.classList.add("ttc-drafts-bulk-action--select");
        } else if (label.indexOf("tout deselectionner") !== -1) {
          link.classList.add("ttc-drafts-bulk-action--deselect");
        }
      });
      bulkLinks.classList.add("ttc-drafts-sidebar-links");
      bulkLinks.replaceChildren.apply(bulkLinks, links);
      actionGroup.appendChild(bulkLinks);
    }

    if (submitFieldset) {
      if (!result.id) result.id = "ttc-drafts-" + kind + "-form";
      submitFieldset.classList.add("ttc-drafts-sidebar-submit");
      submitFieldset.querySelectorAll('input[type="submit"], button[type="submit"]').forEach(function(control) {
        control.setAttribute("form", result.id);
      });
      actionGroup.appendChild(submitFieldset);
    }

    sidebar.appendChild(actionGroup);
    return actionGroup;
  }

  function makeManager(results) {
    var workspace = document.createElement("div");
    workspace.className = "ttc-drafts-workspace";

    var sidebar = document.createElement("aside");
    sidebar.className = "ttc-drafts-sidebar";
    sidebar.setAttribute("aria-label", "Navigation des brouillons");

    var sidebarLabel = document.createElement("p");
    sidebarLabel.className = "ttc-drafts-sidebar-label";
    sidebarLabel.textContent = "DOSSIERS";
    sidebar.appendChild(sidebarLabel);

    var nav = document.createElement("nav");
    nav.className = "ttc-drafts-nav";
    nav.setAttribute("aria-label", "Catégories de brouillons");

    var main = document.createElement("div");
    main.className = "ttc-drafts-main";

    /* Les fonctions natives Forumactif ciblent le formulaire nommé « post ».
       Un seul des deux formulaires clonés doit porter ce nom à la fois. */
    function activateDraftForm(kind) {
      ["messages", "topics"].forEach(function(formKind, index) {
        var form = results[index];
        if (!form || !form.matches("form")) return;
        form.setAttribute("name", formKind === kind ? "post" : "ttc-drafts-" + formKind + "-form");
      });
    }
    activateDraftForm("messages");

    var categories = [
      { kind: "messages", title: "Messages", icon: "✉", result: results[0] },
      { kind: "topics", title: "Sujets", icon: "▤", result: results[1] }
    ];
    var total = 0;

    categories.forEach(function(category, index) {
      var count = countDraftItems(category.result, category.kind);
      total += count;

      var button = document.createElement("button");
      button.type = "button";
      button.className = "ttc-drafts-nav-button";
      button.setAttribute("aria-controls", "ttc-drafts-section-" + category.kind);
      button.setAttribute("aria-pressed", index === 0 ? "true" : "false");

      var icon = document.createElement("span");
      icon.className = "ttc-drafts-nav-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = category.icon;

      var name = document.createElement("span");
      name.className = "ttc-drafts-nav-name";
      name.textContent = category.title;

      var badge = document.createElement("span");
      badge.className = "ttc-drafts-nav-count";
      badge.textContent = String(count);
      badge.setAttribute("aria-label", count + (count > 1 ? " brouillons" : " brouillon"));

      button.appendChild(icon);
      button.appendChild(name);
      button.appendChild(badge);
      nav.appendChild(button);

      var section = makeSection(
        category.kind === "messages" ? "Brouillons de messages" : "Brouillons de sujets",
        category.result,
        category.kind,
        count,
        index === 0
      );
      main.appendChild(section);

      button.addEventListener("click", function() {
        nav.querySelectorAll(".ttc-drafts-nav-button").forEach(function(item) {
          var selected = item === button;
          item.setAttribute("aria-pressed", selected ? "true" : "false");
        });
        main.querySelectorAll(".ttc-drafts-section").forEach(function(item) {
          item.hidden = item !== section;
        });
        if (messageActions) messageActions.hidden = category.kind !== "messages";
        if (topicActions) topicActions.hidden = category.kind !== "topics";
        activateDraftForm(category.kind);
      });
    });

    sidebar.appendChild(nav);

    var messageActions = attachDraftBulkActions(results[0], sidebar, "messages");
    var topicActions = attachDraftBulkActions(results[1], sidebar, "topics");
    if (topicActions) topicActions.hidden = true;

    var summary = document.createElement("p");
    summary.className = "ttc-drafts-sidebar-summary";
    summary.textContent = total + (total > 1 ? " brouillons enregistrés" : " brouillon enregistré");
    sidebar.appendChild(summary);

    workspace.appendChild(sidebar);
    workspace.appendChild(main);
    return workspace;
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

    var title = document.createElement("h1");
    title.className = "page-title ttc-drafts-title";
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
      loading.replaceWith(makeManager(results));
    }).catch(function (error) {
      console.error("[TTC Brouillons] Erreur de préparation :", error);
      loading.className = "ttc-drafts-error";
      loading.textContent = "Les brouillons n'ont pas pu être affichés. Recharge la page pour réessayer.";
    });
  }


  /* Isole le texte natif du jumpbox, qui est rendu hors du conteneur .ttc-drafts-page.
     Le wrapper permet de le cibler précisément sans recolorer le select ni ses options. */
  function markDraftJumpboxLabel() {
    if (DRAFT_PATHS.indexOf(getSearchId()) === -1 || !document.body) return;

    var walker = document.createTreeWalker(document.body, 4);
    var matches = [];
    var node;

    while ((node = walker.nextNode())) {
      var value = (node.nodeValue || "").replace(/\s+/g, " ").trim();
      if (/^Sauter\s+vers\s*:?\s*$/i.test(value)) {
        matches.push(node);
      }
    }

    matches.forEach(function(textNode) {
      var parent = textNode.parentElement;
      if (parent && parent.classList.contains("ttc-drafts-jumpbox-label")) return;

      var label = document.createElement("span");
      label.className = "ttc-drafts-jumpbox-label";
      textNode.parentNode.replaceChild(label, textNode);
      label.appendChild(textNode);
    });
  }

  function init() {
    updateDraftTab();
    markDraftJumpboxLabel();
    loadDrafts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
