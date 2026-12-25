// Relie le défilement, les commandes et la scène. Les mesures viennent de reel/lac-mead.json, les applications de ../data/store.json.
import { charger, nomMois, nomJour, pression, poussee, puissance, rejouer1983, CRETE } from "./lac.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], reduit = matchMedia("(prefers-reduced-motion: reduce)").matches, CLE = "barrages-store-decouvrir-theme";
const nb = (v, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }), borne = (a, b, v) => Math.min(b, Math.max(a, v)), ins = "\u00a0";
const texte = (s, t) => { const e = typeof s === "string" ? $(s) : s; if (e.textContent !== t) e.textContent = t; };
let scene = null;

function theme(sombre) { document.documentElement.dataset.theme = sombre ? "sombre" : "clair"; texte("#theme", sombre ? "Thème clair" : "Thème sombre"); $('meta[name="theme-color"]').content = sombre ? "#0e1b21" : "#eceeea"; scene?.theme(sombre); }
$("#theme").addEventListener("click", () => { const s = document.documentElement.dataset.theme !== "sombre"; theme(s); try { localStorage.setItem(CLE, s ? "sombre" : "clair"); } catch {} });
for (const n of $$(".js")) n.hidden = false;
theme(document.documentElement.dataset.theme === "sombre");

/* ---- Mesures ---- */
const mesures = await charger().catch(() => null);
const DEBUT = mesures?.premier ?? 1, FIN = mesures ? mesures.niveau.findLastIndex((v) => v !== null) : 2;
const etat = { mois: FIN, niveau: 316, coupe: 0, essai: null, debit: 600 };
const barre = (i) => i.style.setProperty("--p", `${(100 * (i.value - i.min)) / (i.max - i.min)}%`);

/* ---- 1. Quatre-vingt-onze ans de niveau ---- */
const frise = $("#mois"); let lecture = false, tete = 0;
const PHOTOS = [["1935-05-face-amont", "22 mai 1935", 0, 60], ["1941-08-evacuateur", "12 août 1941", 60, 330], ["1983-07-evacuateur", "27 juillet 1983", 330, 800], ["2026-04-tours", "24 avril 2026", 800, 9999]];
function allerMois(i, vite) {
  etat.mois = i = borne(DEBUT, FIN, Math.round(i)); etat.niveau = mesures.niveau[i] ?? etat.niveau; frise.value = i;
  frise.setAttribute("aria-valuetext", `${nomMois(i)}, ${nb(etat.niveau, 1)} mètres`); texte("#date", nomMois(i)); texte("#h-niveau", nb(etat.niveau, 1)); texte("#h-crete", nb(CRETE - etat.niveau, 1));
  const x = (100 * (i - DEBUT)) / (FIN - DEBUT); $("#curseur").style.left = `${x}%`;
  const p = PHOTOS.find(([, , a, b]) => i >= a && i < b), img = $("#temoin img"); if (img.dataset.nom !== p[0]) { img.dataset.nom = p[0]; img.src = `reel/${p[0]}.webp`; img.alt = `Le barrage Hoover photographié le ${p[1]}`; texte("#temoin figcaption", `Photo du ${p[1]}`); }
  if (etat.essai === null) montrerEau(etat.niveau); if (!vite) scene?.vivre(2500); actualiser();
}
function tracerFrise() {
  const Y = (v) => 100 - ((v - 200) / (CRETE - 200)) * 100, pts = []; for (let i = DEBUT; i <= FIN; i++) if (mesures.niveau[i] !== null) pts.push(`${(((i - DEBUT) / (FIN - DEBUT)) * 1000).toFixed(1)} ${Y(mesures.niveau[i]).toFixed(2)}`);
  $("#f-aire").setAttribute("d", `M0 100L${pts.join("L")}L1000 100Z`); $("#f-ligne").setAttribute("d", `M${pts.join("L")}`);
}
function jouer(oui) { lecture = oui; texte("#rejouer", oui ? "Arrêter" : "Rejouer les 91 ans"); if (oui) { if (etat.mois >= FIN) tete = DEBUT; else tete = etat.mois; scene?.demander(); } }
if (mesures) {
  frise.min = DEBUT; frise.max = FIN; tracerFrise();
  frise.addEventListener("input", () => { jouer(false); allerMois(+frise.value); });
  $("#rejouer").addEventListener("click", () => (reduit ? allerMois(etat.mois >= FIN ? DEBUT : etat.mois + 60) : jouer(!lecture))); if (reduit) texte("#rejouer", "Avancer de 5 ans");
  for (const b of $$("[data-mois]")) b.addEventListener("click", () => { jouer(false); allerMois(b.dataset.mois === "fin" ? FIN : +b.dataset.mois); });
}

