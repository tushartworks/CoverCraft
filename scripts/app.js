// CoverCraft — Main App (Live Preview Edition)
import { preloadAllFonts } from './font-loader.js';
import { setupUploadZone, loadImageFromURL } from './image-handler.js';
import { renderAllCovers, createPreview } from './canvas-renderer.js';
import { exportCover } from './export.js';
import { autoSelectFont, parsePalette } from './auto-mode.js';
import {
  UNSPLASH_CATEGORIES,
  searchUnsplash,
  useUnsplashPhoto,
  isAccessKeyConfigured,
  UnsplashAuthError,
} from './unsplash.js';

// ─── Application State ────────────────────────────────────
const state = {
  mode: 'auto',
  dimensionId: 'portrait',
  ageGroupId: 'prek-4',
  langCode: 'en',
  // Manual mode
  bgMode: 'solid',          // 'solid' | 'image'
  bgImage: null,
  solidBgColor: '#362190',
  font: 'Poppins',
  fontSize: 24,
  lineHeightScale: 125,
  fontColor: '#FFFFFF',
  fontBold: true,
  fontItalic: false,
  fontUnderline: false,
  gradientEnabled: true,
  gradientStartColor: '#000000',
  gradientStartOpacity: 60,
  gradientEndColor: '#362190',
  gradientEndOpacity: 80,
  titleAlign: 'center',
  volumeAlign: 'center',
  authorAlign: 'center',
  title: '',
  volume: '',
  author: '',
  // Auto mode
  autoPrompt: '',
  autoTitle: '',
  autoAuthor: '',
  autoDimId: 'portrait',
  autoBgImage: null,
  // Generated
  fullCanvases: [],
  selectedIndex: -1,
};

// ─── DOM helpers ─────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ─── Live Preview debounce ────────────────────────────────
let renderTimer = null;
let autoUnsplashTimer = null;
let isRendering = false;

function scheduleLiveRender(delay = 350) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(doLiveRender, delay);
}

async function doLiveRender() {
  if (isRendering) { scheduleLiveRender(200); return; }
  isRendering = true;

  const pulse = $('#preview-pulse');
  if (pulse) pulse.style.background = 'var(--warning)';

  try {
    const opts = buildRenderOpts();
    if (!opts.title) { showPlaceholderCanvases(); return; }

    state.fullCanvases = await renderAllCovers(opts);
    updateLivePreviewCards(state.fullCanvases);
  } catch (err) {
    console.warn('Live render error:', err.message);
  } finally {
    isRendering = false;
    if (pulse) pulse.style.background = 'var(--success)';
  }
}

function buildRenderOpts() {
  if (state.mode === 'auto') {
    const font = autoSelectFont(state.ageGroupId);
    const palette = parsePalette(state.autoPrompt || '');
    return {
      dimensionId: state.autoDimId,
      ageGroupId:  state.ageGroupId,
      langCode:    state.langCode,
      bgImage:     state.autoBgImage || null,
      font,
      title:    state.autoTitle,
      volume:   '',
      author:   state.autoAuthor,
      palette,
    };
  }
  return {
    dimensionId:          state.dimensionId,
    ageGroupId:           state.ageGroupId,
    langCode:             state.langCode,
    bgImage:              state.bgMode === 'image' ? state.bgImage : null,
    solidBgColor:         state.bgMode === 'solid' ? state.solidBgColor : null,
    font:                 state.font,
    title:                state.title,
    volume:               state.volume,
    author:               state.author,
    fontSizeScale:        state.fontSize / 24,
    lineHeightScale:      state.lineHeightScale,
    fontColor:            state.fontColor,
    fontBold:             state.fontBold,
    gradientEnabled:      state.gradientEnabled,
    gradientStartColor:   state.gradientStartColor,
    gradientStartOpacity: state.gradientEnabled ? state.gradientStartOpacity : 0,
    gradientEndColor:     state.gradientEndColor,
    gradientEndOpacity:   state.gradientEnabled ? state.gradientEndOpacity : 0,
    titleAlign:           state.titleAlign,
    volumeAlign:          state.volumeAlign,
    authorAlign:          state.authorAlign,
  };
}

function updateLivePreviewCards(canvases) {
  $$('.preview-card').forEach((card, i) => {
    const cvs = card.querySelector('.preview-canvas');
    const src = canvases[i];
    if (!src || !cvs) return;
    const preview = createPreview(src, 560);
    cvs.width  = preview.width;
    cvs.height = preview.height;
    cvs.getContext('2d').drawImage(preview, 0, 0);
  });
}

