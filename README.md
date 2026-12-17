# Natuurondernemer NL (NNL)

Prototype webkaart die open PDOK-kaartlagen (BRP, bodem, grondwater, geomorfologie, AHN, NNN, Natura 2000) over elkaar legt, gericht op advies over landgebruik en het gesprek tussen boeren en terreinbeheerders. Open `index.html` in een browser.

## Gebiedsanalyse Catalonië (GAC)

`catalunya/index.html` is een Catalaanse versie (prototype) met open lagen van ICGC, IDEC/Generalitat, SIGPAC en Catastro: SIGPAC-percelen met gebruik en helling, landbouwgeschiktheid, bodemkaart, LiDAR-reliëf en vegetatiehoogte, bodembedekking 2009-2024, historische luchtfoto's vanaf 1945, bosvoorraad en koolstof, bosbeheer, Natura 2000, PEIN en water. Klik geeft info per laag plus kansen (begrazing tegen brand, bosbeheer en koolstof, erosie, beschermde natuur). Start in de Muga-vallei (Albanyà), het gebied van Pioneers of Our Time. De kaartpositie staat in de url (`#lat,lon,zoom`).

**Dashboard (zoals NNL).** Onder *Mijn bedrijf* (`catalunya/bedrijf.js`) klik je SIGPAC-percelen aan (consultadienst `recinfobypoint`, geeft vorm en kenmerken), teken je ze in of importeer je GeoJSON (WGS84 of UTM 31N) of KML; opslag in `localStorage` (`gac-bedrijf`). *Simulatie beheer* (`catalunya/sim.js`) toetst per perceel een maatregel aan het SIGPAC-gebruik, de Spaanse eco-regelingen (FEGA-bedragen 2025, degressief per drempel), de agromilieusteun van de Generalitat (PEPAC 2023-2027), de steun voor kuddes in brandzones (schatting), autochtone rassen en Natura 2000/PEIN, met verkeerslicht, premies, inkomensgat en "wat wint het gebied". *Analyseer mijn bedrijf* (`catalunya/analyse.js`) bevraagt per perceel ca. 16 meetpunten, geeft een richting per perceel en maakt via `KT.verslag` (`catalunya/verslag.js`) één Word-verslag per bedrijf en perceel.