/* ---- 2. Étapes liées au défilement ---- */
const N = (i) => mesures?.niveau[i] ?? 316;
const VUES = { // x y z : point visé ; az el d : position de la caméra ; dx dy : place laissée au texte
  accueil: () => ({ x: -7, y: 14, z: -4, az: -1.12, el: 0.5, d: 98, coupe: 56, beton: 1, niveau: etat.niveau, anneau: 1, dx: 0, dy: 0.05 }),
  fouille: () => ({ x: 3, y: 9, z: -1, az: 1.15, el: 0.74, d: 88, coupe: 56, beton: 0, niveau: 197, anneau: 0, dx: 0.17 }),
  colonnes: () => ({ x: 7, y: 11, z: 0, az: 1.12, el: 0.66, d: 66, coupe: 56, beton: 0.66, niveau: 197, anneau: 0, dx: 0.17 }),
  remplir: () => ({ x: -4, y: 11, z: -1, az: -1.25, el: 0.5, d: 84, coupe: 56, beton: 1, niveau: N(4), anneau: 0, dx: 0.17 }),
  couper: () => ({ x: -10, y: 13, z: -4, az: -0.34, el: 0.36, d: 116, coupe: etat.coupe, beton: 1, niveau: etat.niveau, anneau: 1, dx: 0.14 }),
  mesurer: () => ({ x: 9, y: 10.5, z: 0, az: 0, el: 0.05, d: 74, coupe: 0, beton: 1, niveau: etat.niveau, anneau: 1, dx: 0.15, cotes: 1 }),
  pousser: () => ({ x: -1, y: 11, z: 0, az: -0.12, el: 0.08, d: 74, coupe: 0, beton: 1, niveau: etat.essai ?? etat.niveau, anneau: 1, dx: 0.15, pression: 1 }),
  turbiner: () => ({ x: 9, y: 11, z: -3, az: 0.42, el: 0.42, d: 82, coupe: 0, beton: 1, niveau: etat.essai ?? etat.niveau, anneau: 1, dx: 0.17, conduite: 1 }),
  piloter: () => ({ x: -9, y: 15, z: -4, az: -0.42, el: 0.28, d: 92, coupe: 0, beton: 1, niveau: partie ? partie.niveaux.at(-1) : N(575), anneau: 1, dx: 0, dy: 0.13 }),
};
const etapes = $$(".etape"); let courante = null;
const complet = (nom) => ({ pression: 0, conduite: 0, cotes: 0, dy: 0, ...VUES[nom]() });
function actualiser() {
  if (!scene) return;
  const m = innerHeight / 2, c = etapes.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  let i = c.findIndex((y) => y > m); i = i < 0 ? etapes.length : i;
  let v; if (i === 0) v = complet(etapes[0].dataset.vue); else if (i === etapes.length) v = complet(etapes.at(-1).dataset.vue);
  else { let f = (m - c[i - 1]) / (c[i] - c[i - 1]); f = borne(0, 1, (f - 0.22) / 0.56); f = reduit ? Math.round(f) : f * f * (3 - 2 * f); const a = complet(etapes[i - 1].dataset.vue), b = complet(etapes[i].dataset.vue); v = {}; for (const k in a) v[k] = a[k] + (b[k] - a[k]) * f; }
  if (innerWidth < 821) { v.dy = v.dx ? 0.21 : -0.05; v.dx = 0; }
  const proche = etapes[c.reduce((p, y, k) => (Math.abs(y - m) < Math.abs(c[p] - m) ? k : p), 0)].dataset.vue; if (proche !== courante) { courante = proche; scene.recentrer(); document.documentElement.dataset.etape = proche; }
  scene.viser(v);
}
addEventListener("scroll", actualiser, { passive: true }); addEventListener("resize", actualiser);