function showPlaceholderCanvases() {
  $$('.preview-card').forEach(card => {
    const cvs = card.querySelector('.preview-canvas');
    if (!cvs) return;
    const W = 400, H = 520;
    cvs.width = W; cvs.height = H;
    const ctx = cvs.getContext('2d');
    ctx.fillStyle = '#f0f0f4';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d0d0dc';
    ctx.font = '500 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Enter a title to preview', W / 2, H / 2);
  });
}

// ─── Init ────────────────────────────────────────────────
async function init() {
  await preloadAllFonts();
  setupModeTabs();
  setupManualForm();
  setupAutoForm();
  setupPreviewSelection();
  setupDownloadButtons();
  setupUnsplashTab();
  showPlaceholderCanvases();
}

// ─── Mode Tabs (in header) ────────────────────────────────
function setupModeTabs() {
  $$('.mode-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.mode;
      state.mode = mode;
      $$('.mode-tabs .tab').forEach(t => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      $('#manual-panel').classList.toggle('hidden', mode !== 'manual');
      $('#auto-panel').classList.toggle('hidden', mode !== 'auto');
      scheduleLiveRender();
    });
  });
}

// ─── Manual Form ─────────────────────────────────────────
function setupManualForm() {
  setupAlignToggle('#title-align',  v => { state.titleAlign  = v; scheduleLiveRender(); });
  setupAlignToggle('#volume-align', v => { state.volumeAlign = v; scheduleLiveRender(); });
  setupAlignToggle('#author-align', v => { state.authorAlign = v; scheduleLiveRender(); });

  watch('#input-title',  'input', e => { state.title  = e.target.value.replace(/\r\n/g,'\n').trimEnd(); scheduleLiveRender(); });
  watch('#input-volume', 'input', e => { state.volume = e.target.value.trim(); scheduleLiveRender(); });
  watch('#input-author', 'input', e => { state.author = e.target.value.trim(); scheduleLiveRender(); });

  // Dimension cards — Manual
  setupRadioGroup('#manual-panel .dimension-cards', v => { state.dimensionId = v; scheduleLiveRender(); }, 'dim');

  // Background mode tabs (Solid / Image)
  setupBgModeTabs();

  // Solid color
  watch('#solid-bg-color', 'input', e => {
    state.solidBgColor = e.target.value;
    $('#solid-bg-hex').textContent = e.target.value.toUpperCase();
    scheduleLiveRender();
  });

  // Image upload
  setupUploadZone($('#upload-zone'), $('#bg-file'), img => {
    state.bgImage = img;
    showUploadPreview(img);
    scheduleLiveRender();
  });
  setupRemoveButtons();
  setupImageSourceTabs();

  // Font
  watch('#font-select', 'change', e => { state.font = e.target.value; scheduleLiveRender(); });

  // Font size
  const fsSlider = $('#font-size-slider');
  if (fsSlider) {
    fsSlider.addEventListener('input', e => {
      state.fontSize = parseInt(e.target.value, 10);
      $('#font-size-value').textContent = state.fontSize + ' px';
      updateTrackFill(e.target);
      scheduleLiveRender();
    });
    updateTrackFill(fsSlider);
  }

  // Line height
  const lhSlider = $('#line-height-slider');
  if (lhSlider) {
    lhSlider.addEventListener('input', e => {
      state.lineHeightScale = parseInt(e.target.value, 10);
      $('#line-height-value').textContent = (state.lineHeightScale / 100).toFixed(2);
      updateTrackFill(e.target);
      scheduleLiveRender();
    });
    updateTrackFill(lhSlider);
  }

  // Font color
  watch('#font-color', 'input', e => {
    state.fontColor = e.target.value;
    $('#font-color-hex').textContent = e.target.value.toUpperCase();
    scheduleLiveRender();
  });

  // B / I / U
  $$('.fmt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const fmt = btn.dataset.fmt;
      if (fmt === 'bold')      state.fontBold      = btn.classList.contains('active');
      if (fmt === 'italic')    state.fontItalic    = btn.classList.contains('active');
      if (fmt === 'underline') state.fontUnderline = btn.classList.contains('active');
      scheduleLiveRender();
    });
  });

  // Gradient toggle
  const gradCheck = $('#gradient-enabled');
  const gradControls = $('#gradient-controls');
  if (gradCheck) {
    gradCheck.addEventListener('change', () => {
      state.gradientEnabled = gradCheck.checked;
      if (gradControls) gradControls.style.display = gradCheck.checked ? '' : 'none';
      scheduleLiveRender();
    });
  }

  // Gradient colors / opacities
  watchColor('#gradient-start-color', '#gradient-start-hex', v => { state.gradientStartColor = v; });
  watchOpacity('#gradient-start-opacity', '#gradient-start-opacity-value', v => { state.gradientStartOpacity = v; });
  watchColor('#gradient-end-color', '#gradient-end-hex', v => { state.gradientEndColor = v; });
  watchOpacity('#gradient-end-opacity', '#gradient-end-opacity-value', v => { state.gradientEndOpacity = v; });
}

