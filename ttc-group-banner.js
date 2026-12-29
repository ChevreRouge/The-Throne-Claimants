/* THE THRONE CLAIMANTS — Couleur dynamique de la bannière des pages de groupes.
   La couleur est lue depuis le balisage de couleur natif rendu par Forumactif.
   Aucune valeur de faction ni couleur de groupe n'est codée en dur. */
(function () {
    var hero = document.querySelector('.ttc-group-page .ttc-group-hero');
    if (!hero) return;

    var selectors = [
        '.ttc-group-hero h1 .usr_grp_clr',
        '.ttc-group-hero h1 [style*="color"]',
        '.ttc-group-moderator-row .ttc-group-member-name .usr_grp_clr',
        '.ttc-group-moderator-row .ttc-group-member-name a[style*="color"]',
        '.ttc-group-member-row .ttc-group-member-name .usr_grp_clr',
        '.ttc-group-member-row .ttc-group-member-name a[style*="color"]',
        '.ttc-group-page .usr_grp_clr'
    ];

    var colorSource = null;
    for (var i = 0; i < selectors.length; i++) {
        colorSource = document.querySelector(selectors[i]);
        if (colorSource) break;
    }
    if (!colorSource) return;

    var groupColor = window.getComputedStyle(colorSource).color;
    if (!groupColor || groupColor === 'rgba(0, 0, 0, 0)') return;

    hero.style.setProperty('--ttc-group-banner-color', groupColor);
})();
