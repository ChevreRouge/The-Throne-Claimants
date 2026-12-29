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
    if (colorSource) {
        var groupColor = window.getComputedStyle(colorSource).color;
        if (groupColor && groupColor !== 'rgba(0, 0, 0, 0)') {
            hero.style.setProperty('--ttc-group-banner-color', groupColor);
        }
    }

    
    /* Les quatre autres factions sont récupérées depuis leurs pages natives.
       La couleur vient donc toujours du réglage actuel du groupe dans Forumactif. */
    var bannerContainer = document.querySelector('.ttc-group-page .ttc-group-other-banners');
    if (!bannerContainer) return;

    var factions = [
        { id: '2', name: 'Bleus', url: '/g2-les-bleu' },
        { id: '10', name: 'Roses', url: '/g10-les-roses' },
        { id: '7', name: 'Rouges', url: '/g7-les-rouges' },
        { id: '3', name: 'Verts', url: '/g3-les-verts' },
        { id: '8', name: 'Violets', url: '/g8-les-violets' }
    ];
    var currentMatch = window.location.pathname.match(/\\/g(\\d+)(?:-|$)/i);
    var currentGroupId = currentMatch ? currentMatch[1] : null;

    function readGroupColor(sourceDocument) {
        var colorSelectors = [
            '.ttc-group-hero h1 .usr_grp_clr',
            '.ttc-group-hero h1 [style*="color"]',
            '.ttc-group-member-name .usr_grp_clr',
            '.ttc-group-member-name a[style*="color"]',
            '.ttc-group-page .usr_grp_clr'
        ];

        for (var index = 0; index < colorSelectors.length; index++) {
            var source = sourceDocument.querySelector(colorSelectors[index]);
            if (!source) continue;

            var inlineColor = source.style && source.style.color;
            if (inlineColor) return inlineColor;

            var colorAttribute = source.getAttribute('color');
            if (colorAttribute) return colorAttribute;
        }
        return null;
    }

    var otherFactions = factions.filter(function (faction) {
        return faction.id !== currentGroupId;
    });

    Promise.all(otherFactions.map(function (faction) {
        return fetch(faction.url, { credentials: 'same-origin', cache: 'no-store' })
            .then(function (response) {
                if (!response.ok) throw new Error('Page de groupe indisponible : ' + faction.name);
                return response.text();
            })
            .then(function (html) {
                var parsedPage = new DOMParser().parseFromString(html, 'text/html');
                return { faction: faction, color: readGroupColor(parsedPage) };
            })
            .catch(function (error) {
                if (window.console && console.warn) console.warn(error);
                return null;
            });
    })).then(function (results) {
        results.forEach(function (result) {
            if (!result || !result.color) return;

            var banner = document.createElement('span');
            banner.className = 'ttc-group-other-banner';
            banner.style.setProperty('--ttc-other-group-color', result.color);
            banner.setAttribute('role', 'img');
            banner.setAttribute('aria-label', 'Couleur du groupe ' + result.faction.name);
            banner.title = result.faction.name;
            bannerContainer.appendChild(banner);
        });
    });
})();
