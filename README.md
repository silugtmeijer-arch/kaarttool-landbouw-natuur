# Natuurondernemer NL (NNL)

Prototype webkaart die open PDOK-kaartlagen (BRP, bodem, grondwater, geomorfologie, AHN, NNN, Natura 2000) over elkaar legt, gericht op advies over landgebruik en het gesprek tussen boeren en terreinbeheerders. Open `index.html` in een browser.

## Gebiedsanalyse Catalonië (GAC)

`catalunya/index.html` is een Catalaanse versie (prototype) met open lagen van ICGC, IDEC/Generalitat, SIGPAC en Catastro: SIGPAC-percelen met gebruik en helling, landbouwgeschiktheid, bodemkaart, LiDAR-reliëf en vegetatiehoogte, bodembedekking 2009-2024, historische luchtfoto's vanaf 1945, bosvoorraad en koolstof, bosbeheer, Natura 2000, PEIN en water. Klik geeft info per laag plus kansen (begrazing tegen brand, bosbeheer en koolstof, erosie, beschermde natuur). Start in de Muga-vallei (Albanyà), het gebied van Pioneers of Our Time. De kaartpositie staat in de url (`#lat,lon,zoom`).

## Cursusversie (HAS, ondernemen met natuur)

`cursus/` is een bevroren kopie van NNL van 17 december 2026 voor de cursus en de thuisopdracht M2 en M3 (2026-2027). Live op `/cursus/`. Doorontwikkeling gebeurt in de hoofdmap; de cursusmap alleen bewust bijwerken.

Extra in de cursusversie (`cursus/cursus.js`): reliëf uit AHN (DTM of DSM 0,5 m via de PDOK WCS) met dynamische kleuren, schaduw en hoogtelijnen; dwarsdoorsnede tekenen met hoogteprofiel, statistieken, CSV en een afbeelding voor het verslag; een paneel Thuisopdracht M2 en M3 dat per opdracht de juiste kaarten aanzet, met de bronnen uit bijlage 1 en de boorstaat (bijlage 2) als Word-bestand.
