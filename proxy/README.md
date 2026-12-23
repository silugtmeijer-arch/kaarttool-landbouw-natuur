# Tussenserver (Cloudflare Worker)

Houdt de API-sleutels van het DSO (omgevingsplannen) en Ruimtelijke plannen geheim en geeft de kaart toegang tot diensten zonder CORS (Limburg). Zet **nooit** een sleutel in deze repo.

## Eenmalig instellen (ca. 10 minuten, gratis)
1. Maak een gratis account op dash.cloudflare.com.
2. Workers & Pages > Create > Worker > naam `nnl-proxy` > Deploy.
3. Edit code: vervang alles door de inhoud van `worker.js` > Deploy.
4. Settings > Variables and Secrets > Add:
   - `DSO_KEY` (type Secret): de DSO-sleutel uit de mail van IPLO.
   - `RP_KEY` (type Secret): de sleutel "Ruimtelijke plannen (V4)".
   - `DSO_OMGEVING` (type Text): `pre` zolang je alleen een PRE-sleutel hebt, later `prod`.
5. Geef het adres van de Worker (iets als `https://nnl-proxy.<naam>.workers.dev`) door; dat adres is geen geheim.

Gratis tegoed: 100.000 verzoeken per dag.

## Rem op misbruik
- `/dso` en `/rp` werken alleen met de Origin van de eigen site. Een script kan die kop nadoen; het houdt vooral andere websites tegen.
- Per bezoeker maximaal 120 verzoeken per minuut (Limburg 900, want dat zijn kaarttegels). Daarboven volgt een 429 met `Retry-After`. De teller is per Cloudflare-locatie en bij benadering.
- FarmBuddy en de analysescripts gebruiken deze server ook en sturen de Origin mee. Laat een script met veel aanvragen wachten na een 429.

## Bijwerken
Een wijziging in `worker.js` gaat niet vanzelf live: Edit code > alles vervangen > Deploy.
