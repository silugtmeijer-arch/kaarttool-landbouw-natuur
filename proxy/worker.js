// Kleine tussenserver (Cloudflare Worker) voor Natuurondernemer NL.
// Zet de geheime API-sleutels erbij, zodat ze nooit in de openbare site of repo staan,
// en voegt CORS toe voor diensten die de browser niet rechtstreeks mag aanroepen.
//
// Geheimen (in Cloudflare: Worker > Settings > Variables and Secrets, type Secret):
//   DSO_KEY  sleutel "De diverse data en services van DSO"
//   RP_KEY   sleutel "Ruimtelijke plannen (V4)"
// Variabele (geen geheim):
//   DSO_OMGEVING  "pre" (standaard, past bij een PRE-sleutel) of "prod"
//
// Routes:
//   /dso/<pad>      -> DSO publieke API's (o.a. omgevingsdocumenten/api/presenteren/v8/...)
//   /rp/<pad>       -> Ruimtelijke plannen opvragen v4
//   /limburg?<wms>  -> WMS provincie Limburg (geen CORS bij de bron)
//   /status         -> welke sleutels er zijn en of DSO op pre of prod staat (geen geheimen)
// Alleen lezen: GET, en POST alleen voor zoekvragen (pad eindigt op _zoek).

const HERKOMST = ['https://silugtmeijer-arch.github.io', 'http://localhost:8765'];
const BRON = {
  dso: env => (env.DSO_OMGEVING === 'prod' ? 'https://service.omgevingswet.overheid.nl/publiek/' : 'https://service.pre.omgevingswet.overheid.nl/publiek/'),
  rp: () => 'https://ruimte.omgevingswet.overheid.nl/ruimtelijke-plannen/api/opvragen/v4/',
  limburg: () => 'https://portal.prvlimburg.nl/geodata/wms',
};
const SLEUTEL = { dso: env => env.DSO_KEY, rp: env => env.RP_KEY, limburg: () => null };

// Rem op misbruik, per bezoeker per minuut. De teller staat in het geheugen van de Worker en geldt dus
// per Cloudflare-locatie en bij benadering. Limburg levert kaarttegels en krijgt daarom meer ruimte.
const PER_MINUUT = { dso: 120, rp: 120, limburg: 900 };
let minuut = 0, teller = new Map();
function teVeel(req, dienst) {
  const nu = Math.floor(Date.now() / 60000);
  if (nu !== minuut) { minuut = nu; teller = new Map(); }
  const wie = dienst + '|' + (req.headers.get('CF-Connecting-IP') || 'onbekend');
  const n = (teller.get(wie) || 0) + 1;
  teller.set(wie, n);
  return n > PER_MINUUT[dienst];
}

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': HERKOMST.includes(o) ? o : HERKOMST[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Content-Crs, Accept-Crs',
    'Access-Control-Expose-Headers': 'Content-Crs',
    'Vary': 'Origin',
  };
}

export default {
  async fetch(req, env) {
    const h = cors(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    const [, dienst, ...rest] = url.pathname.split('/');
    if (dienst === 'status') return Response.json({ dso: env.DSO_KEY ? (env.DSO_OMGEVING === 'prod' ? 'prod' : 'pre') : null, rp: !!env.RP_KEY }, { headers: h });
    if (!BRON[dienst]) return new Response('Onbekende route', { status: 404, headers: h });
    const pad = rest.join('/');
    if (pad.includes('..')) return new Response('Ongeldig pad', { status: 400, headers: h });
    if (!(req.method === 'GET' || (req.method === 'POST' && /_zoek$/.test(pad))))
      return new Response('Alleen lezen', { status: 405, headers: h });
    // Diensten met een sleutel alleen voor de eigen site. Limburg heeft geen sleutel, en kaartbeelden sturen geen Origin mee.
    if (dienst !== 'limburg' && !HERKOMST.includes(req.headers.get('Origin') || '')) return new Response('Alleen voor Natuurondernemer NL', { status: 403, headers: h });
    if (teVeel(req, dienst)) return new Response('Te veel verzoeken, probeer het over een minuut opnieuw', { status: 429, headers: { ...h, 'Retry-After': '60' } });
    const doel = BRON[dienst](env) + (dienst === 'limburg' ? '' : pad) + url.search;
    const kop = new Headers({ Accept: req.headers.get('Accept') || 'application/json' });
    ['Content-Type', 'Content-Crs', 'Accept-Crs'].forEach(k => { const v = req.headers.get(k); if (v) kop.set(k, v); });
    const sleutel = SLEUTEL[dienst](env);
    if (sleutel) kop.set('x-api-key', sleutel);
    const antw = await fetch(doel, { method: req.method, headers: kop, body: req.method === 'POST' ? await req.text() : undefined });
    const uit = new Headers(h);
    ['Content-Type', 'Content-Crs'].forEach(k => { const v = antw.headers.get(k); if (v) uit.set(k, v); });
    uit.set('Cache-Control', 'public, max-age=3600');
    return new Response(antw.body, { status: antw.status, headers: uit });
  },
};
