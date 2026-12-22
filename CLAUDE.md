# Werken in deze repo

Deze repo is openbaar en main staat via GitHub Pages direct live. Werk op een branch met een pull request; de eigenaar beslist over samenvoegen. Zet hier geen adressen van boerderijen, klantgegevens, sleutels of interne plannen neer.

## Indeling
- `/`: Natuurondernemer NL (NNL). Gewone JavaScript, geen bouwstap.
- `catalunya/`: Gebiedsanalyse Catalonië (GAC), in vier talen.
- `cursus/`: bevroren kopie voor een opleiding. Niet wijzigen, tenzij de opdracht de cursus noemt.
- `regels.js`: punten, waarden en drempels van de eco-regeling per jaar, met bron. Zet zulke bedragen niet in andere scripts.
- `lib/`: bibliotheken van derden, lokaal meegeleverd. Laad niets van een externe CDN.
- `data/` en `tools/`: kaartbestanden en de scripts die ze maken.
- `proxy/`: Cloudflare Worker die de overheidssleutels bewaart. Wijzigingen worden daar met de hand geplaatst.

## Regels
- De scripts delen `window.KT` en hangen af van de volgorde in `index.html`. Verhoog `?v=` van elk script dat je wijzigt.
- Beperk nieuwe CSS tot het eigen onderdeel, bijvoorbeeld `#layers .lay` en niet `.lay`. Dezelfde klassen staan ook in Mijn bedrijf, de simulatie en het analysevenster.
- `bedrijf.js`, `sim.js` en `analyse.js` bestaan ook in GAC. Kijk bij een fout of die daar ook zit en meld het als je hem daar niet oplost.
- Nieuwe tekst in GAC gaat via `T()`, met vertalingen in `i18n-ui.js` of `i18n-inhoud.js`.
- Zet bij een bedrag of regel in de code de bron en het jaar.
- Een kaartdienst kan uitvallen. De rest van de kaart moet dan blijven werken.

## Controle
Draai `node tools/controle.js .` voor elke pull request. Los een fout op; schakel geen controle uit. Alleen de bevroren cursusversie laadt Leaflet nog van unpkg. Is dat geblokkeerd, haal dan `leaflet@1.9.4` met `npm pack` op, pak het uit als `<map>/leaflet` en geef `<map>` mee als `LEAFLET_DIR`.
De controle zet de kaartdiensten uit. Controleer een nieuwe of gewijzigde kaartlaag dus apart met een echte aanvraag, en maak een Word-verslag als je het verslag raakt.