// ─── Auto Form ───────────────────────────────────────────
function setupAutoForm() {
  watch('#auto-prompt', 'input', e => {
    state.autoPrompt = e.target.value.trim();
    scheduleLiveRender();
    scheduleAutoUnsplash(state.autoPrompt);
  });
  watch('#auto-title',  'input', e => { state.autoTitle  = e.target.value.trim(); scheduleLiveRender(); });
  watch('#auto-author', 'input', e => { state.autoAuthor = e.target.value.trim(); scheduleLiveRender(); });
  setupRadioGroup('#auto-panel .dimension-cards', v => { state.autoDimId = v; scheduleLiveRender(); }, 'dim');

  // Clear auto image button
  const clearBtn = $('#auto-img-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.autoBgImage = null;
      $('#auto-img-status')?.classList.add('hidden');
      scheduleLiveRender();
    });
  }
}

// ─── Auto mode: Unsplash image from prompt keywords ──────
const IMAGE_KEYWORDS = [
  'nature','forest','ocean','mountain','city','space','dark','abstract',
  'pattern','texture','sunset','sky','water','gradient','minimal',
  'architecture','galaxy','cosmic','fire','smoke','stone','wood','paper',
  'moody','horror','thriller','fantasy','sci-fi','pastel','vintage',
];

function detectImageQuery(prompt) {
  const lower = prompt.toLowerCase();
  for (const kw of IMAGE_KEYWORDS) {
    if (lower.includes(kw)) return kw + ' background';
  }
  return null;
}

function scheduleAutoUnsplash(prompt) {
  clearTimeout(autoUnsplashTimer);
  if (!isAccessKeyConfigured()) return;
  const query = detectImageQuery(prompt);
  if (!query) return;

  autoUnsplashTimer = setTimeout(async () => {
    try {
      const { results } = await searchUnsplash(query, 1, 1);
      if (results.length === 0) return;
      const photo = results[0];
      await useUnsplashPhoto(photo, (img) => {
        state.autoBgImage = img;
        // Show status strip
        const status = $('#auto-img-status');
        const thumb  = $('#auto-img-thumb');
        const label  = $('#auto-img-label');
        if (status) status.classList.remove('hidden');
        if (thumb)  thumb.src = photo.small;
        if (label)  label.textContent = `Photo by ${photo.photographer} · Unsplash`;
        scheduleLiveRender();
      });
    } catch {
      // silent fail — auto image is non-critical
    }
  }, 1200);
}

// ─── Background mode tabs (Solid Color / Background Image) ─
function setupBgModeTabs() {
  const tabs      = $$('.bg-mode-tab');
  const solidPanel = $('#bg-solid-panel');
  const imagePanel = $('#bg-image-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.toggle('active', t === tab));
      const mode = tab.dataset.bg;
      state.bgMode = mode;
      solidPanel?.classList.toggle('hidden', mode !== 'solid');
      imagePanel?.classList.toggle('hidden', mode !== 'image');
      if (mode === 'solid') state.bgImage = null;
      scheduleLiveRender();
    });
  });
}

// ─── Image source tabs (Upload / Unsplash) ───────────────
function setupImageSourceTabs() {
  const tabs         = $$('.image-source-tabs .img-tab');
  const uploadZone   = $('#upload-zone');
  const unsplashZone = $('#unsplash-zone');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.toggle('active', t === tab));
      const src = tab.dataset.src;
      uploadZone?.classList.toggle('hidden',   src !== 'upload');
      unsplashZone?.classList.toggle('hidden', src !== 'unsplash');
    });
  });
}

// ─── Upload preview helpers ───────────────────────────────
function showUploadPreview(img) {
  $('.upload-preview')?.classList.remove('hidden');
  $('.upload-placeholder')?.classList.add('hidden');
  const el = $('#bg-preview-img');
  if (el) el.src = img.src;
}