$("#coupe").addEventListener("input", (e) => { etat.coupe = -e.target.value / 10; barre(e.target); texte("#coupe-v", +e.target.value === 0 ? "dans l’axe du barrage" : `${nb(Math.abs(e.target.value))}${ins}m ${e.target.value > 0 ? "vers l’Arizona" : "vers le Nevada"}`); actualiser(); });
function essai(n) { etat.essai = n; montrerEau(n); scene?.vivre(1500); actualiser(); }
function montrerEau(n) { $("#eau").value = n; barre($("#eau")); texte("#eau-v", `${nb(n, 1)}${ins}m`); texte("#p-mpa", nb(pression(n), 2)); texte("#p-tonnes", nb((pression(n) * 1e6) / 9.81 / 1000)); texte("#p-poussee", nb((poussee(n) * 1e6) / 9.81 / 1000)); energie(); }
$("#eau").addEventListener("input", (e) => essai(+e.target.value));
for (const b of $$("[data-eau]")) b.addEventListener("click", () => essai(+b.dataset.eau));
function energie() { const n = etat.essai ?? etat.niveau, p = puissance(etat.debit, n); texte("#debit-v", `${nb(etat.debit)}${ins}m³/s`); texte("#e-mw", nb(p)); texte("#e-calcul", `9,81 × ${nb(etat.debit)} m³/s × ${nb(n - 197)} m × 0,9`); $("#e-jauge").style.width = `${(100 * p) / 2080}%`; }
$("#debit").addEventListener("input", (e) => { etat.debit = +e.target.value; barre(e.target); energie(); scene?.debit(etat.debit / 1300); scene?.vivre(5000); });

/* ---- 3. Aux commandes en 1983 ---- */
let partie = null, enJeu = false, reste = 0; const lacher = $("#lacher");
function tracerPartie() {
  const X = (j) => (j / 364) * 1000, Yn = (n) => 100 - ((n - 340) / (377 - 340)) * 100, ch = (t) => t.map((n, j) => `${j ? "L" : "M"}${X(j).toFixed(1)} ${borne(0, 100, Yn(n)).toFixed(2)}`).join("");
  $("#j-crete").setAttribute("d", `M0 ${Yn(CRETE).toFixed(2)}H1000`); $("#j-vrai").setAttribute("d", ch(mesures.an1983.niveau)); $("#j-vous").setAttribute("d", partie ? ch(partie.niveaux) : "");
}
function afficherPartie() {
  const j = partie.jour, n = partie.niveaux.at(-1); texte("#j-date", nomJour(j)); texte("#j-niveau", `${nb(n, 1)}${ins}m`); texte("#j-entree", `${nb(Math.max(0, partie.arrivee[j]))}${ins}m³/s`); texte("#j-marge", `${nb(CRETE - n, 1)}${ins}m`); tracerPartie();
}
function commencer() { partie = rejouer1983(mesures); enJeu = !reduit; reste = 0; $("#resultat").hidden = true; $("#consigne").hidden = false; texte("#commencer", "Recommencer l’année"); texte("#pause", "Pause"); $("#pause").hidden = reduit; $("#dix").hidden = false; afficherPartie(); scene?.vivre(500); actualiser(); }
function jours(n) {
  for (; n > 0 && !partie.fini; n--) partie.avancer(+lacher.value); afficherPartie();
  if (partie.fini) {
    enJeu = false; const b = partie.bilan(), mieux = [b.haut[0] < b.haut[1] - 0.05, b.fort[0] < b.fort[1], b.reste[0] > b.reste[1]].filter(Boolean).length;
    texte("#verdict", partie.deborde ? `Le ${nomJour(partie.jour)}, le lac atteint la crête du barrage. En vrai, il s’était arrêté 1,9${ins}m plus bas.` : `Vous faites mieux que la vraie année 1983 sur ${mieux} point${mieux > 1 ? "s" : ""} sur 3.`);
    for (const [id, [v, r], u, d] of [["haut", b.haut, "m", 1], ["fort", b.fort, "m³/s", 0], ["reste", b.reste, "km³", 1]]) { texte(`#r-${id}`, `${nb(v, d)}${ins}${u}`); texte(`#r-${id}-vrai`, `${nb(r, d)}${ins}${u}`); }
    $("#resultat").hidden = false; $("#consigne").hidden = true; $("#pause").hidden = $("#dix").hidden = true;
  }
  actualiser();
}
if (mesures) {
  tracerPartie(); $("#commencer").addEventListener("click", commencer); $("#dix").addEventListener("click", () => jours(10));
  $("#pause").addEventListener("click", () => { enJeu = !enJeu; texte("#pause", enJeu ? "Pause" : "Reprendre"); scene?.demander(); });
  lacher.addEventListener("input", () => { barre(lacher); texte("#lacher-v", `${nb(+lacher.value)}${ins}m³/s`); });
}
function avantImage(dt) { // appelé à chaque image ; renvoie vrai tant que quelque chose avance
  if (lecture && courante === "accueil") { tete += dt * 110; allerMois(tete, true); if (tete >= FIN) jouer(false); return true; }
  if (enJeu && courante === "piloter") { reste += dt * 12; const n = Math.floor(reste); if (n) { reste -= n; jours(n); } return true; }
  return false;
}
for (const i of [$("#coupe"), $("#eau"), $("#debit"), lacher]) barre(i);
if (mesures) { allerMois(reduit ? FIN : DEBUT, true); }

