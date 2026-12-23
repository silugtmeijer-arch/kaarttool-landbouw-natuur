# Natuurondernemer NL (NNL)

Prototype webkaart die open PDOK-kaartlagen (BRP, bodem, grondwater, geomorfologie, AHN, NNN, Natura 2000) over elkaar legt, gericht op advies over landgebruik en het gesprek tussen boeren en terreinbeheerders. Open `index.html` in een browser.

## Gebiedsanalyse Catalonië (GAC)

`catalunya/index.html` is een Catalaanse versie (prototype) met open lagen van ICGC, IDEC/Generalitat, SIGPAC en Catastro: SIGPAC-percelen met gebruik en helling, landbouwgeschiktheid, bodemkaart, LiDAR-reliëf en vegetatiehoogte, bodembedekking 2009-2024, historische luchtfoto's vanaf 1945, bosvoorraad en koolstof, bosbeheer, Natura 2000, PEIN en water. Klik geeft info per laag plus kansen (begrazing tegen brand, bosbeheer en koolstof, erosie, beschermde natuur). Start in de Muga-vallei (Albanyà), het gebied van Pioneers of Our Time. De kaartpositie staat in de url (`#lat,lon,zoom`).

**Dashboard (zoals NNL).** Onder *Mijn bedrijf* (`catalunya/bedrijf.js`) klik je SIGPAC-percelen aan (consultadienst `recinfobypoint`, geeft vorm en kenmerken), teken je ze in of importeer je GeoJSON (WGS84 of UTM 31N) of KML; opslag in `localStorage` (`gac-bedrijf`). *Simulatie beheer* (`catalunya/sim.js`) toetst per perceel een maatregel aan het SIGPAC-gebruik, de Spaanse eco-regelingen (FEGA-bedragen 2025, degressief per drempel), de agromilieusteun van de Generalitat (PEPAC 2023-2027), de steun voor kuddes in brandzones (schatting), autochtone rassen en Natura 2000/PEIN, met verkeerslicht, premies, inkomensgat en "wat wint het gebied". *Analyseer mijn bedrijf* (`catalunya/analyse.js`) bevraagt per perceel ca. 16 meetpunten, geeft een richting per perceel en maakt via `KT.verslag` (`catalunya/verslag.js`) één Word-verslag per bedrijf en perceel.

## Cursusversie (HAS, ondernemen met natuur)

`cursus/` is een bevroren kopie van NNL van 17 december 2026 voor de cursus en de thuisopdracht M2 en M3 (2026-2027). Live op `/cursus/`. Doorontwikkeling gebeurt in de hoofdmap; de cursusmap alleen bewust bijwerken.

Extra in de cursusversie (`cursus/cursus.js`): reliëf uit AHN (DTM of DSM 0,5 m via de PDOK WCS) met dynamische kleuren, schaduw en hoogtelijnen; dwarsdoorsnede tekenen met hoogteprofiel, statistieken, CSV en een afbeelding voor het verslag; een paneel Thuisopdracht M2 en M3 dat per opdracht de juiste kaarten aanzet, met de bronnen uit bijlage 1 en de boorstaat (bijlage 2) als Word-bestand.

## Gebiedsprocessen (laag "Gebiedsprocessen: wat loopt waar")
- Bron: `data/gebiedsprocessen-bron.json`, met per gebied programma, trekker, stand, doelen, geld en bronnen (pdf's en websites van rijk en provincies).
- Kaart: `data/gebiedsprocessen.geojson`, gemaakt met `python3 tools/bouw_gebiedsprocessen.py <map>` uit PDOK-gemeentegrenzen, provinciegrenzen en Natura 2000 (EPSG:28992, zie het script).
- Veel provincies hebben alleen een pdf-kaart; de begrenzing is dan benaderd en staat gestippeld op de kaart.

## Natuurbeheerplan per provincie

- 11 van de 12 provincies staan in de kaart "Natuurambitie provincie". Limburg gaat via de tussenserver (`/limburg`, geen CORS bij de bron).
- Noord-Brabant heeft geen open kaartdienst: `data/nb-ambitie.geojson` en `data/nb-anlb.geojson` zijn vereenvoudigde kopieën van de downloads op atlas.brabant.nl (`python3 tools/bouw_brabant.py`), getekend door `brabant.js`.
- Drenthe zet ook de downloads achter een inlog (december 2026) en ontbreekt dus.

## Eco-regeling

Punten, waarden en drempels voor 2026 en 2027 staan met bron in `regels.js` en zijn op 22 december 2026 nagekeken bij RVO.

## Controle

`node tools/controle.js .` test syntaxis, testcode, sleutels, de drie kaarten op desktop en mobiel, en de berekening van de eco-regeling. Draait ook bij elke pull request.

## Zones rond Natura 2000

- `data/n2000-zones.geojson`: voorgestelde zones van 500 of 1000 m rond 120 gebieden uit de voorlopige kabinetslijst (juni 2026; sinds november 2026 mogen provincies een eigen plan indienen), gemaakt met `python3 tools/bouw_n2000_zones.py` (lijst in `tools/n2000_zones_lijst.txt`). Kaart en klik in `zones.js`.
