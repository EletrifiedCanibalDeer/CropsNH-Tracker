// ── VERSION ──────────────────────────────────────────────────────────────────
window.CROPS_VERSION = 'v2.0';
const DATA_VERSION = '2';
const LS_KEY = 'cropsnh_v1';
const DATES_KEY = 'cropsnh_dates_v1';

const _savedVersion = localStorage.getItem('cropsnh_data_version');
if (_savedVersion !== DATA_VERSION) {
  localStorage.removeItem('cropsnh_data_v1');
  localStorage.setItem('cropsnh_data_version', DATA_VERSION);
}

const DATA = RAW_DATA.map((item, i) => ({ ...item, id: i }));

let found = new Set(JSON.parse(localStorage.getItem(LS_KEY) || '[]'));
let foundDates = JSON.parse(localStorage.getItem(DATES_KEY) || '{}');

let activeFilter = 'all', searchVal = '', activeTier = 'all';

function save() {
  localStorage.setItem(LS_KEY, JSON.stringify([...found]));
  localStorage.setItem(DATES_KEY, JSON.stringify(foundDates));
}

// ── POOL HELPERS ─────────────────────────────────────────────────────────────

// Title-case a camelCase pool id  e.g. "oreBerry" → "Ore Berry"
function poolLabel(id) {
  return id
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, s => s.toUpperCase())
    .trim();
}

// Build the ordered list of pool ids to render.
// Each pool must have ≥2 members. "Uncategorized" appended at end.
function buildPoolList() {
  const counts = {};
  DATA.forEach(item => {
    (item.pools || []).forEach(p => {
      counts[p] = (counts[p] || 0) + 1;
    });
  });
  const valid = Object.keys(counts)
    .filter(p => counts[p] >= 2)
    .sort((a, b) => a.localeCompare(b));
  return valid;
}

// ── TIER FILTER BUTTONS ───────────────────────────────────────────────────────
function buildTierButtons() {
  const tiers = [...new Set(DATA.map(d => d.tier))].sort((a, b) => a - b);
  const fg = document.getElementById('tier-fg');
  fg.innerHTML = '<button class="fb on" data-tier="all">All Tiers</button>';
  tiers.forEach(t => {
    const btn = document.createElement('button');
    btn.className = 'fb';
    btn.dataset.tier = t;
    btn.textContent = 'T' + t;
    fg.appendChild(btn);
  });
  fg.addEventListener('click', e => {
    const btn = e.target.closest('[data-tier]');
    if (!btn) return;
    fg.querySelectorAll('.fb').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    activeTier = btn.dataset.tier === 'all' ? 'all' : +btn.dataset.tier;
    applyFilter();
  });
}

// ── BUILD UI ──────────────────────────────────────────────────────────────────
function buildUI() {
  const content = document.getElementById('content');
  content.innerHTML = '';

  const validPools = buildPoolList();

  // Build set of crop IDs that appear in at least one valid pool
  const categorised = new Set();
  validPools.forEach(pool => {
    DATA.forEach(item => {
      if ((item.pools || []).includes(pool)) categorised.add(item.id);
    });
  });

  // Render pool accordions
  validPools.forEach(pool => {
    const members = DATA.filter(item => (item.pools || []).includes(pool))
      .sort((a, b) => a.tier - b.tier || a.n.localeCompare(b.n));
    if (members.length < 2) return;
    content.appendChild(buildSection(pool, poolLabel(pool), members, false));
  });

  // Render Uncategorized accordion
  const uncategorised = DATA.filter(item => !categorised.has(item.id))
    .sort((a, b) => a.tier - b.tier || a.n.localeCompare(b.n));
  if (uncategorised.length > 0) {
    content.appendChild(buildSection('uncategorized', 'Uncategorized', uncategorised, false));
  }

  updateAllStats();
  document.querySelectorAll('.section').forEach(s => updateSectionStat(s));
}