/* ---- 4. Deux dates, un même point de vue ---- */
$("#volet").addEventListener("input", (e) => { $(".comparer").style.setProperty("--v", `${e.target.value}%`); e.target.setAttribute("aria-valuetext", `${100 - e.target.value} % de la photo de 1983 visible`); });

/* ---- 5. Le vrai catalogue ---- */
const lien = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
const noeud = (b, t, o = {}) => Object.assign(document.createElement(b), { textContent: t, ...o });
async function catalogue() {
  const r = await fetch("../data/store.json"); if (!r.ok) return; const d = await r.json(); if (!Array.isArray(d.apps)) return;
  for (const a of d.apps) {
    let li = $(`#applis [data-id="${CSS.escape(a.id)}"]`); const u = lien(a.liveUrl), c = lien(a.repoUrl);
    if (!li) { li = noeud("li", ""); li.dataset.id = a.id; const p = noeud("p", "", { className: "liens" }); if (u) p.append(noeud("a", "Ouvrir l’application", { href: u, className: "bouton" })); if (c) p.append(noeud("a", "Code source", { href: c })); const v = noeud("div", "", { className: "corps" }); v.append(noeud("h3", a.name), noeud("p", a.tagline, { className: "accroche" }), p); li.append(v); $("#applis").append(li); continue; }
    texte(li.querySelector("h3"), a.name); texte(li.querySelector(".accroche"), a.tagline); if (u) li.querySelector(".bouton").href = u; if (c) li.querySelector(".liens a:last-child").href = c;
  }
}
catalogue().catch(() => {});
$("#copier").addEventListener("click", async () => { const b = $("#copier"); try { await navigator.clipboard.writeText($("#adresse").textContent); texte(b, "Adresse copiée"); } catch { getSelection().selectAllChildren($("#adresse")); texte(b, "Sélectionnée, à copier"); } setTimeout(() => texte(b, "Copier l’adresse"), 2500); });

/* ---- Mise en route : le texte d'abord, la 3D ensuite ---- */
try {
  const { creerScene } = await import("./scene.js"); scene = await creerScene($("#scene"), { reduit, avantImage });
  const et = Object.fromEntries($$("[data-ancre]").map((e) => [e.dataset.ancre, e]));
  scene.poser = (id, x, y, tranche, c) => { const e = et[id]; if (!e) return; const o = { niveau: tranche ? 1 : 0, hauteur: c.cotes, base: c.cotes, crete: c.cotes, pied: c.pression, tour: c.conduite, usine: c.conduite }[id] ?? 0; e.style.opacity = o; e.style.visibility = o < 0.05 ? "hidden" : "visible"; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; if (id === "niveau") texte(e, `${nb(c.niveau, 1)}${ins}m`); };
  document.documentElement.classList.add("prete"); theme(document.documentElement.dataset.theme === "sombre"); scene.debit(etat.debit / 1300); actualiser();
  $("#gauche").onclick = () => scene.tourner(-0.35); $("#droite").onclick = () => scene.tourner(0.35);
  if (!reduit && mesures && scrollY < 100) { allerMois(DEBUT, true); setTimeout(() => etat.mois === DEBUT && jouer(true), 500); }
} catch (e) { $("#sans3d").hidden = false; $("#tourner").hidden = true; if (mesures) allerMois(FIN, true); if (!reduit) { let t = performance.now(); courante = "accueil"; setInterval(() => { const n = performance.now(), d = (n - t) / 1000; t = n; if (enJeu) { courante = "piloter"; avantImage(d); } else if (lecture) { courante = "accueil"; avantImage(d); } }, 80); } }
document.documentElement.dataset.pret = "oui";
