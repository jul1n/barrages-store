const state = {
  primaryCatalog: null,
  originalCatalog: null,
  harness: null,
  stores: new Map(),
  category: 'all',
  query: '',
  facets: new Set(),
  heroIndex: 0,
  activeApp: null,
  liveIframeLoaded: false,
  techMode: false,
  isCustomPreview: false,
  builderSelectedIds: new Set(['slideslim', 'monphy', 'geodam', 'audiolivreur', 'bloqueur']),
  builderCustomApps: [],
  builderAccent: '#247958',
  pinnedIds: [],
  collection: null,
  theme: 'light',
  lang: 'fr',
  isSharedHashPreview: false,
};

const PINNED_APPS_KEY = 'barrages-pinned-apps-v1';
const THEME_KEY = 'barrages-theme-v1';
const LANG_KEY = 'barrages-lang-v1';
const CUSTOM_STORE_KEY = 'barrages-custom-store-v1';

// Ces clés étaient communes avec cosmics-store, publié à la même adresse : on copie les anciens choix une seule fois.
try {
  if (!localStorage.getItem('barrages-keys-copied')) {
    for (const key of [PINNED_APPS_KEY, THEME_KEY, LANG_KEY, CUSTOM_STORE_KEY]) {
      const old = localStorage.getItem(key.replace('barrages-', 'cosmics-'));
      if (old !== null && localStorage.getItem(key) === null) localStorage.setItem(key, old);
    }
    localStorage.setItem('barrages-keys-copied', '1');
  }
} catch {}

const COLLECTIONS = {
  atelier: ['geodam', '7familles', 'energenie6p', 'oracle-demo'],
  quotidien: ['slideslim', 'bloqueur', 'monphy', 'compil'],
  lecture: ['audiolivreur', 'bibi-epub', 'habita-scope', 'rebond-veille'],
};

const BUILDER_KITS = {
  atelier: {
    name: 'Le Store de la Classe',
    tagline: 'Jeux pédagogiques, quiz et outils gratuits sans compte pour animer un atelier.',
    accent: '#1d5fa7',
    ids: ['geodam', '7familles', 'energenie6p', 'oracle-demo', 'slideslim'],
  },
  quotidien: {
    name: 'Mes Outils Libres du Quotidien',
    tagline: 'Utilitaires rapides, sans pub et sans compte pour PC et Mobile.',
    accent: '#247958',
    ids: ['slideslim', 'bloqueur', 'monphy', 'compil', 'audiolivreur'],
  },
  barrages: {
    name: 'Mon Store Barrages & Territoire',
    tagline: 'Cartes, jeux et observatoires autour des barrages et du territoire.',
    accent: '#2c4251',
    ids: ['geodam', '7familles', 'concours-photo-cfbr', 'habita-scope', 'bailance-maquette'],
  },
  all: {
    name: 'Ma Sélection Complète',
    tagline: 'Toutes les webapps libres et gratuites du catalogue Cosmics.',
    accent: '#247958',
    ids: null,
  },
};

const ACCENT_PALETTES = {
  '#247958': { dark: '#195840', soft: '#e4f2eb' },
  '#1d5fa7': { dark: '#15447a', soft: '#e3effc' },
  '#b84a27': { dark: '#8d361b', soft: '#fbeae4' },
  '#6c3ca8': { dark: '#4f2a7d', soft: '#f0e7fb' },
  '#2c4251': { dark: '#1e2e39', soft: '#e6eef2' },
};

const CATEGORY_LABELS_EN = {
  all: 'Discover all',
  outils: 'Tools & Productivity',
  jeux: 'Games & Learning',
  audio: 'Books & Audio',
  territoire: 'Housing & Territory',
  sante: 'Health & Nutrition',
};

const I18N = {
  fr: {
    create_store: 'Créer mon store',
    tech_prefix: 'Mode ',
    tech_suffix: ' & IA',
    edit: 'Modifier',
    back_to_cosmics: 'Revenir à Cosmics Store',
    categories: 'Catégories',
    needs_uses: 'Envies & Usages',
    facet_forkable: '✨ Personnalisable',
    facet_mobile: '📱 Agréable sur mobile',
    facet_free: '☁ Publiable gratuitement',
    facet_offline: '⚡ Utilisable hors-ligne',
    hosting_harness: 'Hébergement & Harnais',
    facet_shared: 'Espace mutualisé',
    facet_light: 'Empreinte < 150 Ko',
    federated_stores: 'Stores fédérés',
    submit_store_short: '+ Référencer mon store ↗',
    btn_harness: 'Harnais frugal (mesures)',
    btn_mcp: 'Connecter à un LLM (MCP)',
    icdt_eyebrow: 'MOI AUSSI JE PEUX LE FAIRE',
    sidebar_card_title: 'Créez votre propre App Store gratuit',
    sidebar_card_desc: 'Choisissez vos apps préférées, ajoutez les vôtres et prévisualisez votre vitrine en 3 minutes — sans coder.',
    launch_builder: 'Lancer le créateur',
    featured_badge: 'À la une',
    stat_ready: 'Webapps prêtes à essayer',
    stat_forkable: 'Libres & personnalisables',
    stat_free: 'Publiables gratuitement',
    stat_no_account: 'Sans compte, ni publicité',
    stat_median: 'Poids médian mesuré',
    dock_title: '📌 Mon dock d’apps',
    dock_hint: 'Lancez vos favorites en 1 clic · Glissez une icône pour réorganiser',
    dock_clear: 'Vider',
    catalog_eyebrow: 'CATALOGUE',
    catalog_title: 'Applications & Webapps',
    show_all: 'Tout afficher',
    col_atelier: '🎓 Animer un atelier / une classe',
    col_quotidien: '🛡 Quotidien libre & sans pub',
    col_lecture: '📚 Lire, écouter & explorer',
    empty_title: 'Aucune application ne correspond à ces critères',
    empty_desc: "Essayez d'élargir votre recherche ou de retirer un filtre.",
    empty_btn: 'Afficher tout le store',
    eco1_eyebrow: '01 · UTILISER',
    eco1_title: 'Gratuit, sans compte, sur PC & Mobile',
    eco1_desc: 'Ouvrez un outil directement dans votre navigateur : vos fichiers et vos données restent sur votre appareil, sans inscription ni publicité.',
    eco1_cta: 'Parcourir les apps ↑',
    eco2_eyebrow: '02 · PERSONNALISER',
    eco2_title: '« Moi aussi je peux le faire »',
    eco2_desc: 'Chaque application libre propose des idées concrètes pour en créer votre propre variante — pour votre classe, votre association ou votre quotidien.',
    eco2_cta: 'Créer mon propre store →',
    eco3_eyebrow: '03 · ALLER PLUS LOIN',
    eco3_title: 'Atelier Développeurs, Hébergement & IA',
    eco3_desc: 'Envie d’explorer la compatibilité (GitHub Pages, mutualisé, VPS), les mesures de sobriété, les stores fédérés ou la connexion MCP ?',
    eco3_cta: 'Activer le Mode Tech & IA →',
    search_placeholder: 'Rechercher un outil, un jeu, un usage…',
    subtitle_default: 'Webapps gratuites, libres & personnalisables',
    hero_try: 'Essayer gratuitement ↗',
    hero_remix: '✨ Faire ma version',
    hero_preview: 'Aperçu PC & Mobile',
    card_try: 'Essayer ↗',
    card_customize: 'Personnaliser',
    card_details: 'Fiche',
  },
  en: {
    create_store: 'Create my store',
    tech_prefix: '',
    tech_suffix: ' & AI',
    edit: 'Edit',
    back_to_cosmics: 'Back to Cosmics Store',
    categories: 'Categories',
    needs_uses: 'Needs & Uses',
    facet_forkable: '✨ Customizable',
    facet_mobile: '📱 Mobile-friendly',
    facet_free: '☁ Free hosting ready',
    facet_offline: '⚡ Works offline',
    hosting_harness: 'Hosting & Harness',
    facet_shared: 'Shared hosting',
    facet_light: 'Footprint < 150 KB',
    federated_stores: 'Federated stores',
    submit_store_short: '+ List my store ↗',
    btn_harness: 'Frugal harness (metrics)',
    btn_mcp: 'Connect an LLM (MCP)',
    icdt_eyebrow: 'I CAN BUILD THIS TOO',
    sidebar_card_title: 'Build your own free App Store',
    sidebar_card_desc: 'Pick your favorite apps, add your own links and preview your storefront in 3 minutes — no coding required.',
    launch_builder: 'Open store builder',
    featured_badge: 'Featured',
    stat_ready: 'Ready-to-try webapps',
    stat_forkable: 'Open & customizable',
    stat_free: 'Free static hosting',
    stat_no_account: 'No account, no ads',
    stat_median: 'Measured median weight',
    dock_title: '📌 My pinned apps',
    dock_hint: 'Launch favorites in 1 click · Drag icons to reorder',
    dock_clear: 'Clear',
    catalog_eyebrow: 'CATALOG',
    catalog_title: 'Apps & Webapps',
    show_all: 'Show all',
    col_atelier: '🎓 Run a workshop / class',
    col_quotidien: '🛡 Ad-free daily tools',
    col_lecture: '📚 Read, listen & explore',
    empty_title: 'No app matches these filters',
    empty_desc: 'Try broadening your search or clearing a filter.',
    empty_btn: 'Show full store',
    eco1_eyebrow: '01 · USE',
    eco1_title: 'Free, no account, on PC & Mobile',
    eco1_desc: 'Open any tool straight in your browser: your files and data stay on your device, with zero sign-up or ads.',
    eco1_cta: 'Browse apps ↑',
    eco2_eyebrow: '02 · REMIX',
    eco2_title: '“I can build this too”',
    eco2_desc: 'Every open-source app includes concrete remix ideas to adapt it for your classroom, community or daily workflow.',
    eco2_cta: 'Create my own store →',
    eco3_eyebrow: '03 · GO DEEPER',
    eco3_title: 'Developers, Hosting & AI Workshop',
    eco3_desc: 'Want to inspect hosting compatibility (GitHub Pages, shared PHP, VPS), frugal metrics, federated stores or MCP?',
    eco3_cta: 'Enable Tech & AI Mode →',
    search_placeholder: 'Search a tool, game, or use case…',
    subtitle_default: 'Free, open-source & customizable webapps',
    hero_try: 'Try for free ↗',
    hero_remix: '✨ Make my version',
    hero_preview: 'PC & Mobile preview',
    card_try: 'Try ↗',
    card_customize: 'Customize',
    card_details: 'Details',
  },
};

