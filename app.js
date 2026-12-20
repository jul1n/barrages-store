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
  pinnedIds: [],
};

const PINNED_APPS_KEY = 'cosmics-pinned-apps-v1';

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
const CUSTOM_STORE_KEY = 'cosmics-custom-store-v1';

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
  if (restoreCustom && catalogUrl === './data/store.json') {
    try {
      const savedRaw = localStorage.getItem(CUSTOM_STORE_KEY);
      if (savedRaw) {
        const savedCatalog = JSON.parse(savedRaw);
        validateCatalog(savedCatalog);
        state.primaryCatalog = savedCatalog;
        state.isCustomPreview = true;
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
  const activeCount = [...state.stores.values()].filter((s) => s.enabled).length;
  document.getElementById('store-name').textContent = store.name;
  document.getElementById('store-owner-badge').textContent =
    activeCount > 1
      ? `Mode fédéré · ${activeCount} stores actifs`
      : state.isCustomPreview
        ? `Aperçu personnalisé · Par ${store.owner?.name || 'vous'}`
        : 'Webapps gratuites, libres & personnalisables';
  document.title = `${store.name} — Webapps gratuites, libres & personnalisables`;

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
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    btn.setAttribute('aria-pressed', String(state.category === cat.id));
    btn.innerHTML = `<span>${escapeHtml(cat.icon || '•')} ${escapeHtml(cat.label)}</span><span class="cat-count">${count}</span>`;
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
    document.getElementById('stat-fourth-label').textContent = 'Poids médian mesuré';
  } else {
    document.getElementById('stat-fourth-val').textContent = '0 €';
    document.getElementById('stat-fourth-label').textContent = 'Sans compte, ni publicité';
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
        <a class="btn-primary-sm btn-launch" href="${escapeHtml(safeHttpUrl(app.liveUrl))}" target="_blank" rel="noopener noreferrer">Essayer ↗</a>
        <button type="button" class="btn-outline" data-details-id="${escapeHtml(app._federatedKey)}">${app.forkable ? 'Personnaliser' : 'Fiche'}</button>
        <button type="button" class="btn-pin" data-pin-id="${escapeHtml(app.id)}" aria-pressed="${String(state.pinnedIds.includes(app.id))}" title="${state.pinnedIds.includes(app.id) ? 'Retirer du dock' : 'Épingler dans mon dock'}" aria-label="Épingler ${escapeHtml(app.name)}">📌</button>
      </div>
    `;

    card.querySelector('[data-details-id]').addEventListener('click', () => openAppModal(app, false));
    card.querySelector('[data-open-visual]')?.addEventListener('click', () => openAppModal(app, false));
    card.querySelector('[data-pin-id]')?.addEventListener('click', () => togglePinApp(app.id));
    grid.appendChild(card);
  }

  const hasFilters = state.category !== 'all' || state.facets.size > 0 || state.query.length > 0;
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
            <strong>${HOSTING_LABELS[key] || key}</strong>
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
  if (app.iconUrl) {
    return `<div class="app-icon has-img" style="background:${bg};color:${fg}"><img class="app-icon-img" src="${escapeHtml(app.iconUrl)}" alt="" loading="lazy"></div>`;
  }
  return `<div class="app-icon" style="background:${bg};color:${fg}">${escapeHtml(app.iconGlyph || app.name.slice(0, 2).toUpperCase())}</div>`;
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
    .replace(/"/g, '&quot;');
}

function resetFilters() {
  state.category = 'all';
  state.query = '';
  state.facets.clear();
  document.getElementById('search-input').value = '';
  document.querySelectorAll('.facet-chip').forEach((b) => b.setAttribute('aria-pressed', 'false'));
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

// Copy AI Remix Prompt
document.getElementById('modal-copy-prompt').addEventListener('click', async (e) => {
  if (!state.activeApp) return;
  const app = state.activeApp;
  const prompt = `Je veux créer ma propre version personnalisée de "${app.name}" à partir de son projet open-source (${app.repoUrl || app.liveUrl}).
Idée de départ : ${app.contribute?.customizeTip || app.tagline}
Guide-moi étape par étape, en français simple et sans jargon technique, pour l'adapter à mon besoin et la mettre en ligne gratuitement sur GitHub Pages.`;
  const ok = await copyText(prompt);
  e.target.textContent = ok ? 'Prompt copié ✓ Collez-le dans votre IA' : 'Copie impossible sur ce navigateur';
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
  state.builderCustomApps.push({
    id: `custom-${Date.now()}`,
    name,
    tagline,
    description: tagline,
    category: 'outils',
    featured: true,
    accent: '#247958',
    iconBg: '#e4f2eb',
    iconGlyph: name.slice(0, 2).toUpperCase(),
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
  try {
    localStorage.removeItem(CUSTOM_STORE_KEY);
  } catch {}
  loadData('./data/store.json', { restoreCustom: false });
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

// Boot
state.pinnedIds = loadPinnedIds();
const params = new URLSearchParams(location.search);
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
