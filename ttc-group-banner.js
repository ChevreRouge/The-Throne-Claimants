/* THE THRONE CLAIMANTS — Navigation entre les pages des cinq factions.
   La faction active est déterminée par l'identifiant de la page Forumactif.
   Les couleurs restent pilotées par les variables CSS des thèmes. */
(function () {
    var page = document.querySelector('.ttc-group-page');
    if (!page) return;

    var bannerContainer = page.querySelector('.ttc-group-other-banners');
    if (!bannerContainer) return;

    /* Ordre visuel demandé : rouge, rose, bleu, violet, vert.
       La faction actuellement ouverte est retirée de cette rangée. */
    var factions = [
        { id: '7', key: 'red' },
        { id: '10', key: 'pink' },
        { id: '2', key: 'blue' },
        { id: '8', key: 'purple' },
        { id: '3', key: 'green' }
    ];

    var currentMatch = window.location.pathname.match(/\\/g(\\d+)(?:-|\\/|$)/i);
    if (!currentMatch) return;

    var currentFaction = factions.find(function (faction) {
        return faction.id === currentMatch[1];
    });
    if (!currentFaction) return;

    /* La grande bannière reprend la couleur de la page actuellement ouverte.
       Les variables CSS assurent automatiquement le suivi du thème actif. */
    page.setAttribute('data-current-faction', currentFaction.key);

    /* Les quatre autres bannières deviennent les liens directs vers les groupes.
       On les replace dans l'ordre défini, en masquant uniquement la faction active. */
    factions.forEach(function (faction) {
        var banner = bannerContainer.querySelector('[data-group-id="' + faction.id + '"]');
        if (!banner) return;

        banner.hidden = faction.id === currentFaction.id;
        bannerContainer.appendChild(banner);
    });

    bannerContainer.setAttribute('aria-label', 'Accéder aux quatre autres groupes');
})();