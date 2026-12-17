/* THE THRONE CLAIMANTS — INTERACTIONS DE LA PA */
(function () {
  "use strict";

  function initTTCPageAccueil() {
    var root = document.getElementById("ttc-pa");
    if (!root || root.dataset.ttcReady === "1") return;
    root.dataset.ttcReady = "1";

    /* Fenêtre avatar commune au staff et aux membres/scénarios du mois */
    var columns = root.querySelector(".ttc-columns");
    var staffDetail = root.querySelector(".ttc-staff-detail");
    var staffPortrait = staffDetail && staffDetail.querySelector(".ttc-detail-portrait img");
    var staffName = staffDetail && staffDetail.querySelector(".ttc-detail-name");
    var staffRole = staffDetail && staffDetail.querySelector(".ttc-detail-role");
    var staffProfile = staffDetail && staffDetail.querySelector(".ttc-profile-link");
    var staffContact = staffDetail && staffDetail.querySelector(".ttc-contact-link");
    var staffButtons = Array.prototype.slice.call(root.querySelectorAll(".ttc-staff-member"));
    var laureateButtons = Array.prototype.slice.call(root.querySelectorAll(".ttc-actor-card.laureate[data-name]"));
    var selectableButtons = staffButtons.concat(laureateButtons);

    function showAvatar(button) {
      if (!staffDetail || !columns) return;

      selectableButtons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", active ? "true" : "false");
      });

      staffDetail.hidden = false;
      columns.classList.add("has-staff-open");

      staffPortrait.src = button.dataset.avatar || "";
      staffPortrait.alt = button.dataset.name || "Membre";
      staffName.textContent = button.dataset.detailName || button.dataset.name || "";
      staffName.classList.toggle("ttc-long-name", /edwin/i.test(button.dataset.name || ""));
      staffRole.textContent = button.dataset.detailRole || button.dataset.role || "";
      staffProfile.href = button.dataset.profile || "#";
      staffContact.href = button.dataset.contact || button.dataset.sheet || "#";
      var contactImage = staffContact.querySelector("img");
      var isLaureate = button.classList.contains("laureate");
      if (contactImage) {
        contactImage.src = isLaureate
          ? "https://i.postimg.cc/sXnnRb6Y/bouton-fiche.png"
          : "https://i.postimg.cc/vBPPdCq6/bouton-contacter.png";
        contactImage.alt = isLaureate ? "Fiche" : "Contacter";
      }
      staffContact.setAttribute("aria-label", isLaureate ? "Fiche" : "Contacter");

      staffDetail.classList.remove("ttc-refresh");
      void staffDetail.offsetWidth;
      staffDetail.classList.add("ttc-refresh");
    }

    function closeStaff() {
      if (!staffDetail || !columns) return;

      staffDetail.hidden = true;
      columns.classList.remove("has-staff-open");

      selectableButtons.forEach(function (item) {
        item.classList.remove("is-active");
        item.setAttribute("aria-pressed", "false");
      });
      var contactImage = staffContact.querySelector("img");
      if (contactImage) { contactImage.src = "https://i.postimg.cc/vBPPdCq6/bouton-contacter.png"; contactImage.alt = "Contacter"; }
      staffContact.setAttribute("aria-label", "Contacter");
    }

    selectableButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", function () {
        showAvatar(button);
      });
    });

    var closeStaffButton = root.querySelector(".ttc-detail-close");
    if (closeStaffButton) closeStaffButton.addEventListener("click", closeStaff);

    /* Carrousel des postes vacants : navigation réversible, une carte à la fois */
    var vacancyTrack = root.querySelector(".ttc-vacancy-track");
    var vacancyNext = root.querySelector(".ttc-vacancy-next");
    var vacancyPrev = root.querySelector(".ttc-vacancy-prev");

    if (vacancyTrack && vacancyNext && vacancyPrev && vacancyTrack.dataset.ready !== "1") {
      vacancyTrack.dataset.ready = "1";

      var vacancyCards = Array.prototype.slice.call(vacancyTrack.children);
      var vacancyIndex = 0;
      var vacancyVisible = 3;
      var vacancyBusy = false;
      var vacancyMaxIndex = Math.max(0, vacancyCards.length - vacancyVisible);

      function updateVacancyButtons() {
        vacancyPrev.hidden = vacancyIndex === 0;
        vacancyNext.hidden = vacancyIndex >= vacancyMaxIndex;
        vacancyPrev.disabled = vacancyBusy;
        vacancyNext.disabled = vacancyBusy;
      }

      function moveVacancyCarousel(nextIndex) {
        if (vacancyBusy) return;

        vacancyIndex = Math.max(0, Math.min(vacancyMaxIndex, nextIndex));
        var firstCard = vacancyTrack.children[0];
        if (!firstCard) return;

        var styles = window.getComputedStyle(vacancyTrack);
        var gap = parseFloat(styles.columnGap) || parseFloat(styles.gap) || 0;
        var step = firstCard.getBoundingClientRect().width + gap;

        vacancyBusy = true;
        updateVacancyButtons();
        vacancyTrack.style.transform =
          "translate3d(-" + (vacancyIndex * step) + "px, 0, 0)";
      }

      vacancyNext.addEventListener("click", function () {
        moveVacancyCarousel(vacancyIndex + 1);
      });

      vacancyPrev.addEventListener("click", function () {
        moveVacancyCarousel(vacancyIndex - 1);
      });

      vacancyTrack.addEventListener("transitionend", function (event) {
        if (event.target !== vacancyTrack || event.propertyName !== "transform") return;
        vacancyBusy = false;
        updateVacancyButtons();
      });

      updateVacancyButtons();
    }

    /* Défilement des partenaires */
    var track = root.querySelector(".ttc-partner-track");
    var partnerWindow = root.querySelector(".ttc-partner-window");

    function setupPartners() {
      if (!track || !partnerWindow) return;
      if (track.dataset.cloned === "1") return;

      var originals = Array.prototype.slice.call(track.children);

      if (!originals.length) return;

      var totalWidth = track.scrollWidth;

      if (totalWidth > partnerWindow.clientWidth) {
        originals.forEach(function (item) {
          var clone = item.cloneNode(true);

          clone.setAttribute("aria-hidden", "true");

          clone.querySelectorAll("img").forEach(function (img) {
            img.alt = "";
          });

          track.appendChild(clone);
        });

        track.classList.add("is-overflow");
      }

      track.dataset.cloned = "1";
    }

    setupPartners();

    window.addEventListener("load", setupPartners, {
      once: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initTTCPageAccueil
    );
  } else {
    initTTCPageAccueil();
  }

})();