function setupRemoveButtons() {
  document.querySelectorAll('.btn-remove-img').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      state.bgImage = null;
      $('.upload-preview')?.classList.add('hidden');
      $('.upload-placeholder')?.classList.remove('hidden');
      const fi = $('#bg-file');
      if (fi) fi.value = '';
      scheduleLiveRender();
    });
  });
}

// ─── Preview card selection ───────────────────────────────
function setupPreviewSelection() {
  $$('.preview-card').forEach(card => {
    const select = () => {
      state.selectedIndex = parseInt(card.dataset.index, 10);
      $$('.preview-card').forEach(c => c.setAttribute('aria-checked', 'false'));
      card.setAttribute('aria-checked', 'true');
      showDownloadArea();
    };
    card.addEventListener('click', select);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
    });
  });
}

function showDownloadArea() {
  const source = state.fullCanvases[state.selectedIndex];
  if (!source) return;
  const finalCanvas = $('#final-canvas');
  const maxW = 560;
  const ratio = source.height / source.width;
  finalCanvas.width  = maxW;
  finalCanvas.height = Math.round(maxW * ratio);
  finalCanvas.getContext('2d').drawImage(source, 0, 0, finalCanvas.width, finalCanvas.height);
  $('#download-area')?.classList.remove('hidden');
}

// ─── Download buttons ─────────────────────────────────────
function setupDownloadButtons() {
  const dlBtn  = $('#btn-download');
  const ddMenu = $('#dd-menu');

  dlBtn?.addEventListener('click', e => {
    e.stopPropagation();
    ddMenu?.classList.toggle('hidden');
  });
  document.addEventListener('click', () => ddMenu?.classList.add('hidden'));

  $('#btn-dl-png')?.addEventListener('click', () => {
    const src = state.fullCanvases[state.selectedIndex];
    if (src) exportCover(src, 'png', getFilename());
    ddMenu?.classList.add('hidden');
  });
  $('#btn-dl-jpg')?.addEventListener('click', () => {
    const src = state.fullCanvases[state.selectedIndex];
    if (src) exportCover(src, 'jpg', getFilename());
    ddMenu?.classList.add('hidden');
  });

  // Refresh — re-render live covers
  $('#btn-regenerate')?.addEventListener('click', () => {
    $('#download-area')?.classList.add('hidden');
    $$('.preview-card').forEach(c => c.setAttribute('aria-checked', 'false'));
    state.selectedIndex = -1;
    scheduleLiveRender(0);
  });
}

function getFilename() {
  const t = state.mode === 'auto' ? state.autoTitle : state.title;
  const layouts = ['classic-centered', 'top-banner', 'bold-bottom'];
  return `${t || 'book-cover'}-${layouts[state.selectedIndex] || 'cover'}`;
}

