// ── VERSION ──
window.CROPS_VERSION = 'v1.0';
const DATA_VERSION = '1';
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

const TABS = ['food', 'industrial', 'flowers', 'bonsai', 'stone', 'ore', 'nether', 'magic'];
let activeTab = 'food', activeFilter = 'all', searchVal = '', activeTier = 'all';

function save() {
  localStorage.setItem(LS_KEY, JSON.stringify([...found]));
  localStorage.setItem(DATES_KEY, JSON.stringify(foundDates));
}

// ── TIER FILTER BUTTONS ──────────────────────────────
function buildTierButtons() {
  const tiers = [...new Set(DATA.map(d => d.tier))].sort((a, b) => a - b);
  const fg = document.getElementById('tier-fg');
  fg.innerHTML = '<button class="fb on" data-tier="all">All</button>';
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

// ── BUILD UI ─────────────────────────────────────────
function buildUI() {
  const content = document.getElementById('content');
  content.innerHTML = '';

  // Group by tab, then by c (category label) within tab
  const groupMap = new Map();
  DATA.forEach(item => {
    const key = item.tab + '||' + item.c;
    if (!groupMap.has(key)) groupMap.set(key, { tab: item.tab, label: item.c, items: [] });
    groupMap.get(key).items.push(item);
  });

  const groups = Array.from(groupMap.values());
  groups.sort((a, b) => TABS.indexOf(a.tab) - TABS.indexOf(b.tab));

  groups.forEach(group => {
    const sec = document.createElement('div');
    sec.className = 'section open';
    sec.dataset.tab = group.tab;

    // Search-mode divider pill
    const divider = document.createElement('div');
    divider.className = 'search-divider';
    divider.innerHTML = `<div class="sdline"></div><span class="sdpill ${group.tab}">${group.label}</span><div class="sdline"></div>`;
    divider.style.display = 'none';
    sec.appendChild(divider);

    // Section header with collapse toggle
    const hdr = document.createElement('div');
    hdr.className = 'sh';
    hdr.innerHTML = `<span class="sarrow">▶</span><span class="sname">${group.label}</span><div class="strack"><div class="sfill"></div></div><span class="sstat">0 / ${group.items.length}</span>`;
    hdr.addEventListener('click', () => sec.classList.toggle('open'));
    sec.appendChild(hdr);

    const body = document.createElement('div');
    body.className = 'sbody';
    const grid = document.createElement('div');
    grid.className = 'grid';

    // Sort items by tier then name
    [...group.items]
      .sort((a, b) => a.tier - b.tier || a.n.localeCompare(b.n))
      .forEach(item => grid.appendChild(createCard(item, sec)));

    body.appendChild(grid);
    sec.appendChild(body);
    content.appendChild(sec);
  });

  updateAllStats();
  document.querySelectorAll('.section').forEach(s => updateSectionStat(s));
  showTab(activeTab);
}

function createCard(item, sec) {
  const card = document.createElement('div');
  card.className = `card${found.has(item.id) ? ' found' : ''}`;
  card.dataset.id = item.id;
  card.dataset.name = item.n.toLowerCase();
  card.dataset.tab = item.tab;
  card.dataset.tier = item.tier;

  const soilClass = {
    'Farmland':'farmland','Stone':'stone','Dirt':'dirt','Netherrack':'netherrack',
    'Sand':'sand','Soulsand':'soulsand','Sand+Dirt':'sanddirt','Graveyard':'graveyard',
    'Thaum Logs':'thaumlogs','Dirt+Slimy':'dirtslimy','Brick':'brick'
  }[item.soil] || 'stone';
  const tierTag = `<span class="tag tier-t${item.tier}">T${item.tier}</span>`;
  const soilTag = `<span class="tag soil soil-${soilClass}">${item.soil}</span>`;
  const outputTag = `<span class="tag output">${item.output}</span>`;
  const reqBadge = item.req ? `<span class="req-badge" title="${item.req}">!</span>` : '';
  const dateStr = foundDates[item.id] ? `<div class="cd">${formatDate(foundDates[item.id])}</div>` : '';

  card.innerHTML = `
    ${reqBadge}
    <div class="dot"></div>
    <div class="ci">
      <div class="cn">${item.n}</div>
      <div class="tags">${tierTag}${soilTag}</div>
      <div class="tags output-row">${outputTag}</div>
    </div>
    ${dateStr}`;

  card.addEventListener('click', () => toggleItem(item.id, card, sec));
  return card;
}

function formatDate(ts) {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getFullYear()).slice(-2)}`;
}

function toggleItem(id, card, sec) {
  if (found.has(id)) {
    found.delete(id);
    delete foundDates[id];
    card.classList.remove('found');
    card.querySelector('.cd')?.remove();
  } else {
    found.add(id);
    foundDates[id] = Date.now();
    card.classList.add('found');
    let dateEl = card.querySelector('.cd');
    if (!dateEl) { dateEl = document.createElement('div'); dateEl.className = 'cd'; card.appendChild(dateEl); }
    dateEl.textContent = formatDate(foundDates[id]);
  }
  save();
  updateSectionStat(sec);
  updateAllStats();
}

function updateSectionStat(sec) {
  const cards = sec.querySelectorAll('.card');
  const got = sec.querySelectorAll('.card.found').length;
  const total = cards.length;
  sec.querySelector('.sfill').style.width = (total ? got / total * 100 : 0) + '%';
  sec.querySelector('.sstat').textContent = `${got} / ${total}`;
}

function updateAllStats() {
  let grand = 0, grandT = 0;
  TABS.forEach(tab => {
    const items = DATA.filter(d => d.tab === tab);
    const tot = items.length;
    const got = items.filter(d => found.has(d.id)).length;
    const pct = tot ? Math.round(got / tot * 100) : 0;
    document.getElementById(`pn-${tab}`).textContent = got;
    document.getElementById(`pt-${tab}`).textContent = tot;
    document.getElementById(`pp-${tab}`).textContent = pct + '%';
    document.getElementById(`pf-${tab}`).style.width = pct + '%';
    grand += got; grandT += tot;
  });
  document.getElementById('total-pct').textContent = grandT ? Math.round(grand / grandT * 100) + '%' : '0%';
  document.getElementById('total-count').textContent = grand + ' / ' + grandT;
}

function showTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.pc[data-ptab]').forEach(el =>
    el.classList.toggle('active', el.dataset.ptab === tab));
  applyFilter();
}

function applyFilter() {
  const q = searchVal.toLowerCase().trim();
  const searching = q.length > 0;
  document.body.classList.toggle('searching', searching);

  document.querySelectorAll('.section').forEach(sec => {
    const secTab = sec.dataset.tab;
    const divider = sec.querySelector('.search-divider');
    if (!searching && secTab !== activeTab) {
      sec.classList.add('empty');
      if (divider) divider.style.display = 'none';
      return;
    }
    sec.classList.remove('empty');

    let anyVisible = false;
    sec.querySelectorAll('.card').forEach(card => {
      const isFnd = found.has(+card.dataset.id);
      const cardTier = +card.dataset.tier;
      const nameMatch = !q || card.dataset.name.includes(q);

      // Check output/soil for search too
      const itemId = +card.dataset.id;
      const item = DATA[itemId];
      const extraMatch = q && (
        item.output.toLowerCase().includes(q) ||
        item.soil.toLowerCase().includes(q)
      );
      const matchesSearch = !q || nameMatch || extraMatch;
      const matchesTier = activeTier === 'all' || cardTier === activeTier;
      const matchesFilter = activeFilter === 'all' ||
        (activeFilter === 'found' && isFnd) ||
        (activeFilter === 'missing' && !isFnd);

      const visible = matchesSearch && matchesTier && matchesFilter;
      card.classList.toggle('hidden', !visible);
      if (visible) anyVisible = true;
    });

    if (searching) {
      sec.classList.toggle('empty', !anyVisible);
      if (divider) divider.style.display = anyVisible ? 'flex' : 'none';
    }
  });
}

// ── TAB CLICKS ───────────────────────────────────────
document.getElementById('progress').addEventListener('click', e => {
  const pc = e.target.closest('[data-ptab]');
  if (pc) showTab(pc.dataset.ptab);
});

// ── FOUND/MISSING FILTER ─────────────────────────────
document.querySelector('.fg').addEventListener('click', e => {
  const btn = e.target.closest('[data-f]');
  if (!btn) return;
  document.querySelectorAll('.fg .fb').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  activeFilter = btn.dataset.f;
  applyFilter();
});

// ── SEARCH ───────────────────────────────────────────
document.getElementById('search').addEventListener('input', e => {
  searchVal = e.target.value;
  applyFilter();
});
document.getElementById('sb-clear').addEventListener('click', () => {
  document.getElementById('search').value = '';
  searchVal = '';
  applyFilter();
});

// ── BURGER MENU ──────────────────────────────────────
document.getElementById('menu-btn').addEventListener('click', e => {
  e.stopPropagation();
  document.getElementById('menu-dropdown').classList.toggle('open');
});
document.addEventListener('click', () => document.getElementById('menu-dropdown').classList.remove('open'));

// ── RESET ────────────────────────────────────────────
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

// ── EXPORT ───────────────────────────────────────────
document.getElementById('btn-export').addEventListener('click', () => {
  const entries = [...found].map(id => ({ name: DATA[id].n, foundAt: foundDates[id] || null }));
  const blob = new Blob([JSON.stringify({ version: 1, found: entries }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `cropsnh-${new Date().toISOString().slice(0,10)}.json`;
  a.click(); URL.revokeObjectURL(url);
  document.getElementById('menu-dropdown').classList.remove('open');
  showToast('Exported ✓');
});

// ── IMPORT ───────────────────────────────────────────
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
        const ts = typeof entry === 'object' ? entry.foundAt : null;
        if (nameToIdx[name] !== undefined) {
          found.add(nameToIdx[name]);
          if (ts) foundDates[nameToIdx[name]] = ts;
          imported++;
        }
      });
      save();
      document.querySelectorAll('.card').forEach(card => {
        const isFnd = found.has(+card.dataset.id);
        card.classList.toggle('found', isFnd);
        let dateEl = card.querySelector('.cd');
        if (isFnd && foundDates[+card.dataset.id]) {
          if (!dateEl) { dateEl = document.createElement('div'); dateEl.className = 'cd'; card.appendChild(dateEl); }
          dateEl.textContent = formatDate(foundDates[+card.dataset.id]);
        } else if (dateEl) dateEl.remove();
      });
      document.querySelectorAll('.section').forEach(s => updateSectionStat(s));
      updateAllStats();
      showToast(`Imported ${imported} crops ✓`);
    } catch(e) { showToast('Invalid file'); }
    e.target.value = '';
  };
  reader.readAsText(file);
});

// ── SHARE IMAGE ──────────────────────────────────────
document.getElementById('btn-share').addEventListener('click', () => {
  const grandT = DATA.length;
  const grandF = found.size;
  const overall = grandT ? Math.round(grandF / grandT * 100) : 0;

  const tabLabels = { food:'Food', industrial:'Industrial', flowers:'Flowers', bonsai:'Bonsai', stone:'Stone', ore:'Ore & Gem', nether:'Nether', magic:'Magic' };
  const tabColors = { food:'#4ade80', industrial:'#fb923c', flowers:'#f472b6', bonsai:'#a3e635', stone:'#94a3b8', ore:'#fbbf24', nether:'#f87171', magic:'#c084fc' };
  const tabDimColors = { food:'#14532d', industrial:'#7c2d00', flowers:'#831843', bonsai:'#365314', stone:'#334155', ore:'#6b4800', nether:'#7f1d1d', magic:'#581c87' };

  const tabStats = TABS.map(tab => {
    const items = DATA.filter(d => d.tab === tab);
    const tot = items.length;
    const got = items.filter(d => found.has(d.id)).length;
    const pct = tot ? Math.round(got / tot * 100) : 0;
    return { tab, label: tabLabels[tab], got, tot, pct, color: tabColors[tab], dim: tabDimColors[tab] };
  });

  const cols = 4, rows = 2;
  const cellW = 220, cellH = 90, pad = 1, hdrH = 40, sideW = 100;
  const W = cols * cellW + pad * (cols - 1) + sideW + pad;
  const H = rows * cellH + pad * (rows - 1) + hdrH;

  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  const bg1 = '#0d0d0d', bg2 = '#141414', bg3 = '#1a1a1a', bg4 = '#222';
  const border = '#2a2a2a', textCol = '#e8e8e8', text2 = '#999', text3 = '#555';
  const green = '#4ade80';

  ctx.fillStyle = bg1; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = bg2; ctx.fillRect(0, 0, W, hdrH);
  ctx.fillStyle = border; ctx.fillRect(0, hdrH - 1, W, 1);

  ctx.fillStyle = green; ctx.font = '600 8px DM Sans, sans-serif';
  ctx.letterSpacing = '1.5px'; ctx.fillText('GTNH · CROPSNĦ', 16, 14); ctx.letterSpacing = '0px';
  ctx.fillStyle = textCol; ctx.font = '600 16px DM Sans, sans-serif';
  ctx.fillText('CropsNH ', 16, 30);
  const tw = ctx.measureText('CropsNH ').width;
  ctx.fillStyle = green; ctx.fillText('Tracker', 16 + tw, 30);
  ctx.fillStyle = text3; ctx.font = '500 10px DM Mono, monospace';
  const sv = 'GTNH 2.9'; const svW = ctx.measureText(sv).width;
  ctx.fillText(sv, W - 16 - svW, 30);

  tabStats.forEach((s, idx) => {
    const col = idx % cols, row = Math.floor(idx / cols);
    const x = col * (cellW + pad), y = hdrH + row * (cellH + pad);
    ctx.fillStyle = bg1; ctx.fillRect(x, y, cellW, cellH);
    ctx.fillStyle = text3; ctx.font = '600 9px DM Sans, sans-serif';
    ctx.letterSpacing = '1px'; ctx.fillText(s.label.toUpperCase(), x + 16, y + 20); ctx.letterSpacing = '0px';
    const barY = y + 30;
    ctx.fillStyle = bg4; ctx.beginPath(); ctx.roundRect(x + 16, barY, cellW - 32, 3, 2); ctx.fill();
    if (s.pct > 0) {
      const fillW = Math.max(4, (cellW - 32) * s.pct / 100);
      const grad = ctx.createLinearGradient(x + 16, 0, x + 16 + fillW, 0);
      grad.addColorStop(0, s.dim); grad.addColorStop(1, s.color);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x + 16, barY, fillW, 3, 2); ctx.fill();
    }
    ctx.fillStyle = s.color; ctx.font = '500 20px DM Mono, monospace';
    ctx.fillText(s.got, x + 16, y + 68);
    const gw = ctx.measureText(s.got).width;
    ctx.fillStyle = text3; ctx.font = '400 11px DM Mono, monospace';
    ctx.fillText(` / ${s.tot}`, x + 16 + gw + 2, y + 68);
    const ps = s.pct + '%'; const pw = ctx.measureText(ps).width;
    ctx.fillText(ps, x + cellW - 16 - pw, y + 68);
  });

  const sx = cols * (cellW + pad);
  ctx.fillStyle = bg1; ctx.fillRect(sx, hdrH, sideW, H - hdrH);
  ctx.fillStyle = textCol; ctx.font = '500 24px DM Mono, monospace';
  const pt = overall + '%'; const ptW = ctx.measureText(pt).width;
  ctx.fillText(pt, sx + (sideW - ptW) / 2, hdrH + (H - hdrH) / 2 - 4);
  ctx.fillStyle = text3; ctx.font = '400 11px DM Mono, monospace';
  const ct = `${grandF} / ${grandT}`; const ctW = ctx.measureText(ct).width;
  ctx.fillText(ct, sx + (sideW - ctW) / 2, hdrH + (H - hdrH) / 2 + 14);
  ctx.font = '600 9px DM Sans, sans-serif'; ctx.letterSpacing = '1px';
  const ov = 'OVERALL'; const ovW = ctx.measureText(ov).width;
  ctx.fillText(ov, sx + (sideW - ovW) / 2, hdrH + (H - hdrH) / 2 + 30); ctx.letterSpacing = '0px';

  ctx.fillStyle = border;
  for (let c = 1; c < cols; c++) ctx.fillRect(c * (cellW + pad) - pad, hdrH, pad, H - hdrH);
  for (let r = 1; r < rows; r++) ctx.fillRect(0, hdrH + r * (cellH + pad) - pad, cols * (cellW + pad) - pad, pad);
  ctx.fillRect(sx - pad, hdrH, pad, H - hdrH);

  canvas.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `cropsnh-${new Date().toISOString().slice(0,10)}.png`;
    a.click(); URL.revokeObjectURL(url);
    showToast('Image saved ✓');
  });
  document.getElementById('menu-dropdown').classList.remove('open');
});

// ── TOAST ────────────────────────────────────────────
let toastTimer;
function showToast(msg, duration = 1500) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), duration);
}

// ── INIT ─────────────────────────────────────────────
buildTierButtons();
buildUI();
