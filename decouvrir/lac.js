// Mesures officielles du lac Mead et calculs de la page. Aucun affichage : ce fichier se teste seul.
export const CRETE = 375.5, FONDATION = 154.1, LIT = 197, BASE = 201, EPAIS_CRETE = 13.7, PLEINE_PUISSANCE = 2080;
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const nomMois = (i) => `${MOIS[i % 12]} ${1935 + Math.floor(i / 12)}`;
export const nomJour = (j) => { const d = new Date(Date.UTC(1983, 0, 1 + j)); return `${d.getUTCDate() === 1 ? "1er" : d.getUTCDate()} ${MOIS[d.getUTCMonth()]} 1983`; };

/* ---- Hydrostatique et énergie ---- */
export const pression = (niveau) => (9.81 * Math.max(0, niveau - LIT)) / 1000; // MPa au pied, au niveau de l'ancien lit
export const poussee = (niveau) => (9.81 * Math.max(0, niveau - LIT) ** 2) / 2 / 1000; // MN par mètre de barrage
export const puissance = (debit, niveau) => Math.min(PLEINE_PUISSANCE, (9.81 * debit * Math.max(0, niveau - LIT) * 0.9) / 1000); // MW

export async function charger() {
  const r = await fetch("reel/lac-mead.json"); if (!r.ok) throw new Error("mesures absentes");
  const d = await r.json(), n = d.niveau_dm.map((v) => (v === null ? null : v / 10));
  return { ...d, niveau: n, premier: n.findIndex((v) => v !== null) };
}

/* ---- 1983 : mêmes arrivées d'eau, autre pilote ---- */
export function rejouer1983(d) {
  const { niveau, volume_hm3: vol, sortie } = d.an1983, courbe = d.courbe; // [niveau en m, volume en hm³], tirés des mesures
  const lire = (v) => { let i = 1; while (i < courbe.length - 1 && courbe[i][1] < v) i++; const [a, p] = courbe[i - 1], [b, q] = courbe[i]; return a + ((v - p) * (b - a)) / (q - p); };
  const ecart = niveau.map((n, j) => n - lire(vol[j])); // l'écart de lecture du jour, pour repartir du vrai niveau
  const arrivee = vol.map((v, j) => (j ? ((v - vol[j - 1]) * 1e6) / 86400 + sortie[j] : sortie[0]));
  const partie = { jour: 0, volume: vol[0], niveaux: [niveau[0]], sorties: [sortie[0]], arrivee, fini: false, deborde: false };
  partie.avancer = (debit) => {
    if (partie.fini) return; const j = ++partie.jour;
    partie.volume = Math.max(courbe[0][1], partie.volume + ((arrivee[j] - debit) * 86400) / 1e6);
    const n = lire(partie.volume) + ecart[j]; partie.niveaux.push(Math.min(CRETE, n)); partie.sorties.push(debit);
    if (n >= CRETE) { partie.deborde = partie.fini = true; } if (j === niveau.length - 1) partie.fini = true;
  };
  partie.bilan = () => {
    const max = (t) => t.reduce((a, b) => Math.max(a, b)); // le vrai 1983 en regard
    return { haut: [max(partie.niveaux), max(niveau)], fort: [max(partie.sorties.slice(1)), max(sortie)], reste: [partie.volume / 1000, vol.at(-1) / 1000] };
  };
  return partie;
}
