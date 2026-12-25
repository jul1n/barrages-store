// Le canyon Noir et le barrage Hoover, à la vraie échelle : relief de l'USGS, photographie aérienne du NAIP. Une unité = 10 m.
import * as THREE from "./vendor/three.module.min.js";
import { CRETE, FONDATION, LIT, BASE } from "./lac.js";

const X0 = -82, X1 = 43, Z0 = 56, NX = 251, NZ = 225, PAS = 0.5, SOUS = -12; // grille du relief
const OX0 = -0.9, OZ0 = -16.5, ONX = 116, ONZ = 111, OPAS = 0.3; // grille de l'ouvrage
const Y = (m) => (m - 150) / 10, RAYON = 15.24, FOCALE = 26, ETAGE = 30;
const borne = (a, b, v) => Math.min(b, Math.max(a, v));
const PALETTE = { clair: { ciel: 2.0, soleil: 2.1, jour: 1 }, sombre: { ciel: 0.75, soleil: 1.0, jour: 0.45 } };
const BRUIT = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const FIN = "\n#include <colorspace_fragment>\n}";

async function lire(nom, decale) {
  const r = await fetch(`reel/${nom}`); if (!r.ok) throw new Error(nom);
  const v = new DataView(await r.arrayBuffer()), t = new Float32Array(v.byteLength / 2);
  for (let i = 0; i < t.length; i++) t[i] = v.getUint16(i * 2, true) / 100 + decale; return t;
}