function t(key) {
  return I18N[state.lang]?.[key] ?? I18N.fr[key] ?? key;
}

function applyDarkMode(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = state.theme;
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(state.theme === 'dark'));
    btn.textContent = state.theme === 'dark' ? '☀' : '◐';
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = state.theme === 'dark' ? '#0f1312' : state.builderAccent || '#247958';
}

function applyStoreAccent(accentColor) {
  const hex = safeColor(accentColor, '#247958');
  const root = document.documentElement.style;
  root.setProperty('--accent', hex);
  const preset = ACCENT_PALETTES[hex.toLowerCase()];
  if (state.theme !== 'dark') {
    root.setProperty('--accent-dark', preset ? preset.dark : hex);
    root.setProperty('--accent-soft', preset ? preset.soft : '#e4f2eb');
  } else {
    root.removeProperty('--accent-dark');
    root.removeProperty('--accent-soft');
  }
}

function applyLang(lang) {
  state.lang = lang === 'en' ? 'en' : 'fr';
  document.documentElement.lang = state.lang;
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.textContent = state.lang === 'fr' ? 'EN' : 'FR';
  const searchInput = document.getElementById('search-input');
  if (searchInput) searchInput.placeholder = t('search_placeholder');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = t(el.dataset.i18n);
    if (val !== undefined) el.textContent = val;
  });
  const heroOpen = document.getElementById('hero-open-btn');
  const heroRemix = document.getElementById('hero-remix-btn');
  const heroDetails = document.getElementById('hero-details-btn');
  if (heroOpen) heroOpen.textContent = t('hero_try');
  if (heroRemix) heroRemix.textContent = t('hero_remix');
  if (heroDetails) heroDetails.textContent = t('hero_preview');
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function encodeSharedStoreHash(payloadObj) {
  const raw = new TextEncoder().encode(JSON.stringify(payloadObj));
  if (typeof CompressionStream === 'function') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(raw);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return `z:${bytesToBase64Url(compressed)}`;
    } catch {}
  }
  return `u:${bytesToBase64Url(raw)}`;
}

async function decodeSharedStoreHash(token) {
  if (!token || typeof token !== 'string') return null;
  const prefix = token.slice(0, 2);
  const body = token.slice(2);
  const bytes = base64UrlToBytes(body);
  let jsonStr = '';
  if (prefix === 'z:' && typeof DecompressionStream === 'function') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    jsonStr = await new Response(ds.readable).text();
  } else if (prefix === 'u:') {
    jsonStr = new TextDecoder().decode(bytes);
  } else {
    return null;
  }
  return JSON.parse(jsonStr);
}

function buildCompactSharePayload(customStore) {
  const catalogIds = new Set((state.originalCatalog?.apps || []).map((a) => a.id));
  const ids = [];
  const custom = [];
  for (const app of customStore.apps || []) {
    if (catalogIds.has(app.id)) ids.push(app.id);
    else custom.push({ n: app.name, u: app.liveUrl, d: app.tagline });
  }
  return {
    n: customStore.store.name,
    o: customStore.store.owner?.name || 'Créateur',
    t: customStore.store.tagline || '',
    a: customStore.store.theme?.accent || '#247958',
    ids,
    c: custom,
  };
}

function expandSharedStorePayload(p, baseCatalog) {
  const name = String(p?.n || 'Store partagé').slice(0, 80);
  const owner = String(p?.o || 'Communauté').slice(0, 60);
  const tagline = String(p?.t || 'Sélection partagée via Cosmics Store.').slice(0, 160);
  const accent = safeColor(p?.a, '#247958');
  const slug = normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'store-partage';
  const idSet = new Set(Array.isArray(p?.ids) ? p.ids : []);
  const picked = (baseCatalog.apps || []).filter((a) => idSet.has(a.id));
  const customApps = (Array.isArray(p?.c) ? p.c : [])
    .filter((c) => c && c.n && safeHttpUrl(c.u, ''))
    .map((c, idx) => {
      const liveUrl = safeHttpUrl(c.u, '#');
      const desc = String(c.d || 'Application partagée.').slice(0, 180);
      return {
        id: `shared-${idx}-${Date.now()}`,
        name: String(c.n).slice(0, 70),
        tagline: desc,
        description: desc,
        category: 'outils',
        featured: true,
        accent,
        iconBg: '#e4f2eb',
        iconGlyph: String(c.n).slice(0, 2).toUpperCase(),
        liveUrl,
        repoUrl: liveUrl,
        license: 'Partagé',
        openSource: true,
        forkable: false,
        stack: ['Webapp'],
        devices: {
          pc: { supported: true, rating: 'optimal', highlights: ['Accessible dans tout navigateur PC'], previewNotes: desc },
          mobile: { supported: true, rating: 'optimal', highlights: ['Accessible sur smartphone'], previewNotes: desc },
        },
        hosting: {
          github_pages: { compatible: true, level: 'natif', note: 'Lien web public.' },
          shared_hosting: { compatible: true, level: 'natif', note: 'Compatible.' },
          vps: { compatible: true, level: 'natif', note: 'Compatible.' },
          local: { compatible: true, level: 'partiel', note: 'Selon l’application.' },
        },
        harness: { footprint: 'Léger', estimatedSizeKb: 80, dependencies: 'Web', speed: 'Rapide', privacy: 'Externe', security: [] },
        contribute: { goodFor: ['Découvrir cette application'], customizeTip: 'Ajoutée dans un store partagé.' },
      };
    });

  return {
    $schema: './store.schema.json',
    protocolVersion: 'cosmics-store/1.0',
    store: {
      id: slug,
      name,
      tagline,
      owner: { name: owner },
      theme: { accent },
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    categories: baseCatalog.categories,
    apps: [...customApps, ...picked],
  };
}

function loadPinnedIds() {
  try {
    const raw = localStorage.getItem(PINNED_APPS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.filter((x) => typeof x === 'string');
    }
  } catch {}
  return [];
}

function savePinnedIds() {
  try {
    localStorage.setItem(PINNED_APPS_KEY, JSON.stringify(state.pinnedIds));
  } catch {}
}

function togglePinApp(appId) {
  const idx = state.pinnedIds.indexOf(appId);
  if (idx >= 0) state.pinnedIds.splice(idx, 1);
  else state.pinnedIds.push(appId);
  savePinnedIds();
  renderPinnedDock();
  renderApps();
  if (state.activeApp?.id === appId) {
    const btn = document.getElementById('modal-pin-btn');
    if (btn) {
      const pinned = state.pinnedIds.includes(appId);
      btn.setAttribute('aria-pressed', String(pinned));
      btn.textContent = pinned ? '📌 Épinglée' : '📌 Épingler';
    }
  }
}

const HOSTING_LABELS = {
  github_pages: 'GitHub Pages',
  shared_hosting: 'Espace mutualisé',
  vps: 'VPS',
  local: 'Local / Hors-ligne',
};

const RATING_LABELS = {
  optimal: 'Optimal',
  bon: 'Bon',
  'a-ameliorer': 'À améliorer (PR bienvenue)',
};

const CANONICAL_STORE_BASE = 'https://jul1n.github.io/cosmics-store/';

const normalize = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function safeHttpUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') return fallback;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // Reject invalid or non-HTTP(S) URLs (e.g. javascript:, data:)
  }
  return fallback;
}