// ─── Unsplash tab ─────────────────────────────────────────
function setupUnsplashTab() {
  const zone        = $('#unsplash-zone');
  const catsEl      = $('#unsp-cats');
  const grid        = $('#unsp-grid');
  const emptyEl     = $('#unsp-empty');
  const searchInput = $('#unsplash-search-input');
  const searchBtn   = $('#btn-unsplash-search');
  const loadMoreBtn = $('#unsp-load-more');

  if (!zone) return;

  if (!isAccessKeyConfigured()) { renderSetupCard(zone); return; }

  let currentQuery     = '';
  let currentPage      = 1;
  let totalPages       = 1;
  let selectedPhotoId  = null;
  let isLoading        = false;

  // Build category chips
  UNSPLASH_CATEGORIES.forEach(cat => {
    const btn = document.createElement('button');
    btn.className   = 'unsp-cat';
    btn.dataset.id  = cat.id;
    btn.textContent = cat.label;
    btn.addEventListener('click', () => selectCategory(cat));
    catsEl.appendChild(btn);
  });

  searchInput?.addEventListener('keydown', e => { if (e.key === 'Enter') triggerSearch(); });
  searchBtn?.addEventListener('click', triggerSearch);

  loadMoreBtn?.addEventListener('click', () => {
    if (currentPage < totalPages && !loadMoreBtn.disabled) {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = 'Loading…';
      currentPage++;
      fetchAndAppend(currentQuery, currentPage, false).then(() => {
        loadMoreBtn.textContent = 'Load more photos';
      });
    }
  });

  function selectCategory(cat) {
    catsEl.querySelectorAll('.unsp-cat').forEach(b => b.classList.toggle('active', b.dataset.id === cat.id));
    searchInput.value = '';
    currentQuery = cat.query;
    currentPage  = 1;
    clearGrid();
    fetchAndAppend(currentQuery, 1, true);
  }

  function triggerSearch() {
    const q = searchInput?.value.trim();
    if (!q) return;
    catsEl.querySelectorAll('.unsp-cat').forEach(b => b.classList.remove('active'));
    currentQuery = q;
    currentPage  = 1;
    clearGrid();
    fetchAndAppend(q, 1, true);
  }

  function clearGrid() {
    grid.querySelectorAll('.unsp-img-card, .unsp-skeleton').forEach(el => el.remove());
    loadMoreBtn?.classList.add('hidden');
    emptyEl?.classList.add('hidden');
    selectedPhotoId = null;
  }

  function showSkeletons(n = 10) {
    for (let i = 0; i < n; i++) {
      const sk = document.createElement('div');
      sk.className = 'unsp-skeleton';
      grid.appendChild(sk);
    }
  }

  function removeSkeletons() {
    grid.querySelectorAll('.unsp-skeleton').forEach(el => el.remove());
  }

  function setLoading(on) {
    isLoading = on;
    if (searchBtn) searchBtn.disabled = on;
    searchBtn?.querySelector('.unsp-btn-label')?.classList.toggle('hidden', on);
    searchBtn?.querySelector('.unsp-btn-spinner')?.classList.toggle('hidden', !on);
  }

  async function fetchAndAppend(query, page, fresh) {
    if (isLoading) return;
    setLoading(true);
    if (fresh) showSkeletons(10);
    try {
      const { results, totalPages: tp } = await searchUnsplash(query, page, 10);
      totalPages = tp;
      removeSkeletons();
      if (results.length === 0 && fresh) {
        emptyEl?.classList.remove('hidden');
        if (emptyEl) emptyEl.querySelector('p').textContent = 'No photos found. Try another keyword.';
        return;
      }
      results.forEach(photo => grid.appendChild(buildCard(photo)));
      if (currentPage < totalPages) {
        loadMoreBtn?.classList.remove('hidden');
        if (loadMoreBtn) loadMoreBtn.disabled = false;
      } else {
        loadMoreBtn?.classList.add('hidden');
      }
    } catch (err) {
      removeSkeletons();
      if (err instanceof UnsplashAuthError) {
        zone.innerHTML = '';
        renderSetupCard(zone);
      } else {
        showToast(err.message, 'error');
        if (fresh) {
          emptyEl?.classList.remove('hidden');
          if (emptyEl) emptyEl.querySelector('p').textContent = err.message;
        }
      }
    } finally {
      setLoading(false);
    }
  }

  function buildCard(photo) {
    const card = document.createElement('div');
    card.className = 'unsp-img-card';
    card.style.backgroundColor = photo.color;
    card.dataset.photoId = photo.id;
    card.setAttribute('role', 'listitem');

    const img = document.createElement('img');
    img.alt      = photo.alt;
    img.loading  = 'lazy';
    img.decoding = 'async';
    img.src      = photo.thumb;

    const overlay = document.createElement('div');
    overlay.className = 'unsp-overlay';

    const useBtn = document.createElement('button');
    useBtn.className = 'unsp-use-btn';
    useBtn.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg> Use Photo`;

    const attr = document.createElement('p');
    attr.className = 'unsp-photographer';
    attr.innerHTML = `<a href="${photo.photographerUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${photo.photographer}</a>`;

    const checkBadge = document.createElement('div');
    checkBadge.className = 'unsp-check-badge';
    checkBadge.innerHTML = '✓';

    overlay.appendChild(useBtn);
    overlay.appendChild(attr);
    card.appendChild(img);
    card.appendChild(overlay);
    card.appendChild(checkBadge);

    useBtn.addEventListener('click', async e => {
      e.stopPropagation();
      if (useBtn.classList.contains('loading')) return;
      useBtn.classList.add('loading');
      useBtn.innerHTML = `<span class="unsp-use-spinner"></span> Loading…`;

      try {
        await useUnsplashPhoto(photo, loadedImg => {
          state.bgImage = loadedImg;
          state.bgMode  = 'image';
          markCardSelected(card, photo);
          showToast(`Photo by ${photo.photographer} applied`, 'success');
          useBtn.innerHTML = `✓ Applied`;
          useBtn.style.background = 'var(--success)';
          scheduleLiveRender();
        });
      } catch (err) {
        showToast(err.message, 'error');
        useBtn.classList.remove('loading');
        useBtn.innerHTML = `Use Photo`;
      }
    });

    card.addEventListener('click', () => { if (!useBtn.classList.contains('loading')) useBtn.click(); });
    return card;
  }

  function markCardSelected(card) {
    grid.querySelectorAll('.unsp-img-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
  }
}

// ─── Setup card (missing API key) ────────────────────────
function renderSetupCard(container) {
  container.innerHTML = `
    <div class="unsp-setup-card">
      <div class="unsp-setup-logo">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 6.75V0h9v6.75h-9zm9 3.75H24V24H0V10.5h7.5v6.75h9V10.5z"/></svg>
      </div>
      <h4>Connect Unsplash</h4>
      <ol class="unsp-setup-steps">
        <li>Open <a href="https://unsplash.com/oauth/applications/968596" target="_blank">unsplash.com/oauth/applications/968596</a></li>
        <li>Copy the <strong>Access Key</strong> (40-char string)</li>
        <li>Paste into <code>scripts/unsplash.js</code> → <code>CLIENT_ID</code></li>
      </ol>
      <div class="unsp-key-input-row">
        <input type="text" id="unsp-key-input" class="unsp-key-input" placeholder="Paste Access Key to test…" />
        <button class="unsp-key-btn" id="unsp-key-test">Test Key</button>
      </div>
    </div>`;

  $('#unsp-key-test')?.addEventListener('click', async () => {
    const key = $('#unsp-key-input')?.value.trim();
    if (!key || key.length < 10) { showToast('Paste a valid Access Key', 'error'); return; }
    const btn = $('#unsp-key-test');
    btn.textContent = 'Testing…'; btn.disabled = true;
    try {
      const res = await fetch('https://api.unsplash.com/search/photos?query=test&per_page=1', {
        headers: { Authorization: `Client-ID ${key}` }
      });
      if (res.ok) {
        showToast('✓ Valid key! Update CLIENT_ID in scripts/unsplash.js', 'success');
        btn.textContent = '✓ Valid!';
      } else {
        showToast('Invalid key — check you copied the Access Key', 'error');
        btn.textContent = 'Test Key'; btn.disabled = false;
      }
    } catch {
      showToast('Network error', 'error');
      btn.textContent = 'Test Key'; btn.disabled = false;
    }
  });
}

// ─── Alignment toggle ─────────────────────────────────────
function setupAlignToggle(selector, onChange) {
  const container = $(selector);
  if (!container) return;
  container.querySelectorAll('.align-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.align-btn').forEach(b => {
        b.classList.remove('selected');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('selected');
      btn.setAttribute('aria-checked', 'true');
      onChange(btn.dataset.align);
    });
  });
}