export async function creerScene(hote, { reduit, avantImage }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  const [sol, ouvrage, photo] = await Promise.all([lire("relief.bin", 140), lire("ouvrage.bin", 0), new THREE.TextureLoader().loadAsync("reel/photo-aerienne.webp")]);
  photo.colorSpace = THREE.SRGBColorSpace; photo.anisotropy = 8;
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.localClippingEnabled = true;
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false;
  const el = rendu.domElement; el.setAttribute("aria-hidden", "true");
  const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOCALE, 1, 5, 900);
  const ciel = new THREE.HemisphereLight(0xffffff, 0xb9a58d, 2), soleil = new THREE.DirectionalLight(0xfff2dc, 2.1);
  soleil.position.set(-45, 80, 50); soleil.target.position.set(-10, 10, -5); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.001; soleil.shadow.normalBias = 0.25;
  Object.assign(soleil.shadow.camera, { left: -75, right: 75, top: 65, bottom: -65, near: 5, far: 220 });
  monde.add(ciel, soleil, soleil.target);
  const plan = new THREE.Plane(new THREE.Vector3(0, 0, -1), Z0), coupes = [plan];
  const u = { uT: { value: 0 }, uJour: { value: 1 }, uNiv: { value: Y(320) }, uZ: { value: Z0 }, uB: { value: 1 }, uAnneau: { value: 1 }, uQ: { value: 0.5 }, uC: { value: 0 } };

  const h0 = (x, z) => { const a = borne(0, NX - 1.001, (x - X0) / PAS), b = borne(0, NZ - 1.001, (z + Z0) / PAS), i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * NX + i; return (sol[k] * (1 - s) + sol[k + 1] * s) * (1 - t) + (sol[k + NX] * (1 - s) + sol[k + NX + 1] * s) * t; };
  const h1 = (x, z) => { const a = (x - OX0) / OPAS, i = Math.floor(a), j = Math.round((z - OZ0) / OPAS); if (i < 0 || j < 0 || i >= ONX - 1 || j >= ONZ) return 0; const p = ouvrage[j * ONX + i], q = ouvrage[j * ONX + i + 1]; return p && q ? p + (q - p) * (a - i) : p || q; };
  const bloc = (x, z) => { const s = Math.sin(Math.floor(Math.hypot(x - RAYON, z) / 1.524 + 0.01) * 127.1 + Math.floor(Math.atan2(z, RAYON - x) / 0.115 + 0.5) * 311.7) * 43758.5453; return s - Math.floor(s); }; // colonnes de 15 m, rangées en éventail
  const hz = (x, z) => { const b = (z - OZ0) / OPAS, j = Math.floor(b), p = h1(x, OZ0 + j * OPAS), q = h1(x, OZ0 + (j + 1) * OPAS); return p && q ? p + (q - p) * (b - j) : 0; };
  const leve = (x, z, b) => FONDATION + b * (CRETE - FONDATION + ETAGE + 0.5) - bloc(x, z) * ETAGE;

  /* ---- Relief ---- */
  {
    const p = new Float32Array(NX * NZ * 3), uv = new Float32Array(NX * NZ * 2), idx = [];
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) { p.set([X0 + i * PAS, Y(sol[k]), -Z0 + j * PAS], k * 3); uv.set([i / (NX - 1), 1 - j / (NZ - 1)], k * 2); if (i && j) idx.push(k - NX - 1, k - 1, k, k - NX - 1, k, k - NX); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ map: photo, clippingPlanes: coupes, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { // la bande claire laissée par l'eau quand le lac descend
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvM=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vM;uniform float uNiv,uAnneau;").replace("#include <map_fragment>", `#include <map_fragment>
        float an=uAnneau*step(vM.x,9.)*smoothstep(${Y(372.5).toFixed(2)},${Y(371.5).toFixed(2)},vM.y)*smoothstep(uNiv-.05,uNiv+.15,vM.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.61),an*.62);`);
    };
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; monde.add(o);
  }

  /* ---- Barrage et usine : surface mesurée, montée colonne par colonne ---- */
  const beton = new THREE.MeshLambertMaterial({ color: "#ded8ca", flatShading: true, clippingPlanes: coupes, side: THREE.DoubleSide });
  const monter = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float dec,pied;uniform float uB;").replace("#include <begin_vertex>", `#include <begin_vertex>
    transformed.y=max(pied,min(position.y,${Y(FONDATION).toFixed(3)}+uB*${((CRETE - FONDATION + ETAGE + 0.5) / 10).toFixed(3)}-dec*${(ETAGE / 10).toFixed(1)}));`); };
  beton.onBeforeCompile = monter;
  {
    const p = new Float32Array(ONX * ONZ * 3), dec = new Float32Array(ONX * ONZ), pied = new Float32Array(ONX * ONZ), idx = [];
    for (let j = 0, k = 0; j < ONZ; j++) for (let i = 0; i < ONX; i++, k++) { const x = OX0 + i * OPAS, z = OZ0 + j * OPAS, h = ouvrage[k], s = Y(h0(x, z)) - 0.25; p.set([x, h ? Math.max(s, Y(h)) : s, z], k * 3); dec[k] = bloc(x, z); pied[k] = s; if (i && j && Math.hypot(x - RAYON, z) < 6.5 + 0.1 * (x > RAYON) * 1e4 && (h || ouvrage[k - 1] || ouvrage[k - ONX] || ouvrage[k - ONX - 1])) idx.push(k - ONX - 1, k - 1, k, k - ONX - 1, k, k - ONX); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("dec", new THREE.BufferAttribute(dec, 1)); g.setAttribute("pied", new THREE.BufferAttribute(pied, 1)); g.setIndex(idx); g.computeVertexNormals();
    const poserBeton = (g) => { const o = new THREE.Mesh(g, beton), prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); prof.onBeforeCompile = monter; o.customDepthMaterial = prof; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; monde.add(o); };
    poserBeton(g);
    // La voûte, en éventail autour de son centre : crête exacte, parement aval mesuré
    const NA = 150, rs = [15.26, 15.24, 13.87, 13.86], vp = [], vd = [], vf = [], vi = []; for (let q = 13.5; q > 6; q -= 0.254) rs.push(q);
    const point = (a, q) => [RAYON - Math.cos(a) * q, Math.sin(a) * q], face = (a, q) => { const f = (w) => hz(...point(a, w)); if (q <= 13.3) return f(q); const m = f(13.3), n = f(12.7); return m && n ? Math.min(CRETE, m + ((m - n) / 0.6) * (q - 13.3)) : 0; };
    for (let a = 0, k = 0; a <= NA; a++) { const t = -1.4 + (2.8 * a) / NA; rs.forEach((q, n) => { const [x, z] = point(t, q), pi = Y(h0(x, z)) - 0.3, h = n === 0 ? 0 : n < 3 ? CRETE : face(t, q); vp.push(x, h ? Math.max(pi, Y(h)) : pi, z); vd.push(bloc(...point(t, Math.min(q, 15.2)))); vf.push(pi); if (a && n) vi.push(k - rs.length - 1, k - 1, k, k - rs.length - 1, k, k - rs.length); k++; }); }
    const v = new THREE.BufferGeometry(); v.setAttribute("position", new THREE.Float32BufferAttribute(vp, 3)); v.setAttribute("dec", new THREE.Float32BufferAttribute(vd, 1)); v.setAttribute("pied", new THREE.Float32BufferAttribute(vf, 1)); v.setIndex(vi); v.computeVertexNormals(); poserBeton(v);
  }
  // Les quatre tours de prise d'eau (120 m) et les quatre tourelles de la crête
  const tours = new THREE.Group(), pierre = new THREE.MeshLambertMaterial({ color: "#d9d3c6", clippingPlanes: coupes }), creux = new THREE.MeshLambertMaterial({ color: "#7d766b", clippingPlanes: coupes }); monde.add(tours);
  const TOURS = [[-6.4, -11.4], [-0.9, -11.9], [-6.4, 11.4], [-0.9, 11.9]];
  const cyl = (r, R, y0, y1, m, x, z, n = 24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, R, y1 - y0, n), m); o.position.set(x, (y0 + y1) / 2, z); o.castShadow = o.receiveShadow = true; tours.add(o); return o; };
  for (const [x, z] of TOURS) {
    cyl(0.95, 1.05, Y(255), Y(368), creux, x, z); cyl(1.12, 1.12, Y(366), Y(369), pierre, x, z); cyl(0.86, 0.95, Y(369), Y(381), pierre, x, z, 12); cyl(0.6, 0.7, Y(381), Y(384), pierre, x, z, 12);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, o = new THREE.Mesh(new THREE.BoxGeometry(0.36, 11.2, 0.13), pierre); o.position.set(x + Math.cos(a) * 1.05, Y(311), z + Math.sin(a) * 1.05); o.rotation.y = -a; o.castShadow = true; tours.add(o); }
  }
  for (const a of [-0.62, -0.24, 0.24, 0.62]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 1), pierre); o.position.set(RAYON - Math.cos(a) * (RAYON + 0.2), Y(376), Math.sin(a) * (RAYON + 0.2)); o.rotation.y = a; o.castShadow = true; tours.add(o); }

  /* ---- Eau ---- */
  const ombreur = (corps, o = {}) => new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, vertexShader: "attribute float haut,bas;varying vec3 P;varying vec2 H;varying vec2 U;void main(){P=position;U=uv;H=vec2(haut,bas);vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: `uniform float uT,uJour,uZ,uQ,uC,uNiv;varying vec3 P;varying vec2 H;varying vec2 U;${BRUIT}${corps}${FIN}`, ...o });
  const FEUILLE = (rejet) => `void main(){if(P.z>uZ||${rejet})discard;vec2 q=P.xz;
    float a=bruit(q*vec2(1.1,1.5)+vec2(uT*.3,uT*.16)),b=bruit(q*vec2(3.1,3.9)-vec2(uT*.36,-uT*.24)),g=bruit(q*.13+3.);
    vec3 n=normalize(vec3((a-.5)*.2+(b-.5)*.15,1.,(b-.5)*.22)),v=normalize(cameraPosition-P);float f=pow(1.-max(dot(n,v),0.),4.),e=pow(max(dot(reflect(-v,n),normalize(vec3(-.45,.8,.5))),0.),90.);
    vec3 c=mix(vec3(.004,.05,.075),vec3(.012,.13,.135),g*.7+a*.3);c=mix(c,vec3(.42,.58,.64),f*.7)+e*.45;gl_FragColor=vec4(c*uJour,.97);`;
  const lac = new THREE.Mesh(new THREE.PlaneGeometry(X0 * -1 + 14, Z0 * 2).rotateX(-Math.PI / 2), ombreur(FEUILLE(`length(P.xz-vec2(${RAYON},0.))<${RAYON - 0.3}||(P.x>1.&&abs(P.z)>17.)`))); lac.position.x = (X0 + 14) / 2; monde.add(lac);
  const riviere = new THREE.Mesh(new THREE.PlaneGeometry(X1 - 15.4, 30).rotateX(-Math.PI / 2), ombreur(FEUILLE("false"))); riviere.position.set((X1 + 15.4) / 2, Y(LIT + 0.9), 0); monde.add(riviere);

  const bout = new THREE.Mesh(new THREE.PlaneGeometry(Z0 * 2, 1).rotateY(-Math.PI / 2), ombreur("void main(){if(P.z>uZ)discard;gl_FragColor=vec4(mix(vec3(.05,.27,.33),vec3(.008,.1,.15),clamp((uNiv-P.y)/14.,0.,1.))*uJour,1.);")); bout.position.x = X0 + 0.03; monde.add(bout);

  /* ---- Coupe d'ingénieur : le profil est relu dans le relief à chaque position du plan ---- */
  const N = 500, bande = (corps, ordre) => {
    const g = new THREE.BufferGeometry(), idx = []; for (const [n, t] of [["position", 3], ["haut", 1], ["bas", 1]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * t), t).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(idx);
    const o = new THREE.Mesh(g, ombreur(corps)); o.frustumCulled = false; o.renderOrder = ordre; monde.add(o); return o;
  };
  const TRAIT = "float tr(float d){return 1.-smoothstep(0.,1.2,d/max(fwidth(d),.0001)-1.2);}float ha(float v,float p){float k=fract(v/p);return (1.-smoothstep(.0,1.3,min(k,1.-k)*p/max(fwidth(v),.0001)));}";
  const roche = bande(`${TRAIT}void main(){if(H.x-H.y<.01)discard;float d=H.x-P.y;vec3 c=mix(vec3(.63,.47,.33),vec3(.42,.29,.2),clamp(d/26.,0.,1.));c*=.93+.12*bruit(vec2(P.x*.35+P.y*.2,P.y*1.1));c=mix(c,vec3(.2,.11,.06),ha(P.x-P.y,1.5)*.34);c=mix(c,vec3(.03,.05,.06),tr(d));gl_FragColor=vec4(c*mix(.7,1.,uJour),1.);`, 3);
  const mur = bande(`${TRAIT}void main(){float d=H.x-P.y;if(d<0.||P.y<H.y||H.x-H.y<.02)discard;vec3 c=vec3(.86,.85,.8);c=mix(c,vec3(.45,.48,.48),max(ha(P.x,1.52),ha(P.y,1.52)*.6)*.45);c=mix(c,vec3(.02,.04,.05),max(max(tr(d),tr(P.y-H.y)),max(tr(abs(P.x)),0.)));gl_FragColor=vec4(c*mix(.75,1.,uJour),1.);`, 5);
  const usine = bande(`${TRAIT}void main(){float d=H.x-P.y;if(H.x-H.y<.05)discard;vec3 c=mix(vec3(.93,.72,.3),vec3(.98,.88,.6),clamp(d/4.,0.,1.));c=mix(c,vec3(.02,.04,.05),max(tr(d),tr(P.y-H.y)));gl_FragColor=vec4(c,1.);`, 5);
  const eauC = bande(`${TRAIT}void main(){if(H.x-H.y<.02||P.y>H.x)discard;float p=H.x-P.y;vec3 c=mix(vec3(.09,.42,.5),vec3(.008,.1,.16),clamp(p/17.,0.,1.));c+=pow(bruit(vec2(P.x*.35+P.y*.2+uT*.1,P.y*.16)),3.)*.13*exp(-p*.12);c=mix(c,vec3(.75,.93,.95),tr(p));gl_FragColor=vec4(c*mix(.75,1.,uJour),1.);`, 4);
  const remplir = (o, f) => { const { position: p, haut: h, bas: b } = o.geometry.attributes, z = u.uZ.value + 0.12; for (let i = 0; i <= N; i++) { const x = X0 + ((X1 - X0) * i) / N, [t, s] = f(x); p.array.set([x, t, z, x, s, z], i * 6); h.array[i * 2] = h.array[i * 2 + 1] = t; b.array[i * 2] = b.array[i * 2 + 1] = s; } p.needsUpdate = h.needsUpdate = b.needsUpdate = true; };
  const aval = (x) => 246 - (x * 10 - 90) * ((246 - FONDATION) / (BASE - 90)); // parement aval prolongé sous l'usine jusqu'à la base publiée de 201 m
  function profiler() {
    const z = u.uZ.value, b = u.uB.value;
    const lig = (x) => { const s = h0(x, z), H = h1(x, z); const fond = x >= -0.01 && x <= BASE / 10 && Math.abs(z) < 11 ? Math.min(s, FONDATION + (z / 11) ** 2 * 60) : s; const l = leve(x, z, b); return { s, fond, H: H ? Math.min(H, l) : 0, l }; };
    remplir(roche, (x) => { const { s, fond } = lig(x); return [Y(b > 0.02 ? fond : s), SOUS]; });
    remplir(mur, (x) => { const { fond, H, l } = lig(x); if (x < -0.01 || x > BASE / 10 || Math.abs(z) > 15) return [0, 0]; const t = x > 9 ? Math.min(aval(x), l) : H; return t > fond ? [Y(t), Y(fond)] : [0, 0]; });
    remplir(usine, (x) => { const { s, H } = lig(x); const pied = x <= BASE / 10 && Math.abs(z) < 11 ? aval(x) : s, t = Math.max(H, pied < s ? s : 0); return x > 9 && b > 0.5 && t > pied + 0.4 ? [Y(t), Y(pied)] : [Y(pied), Y(pied)]; });
    const n = u.uNiv.value; remplir(eauC, (x) => { const { s, H } = lig(x), bord = RAYON - Math.sqrt(Math.max(0, RAYON ** 2 - z * z)); if (x < Math.min(bord, 14) - 0.02 && !(H && x > bord)) return [Math.max(n, Y(s)), Y(s)]; return x > 14 && !H ? [Y(Math.max(s, LIT + 0.9)), Y(s)] : [0, 0]; });
  }
  // Flancs du bloc
  { const m = new THREE.MeshLambertMaterial({ color: "#7c5f47", clippingPlanes: coupes, side: THREE.DoubleSide }), flanc = (n, f) => { const p = [], idx = []; for (let i = 0; i < n; i++) { const [x, z] = f(i); p.push(x, Y(h0(x, z)), z, x, SOUS, z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); monde.add(new THREE.Mesh(g, m)); };
    flanc(NZ, (j) => [X0, -Z0 + j * PAS]); flanc(NZ, (j) => [X1, -Z0 + j * PAS]); }

  /* ---- Poussée de l'eau, conduites, cotes ---- */
  const FL = 14, gF = new THREE.BufferGeometry(); gF.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FL * 27), 3).setUsage(THREE.DynamicDrawUsage));
  const mF = new THREE.MeshBasicMaterial({ color: "#ff6a3c", transparent: true, side: THREE.DoubleSide }), fleches = new THREE.Mesh(gF, mF); fleches.frustumCulled = false; fleches.renderOrder = 7; monde.add(fleches);
  function pousser(k) {
    const a = gF.attributes.position.array, z = u.uZ.value + 0.2, n = u.uNiv.value, bas = Y(LIT); a.fill(0);
    if (n > bas) for (let i = 0; i < FL; i++) { const y = bas + ((n - bas) * (i + 0.5)) / FL, l = Math.max(0.5, (n - y) * 0.62) * k, e = 0.1, x = -0.12, t = x - 0.75; a.set([x - l, y - e, z, t, y - e, z, t, y + e, z, x - l, y - e, z, t, y + e, z, x - l, y + e, z, t, y - 0.36, z, x, y, z, t, y + 0.36, z], i * 27); }
    gF.attributes.position.needsUpdate = true;
  }
  const mTube = ombreur("void main(){float k=smoothstep(.55,1.,sin(U.x*46.-uT*(1.+uQ*9.)));gl_FragColor=vec4(mix(vec3(.05,.42,.62),vec3(.8,.97,1.),k),uC*(.72+.28*k));", { depthTest: false, depthWrite: false });
  const tubes = []; for (const [x, z] of TOURS.slice(0, 2)) { const s = Math.sign(z), av = x > -3, c = new THREE.CatmullRomCurve3([[x, Y(372), z], [x, Y(300), z], [x, Y(262), z], [x + 2.5, Y(238), z + s * 0.6], [11, Y(214), s * (av ? 11.4 : 12.4)], [av ? 19 : 26, Y(203), s * (av ? 9 : 9.6)], [av ? 20.5 : 27.5, Y(200), s * 6.4]].map((p) => new THREE.Vector3(...p))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.42, 10), mTube); o.renderOrder = 8; monde.add(o); tubes.push(o); }
  const cotes = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#12333f", transparent: true, depthTest: false })); cotes.renderOrder = 9; cotes.frustumCulled = false; monde.add(cotes);
  { const z = 0.25, p = [], l = (...a) => p.push(...a), yb = Y(FONDATION), yh = Y(CRETE), bx = BASE / 10; // hauteur, base, crête
    l(25.5, yb, z, 25.5, yh, z, 1.6, yh, z, 26, yh, z, bx + 0.3, yb, z, 26, yb, z, 0, yb - 1.4, z, bx, yb - 1.4, z, 0, yb - 0.2, z, 0, yb - 1.9, z, bx, yb - 0.2, z, bx, yb - 1.9, z, 0, yh + 1.2, z, 1.37, yh + 1.2, z, 0, yh + 0.2, z, 0, yh + 1.7, z, 1.37, yh + 0.2, z, 1.37, yh + 1.7, z);
    for (const [x, y] of [[25.5, yb], [25.5, yh], [0, yb - 1.4], [bx, yb - 1.4]]) l(x - 0.4, y - 0.4, z, x + 0.4, y + 0.4, z); cotes.geometry.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); }
  const ANCRES = { niveau: () => [-7, u.uNiv.value, u.uZ.value], hauteur: () => [25.5, Y(265), 0], base: () => [10, Y(FONDATION) - 1.4, 0], crete: () => [0.7, Y(CRETE) + 1.7, 0], pied: () => [-8, Y(LIT + 8), 0], tour: () => [-6.4, Y(386), -11.4], usine: () => [27, Y(238), -6.5], evacuateur: () => [3, Y(372), -30] };

  /* ---- Caméra et boucle ---- */
  const cle = ["x", "y", "z", "az", "el", "d", "dx", "dy", "coupe", "beton", "niveau", "anneau", "pression", "conduite", "cotes"], cour = {}, but = {};
  let visible = true, image = 0, avant = 0, pret = false, sig = "", tourne = 0, vTourne = 0, leveY = 0, vLeve = 0, vie = 0;
  const demander = () => { if (!image && visible && !document.hidden && pret) image = requestAnimationFrame(dessiner); };
  const P = new THREE.Vector3();
  function dessiner(t) {
    image = 0; const dt = Math.min(0.1, (t - avant) / 1000 || 0.016); avant = t;
    let actif = avantImage(dt), bouge = false; if (!reduit && t < vie) actif = true;
    if (actif && !reduit) u.uT.value += dt;
    const k = reduit ? 1 : 1 - Math.exp(-dt * 7);
    for (const c of cle) { const e = but[c] - cour[c]; if (Math.abs(e) < 0.0004 * Math.max(1, Math.abs(but[c]))) cour[c] = but[c]; else { cour[c] += e * k; bouge = true; } }
    for (const [a, b, s] of [[tourne, vTourne, (v) => (vTourne = v)], [leveY, vLeve, (v) => (vLeve = v)]]) if (Math.abs(a - b) > 0.001) { s(b + (a - b) * (reduit ? 1 : 1 - Math.exp(-dt * 9))); bouge = true; }
    u.uNiv.value = Y(cour.niveau); u.uZ.value = cour.coupe; plan.constant = cour.coupe; u.uB.value = cour.beton; u.uAnneau.value = cour.anneau; u.uC.value = cour.conduite;
    lac.position.y = u.uNiv.value; lac.visible = bout.visible = cour.niveau > LIT + 1.5; bout.scale.y = Math.max(0.1, u.uNiv.value - Y(LIT)); bout.position.y = (u.uNiv.value + Y(LIT)) / 2; tours.visible = cour.beton > 0.55; const m = borne(0.02, 1, (cour.beton - 0.55) / 0.4); tours.scale.y = m; tours.position.y = Y(255) * (1 - m);
    const s = `${cour.coupe.toFixed(2)}|${cour.beton.toFixed(3)}|${cour.niveau.toFixed(2)}`, tranche = cour.coupe < Z0 - 0.01;
    if (s !== sig) { profiler(); rendu.shadowMap.needsUpdate = true; sig = s; }
    for (const o of tubes) o.visible = cour.conduite > 0.02; mF.opacity = cour.pression; fleches.visible = cour.pression > 0.02; if (fleches.visible) pousser(cour.pression);
    cotes.visible = cour.cotes > 0.02; cotes.material.opacity = cour.cotes;
    const { clientWidth: l, clientHeight: h } = hote, r = l / h, d = cour.d * Math.max(1, 1.45 / r) * (r < 0.8 ? 0.78 : 1), az = cour.az + vTourne, e = borne(0.03, 1.35, cour.el + vLeve);
    camera.aspect = r; camera.position.set(cour.x + Math.sin(az) * Math.cos(e) * d, cour.y + Math.sin(e) * d, cour.z + Math.cos(az) * Math.cos(e) * d); camera.lookAt(cour.x, cour.y, cour.z);
    camera.setViewOffset(l, h, -cour.dx * l, cour.dy * h, l, h); camera.updateMatrixWorld(); rendu.render(monde, camera);
    if (scene.poser) for (const id in ANCRES) { P.set(...ANCRES[id]()).project(camera); scene.poser(id, ((P.x + 1) / 2) * l, ((1 - P.y) / 2) * h, tranche, cour); }
    if (bouge || actif) demander();
  }
  function dimension() { const { clientWidth: l, clientHeight: h } = hote; if (l && h) { rendu.setSize(l, h, false); demander(); } }
  const scene = {
    demander, cour,
    viser(v) { Object.assign(but, v); if (!pret) { Object.assign(cour, but); pret = true; } demander(); },
    vivre(ms) { vie = performance.now() + ms; demander(); }, debit(q) { u.uQ.value = q; demander(); },
    recentrer() { tourne = leveY = 0; }, tourner(a) { tourne = borne(-1.2, 1.2, tourne + a); scene.vivre(800); },
    theme(s) { const p = s ? PALETTE.sombre : PALETTE.clair; ciel.intensity = p.ciel; soleil.intensity = p.soleil; u.uJour.value = p.jour; cotes.material.color.set(s ? "#e6eff1" : "#12333f"); demander(); },
  };
  let geste = null;
  el.addEventListener("pointerdown", (e) => { if (e.button) return; geste = { x: e.clientX, y: e.clientY, a: tourne, b: leveY }; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; });
  el.addEventListener("pointermove", (e) => { if (!geste) return; tourne = borne(-1.2, 1.2, geste.a - (e.clientX - geste.x) * 0.005); if (e.pointerType === "mouse") leveY = borne(-0.5, 0.7, geste.b + (e.clientY - geste.y) * 0.004); scene.vivre(3000); });
  const lacher = () => { geste = null; el.style.cursor = "grab"; }; el.addEventListener("pointerup", lacher); el.addEventListener("pointercancel", lacher); el.style.cursor = "grab";
  hote.append(el); new ResizeObserver(dimension).observe(hote); dimension();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; demander(); }).observe(hote); document.addEventListener("visibilitychange", demander);
  return scene;
}