function buildSection(poolId, label, members, openByDefault) {
  const sec = document.createElement('div');
  sec.className = 'section' + (openByDefault ? ' open' : '');
  sec.dataset.pool = poolId;

  // Search divider pill
  const divider = document.createElement('div');
  divider.className = 'search-divider';
  divider.innerHTML = `<div class="sdline"></div><span class="sdpill">${label}</span><div class="sdline"></div>`;
  divider.style.display = 'none';
  sec.appendChild(divider);

  // Header
  const hdr = document.createElement('div');
  hdr.className = 'sh';
  hdr.innerHTML = `<span class="sarrow">▶</span><span class="sname">${label}</span><div class="strack"><div class="sfill"></div></div><span class="sstat">0 / ${members.length}</span>`;
  hdr.addEventListener('click', () => sec.classList.toggle('open'));
  sec.appendChild(hdr);

  // Body + grid
  const body = document.createElement('div');
  body.className = 'sbody';
  const grid = document.createElement('div');
  grid.className = 'grid';
  members.forEach(item => grid.appendChild(createCard(item, sec)));
  body.appendChild(grid);
  sec.appendChild(body);

  return sec;
}

// ── CARD ──────────────────────────────────────────────────────────────────────
function createCard(item, sec) {
  const card = document.createElement('div');
  card.className = `card${found.has(item.id) ? ' found' : ''}`;
  card.dataset.id = item.id;
  card.dataset.name = item.n.toLowerCase();
  card.dataset.tier = item.tier;

  const soilClass = {
    'Farmland':'farmland','Stone':'stone','Dirt':'dirt','Netherrack':'netherrack',
    'Sand':'sand','Soulsand':'soulsand','Sand+Dirt':'sanddirt','Graveyard':'graveyard',
    'Thaum Logs':'thaumlogs','Dirt+Slimy':'dirtslimy','Brick':'brick'
  }[item.soil] || 'stone';

  const tierTag    = `<span class="tag tier-tag">T${item.tier}</span>`;
  const soilTag    = `<span class="tag soil soil-${soilClass}">${item.soil}</span>`;
  const outputTags = item.output.split('/').map(o => `<span class="tag output">${o.trim()}</span>`).join('');
  const msbTag     = item.msb && item.msb !== 'None' ? `<span class="tag msb">${item.msb}</span>` : '';
  const prefsTag   = item.prefs ? `<span class="tag prefs">${item.prefs}</span>` : '';
  const dateStr    = foundDates[item.id] ? `<div class="cd">${formatDate(foundDates[item.id])}</div>` : '';

  card.innerHTML = `
    <div class="dot"></div>
    <div class="ci">
      <div class="cn">${item.n}</div>
      <div class="tags">${tierTag}${soilTag}${msbTag}</div>
      <div class="tags output-row">${outputTags}</div>
      <div class="tags prefs-row">${prefsTag}</div>
    </div>
    ${dateStr}`;

  card.addEventListener('click', () => toggleItem(item.id, sec));
  return card;
}