function safeColor(color, fallback) {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

function resolveUrl(relPath, baseCatalogUrl) {
  if (!relPath || typeof relPath !== 'string') return '';
  const trimmed = relPath.trim();
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return safeHttpUrl(trimmed, '');
  try {
    const absBase = new URL(baseCatalogUrl, location.href);
    const resolved = new URL(trimmed, absBase);
    if (resolved.protocol === 'https:' || resolved.protocol === 'http:') {
      return resolved.href;
    }
  } catch {
    return '';
  }
  return '';
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function validateCatalog(data) {
  if (!data || typeof data !== 'object') throw new Error('JSON invalide');
  if (!data.store?.id || !data.store?.name || !Array.isArray(data.apps)) {
    throw new Error('Schéma cosmics-store/1.0 invalide (store.id, store.name ou apps manquant)');
  }
  return true;
}

function hydrateStoreEntry(data, catalogUrl, trust = 'verified', enabled = true) {
  validateCatalog(data);
  const storeMeta = {
    id: data.store.id,
    name: data.store.name,
    owner: data.store.owner?.name || 'Communauté',
    catalogUrl,
    trust,
    enabled,
    categories: data.categories || [],
    apps: data.apps.map((app) => ({
      ...app,
      liveUrl: safeHttpUrl(app.liveUrl, '#'),
      repoUrl: app.repoUrl ? safeHttpUrl(app.repoUrl, '') : '',
      accent: safeColor(app.accent, '#247958'),
      iconBg: safeColor(app.iconBg, '#e4f2eb'),
      _federatedKey: `${data.store.id}::${app.id}`,
      _sourceStore: {
        id: data.store.id,
        name: data.store.name,
        owner: data.store.owner?.name || 'Communauté',
        trust,
        catalogUrl,
      },
      iconUrl: app.iconUrl ? resolveUrl(app.iconUrl, catalogUrl) : '',
      screenshots: app.screenshots
        ? {
            pc: resolveUrl(app.screenshots.pc, catalogUrl),
            mobile: resolveUrl(app.screenshots.mobile, catalogUrl),
            capturedAt: app.screenshots.capturedAt,
          }
        : null,
    })),
  };
  state.stores.set(storeMeta.id, storeMeta);
  return storeMeta;
}

async function fetchAndRegisterPeer(peer, enabled = false) {
  try {
    const res = await fetch(peer.catalogUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return hydrateStoreEntry(data, peer.catalogUrl, peer.trust || 'community', enabled);
  } catch (err) {
    console.warn(`Store pair ignoré (${peer.catalogUrl}):`, err.message);
    return null;
  }
}

function getAllActiveApps() {
  const result = [];
  for (const s of state.stores.values()) {
    if (s.enabled) result.push(...s.apps);
  }
  return result;
}

function getMergedCategories() {
  const map = new Map();
  for (const s of state.stores.values()) {
    for (const c of s.categories) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
  }
  return [...map.values()];
}

async function loadData(catalogUrl = './data/store.json', { restoreCustom = true } = {}) {
  const [storeRes, harnessRes] = await Promise.all([
    fetch(catalogUrl),
    fetch('./data/harness.json'),
  ]);
  if (!storeRes.ok) throw new Error(`Impossible de charger ${catalogUrl}`);
  const primaryData = await storeRes.json();
  state.primaryCatalog = primaryData;
  state.originalCatalog = primaryData;
  if (harnessRes.ok) state.harness = await harnessRes.json();

  state.stores.clear();

  let restoredCustom = false;
  if (location.hash.startsWith('#store=')) {
    try {
      const token = decodeURIComponent(location.hash.slice('#store='.length));
      const payload = await decodeSharedStoreHash(token);
      if (payload) {
        const sharedCatalog = expandSharedStorePayload(payload, primaryData);
        validateCatalog(sharedCatalog);
        state.primaryCatalog = sharedCatalog;
        state.isCustomPreview = true;
        state.isSharedHashPreview = true;
        hydrateStoreEntry(sharedCatalog, './data/store.json', 'community', true);
        restoredCustom = true;
      }
    } catch (err) {
      console.warn('Lien #store= invalide ignoré:', err.message);
    }
  }

  if (!restoredCustom && restoreCustom && catalogUrl === './data/store.json') {
    try {
      const savedRaw = localStorage.getItem(CUSTOM_STORE_KEY);
      if (savedRaw) {
        const savedCatalog = JSON.parse(savedRaw);
        validateCatalog(savedCatalog);
        state.primaryCatalog = savedCatalog;
        state.isCustomPreview = true;
        state.isSharedHashPreview = false;
        hydrateStoreEntry(savedCatalog, './data/store.json', 'verified', true);
        restoredCustom = true;
      }
    } catch {
      try {
        localStorage.removeItem(CUSTOM_STORE_KEY);
      } catch {}
    }
  }

  if (!restoredCustom) {
    state.isCustomPreview = false;
    hydrateStoreEntry(primaryData, catalogUrl, 'verified', true);
  }

  renderAll();
  renderHarnessModal();
  renderBuilderPicker();

  // Load federated peers in background so initial render & LCP are never blocked
  if (!restoredCustom) {
    const peers = primaryData.federation?.peers || [];
    if (peers.length) {
      Promise.all(peers.map((peer) => fetchAndRegisterPeer(peer, false))).then(() => {
        renderFederationList();
      });
    }
  }
}

function renderAll() {
  renderHeader();
  renderTechModeUI();
  renderFederationList();
  renderCategories();
  renderHero();
  renderStats();
  renderPinnedDock();
  renderApps();
}

function renderPinnedDock() {
  const section = document.getElementById('pinned-dock');
  const container = document.getElementById('dock-items');
  if (!section || !container) return;

  const allApps = getAllActiveApps();
  const appById = new Map(allApps.map((a) => [a.id, a]));
  const pinnedApps = state.pinnedIds.map((id) => appById.get(id)).filter(Boolean);

  if (!pinnedApps.length) {
    section.hidden = true;
    container.innerHTML = '';
    return;
  }

  section.hidden = false;
  container.innerHTML = '';
  let draggedId = null;

  for (const app of pinnedApps) {
    const tile = document.createElement('div');
    tile.className = 'dock-tile';
    tile.setAttribute('role', 'listitem');
    tile.draggable = true;
    tile.dataset.pinId = app.id;

    tile.innerHTML = `
      <a href="${escapeHtml(safeHttpUrl(app.liveUrl))}" target="_blank" rel="noopener noreferrer" title="Ouvrir ${escapeHtml(app.name)}">
        ${appIconMarkup(app)}
        <span class="dock-tile-name">${escapeHtml(app.name)}</span>
      </a>
      <button type="button" class="dock-unpin" aria-label="Retirer ${escapeHtml(app.name)} du dock" title="Retirer">✕</button>
    `;

    tile.querySelector('.dock-unpin').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      togglePinApp(app.id);
    });

    tile.addEventListener('dragstart', (e) => {
      draggedId = app.id;
      tile.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', app.id);
    });
    tile.addEventListener('dragend', () => {
      tile.classList.remove('dragging');
      container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
    });
    tile.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedId && draggedId !== app.id) tile.classList.add('drag-over');
    });
    tile.addEventListener('dragleave', () => tile.classList.remove('drag-over'));
    tile.addEventListener('drop', (e) => {
      e.preventDefault();
      tile.classList.remove('drag-over');
      const fromId = draggedId || e.dataTransfer.getData('text/plain');
      if (!fromId || fromId === app.id) return;
      const fromIdx = state.pinnedIds.indexOf(fromId);
      const toIdx = state.pinnedIds.indexOf(app.id);
      if (fromIdx < 0 || toIdx < 0) return;
      state.pinnedIds.splice(fromIdx, 1);
      state.pinnedIds.splice(toIdx, 0, fromId);
      savePinnedIds();
      renderPinnedDock();
    });

    container.appendChild(tile);
  }
}

function renderHeader() {
  const { store } = state.primaryCatalog;
  applyStoreAccent(store.theme?.accent || '#247958');
  const activeCount = [...state.stores.values()].filter((s) => s.enabled).length;
  document.getElementById('store-name').textContent = store.name;
  document.getElementById('store-owner-badge').textContent =
    activeCount > 1
      ? `Mode fédéré · ${activeCount} stores actifs`
      : state.isCustomPreview
        ? `${state.isSharedHashPreview ? 'Store partagé' : 'Aperçu personnalisé'} · Par ${store.owner?.name || 'vous'}`
        : t('subtitle_default');
  document.title = `${store.name} — ${t('subtitle_default')}`;

  const banner = document.getElementById('custom-preview-banner');
  banner.hidden = !state.isCustomPreview;
  if (state.isCustomPreview) {
    document.getElementById('custom-banner-name').textContent = store.name;
  }
}

function renderTechModeUI() {
  const toggle = document.getElementById('tech-mode-toggle');
  toggle.setAttribute('aria-pressed', String(state.techMode));
  document.querySelectorAll('[data-tech-only]').forEach((el) => {
    el.hidden = !state.techMode;
  });
}

