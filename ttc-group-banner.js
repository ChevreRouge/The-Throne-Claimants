/* THE THRONE CLAIMANTS — Couleur dynamique de la bannière des pages de groupes.
   La couleur est lue depuis le balisage natif .usr_grp_clr fourni par Forumactif.
   Aucune valeur de faction ni couleur de groupe n'est codée en dur. */
(function () {
    var hero = document.querySelector('.ttc-group-page .ttc-group-hero');
    if (!hero) return;

    var colorSource = hero.querySelector('.usr_grp_clr') ||
        document.querySelector('.ttc-group-moderator-row .ttc-group-member-name .usr_grp_clr') ||
        document.querySelector('.ttc-group-member-row .ttc-group-member-name .usr_grp_clr') ||
        document.querySelector('.ttc-group-page .usr_grp_clr');

    if (!colorSource) return;

    var groupColor = window.getComputedStyle(colorSource).color;
    if (!groupColor || groupColor === 'rgba(0, 0, 0, 0)') return;

    hero.style.setProperty('--ttc-group-banner-color', groupColor);
})();