function formatDate(ts) {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getFullYear()).slice(-2)}`;
}

// ── TOGGLE — syncs ALL cards with same id across all sections ─────────────────
function toggleItem(id, originSec) {
  if (found.has(id)) {
    found.delete(id);
    delete foundDates[id];
  } else {
    found.add(id);
    foundDates[id] = Date.now();
  }
  save();

  // Update every card with this id across all sections
  document.querySelectorAll(`.card[data-id="${id}"]`).forEach(card => {
    const isFnd = found.has(id);
    card.classList.toggle('found', isFnd);
    let dateEl = card.querySelector('.cd');
    if (isFnd) {
      if (!dateEl) { dateEl = document.createElement('div'); dateEl.className = 'cd'; card.appendChild(dateEl); }
      dateEl.textContent = formatDate(foundDates[id]);
    } else {
      dateEl?.remove();
    }
  });

  // Update stats for all sections that contain this crop
  document.querySelectorAll('.section').forEach(sec => {
    if (sec.querySelector(`.card[data-id="${id}"]`)) updateSectionStat(sec);
  });
  updateAllStats();
}

// ── STATS ─────────────────────────────────────────────────────────────────────
function updateSectionStat(sec) {
  const cards = sec.querySelectorAll('.card');
  // Count unique IDs to avoid double-counting (each card in this section is unique per pool)
  const total = cards.length;
  const got   = [...cards].filter(c => found.has(+c.dataset.id)).length;
  sec.querySelector('.sfill').style.width = (total ? got / total * 100 : 0) + '%';
  sec.querySelector('.sstat').textContent = `${got} / ${total}`;
}

function updateAllStats() {
  const total = DATA.length;
  const got   = DATA.filter(d => found.has(d.id)).length;
  const pct   = total ? Math.round(got / total * 100) : 0;
  document.getElementById('total-pct').textContent   = pct + '%';
  document.getElementById('total-count').textContent = `${got} / ${total}`;
  document.getElementById('total-bar').style.width   = pct + '%';
}

// ── FILTER ────────────────────────────────────────────────────────────────────
function applyFilter() {
  const q = searchVal.toLowerCase().trim();
  const searching = q.length > 0;
  document.body.classList.toggle('searching', searching);

  document.querySelectorAll('.section').forEach(sec => {
    const divider = sec.querySelector('.search-divider');
    let anyVisible = false;

    sec.querySelectorAll('.card').forEach(card => {
      const id     = +card.dataset.id;
      const item   = DATA[id];
      const isFnd  = found.has(id);
      const tier   = +card.dataset.tier;

      const matchesSearch = !q ||
        card.dataset.name.includes(q) ||
        item.output.toLowerCase().includes(q) ||
        item.soil.toLowerCase().includes(q) ||
        (item.prefs || '').toLowerCase().includes(q);

      const matchesTier   = activeTier === 'all' || tier === activeTier;
      const matchesFilter = activeFilter === 'all' ||
        (activeFilter === 'found'   && isFnd) ||
        (activeFilter === 'missing' && !isFnd);

      const visible = matchesSearch && matchesTier && matchesFilter;
      card.classList.toggle('hidden', !visible);
      if (visible) anyVisible = true;
    });

    if (searching) {
      sec.classList.toggle('empty', !anyVisible);
      if (divider) divider.style.display = anyVisible ? 'flex' : 'none';
    } else {
      sec.classList.remove('empty');
      if (divider) divider.style.display = 'none';
    }
  });
}

// ── CONTROLS ──────────────────────────────────────────────────────────────────
document.querySelector('.fg').addEventListener('click', e => {
  const btn = e.target.closest('[data-f]');
  if (!btn) return;
  document.querySelectorAll('.fg .fb').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  activeFilter = btn.dataset.f;
  applyFilter();
});

document.getElementById('search').addEventListener('input', e => {
  searchVal = e.target.value;
  applyFilter();
});
document.getElementById('sb-clear').addEventListener('click', () => {
  document.getElementById('search').value = '';
  searchVal = '';
  applyFilter();
});

// ── BURGER MENU ───────────────────────────────────────────────────────────────
document.getElementById('menu-btn').addEventListener('click', e => {
  e.stopPropagation();
  document.getElementById('menu-dropdown').classList.toggle('open');
});
document.addEventListener('click', () => document.getElementById('menu-dropdown').classList.remove('open'));

// ── RESET ─────────────────────────────────────────────────────────────────────
document.getElementById('btn-reset').addEventListener('click', () => {
  document.getElementById('modal').classList.add('open');
  document.getElementById('menu-dropdown').classList.remove('open');
});
document.getElementById('reset-confirm-check').addEventListener('change', e => {
  document.getElementById('mc').disabled = !e.target.checked;
});
document.getElementById('mc').addEventListener('click', () => {
  found.clear(); foundDates = {};
  save();
  document.querySelectorAll('.card.found').forEach(c => {
    c.classList.remove('found');
    c.querySelector('.cd')?.remove();
  });
  document.querySelectorAll('.section').forEach(s => updateSectionStat(s));
  updateAllStats();
  document.getElementById('modal').classList.remove('open');
  document.getElementById('reset-confirm-check').checked = false;
  document.getElementById('mc').disabled = true;
  showToast('Progress reset');
});
document.getElementById('mx').addEventListener('click', () => {
  document.getElementById('modal').classList.remove('open');
  document.getElementById('reset-confirm-check').checked = false;
  document.getElementById('mc').disabled = true;
});

// ── EXPORT ────────────────────────────────────────────────────────────────────
document.getElementById('btn-export').addEventListener('click', () => {
  const entries = [...found].map(id => ({ name: DATA[id].n, foundAt: foundDates[id] || null }));
  const blob = new Blob([JSON.stringify({ version: 2, found: entries }, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `cropsnh-${new Date().toISOString().slice(0,10)}.json`;
  a.click(); URL.revokeObjectURL(url);
  document.getElementById('menu-dropdown').classList.remove('open');
  showToast('Exported ✓');
});

// ── IMPORT ────────────────────────────────────────────────────────────────────
document.getElementById('btn-import').addEventListener('click', () => {
  document.getElementById('file-input').click();
  document.getElementById('menu-dropdown').classList.remove('open');
});
document.getElementById('file-input').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = evt => {
    try {
      const data = JSON.parse(evt.target.result);
      const nameToIdx = {};
      DATA.forEach((item, i) => nameToIdx[item.n] = i);
      let imported = 0;
      (data.found || []).forEach(entry => {
        const name = typeof entry === 'string' ? entry : entry.name;
        const ts   = typeof entry === 'object' ? entry.foundAt : null;
        if (nameToIdx[name] !== undefined) {
          found.add(nameToIdx[name]);
          if (ts) foundDates[nameToIdx[name]] = ts;
          imported++;
        }
      });
      save();
      // Re-sync all cards
      document.querySelectorAll('.card').forEach(card => {
        const id   = +card.dataset.id;
        const isFnd = found.has(id);
        card.classList.toggle('found', isFnd);
        let dateEl = card.querySelector('.cd');
        if (isFnd && foundDates[id]) {
          if (!dateEl) { dateEl = document.createElement('div'); dateEl.className = 'cd'; card.appendChild(dateEl); }
          dateEl.textContent = formatDate(foundDates[id]);
        } else if (dateEl) dateEl.remove();
      });
      document.querySelectorAll('.section').forEach(s => updateSectionStat(s));
      updateAllStats();
      showToast(`Imported ${imported} crops ✓`);
    } catch(err) { showToast('Invalid file'); }
    e.target.value = '';
  };
  reader.readAsText(file);
});

// ── SHARE IMAGE ───────────────────────────────────────────────────────────────
document.getElementById('btn-share').addEventListener('click', () => {
  const total   = DATA.length;
  const got     = DATA.filter(d => found.has(d.id)).length;
  const overall = total ? Math.round(got / total * 100) : 0;

  const W = 480, H = 120;
  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  ctx.fillStyle = '#0d0d0d'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141414'; ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0, 47, W, 1);

  ctx.fillStyle = '#4ade80'; ctx.font = '600 8px DM Sans, sans-serif';
  ctx.letterSpacing = '1.5px'; ctx.fillText('GTNH · CROPSNĦ', 16, 14); ctx.letterSpacing = '0px';
  ctx.fillStyle = '#e8e8e8'; ctx.font = '600 16px DM Sans, sans-serif';
  ctx.fillText('CropsNH ', 16, 32);
  const tw = ctx.measureText('CropsNH ').width;
  ctx.fillStyle = '#4ade80'; ctx.fillText('Tracker', 16 + tw, 32);

  ctx.fillStyle = '#e8e8e8'; ctx.font = '500 28px DM Mono, monospace';
  ctx.fillText(overall + '%', 16, 88);
  const pw = ctx.measureText(overall + '%').width;
  ctx.fillStyle = '#555'; ctx.font = '400 12px DM Mono, monospace';
  ctx.fillText(`${got} / ${total} crops`, 16 + pw + 10, 88);

  const barX = 16, barY = 100, barW = W - 32, barH = 4;
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 2); ctx.fill();
  if (overall > 0) {
    const grad = ctx.createLinearGradient(barX, 0, barX + barW * overall / 100, 0);
    grad.addColorStop(0, '#14532d'); grad.addColorStop(1, '#4ade80');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(barX, barY, Math.max(4, barW * overall / 100), barH, 2); ctx.fill();
  }

  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `cropsnh-${new Date().toISOString().slice(0,10)}.png`;
    a.click(); URL.revokeObjectURL(url);
    showToast('Image saved ✓');
  });
  document.getElementById('menu-dropdown').classList.remove('open');
});

// ── TOAST ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, duration = 1500) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), duration);
}

// ── INIT ──────────────────────────────────────────────────────────────────────
buildTierButtons();
buildUI();
updateAllStats();