function renderFederationList() {
  const container = document.getElementById('federation-list');
  if (!container) return;
  container.innerHTML = '';

  for (const s of state.stores.values()) {
    const label = document.createElement('label');
    label.className = 'fed-item';
    label.innerHTML = `
      <input type="checkbox" ${s.enabled ? 'checked' : ''} data-store-id="${escapeHtml(s.id)}">
      <div>
        <strong>${escapeHtml(s.name)}</strong>
        <small>${s.apps.length} app${s.apps.length > 1 ? 's' : ''} · ${escapeHtml(s.owner)}</small>
      </div>
    `;
    label.querySelector('input').addEventListener('change', (e) => {
      s.enabled = e.target.checked;
      renderHeader();
      renderCategories();
      renderStats();
      renderApps();
    });
    container.appendChild(label);
  }
}

function renderCategories() {
  const container = document.getElementById('category-list');
  const categories = getMergedCategories();
  const apps = getAllActiveApps();
  container.innerHTML = '';

  for (const cat of categories) {
    const count =
      cat.id === 'all' ? apps.length : apps.filter((a) => a.category === cat.id).length;
    const catLabel = state.lang === 'en' ? CATEGORY_LABELS_EN[cat.id] || cat.label : cat.label;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    btn.setAttribute('aria-pressed', String(state.category === cat.id));
    btn.innerHTML = `<span>${escapeHtml(cat.icon || '•')} ${escapeHtml(catLabel)}</span><span class="cat-count">${count}</span>`;
    btn.addEventListener('click', () => {
      state.category = cat.id;
      renderCategories();
      renderApps();
    });
    container.appendChild(btn);
  }
}

function getEffectiveSizeKb(app) {
  return Math.round(app.harness?.measured?.pcTransferredKb ?? app.harness?.estimatedSizeKb ?? 0);
}

function renderHero() {
  const heroSection = document.querySelector('.hero-store');
  const all = getAllActiveApps();
  let featured = all
    .filter((a) => a.featured)
    .sort((a, b) => (a.featuredRank || 99) - (b.featuredRank || 99));
  if (!featured.length) featured = all.slice(0, 5);
  if (!featured.length) {
    if (heroSection) heroSection.hidden = true;
    return;
  }
  if (heroSection) heroSection.hidden = false;

  const app = featured[state.heroIndex % featured.length];
  setAppIconElement(document.getElementById('hero-icon'), app);

  document.getElementById('hero-app-title').textContent = app.name;
  document.getElementById('hero-app-tagline').textContent = app.tagline;
  document.getElementById('hero-app-desc').textContent = app.description || app.tagline;

  if (state.techMode) {
    document.getElementById('hero-human-pill').textContent = app.hosting?.github_pages?.compatible
      ? 'GitHub Pages · Statique'
      : 'Hébergement PHP / VPS';
    const sizeLabel = app.harness?.measured
      ? `${Math.round(app.harness.measured.pcTransferredKb)} Ko mesurés`
      : `~${app.harness?.estimatedSizeKb || 50} Ko`;
    document.getElementById('hero-footprint-pill').textContent = `${sizeLabel} · ${app.harness?.footprint || 'Léger'}`;
  } else {
    document.getElementById('hero-human-pill').textContent = 'Gratuit · Sans compte';
    document.getElementById('hero-footprint-pill').textContent = app.forkable
      ? '✨ Personnalisable'
      : 'Export web ouvert';
  }

  document.getElementById('hero-open-btn').href = app.liveUrl;
  document.getElementById('hero-remix-btn').onclick = () => openAppModal(app, true);
  document.getElementById('hero-details-btn').onclick = () => openAppModal(app, false);
  const heroStage = document.querySelector('.hero-stage');
  if (heroStage) heroStage.onclick = () => openAppModal(app, false);

  document.getElementById('hero-pc-url').textContent = app.liveUrl.replace(/^https?:\/\//, '');
  document.getElementById('hero-pc-title').textContent = `${app.name} sur PC`;
  document.getElementById('hero-pc-rating').textContent = RATING_LABELS[app.devices?.pc?.rating] || 'Compatible';
  document.getElementById('hero-mobile-rating').textContent =
    RATING_LABELS[app.devices?.mobile?.rating] || 'Compatible';

  const pcImg = document.getElementById('hero-pc-img');
  const mobImg = document.getElementById('hero-mobile-img');
  if (app.screenshots?.pc) {
    pcImg.src = app.screenshots.pc;
    pcImg.alt = `Capture PC de ${app.name}`;
    pcImg.hidden = false;
  } else {
    pcImg.hidden = true;
  }
  if (app.screenshots?.mobile) {
    mobImg.src = app.screenshots.mobile;
    mobImg.alt = `Capture Mobile de ${app.name}`;
    mobImg.hidden = false;
  } else {
    mobImg.hidden = true;
  }

  const switcher = document.getElementById('hero-switcher');
  switcher.innerHTML = '';
  featured.forEach((item, idx) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'hero-tab';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(idx === state.heroIndex % featured.length));
    tab.textContent = item.name;
    tab.addEventListener('click', () => {
      state.heroIndex = idx;
      renderHero();
    });
    switcher.appendChild(tab);
  });
}

function renderStats() {
  const apps = getAllActiveApps();
  const ghPages = apps.filter((a) => a.hosting?.github_pages?.compatible).length;
  const forkable = apps.filter((a) => a.forkable).length;
  const sizes = apps.map(getEffectiveSizeKb).filter(Boolean).sort((a, b) => a - b);
  const median = sizes[Math.floor(sizes.length / 2)] || 0;

  document.getElementById('stat-apps').textContent = apps.length;
  document.getElementById('stat-forkable').textContent = `${forkable} / ${apps.length}`;
  document.getElementById('stat-ghpages').textContent = `${ghPages} / ${apps.length}`;

  if (state.techMode) {
    document.getElementById('stat-fourth-val').textContent = `${median} Ko`;
    document.getElementById('stat-fourth-label').textContent = t('stat_median');
  } else {
    document.getElementById('stat-fourth-val').textContent = '0 €';
    document.getElementById('stat-fourth-label').textContent = t('stat_no_account');
  }
}

function matchesFacets(app) {
  for (const facet of state.facets) {
    if (['github_pages', 'shared_hosting', 'vps', 'local'].includes(facet)) {
      if (!app.hosting?.[facet]?.compatible) return false;
    } else if (facet === 'free_hosting') {
      if (!app.hosting?.github_pages?.compatible) return false;
    } else if (facet === 'mobile_optimal') {
      if (app.devices?.mobile?.rating !== 'optimal') return false;
    } else if (facet === 'forkable') {
      if (!app.forkable) return false;
    } else if (facet === 'lightweight') {
      if ((app.harness?.estimatedSizeKb || 999) > 150) return false;
    }
  }
  return true;
}