// ─── Radio group ──────────────────────────────────────────
function setupRadioGroup(containerSel, onChange, dataKey) {
  const container = $(containerSel);
  if (!container) return;
  container.querySelectorAll(`[data-${dataKey}]`).forEach(item => {
    item.addEventListener('click', () => {
      container.querySelectorAll(`[data-${dataKey}]`).forEach(el => {
        el.classList.remove('selected');
        el.setAttribute('aria-checked', 'false');
      });
      item.classList.add('selected');
      item.setAttribute('aria-checked', 'true');
      onChange(item.dataset[dataKey]);
    });
  });
}

// ─── Small helpers ────────────────────────────────────────
function watch(sel, event, handler) {
  const el = $(sel);
  if (el) el.addEventListener(event, handler);
}

function watchColor(colorSel, hexSel, setter) {
  const el = $(colorSel);
  if (!el) return;
  el.addEventListener('input', e => {
    setter(e.target.value);
    const hexEl = $(hexSel);
    if (hexEl) hexEl.textContent = e.target.value.toUpperCase();
    scheduleLiveRender();
  });
}

function watchOpacity(rangeSel, valueSel, setter) {
  const el = $(rangeSel);
  if (!el) return;
  el.addEventListener('input', e => {
    setter(parseInt(e.target.value, 10));
    const vEl = $(valueSel);
    if (vEl) vEl.textContent = e.target.value + '%';
    updateTrackFill(e.target);
    scheduleLiveRender();
  });
  updateTrackFill(el);
}

function updateTrackFill(slider) {
  const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.setProperty('--track-fill', pct + '%');
}

function showToast(message, type = 'error') {
  const container = $('#toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('exit'); setTimeout(() => toast.remove(), 300); }, 3000);
}

// ─── Boot ─────────────────────────────────────────────────
init().catch(console.error);