function renderApps() {
  const grid = document.getElementById('apps-grid');
  const q = normalize(state.query);
  const catMap = new Map(getMergedCategories().map((c) => [c.id, c.label]));
  const multipleStoresActive = [...state.stores.values()].filter((s) => s.enabled).length > 1;

  const filtered = getAllActiveApps().filter((app) => {
    if (state.collection && COLLECTIONS[state.collection]) {
      if (!COLLECTIONS[state.collection].includes(app.id)) return false;
    }
    if (state.category !== 'all' && app.category !== state.category) return false;
    if (!matchesFacets(app)) return false;
    if (q) {
      const hay = normalize(
        [
          app.name,
          app.tagline,
          app.description,
          app._sourceStore.name,
          catMap.get(app.category),
          ...(app.stack || []),
          app.harness?.privacy,
          ...Object.entries(app.hosting || {})
            .filter(([, v]) => v.compatible)
            .map(([k]) => HOSTING_LABELS[k]),
        ].join(' ')
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  grid.innerHTML = '';
  for (const app of filtered) {
    const card = document.createElement('article');
    card.className = 'app-card';

    const pcClass = app.devices?.pc?.rating === 'optimal' ? 'optimal' : '';
    const mobClass =
      app.devices?.mobile?.rating === 'optimal'
        ? 'optimal'
        : app.devices?.mobile?.rating === 'a-ameliorer'
          ? 'warn'
          : '';

    const isFreeStatic = Boolean(app.hosting?.github_pages?.compatible);
    let chipsHtml = '';
    if (state.techMode) {
      chipsHtml = `<div class="hosting-chips">${Object.entries(app.hosting || {})
        .filter(([, v]) => v.compatible)
        .map(([k]) => `<span class="host-chip">${HOSTING_LABELS[k]}</span>`)
        .join('')}</div>`;
    }

    const footerLine = state.techMode
      ? app.harness?.measured
        ? `Mesuré : ${Math.round(app.harness.measured.pcTransferredKb)} Ko · Mobile ${app.harness.measured.mobileOverflowPx}px débord.`
        : `Harnais : ~${app.harness?.estimatedSizeKb || 50} Ko · ${app.harness?.speed || 'Rapide'}`
      : isFreeStatic
        ? app.forkable
          ? '☁ Publiable gratuitement · ✨ Personnalisable'
          : '☁ Publiable gratuitement · Sans compte'
        : app.forkable
          ? '🏠 Hébergement PHP · ✨ Personnalisable'
          : '🏠 Hébergement PHP · Sans compte';

    const visualHtml = app.screenshots?.pc
      ? `
      <div class="card-visual" data-open-visual="${escapeHtml(app._federatedKey)}" title="Voir la fiche PC & Mobile">
        ${multipleStoresActive ? `<span class="card-source-pill">${escapeHtml(app._sourceStore.name)}</span>` : ''}
        <img class="card-shot-pc" src="${escapeHtml(app.screenshots.pc)}" alt="Capture PC de ${escapeHtml(app.name)}" loading="lazy">
        ${app.screenshots.mobile ? `<img class="card-shot-mobile" src="${escapeHtml(app.screenshots.mobile)}" alt="Capture Mobile de ${escapeHtml(app.name)}" loading="lazy">` : ''}
      </div>`
      : '';

    card.innerHTML = `
      ${visualHtml}
      <div class="app-card-head">
        ${appIconMarkup(app)}
        <div class="app-card-meta">
          <h3>${escapeHtml(app.name)}</h3>
          <span class="app-card-cat">${escapeHtml(catMap.get(app.category) || app.category)}</span>
        </div>
      </div>
      <p class="app-card-tagline">${escapeHtml(app.tagline)}</p>
      <div class="device-row">
        <span class="device-badge ${pcClass}">🖥 PC : ${RATING_LABELS[app.devices?.pc?.rating] || 'OK'}</span>
        <span class="device-badge ${mobClass}">📱 Mobile : ${RATING_LABELS[app.devices?.mobile?.rating] || 'OK'}</span>
      </div>
      ${chipsHtml}
      <div class="harness-line">${escapeHtml(footerLine)}</div>
      <div class="app-card-actions">
        <a class="btn-primary-sm btn-launch" href="${escapeHtml(safeHttpUrl(app.liveUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('card_try'))}</a>
        <button type="button" class="btn-outline" data-details-id="${escapeHtml(app._federatedKey)}">${escapeHtml(app.forkable ? t('card_customize') : t('card_details'))}</button>
        <button type="button" class="btn-pin" data-pin-id="${escapeHtml(app.id)}" aria-pressed="${String(state.pinnedIds.includes(app.id))}" title="${state.pinnedIds.includes(app.id) ? 'Retirer du dock' : 'Épingler dans mon dock'}" aria-label="Épingler ${escapeHtml(app.name)}">📌</button>
      </div>
    `;

    card.querySelector('[data-details-id]').addEventListener('click', () => openAppModal(app, false));
    card.querySelector('[data-open-visual]')?.addEventListener('click', () => openAppModal(app, false));
    card.querySelector('[data-pin-id]')?.addEventListener('click', () => togglePinApp(app.id));
    grid.appendChild(card);
  }

  const hasFilters = state.category !== 'all' || state.facets.size > 0 || state.query.length > 0 || Boolean(state.collection);
  document.getElementById('results-count').textContent = `${filtered.length} application${filtered.length > 1 ? 's' : ''}`;
  document.getElementById('reset-filters-btn').hidden = !hasFilters;
  document.getElementById('empty-state').hidden = filtered.length > 0;
}

function openAppModal(app, focusRemix = false) {
  state.activeApp = app;
  state.liveIframeLoaded = false;

  const modal = document.getElementById('app-modal');
  setAppIconElement(document.getElementById('modal-app-icon'), app);

  document.getElementById('modal-app-name').textContent = app.name;
  document.getElementById('modal-app-license').textContent = app.forkable ? 'Libre & Personnalisable' : app.license || 'Gratuit';
  document.getElementById('modal-app-tagline').textContent = app.tagline;
  document.getElementById('modal-app-desc').textContent = app.description || app.tagline;

  document.getElementById('modal-live-link').href = app.liveUrl;
  const modalPinBtn = document.getElementById('modal-pin-btn');
  if (modalPinBtn) {
    const pinned = state.pinnedIds.includes(app.id);
    modalPinBtn.setAttribute('aria-pressed', String(pinned));
    modalPinBtn.textContent = pinned ? '📌 Épinglée' : '📌 Épingler';
  }
  const repoLink = document.getElementById('modal-repo-link');
  repoLink.href = app.repoUrl || app.liveUrl;
  repoLink.hidden = !app.repoUrl;

  const forkLink = document.getElementById('modal-fork-link');
  forkLink.href = app.repoUrl ? `${app.repoUrl.replace(/\/$/, '')}/fork` : '#';
  forkLink.hidden = !app.forkable || !app.repoUrl;

  // PC & Mobile Showcase
  document.getElementById('modal-pc-rating').textContent = RATING_LABELS[app.devices?.pc?.rating] || 'Compatible';
  document.getElementById('modal-mobile-rating').textContent = RATING_LABELS[app.devices?.mobile?.rating] || 'Compatible';
  document.getElementById('modal-pc-url').textContent = app.liveUrl.replace(/^https?:\/\//, '');

  renderStaticViewports(app);

  document.getElementById('modal-pc-highlights').innerHTML = (app.devices?.pc?.highlights || [])
    .map((h) => `<li>${escapeHtml(h)}</li>`)
    .join('');
  document.getElementById('modal-mobile-highlights').innerHTML = (app.devices?.mobile?.highlights || [])
    .map((h) => `<li>${escapeHtml(h)}</li>`)
    .join('');

  document.getElementById('toggle-live-iframe').textContent = 'Tester en direct ici (aperçu interactif)';
  const iframeHint = document.getElementById('live-iframe-hint');
  if (iframeHint) iframeHint.hidden = true;

  // Guided Remix section
  document.getElementById('modal-customize-tip').textContent =
    app.contribute?.customizeTip || "Vous pouvez adapter cette application à votre propre usage et la publier gratuitement.";
  document.getElementById('modal-good-for').innerHTML = (app.contribute?.goodFor || [])
    .map((g) => `<li>${escapeHtml(g)}</li>`)
    .join('');

  const isFreeStatic = Boolean(app.hosting?.github_pages?.compatible);
  document.getElementById('modal-hosting-human-note').textContent = isFreeStatic
    ? '✅ Mise en ligne gratuite possible en 2 minutes (aucun serveur à louer).'
    : 'ℹ️ Cette application nécessite un hébergement web classique (PHP) pour sa version complète.';

  // Technical details (auto-open only if techMode is active)
  const techDetails = document.getElementById('modal-tech-details');
  techDetails.open = state.techMode;

  document.getElementById('modal-hosting-grid').innerHTML = Object.entries(app.hosting || {})
    .map(([key, info]) => {
      const cls = !info.compatible ? 'no' : info.level === 'partiel' ? 'partial' : 'ok';
      const badge = !info.compatible ? 'Non compatible' : info.level === 'partiel' ? 'Partiel' : info.level === 'export' ? 'Export statique' : 'Natif';
      return `
        <div class="hosting-card ${cls}">
          <div class="hosting-card-head">
            <strong>${escapeHtml(HOSTING_LABELS[key] || key)}</strong>
            <span class="pill">${badge}</span>
          </div>
          <p>${escapeHtml(info.note)}</p>
        </div>
      `;
    })
    .join('');

  const m = app.harness?.measured;
  const sizeDisplay = m
    ? `${Math.round(m.pcTransferredKb)} Ko mesurés (${m.pcRequests} req.)`
    : `${app.harness?.footprint || 'Léger'} (~${app.harness?.estimatedSizeKb || 50} Ko)`;

  document.getElementById('modal-harness-metrics').innerHTML = `
    <div class="h-metric"><span>Poids / Empreinte</span><strong>${escapeHtml(sizeDisplay)}</strong></div>
    <div class="h-metric"><span>Vitesse</span><strong>${escapeHtml(app.harness?.speed || 'Rapide')}</strong></div>
    <div class="h-metric"><span>Dépendances</span><strong>${escapeHtml(app.harness?.dependencies || 'Minimales')}</strong></div>
    <div class="h-metric"><span>Confidentialité</span><strong>${escapeHtml(app.harness?.privacy || 'Local-first')}</strong></div>
  `;

  const securityBadges = [...(app.harness?.security || [])];
  if (m) {
    securityBadges.unshift(`Capture vérifiée le ${m.capturedAt} (HTTP ${m.httpStatus})`);
    securityBadges.push(`Mobile : ${m.mobileOverflowPx}px débordement`);
    securityBadges.push(`${m.thirdPartyHostCount} hôte(s) tiers`);
  }
  document.getElementById('modal-security-tags').innerHTML = securityBadges
    .map((s) => `<span class="pill pill-accent">✓ ${escapeHtml(s)}</span>`)
    .join('');

  document.getElementById('modal-stack-tags').innerHTML = (app.stack || [])
    .map((t) => `<span class="pill">${escapeHtml(t)}</span>`)
    .join('');

  // On-demand GitHub Freshness button
  const ghBtn = document.getElementById('modal-github-freshness-btn');
  const ghRes = document.getElementById('modal-github-freshness-result');
  const ghMatch = (app.repoUrl || '').match(/^https?:\/\/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (ghBtn && ghRes) {
    ghBtn.hidden = !ghMatch;
    ghRes.hidden = true;
    ghRes.textContent = '';
    ghBtn.dataset.ghRepo = ghMatch ? `${ghMatch[1]}/${ghMatch[2].replace(/\.git$/, '')}` : '';
  }

  modal.showModal();
  if (focusRemix) {
    setTimeout(() => document.getElementById('modal-remix-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }
}

function renderStaticViewports(app) {
  const pcVp = document.getElementById('modal-pc-viewport');
  const mobVp = document.getElementById('modal-mobile-viewport');

  if (app.screenshots?.pc) {
    pcVp.classList.add('has-shot');
    pcVp.innerHTML = `<img class="modal-shot-pc" src="${escapeHtml(app.screenshots.pc)}" alt="Capture réelle PC de ${escapeHtml(app.name)}">`;
  } else {
    pcVp.classList.remove('has-shot');
    pcVp.innerHTML = `<p class="eyebrow">APERÇU BUREAU</p><p style="font-weight:600">${escapeHtml(app.name)}</p><p class="muted small">${escapeHtml(app.devices?.pc?.previewNotes || app.tagline)}</p>`;
  }

  if (app.screenshots?.mobile) {
    mobVp.classList.add('has-shot');
    mobVp.innerHTML = `<img class="modal-shot-mobile" src="${escapeHtml(app.screenshots.mobile)}" alt="Capture réelle Mobile de ${escapeHtml(app.name)}">`;
  } else {
    mobVp.classList.remove('has-shot');
    mobVp.innerHTML = `<p class="eyebrow">APERÇU MOBILE</p><p style="font-weight:600">${escapeHtml(app.name)}</p><p class="muted small">${escapeHtml(app.devices?.mobile?.previewNotes || app.tagline)}</p>`;
  }
}

function renderHarnessModal() {
  if (!state.harness) return;
  const h = state.harness;
  document.getElementById('harness-modal-title').textContent = `${h.name} (v${h.version})`;
  document.getElementById('harness-modal-body').innerHTML = `
    <p>${escapeHtml(h.summary)}</p>
    <div class="hosting-grid">
      ${h.pillars
        .map(
          (p) => `
        <div class="hosting-card ok">
          <div class="hosting-card-head"><strong>${escapeHtml(p.title)}</strong></div>
          <p style="margin-bottom:8px;color:#195840;font-weight:600">${escapeHtml(p.budget)}</p>
          <ul class="check-list">${p.checks.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
        </div>
      `
        )
        .join('')}
    </div>
    <div class="modal-cta-bar">
      <a class="btn-outline" href="data/harness.json" target="_blank" rel="noopener">Télécharger harness.json ↗</a>
    </div>
  `;
}

// Visual Store Builder
function renderBuilderPicker() {
  const picker = document.getElementById('builder-apps-picker');
  if (!picker || !state.originalCatalog) return;
  picker.innerHTML = '';

  for (const app of state.originalCatalog.apps) {
    const checked = state.builderSelectedIds.has(app.id);
    const label = document.createElement('label');
    label.className = 'picker-item';
    const iconResolved = app.iconUrl ? resolveUrl(app.iconUrl, './data/store.json') : '';
    label.innerHTML = `
      <input type="checkbox" ${checked ? 'checked' : ''} value="${escapeHtml(app.id)}">
      ${iconResolved ? `<img src="${iconResolved}" alt="">` : ''}
      <span>${escapeHtml(app.name)}</span>
    `;
    label.querySelector('input').addEventListener('change', (e) => {
      if (e.target.checked) state.builderSelectedIds.add(app.id);
      else state.builderSelectedIds.delete(app.id);
      updateBuilderCount();
    });
    picker.appendChild(label);
  }
  updateBuilderCount();
}

function updateBuilderCount() {
  const total = state.builderSelectedIds.size + state.builderCustomApps.length;
  const el = document.getElementById('builder-selected-count');
  if (el) el.textContent = `${total} sélectionnée${total > 1 ? 's' : ''}`;
}

function renderCustomAppsList() {
  const list = document.getElementById('builder-custom-apps-list');
  list.innerHTML = '';
  state.builderCustomApps.forEach((app, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span><strong>${escapeHtml(app.name)}</strong> · ${escapeHtml(app.liveUrl)}</span><button type="button" class="btn-link" data-remove-idx="${idx}">Retirer</button>`;
    li.querySelector('button').addEventListener('click', () => {
      state.builderCustomApps.splice(idx, 1);
      renderCustomAppsList();
      updateBuilderCount();
    });
    list.appendChild(li);
  });
  updateBuilderCount();
}

function toPortableAssetUrl(relPath) {
  if (!relPath) return '';
  if (/^https?:\/\//i.test(relPath)) return safeHttpUrl(relPath, '');
  const clean = relPath.replace(/^\.\.\//, '').replace(/^\.\//, '');
  return new URL(clean, CANONICAL_STORE_BASE).href;
}

function buildCustomStoreJson({ portableAssets = false } = {}) {
  const name = document.getElementById('builder-store-name').value.trim() || 'Mon Store Open Source';
  const owner = document.getElementById('builder-owner-name').value.trim() || 'Créateur';
  const tagline =
    document.getElementById('builder-tagline').value.trim() ||
    'Ma sélection personnelle de webapps gratuites, libres et personnalisables.';
  const slug = normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mon-store';

  const picked = state.originalCatalog.apps
    .filter((a) => state.builderSelectedIds.has(a.id))
    .map((a) => {
      if (!portableAssets) return a;
      return {
        ...a,
        iconUrl: a.iconUrl ? toPortableAssetUrl(a.iconUrl) : undefined,
        screenshots: a.screenshots
          ? {
              ...a.screenshots,
              pc: a.screenshots.pc ? toPortableAssetUrl(a.screenshots.pc) : undefined,
              mobile: a.screenshots.mobile ? toPortableAssetUrl(a.screenshots.mobile) : undefined,
            }
          : undefined,
      };
    });
  const combinedApps = [...state.builderCustomApps, ...picked];

  return {
    $schema: './store.schema.json',
    protocolVersion: 'cosmics-store/1.0',
    store: {
      id: slug,
      name,
      tagline,
      owner: { name: owner },
      theme: { accent: safeColor(state.builderAccent, '#247958') },
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    federation: {
      discoverable: true,
      peers: [
        {
          id: 'cosmics-jul1n',
          name: 'Cosmics Store',
          catalogUrl: 'https://jul1n.github.io/cosmics-store/data/store.json',
          owner: 'Julien',
          trust: 'verified',
        },
      ],
    },
    categories: state.originalCatalog.categories,
    apps: combinedApps,
  };
}

function appIconMarkup(app) {
  const bg = safeColor(app.iconBg, '#e4f2eb');
  const fg = safeColor(app.accent, '#247958');
  const glyph = escapeHtml(app.iconGlyph || app.name.slice(0, 2).toUpperCase());
  if (app.iconUrl) {
    return `<div class="app-icon has-img" style="background:${bg};color:${fg}"><img class="app-icon-img" src="${escapeHtml(app.iconUrl)}" data-glyph="${glyph}" alt="" loading="lazy" onerror="this.parentElement.classList.remove('has-img');this.parentElement.textContent=this.dataset.glyph"></div>`;
  }
  return `<div class="app-icon" style="background:${bg};color:${fg}">${glyph}</div>`;
}

function setAppIconElement(el, app) {
  el.style.background = safeColor(app.iconBg, '#e4f2eb');
  el.style.color = safeColor(app.accent, '#247958');
  if (app.iconUrl) {
    el.classList.add('has-img');
    el.innerHTML = `<img class="app-icon-img" src="${escapeHtml(app.iconUrl)}" alt="">`;
  } else {
    el.classList.remove('has-img');
    el.textContent = app.iconGlyph || app.name.slice(0, 2).toUpperCase();
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resetFilters() {
  state.category = 'all';
  state.query = '';
  state.collection = null;
  state.facets.clear();
  document.getElementById('search-input').value = '';
  document.querySelectorAll('.facet-chip, .collection-pill').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  renderCategories();
  renderApps();
}

// Event bindings
document.getElementById('search-input').addEventListener('input', (e) => {
  state.query = e.target.value.trim();
  renderApps();
});

document.getElementById('tech-mode-toggle').addEventListener('click', () => {
  state.techMode = !state.techMode;
  renderAll();
});

document.getElementById('eco-enable-tech-btn')?.addEventListener('click', () => {
  state.techMode = true;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.querySelectorAll('.facet-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = btn.dataset.facet;
    if (state.facets.has(f)) state.facets.delete(f);
    else state.facets.add(f);
    btn.setAttribute('aria-pressed', String(state.facets.has(f)));
    renderApps();
  });
});

document.getElementById('reset-filters-btn').addEventListener('click', resetFilters);
document.getElementById('empty-reset-btn').addEventListener('click', resetFilters);

document.querySelectorAll('[data-open-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.openModal)?.showModal();
  });
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => btn.closest('dialog')?.close());
});

document.querySelectorAll('dialog.modal').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

document.getElementById('app-modal')?.addEventListener('close', () => {
  const url = new URL(location.href);
  if (url.searchParams.has('app') || url.searchParams.has('remix')) {
    url.searchParams.delete('app');
    url.searchParams.delete('remix');
    history.replaceState({}, '', url);
  }
});

document.querySelectorAll('[data-preview-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.previewMode;
    document.querySelectorAll('[data-preview-mode]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b === btn))
    );
    document.getElementById('modal-preview-stage').className = `modal-preview-stage mode-${mode}`;
  });
});

document.getElementById('toggle-live-iframe').addEventListener('click', (e) => {
  if (!state.activeApp) return;
  const iframeHint = document.getElementById('live-iframe-hint');
  if (!state.liveIframeLoaded) {
    const url = safeHttpUrl(state.activeApp.liveUrl, '');
    if (!url) return;
    let isSameOrigin = false;
    try {
      isSameOrigin = new URL(url).origin === location.origin;
    } catch {}
    const sandboxAttr = isSameOrigin ? 'allow-scripts allow-forms' : 'allow-scripts allow-same-origin allow-forms';
    const pcVp = document.getElementById('modal-pc-viewport');
    const mobVp = document.getElementById('modal-mobile-viewport');
    pcVp.classList.add('has-shot');
    mobVp.classList.add('has-shot');
    pcVp.innerHTML = `<iframe src="${escapeHtml(url)}" title="Aperçu PC ${escapeHtml(state.activeApp.name)}" loading="lazy" referrerpolicy="no-referrer" sandbox="${sandboxAttr}"></iframe>`;
    mobVp.innerHTML = `<iframe src="${escapeHtml(url)}" title="Aperçu Mobile ${escapeHtml(state.activeApp.name)}" loading="lazy" referrerpolicy="no-referrer" sandbox="${sandboxAttr}"></iframe>`;
    state.liveIframeLoaded = true;
    if (iframeHint) iframeHint.hidden = false;
    e.target.textContent = 'Revenir aux captures statiques';
  } else {
    renderStaticViewports(state.activeApp);
    state.liveIframeLoaded = false;
    if (iframeHint) iframeHint.hidden = true;
    e.target.textContent = 'Tester en direct ici (aperçu interactif)';
  }
});

// Share direct deep-link (?app=<id>)
document.getElementById('modal-share-link')?.addEventListener('click', async (e) => {
  if (!state.activeApp) return;
  const shareUrl = new URL(location.href);
  shareUrl.searchParams.set('app', state.activeApp.id);
  const ok = await copyText(shareUrl.href);
  e.target.textContent = ok ? 'Lien copié ✓' : 'Impossible de copier';
  setTimeout(() => (e.target.textContent = '🔗 Partager'), 2000);
});

// Copy Enriched Frugal AI Remix Prompt
document.getElementById('modal-copy-prompt').addEventListener('click', async (e) => {
  if (!state.activeApp) return;
  const app = state.activeApp;
  const stackStr = (app.stack || ['HTML', 'CSS', 'JavaScript']).join(', ');
  const hostingTarget = app.hosting?.github_pages?.compatible
    ? 'GitHub Pages (100 % statique, gratuit, sans serveur)'
    : 'Hébergement mutualisé PHP ou VPS';
  const prompt = `Je veux créer ma propre version personnalisée de "${app.name}" à partir de son dépôt open-source : ${app.repoUrl || app.liveUrl}
- Usage actuel : ${app.tagline}
- Idée de personnalisation : ${app.contribute?.customizeTip || app.tagline}
- Stack existante : ${stackStr} (${app.license || 'Open Source'})
- Cible de publication : ${hostingTarget}

Consignes strictes (Harnais Frugal Cosmics) :
1. Guide-moi étape par étape en français simple, sans jargon inutile.
2. Préserve la sobriété du projet : pas de framework lourd, cœur < 150 Ko, zéro tracker, fonctionnement sans compte (local-first), zéro débordement horizontal sur mobile (390px).
3. Donne-moi les modifications exactes à appliquer et la procédure pour publier ma version gratuitement.`;
  const ok = await copyText(prompt);
  e.target.textContent = ok ? 'Prompt frugal copié ✓ Collez-le dans votre IA' : 'Copie impossible sur ce navigateur';
  setTimeout(() => (e.target.textContent = '✨ Copier un prompt IA pour la personnaliser'), 2500);
});

// Add current app to user's Store Builder
document.getElementById('modal-add-to-my-store').addEventListener('click', (e) => {
  if (!state.activeApp) return;
  state.builderSelectedIds.add(state.activeApp.id);
  renderBuilderPicker();
  e.target.textContent = 'Ajoutée à votre sélection ✓';
  setTimeout(() => {
    e.target.textContent = '+ Ajouter à mon store';
    document.getElementById('app-modal').close();
    document.getElementById('builder-modal').showModal();
  }, 600);
});

document.getElementById('modal-copy-json').addEventListener('click', async (e) => {
  if (!state.activeApp) return;
  const { _federatedKey, _sourceStore, ...cleanApp } = state.activeApp;
  const ok = await copyText(JSON.stringify(cleanApp, null, 2));
  e.target.textContent = ok ? 'JSON copié ✓' : 'Copie impossible';
  setTimeout(() => (e.target.textContent = 'Copier la fiche JSON'), 1800);
});

document.getElementById('modal-copy-badge')?.addEventListener('click', async (e) => {
  if (!state.activeApp) return;
  const appUrl = `${CANONICAL_STORE_BASE}?app=${encodeURIComponent(state.activeApp.id)}`;
  const badgeUrl = `${CANONICAL_STORE_BASE}assets/badge-cosmics-store.svg`;
  const html = `<a href="${appUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeUrl}" alt="Disponible sur Cosmics Store" height="36"></a>`;
  const ok = await copyText(html);
  e.target.textContent = ok ? 'Badge HTML copié ✓' : 'Copie impossible';
  setTimeout(() => (e.target.textContent = 'Copier le badge SVG (HTML)'), 2000);
});

document.getElementById('copy-mcp-config').addEventListener('click', async (e) => {
  const snippet = JSON.stringify(
    { mcpServers: { 'cosmics-store': { command: 'node', args: ['chemin/vers/cosmics-store/mcp/server.mjs'] } } },
    null,
    2
  );
  const ok = await copyText(snippet);
  e.target.textContent = ok ? 'Configuration copiée ✓' : 'Copie impossible';
  setTimeout(() => (e.target.textContent = 'Copier la configuration MCP'), 1800);
});

document.getElementById('modal-github-freshness-btn')?.addEventListener('click', async (e) => {
  const repo = e.currentTarget.dataset.ghRepo;
  const out = document.getElementById('modal-github-freshness-result');
  if (!repo || !out) return;
  out.hidden = false;
  out.textContent = 'Interrogation de l’API publique GitHub…';
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const pushed = (d.pushed_at || '').slice(0, 10) || '—';
    const lic = d.license?.spdx_id || 'Open Source';
    out.textContent = `GitHub (${repo}) : ★ ${d.stargazers_count ?? 0} · Dernier push : ${pushed} · ${d.open_issues_count ?? 0} issue(s) · Licence : ${lic}`;
  } catch (err) {
    out.textContent = `Impossible de lire GitHub (${err.message})`;
  }
});

// Builder actions
document.getElementById('builder-add-app-btn').addEventListener('click', () => {
  const nameEl = document.getElementById('builder-new-name');
  const urlEl = document.getElementById('builder-new-url');
  const tagEl = document.getElementById('builder-new-tagline');
  const errEl = document.getElementById('builder-add-error');
  const name = nameEl.value.trim();
  let rawUrl = urlEl.value.trim();

  if (!name || !rawUrl) {
    if (errEl) {
      errEl.textContent = 'Indiquez au moins le nom et le lien web de votre application.';
      errEl.hidden = false;
    }
    return;
  }
  if (!/^https?:\/\//i.test(rawUrl)) rawUrl = `https://${rawUrl}`;
  const liveUrl = safeHttpUrl(rawUrl, '');
  if (!liveUrl) {
    if (errEl) {
      errEl.textContent = 'Le lien doit être une adresse web valide (ex : https://mon-app.fr).';
      errEl.hidden = false;
    }
    return;
  }
  if (errEl) errEl.hidden = true;

  const tagline = tagEl.value.trim() || 'Application ajoutée dans mon store personnalisé.';
  let autoFavicon = '';
  try {
    autoFavicon = new URL('/favicon.ico', liveUrl).href;
  } catch {}
  state.builderCustomApps.push({
    id: `custom-${Date.now()}`,
    name,
    tagline,
    description: tagline,
    category: 'outils',
    featured: true,
    accent: safeColor(state.builderAccent, '#247958'),
    iconBg: '#e4f2eb',
    iconGlyph: name.slice(0, 2).toUpperCase(),
    iconUrl: autoFavicon,
    liveUrl,
    repoUrl: liveUrl,
    license: 'Personnalisé',
    openSource: true,
    forkable: true,
    stack: ['Webapp'],
    devices: {
      pc: { supported: true, rating: 'optimal', highlights: ['Accessible dans tout navigateur PC'], previewNotes: tagline },
      mobile: { supported: true, rating: 'optimal', highlights: ['Accessible sur smartphone'], previewNotes: tagline },
    },
    hosting: {
      github_pages: { compatible: true, level: 'natif', note: 'Lien web public.' },
      shared_hosting: { compatible: true, level: 'natif', note: 'Compatible.' },
      vps: { compatible: true, level: 'natif', note: 'Compatible.' },
      local: { compatible: true, level: 'partiel', note: 'Selon l’application.' },
    },
    harness: { footprint: 'Léger', estimatedSizeKb: 80, dependencies: 'Web', speed: 'Rapide', privacy: 'Externe', security: [] },
    contribute: { goodFor: ['Adapter à votre besoin'], customizeTip: 'Ajoutée depuis le créateur visuel.' },
  });
  nameEl.value = '';
  urlEl.value = '';
  tagEl.value = '';
  renderCustomAppsList();
});

document.getElementById('builder-preview-btn').addEventListener('click', () => {
  const customStore = buildCustomStoreJson({ portableAssets: false });
  state.primaryCatalog = customStore;
  state.isCustomPreview = true;
  state.heroIndex = 0;
  state.stores.clear();
  hydrateStoreEntry(customStore, './data/store.json', 'verified', true);
  try {
    localStorage.setItem(CUSTOM_STORE_KEY, JSON.stringify(customStore));
  } catch {}
  document.getElementById('builder-modal').close();
  resetFilters();
  renderAll();
});

document.getElementById('builder-download-btn').addEventListener('click', () => {
  const customStore = buildCustomStoreJson({ portableAssets: true });
  const blob = new Blob([JSON.stringify(customStore, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'store.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById('exit-custom-store-btn').addEventListener('click', () => {
  state.isCustomPreview = false;
  state.isSharedHashPreview = false;
  if (location.hash.startsWith('#store=')) {
    history.replaceState({}, '', location.pathname + location.search);
  }
  try {
    localStorage.removeItem(CUSTOM_STORE_KEY);
  } catch {}
  loadData('./data/store.json', { restoreCustom: false });
});

// Share custom store via compressed #store= URL (zero GitHub account required!)
async function copyShareableStoreUrl(customStore, btnEl, statusEl) {
  const payload = buildCompactSharePayload(customStore);
  const token = await encodeSharedStoreHash(payload);
  const shareUrl = `${location.origin}${location.pathname}#store=${encodeURIComponent(token)}`;
  const ok = await copyText(shareUrl);
  const prev = btnEl.textContent;
  btnEl.textContent = ok ? 'Lien du store copié ✓' : 'Impossible de copier';
  if (statusEl) {
    statusEl.textContent = ok
      ? `Lien autonome prêt (${shareUrl.length} car.) — envoyez-le sur WhatsApp ou par mail, aucun compte GitHub requis !`
      : 'Copie bloquée par le navigateur.';
    statusEl.hidden = false;
  }
  setTimeout(() => (btnEl.textContent = prev), 2600);
}

document.getElementById('builder-share-url-btn')?.addEventListener('click', (e) => {
  const customStore = buildCustomStoreJson({ portableAssets: false });
  copyShareableStoreUrl(customStore, e.currentTarget, document.getElementById('builder-share-status'));
});

document.getElementById('copy-custom-banner-link')?.addEventListener('click', (e) => {
  if (!state.primaryCatalog) return;
  copyShareableStoreUrl(state.primaryCatalog, e.currentTarget, null);
});

// Builder Starter Kits & Accent Swatches
document.querySelectorAll('.kit-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kit = BUILDER_KITS[btn.dataset.kit];
    if (!kit || !state.originalCatalog) return;
    document.getElementById('builder-store-name').value = kit.name;
    document.getElementById('builder-tagline').value = kit.tagline;
    state.builderAccent = kit.accent;
    document.querySelectorAll('#builder-accent-swatches .swatch').forEach((s) =>
      s.setAttribute('aria-pressed', String(s.dataset.accent === kit.accent))
    );
    state.builderSelectedIds = new Set(
      kit.ids ? kit.ids : state.originalCatalog.apps.map((a) => a.id)
    );
    renderBuilderPicker();
  });
});

document.querySelectorAll('#builder-accent-swatches .swatch').forEach((sw) => {
  sw.addEventListener('click', () => {
    state.builderAccent = safeColor(sw.dataset.accent, '#247958');
    document.querySelectorAll('#builder-accent-swatches .swatch').forEach((s) =>
      s.setAttribute('aria-pressed', String(s === sw))
    );
    applyStoreAccent(state.builderAccent);
  });
});

// Editorial Collections
document.querySelectorAll('.collection-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const col = btn.dataset.collection;
    state.collection = state.collection === col ? null : col;
    document.querySelectorAll('.collection-pill').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.collection === state.collection))
    );
    renderApps();
  });
});

// Theme (Dark/Light) & Language (FR/EN) toggles
document.getElementById('theme-toggle')?.addEventListener('click', () => {
  const next = state.theme === 'dark' ? 'light' : 'dark';
  applyDarkMode(next);
  applyStoreAccent(state.primaryCatalog?.store?.theme?.accent || state.builderAccent);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
});

document.getElementById('lang-toggle')?.addEventListener('click', () => {
  const next = state.lang === 'fr' ? 'en' : 'fr';
  applyLang(next);
  renderAll();
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {}
});

// Keyboard shortcuts: "/" or Ctrl+K / Cmd+K focuses search; Escape clears
document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    const input = document.getElementById('search-input');
    input?.focus();
    input?.select();
  } else if (e.key === '/' && !inField && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    document.getElementById('search-input')?.focus();
  } else if (e.key === 'Escape' && document.activeElement?.id === 'search-input') {
    if (state.query) resetFilters();
    document.activeElement.blur();
  }
});

document.getElementById('custom-store-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = document.getElementById('custom-store-url').value.trim();
  const status = document.getElementById('custom-store-status');
  status.textContent = 'Validation et fédération du store…';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const added = hydrateStoreEntry(data, url, 'sandbox', true);
    state.techMode = true;
    renderAll();
    status.textContent = `Store « ${added.name} » (${added.apps.length} apps) fédéré avec succès ✓`;
    document.getElementById('custom-store-url').value = '';
  } catch (err) {
    status.textContent = `Erreur : ${err.message} (vérifiez l'URL ou les en-têtes CORS)`;
  }
});

// PWA installation (Android Chrome / Desktop Edge & Chrome)
let deferredInstallPrompt = null;
const installBtn = document.getElementById('pwa-install-btn');
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (installBtn) installBtn.hidden = false;
});
installBtn?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBtn.hidden = true;
});

// Pin from modal & clear dock
document.getElementById('modal-pin-btn')?.addEventListener('click', () => {
  if (state.activeApp) togglePinApp(state.activeApp.id);
});
document.getElementById('dock-clear-btn')?.addEventListener('click', () => {
  state.pinnedIds = [];
  savePinnedIds();
  renderPinnedDock();
  renderApps();
});

// Boot: initialize theme, language, pinned apps, then load catalog
state.pinnedIds = loadPinnedIds();
const params = new URLSearchParams(location.search);
let initTheme = 'light';
try {
  initTheme =
    localStorage.getItem(THEME_KEY) ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch {}
applyDarkMode(initTheme);

let initLang = params.get('lang') || 'fr';
if (!params.get('lang')) {
  try {
    initLang = localStorage.getItem(LANG_KEY) || 'fr';
  } catch {}
}
applyLang(initLang);

const customCatalogParam = params.get('catalog');
loadData(customCatalogParam || './data/store.json', { restoreCustom: !customCatalogParam })
  .then(() => {
    const requestedApp = params.get('app');
    if (requestedApp) {
      const target = getAllActiveApps().find((a) => a.id === requestedApp);
      if (target) openAppModal(target, params.get('remix') === '1');
    } else if (params.get('builder') === '1') {
      document.getElementById('builder-modal')?.showModal();
    }
  })
  .catch((err) => {
    document.getElementById('apps-grid').innerHTML = `<p class="muted">Erreur de chargement du catalogue (${escapeHtml(err.message)}).</p>`;
  });
