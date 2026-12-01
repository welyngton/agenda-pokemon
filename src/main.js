import { TYPES_PT, STATS_PT, GENS, BALLS, genOf } from './i18n.js';
import { loadStore, saveStore, newId } from './store.js';
import { sfx, setSound, isSoundOn } from './sound.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(3, '0');
const spriteUrl = (id) => `sprites/${pad(id)}MS.png`;
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const fmtDate = (iso) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

let DEX = [];
let byId = new Map();
let store = loadStore();

/* ------------------------------------------------------------------ */
/* Preferências: paleta e som                                         */
/* ------------------------------------------------------------------ */
function applyPalette(pal) {
  document.documentElement.dataset.palette = pal;
  $$('.seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.pal === pal)));
  const theme = { color: '#5b3f8c', dmg: '#9c978d', gray: '#85878d' }[pal];
  $('meta[name="theme-color"]').setAttribute('content', theme);
  store.prefs.palette = pal;
  saveStore(store);
}

$$('.seg button').forEach((b) =>
  b.addEventListener('click', () => {
    applyPalette(b.dataset.pal);
    sfx('select');
  })
);

const soundBtn = $('#sound');
function renderSoundBtn() {
  soundBtn.classList.toggle('off', !isSoundOn());
  soundBtn.title = isSoundOn() ? 'Som ligado' : 'Som desligado';
}
soundBtn.addEventListener('click', () => {
  setSound(!isSoundOn());
  store.prefs.sound = isSoundOn();
  saveStore(store);
  renderSoundBtn();
  sfx('select');
});

/* ------------------------------------------------------------------ */
/* Helpers de capturas                                                */
/* ------------------------------------------------------------------ */
function capturesBySpecies() {
  const m = new Map();
  for (const c of store.captures) m.set(c.speciesId, (m.get(c.speciesId) || 0) + 1);
  return m;
}

function typeBadges(types) {
  return `<div class="types">${types
    .map((t) => `<span class="type" style="--tc: var(--t-${t})">${TYPES_PT[t] || t}</span>`)
    .join('')}</div>`;
}

const BALL_SVG = `<span class="ball-icon" style="width:18px;height:18px" aria-hidden="true"></span>`;

/* ------------------------------------------------------------------ */
/* Status                                                             */
/* ------------------------------------------------------------------ */
function renderStatus() {
  const species = capturesBySpecies();
  const total = DEX.length || 809;
  $('#count').textContent = `${pad(species.size)}/${total}`;
  $('#bar').style.width = `${(species.size / total) * 100}%`;
  const n = store.captures.length;
  $('#count-total').textContent = `${n} ${n === 1 ? 'registro' : 'registros'} na agenda`;
  const shinies = store.captures.filter((c) => c.shiny).length;
  $('#count-shiny').textContent = shinies ? `✦ ${shinies} brilhante${shinies > 1 ? 's' : ''}` : '';
}

/* ------------------------------------------------------------------ */
/* Pokédex                                                            */
/* ------------------------------------------------------------------ */
const dexFilters = { q: '', type: '', gen: '', status: '' };

function filteredDex() {
  const species = capturesBySpecies();
  const q = norm(dexFilters.q.trim());
  return DEX.filter((p) => {
    if (dexFilters.type && !p.t.includes(dexFilters.type)) return false;
    if (dexFilters.gen && genOf(p.id) !== Number(dexFilters.gen)) return false;
    if (dexFilters.status === 'caught' && !species.has(p.id)) return false;
    if (dexFilters.status === 'missing' && species.has(p.id)) return false;
    if (q) {
      const num = q.replace(/^#/, '');
      if (/^\d+$/.test(num)) return String(p.id).includes(String(Number(num))) || pad(p.id).startsWith(num);
      return norm(p.n).includes(q) || p.j.includes(dexFilters.q.trim());
    }
    return true;
  });
}

function renderDex() {
  const species = capturesBySpecies();
  const list = filteredDex();
  $('#dex-info').textContent =
    list.length === DEX.length ? `Mostrando todos os ${DEX.length} Pokémon` : `${list.length} Pokémon encontrados`;

  if (!list.length) {
    $('#grid').innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big">NENHUM POKéMON<br/>ENCONTRADO...</div>Tente outra busca ou filtro.</div>`;
    return;
  }

  $('#grid').innerHTML = list
    .map((p) => {
      const n = species.get(p.id) || 0;
      return `<button class="card ${n ? 'caught' : 'missing'}" data-id="${p.id}" aria-label="${esc(p.n)}${n ? ', capturado' : ''}">
        <div class="num">Nº${pad(p.id)}</div>
        ${n ? `<span class="caught-badge">${BALL_SVG}${n > 1 ? `<b>×${n}</b>` : ''}</span>` : ''}
        <img class="sprite" src="${spriteUrl(p.id)}" alt="" loading="lazy" width="40" height="40" />
        <div class="name">${esc(p.n)}</div>
        ${typeBadges(p.t)}
      </button>`;
    })
    .join('');
}

$('#grid').addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (card) openDetail(Number(card.dataset.id));
});

for (const [id, key] of [['#q', 'q'], ['#f-type', 'type'], ['#f-gen', 'gen'], ['#f-status', 'status']]) {
  $(id).addEventListener('input', (e) => {
    dexFilters[key] = e.target.value;
    renderDex();
  });
}

/* ------------------------------------------------------------------ */
/* Agenda                                                             */
/* ------------------------------------------------------------------ */
const agendaFilters = { q: '', sort: 'date-desc' };

function renderAgenda() {
  const q = norm(agendaFilters.q.trim());
  let list = store.captures.filter((c) => {
    if (!q) return true;
    const p = byId.get(c.speciesId);
    return [c.nickname, p?.n, c.location, c.notes].some((v) => v && norm(v).includes(q));
  });

  const cmp = {
    'date-desc': (a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt,
    'date-asc': (a, b) => (a.date || '').localeCompare(b.date || '') || a.createdAt - b.createdAt,
    dex: (a, b) => a.speciesId - b.speciesId,
    level: (a, b) => (b.level || 0) - (a.level || 0),
    name: (a, b) => displayName(a).localeCompare(displayName(b), 'pt-BR'),
  }[agendaFilters.sort];
  list = [...list].sort(cmp);

  const el = $('#agenda-list');
  if (!store.captures.length) {
    el.innerHTML = `<div class="empty px" style="grid-column:1/-1">
      <div class="catch-anim"><span class="ball-icon"></span></div>
      <div class="big">SUA AGENDA ESTÁ VAZIA!</div>
      Vá até a Pokédex, escolha um Pokémon e toque em <b>CAPTURAR</b> para registrar sua primeira captura.
      <div style="margin-top:16px"><button class="btn primary" data-goto="dex">IR PARA A POKéDEX</button></div>
    </div>`;
    return;
  }
  if (!list.length) {
    el.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big">NADA ENCONTRADO</div>Nenhum registro corresponde à busca.</div>`;
    return;
  }

  el.innerHTML = list
    .map((c) => {
      const p = byId.get(c.speciesId);
      const genderIcon = c.gender === 'M' ? ' ♂' : c.gender === 'F' ? ' ♀' : '';
      return `<article class="entry" data-cid="${c.id}">
        <div class="pic" data-open="${c.speciesId}" title="Ver na Pokédex">
          <img class="sprite" src="${spriteUrl(c.speciesId)}" alt="${esc(p?.n)}" loading="lazy" />
        </div>
        <div>
          <h3>${esc(displayName(c))}${genderIcon} ${c.shiny ? '<span class="shiny-star" title="Brilhante">✦</span>' : ''}</h3>
          <div class="species">Nº${pad(c.speciesId)} ${esc(p?.n)}</div>
          ${p ? typeBadges(p.t).replace('class="types"', 'class="types" style="justify-content:flex-start;margin-top:4px"') : ''}
          <dl>
            <dt>Nível</dt><dd>${c.level || '—'}</dd>
            <dt>Data</dt><dd>${fmtDate(c.date)}</dd>
            <dt>Local</dt><dd>${esc(c.location) || '—'}</dd>
            <dt>Bola</dt><dd>${esc(BALLS[c.ball] || c.ball || '—')}</dd>
          </dl>
          ${c.notes ? `<div class="notes">${esc(c.notes)}</div>` : ''}
          <div class="btn-row">
            <button class="btn small" data-edit="${c.id}">EDITAR</button>
            <button class="btn small danger" data-del="${c.id}">SOLTAR</button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function displayName(c) {
  return (c.nickname || '').trim() || byId.get(c.speciesId)?.n || '???';
}

$('#agenda-list').addEventListener('click', (e) => {
  const t = e.target.closest('[data-edit],[data-del],[data-open],[data-goto]');
  if (!t) return;
  if (t.dataset.goto) return switchTab(t.dataset.goto);
  if (t.dataset.open) return openDetail(Number(t.dataset.open));
  if (t.dataset.edit) {
    const c = store.captures.find((x) => x.id === t.dataset.edit);
    if (c) openForm(c.speciesId, c);
  }
  if (t.dataset.del) confirmRelease(t.dataset.del);
});

$('#aq').addEventListener('input', (e) => {
  agendaFilters.q = e.target.value;
  renderAgenda();
});
$('#a-sort').addEventListener('input', (e) => {
  agendaFilters.sort = e.target.value;
  renderAgenda();
});

/* ------------------------------------------------------------------ */
/* Abas                                                               */
/* ------------------------------------------------------------------ */
function switchTab(tab) {
  $$('.tabs button').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('#tab-dex').hidden = tab !== 'dex';
  $('#tab-agenda').hidden = tab !== 'agenda';
  if (tab === 'agenda') renderAgenda();
  if (location.hash !== `#${tab}`) history.replaceState(null, '', `#${tab}`);
}
$$('.tabs button').forEach((b) =>
  b.addEventListener('click', () => {
    switchTab(b.dataset.tab);
    sfx('select');
  })
);

/* ------------------------------------------------------------------ */
/* Modal: detalhes                                                    */
/* ------------------------------------------------------------------ */
const modal = $('#modal');
const body = $('#modal-body');

function openModal(html, view = '') {
  body.innerHTML = html;
  body.dataset.view = view;
  if (!modal.open) modal.showModal();
  body.scrollTop = 0;
}
function closeModal() {
  if (modal.open) modal.close();
}
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

function openDetail(id) {
  const p = byId.get(id);
  if (!p) return;
  sfx('open');
  const caps = store.captures.filter((c) => c.speciesId === id);
  const total = p.b.reduce((a, b) => a + b, 0);
  const stats = p.b
    .map(
      (v, i) => `<div class="stat"><span>${STATS_PT[i]}</span><span class="v">${v}</span>
      <div class="track"><div class="fill" style="width:${Math.min(100, (v / 180) * 100)}%"></div></div></div>`
    )
    .join('');

  openModal(`
    <div class="modal-head">
      <div>
        <h2>Nº${pad(p.id)} ${esc(p.n)}</h2>
        <div class="jp">${esc(p.j)} · ${GENS[genOf(p.id) - 1].label}</div>
      </div>
      <button class="close" data-close aria-label="Fechar">✕</button>
    </div>
    <div class="detail">
      <div>
        <div class="stage"><img class="sprite" src="${spriteUrl(p.id)}" alt="${esc(p.n)}" /></div>
        <div style="margin-top:10px">${typeBadges(p.t)}</div>
      </div>
      <div>
        <div class="section-title" style="margin-top:0">ATRIBUTOS BASE</div>
        <div class="stats">${stats}
          <div class="stat total"><span>Total</span><span class="v">${total}</span><span></span></div>
        </div>
      </div>
    </div>
    <div class="section-title">NA SUA AGENDA (${caps.length})</div>
    ${
      caps.length
        ? `<div class="mini-list">${caps
            .map(
              (c) => `<div class="mini"><span>${esc(displayName(c))}${c.shiny ? ' <span class="shiny-star">✦</span>' : ''} · Nv ${c.level || '—'} · ${fmtDate(c.date)}</span>
              <button class="btn small" data-edit="${c.id}">EDITAR</button></div>`
            )
            .join('')}</div>`
        : `<p style="margin:0;color:var(--muted)">Você ainda não capturou este Pokémon.</p>`
    }
    <div class="form-actions">
      ${prevNext(id)}
      <button class="btn primary" data-capture="${p.id}">CAPTURAR!</button>
    </div>
  `, 'detail');
}

function prevNext(id) {
  const prev = id > 1 ? `<button class="btn small" data-nav="${id - 1}" title="Anterior (←)">◀</button>` : '';
  const next = id < DEX.length ? `<button class="btn small" data-nav="${id + 1}" title="Próximo (→)">▶</button>` : '';
  return `<div class="btn-row" style="margin-right:auto">${prev}${next}</div>`;
}

body.addEventListener('click', (e) => {
  const t = e.target.closest('[data-close],[data-capture],[data-edit],[data-nav],[data-back],[data-confirm-del]');
  if (!t) return;
  if ('close' in t.dataset) return closeModal();
  if (t.dataset.capture) return openForm(Number(t.dataset.capture));
  if (t.dataset.nav) return openDetail(Number(t.dataset.nav));
  if (t.dataset.back) return openDetail(Number(t.dataset.back));
  if (t.dataset.edit) {
    const c = store.captures.find((x) => x.id === t.dataset.edit);
    if (c) openForm(c.speciesId, c);
  }
  if (t.dataset.confirmDel) {
    releaseCapture(t.dataset.confirmDel);
  }
});

document.addEventListener('keydown', (e) => {
  if (modal.open) {
    if (body.dataset.view === 'detail' &&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
      const cur = Number($('[data-capture]', body)?.dataset.capture);
      if (e.key === 'ArrowRight' && cur < DEX.length) openDetail(cur + 1);
      if (e.key === 'ArrowLeft' && cur > 1) openDetail(cur - 1);
    }
    return;
  }
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) {
    e.preventDefault();
    switchTab('dex');
    $('#q').focus();
  }
});

/* ------------------------------------------------------------------ */
/* Formulário de captura                                              */
/* ------------------------------------------------------------------ */
function openForm(speciesId, existing = null) {
  const p = byId.get(speciesId);
  if (!p) return;
  sfx('open');
  const c = existing || { level: 5, date: today(), gender: '', shiny: false, ball: 'poke', location: '', nickname: '', notes: '' };
  const lastLocation = !existing && store.captures.length ? store.captures[store.captures.length - 1].location || '' : '';

  openModal(`
    <div class="modal-head">
      <div>
        <h2>${existing ? 'EDITAR REGISTRO' : 'NOVA CAPTURA'}</h2>
        <div class="jp">Nº${pad(p.id)} ${esc(p.n)}</div>
      </div>
      <button class="close" data-close aria-label="Fechar">✕</button>
    </div>
    <form class="form" id="cap-form" novalidate>
      <div class="full" style="display:flex;gap:14px;align-items:center">
        <div class="stage" style="width:96px;flex:none"><img class="sprite" src="${spriteUrl(p.id)}" alt="" style="width:80px;height:80px" /></div>
        <label class="field grow" style="flex:1">
          <span>APELIDO</span>
          <input name="nickname" maxlength="24" placeholder="${esc(p.n)}" value="${esc(c.nickname)}" />
        </label>
      </div>
      <label class="field"><span>NÍVEL</span>
        <input name="level" type="number" min="1" max="100" inputmode="numeric" value="${esc(c.level)}" />
      </label>
      <label class="field"><span>DATA DA CAPTURA</span>
        <input name="date" type="date" value="${esc(c.date)}" />
      </label>
      <label class="field full"><span>LOCAL</span>
        <input name="location" maxlength="60" placeholder="Ex.: Rota 1, Floresta Viridian…" value="${esc(existing ? c.location : lastLocation)}" list="locations" />
        <datalist id="locations">${[...new Set(store.captures.map((x) => x.location).filter(Boolean))]
          .map((l) => `<option value="${esc(l)}"></option>`)
          .join('')}</datalist>
      </label>
      <label class="field"><span>POKéBOLA</span>
        <select name="ball">${Object.entries(BALLS)
          .map(([k, v]) => `<option value="${k}" ${c.ball === k ? 'selected' : ''}>${v}</option>`)
          .join('')}</select>
      </label>
      <label class="field"><span>SEXO</span>
        <select name="gender">
          <option value="" ${!c.gender ? 'selected' : ''}>— Desconhecido</option>
          <option value="M" ${c.gender === 'M' ? 'selected' : ''}>♂ Macho</option>
          <option value="F" ${c.gender === 'F' ? 'selected' : ''}>♀ Fêmea</option>
        </select>
      </label>
      <label class="check full"><input type="checkbox" name="shiny" ${c.shiny ? 'checked' : ''}/> ✦ Brilhante (shiny)</label>
      <label class="field full"><span>ANOTAÇÕES</span>
        <textarea name="notes" maxlength="500" placeholder="Natureza, golpes, história da captura…">${esc(c.notes)}</textarea>
      </label>
      <div class="form-actions full">
        ${existing ? `<button type="button" class="btn small danger" style="margin-right:auto" data-confirm-del="${existing.id}">SOLTAR</button>` : ''}
        <button type="button" class="btn" data-back="${p.id}">VOLTAR</button>
        <button type="submit" class="btn primary">${existing ? 'SALVAR' : 'REGISTRAR!'}</button>
      </div>
    </form>
  `);

  const form = $('#cap-form', body);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let level = parseInt(fd.get('level'), 10);
    if (!Number.isFinite(level)) level = null;
    else level = Math.min(100, Math.max(1, level));
    const data = {
      speciesId,
      nickname: String(fd.get('nickname') || '').trim(),
      level,
      date: String(fd.get('date') || ''),
      location: String(fd.get('location') || '').trim(),
      ball: String(fd.get('ball') || 'poke'),
      gender: String(fd.get('gender') || ''),
      shiny: fd.get('shiny') === 'on',
      notes: String(fd.get('notes') || '').trim(),
    };
    if (existing) {
      Object.assign(existing, data, { updatedAt: Date.now() });
      saveStore(store);
      closeModal();
      refresh();
      sfx('save');
      toast(`Registro de ${esc(displayName(existing))} atualizado!`);
    } else {
      const firstTime = !store.captures.some((x) => x.speciesId === speciesId);
      const rec = { id: newId(), ...data, createdAt: Date.now() };
      store.captures.push(rec);
      saveStore(store);
      celebrate(rec, firstTime);
    }
  });
  setTimeout(() => form.querySelector('[name="nickname"]').focus(), 50);
}

function celebrate(rec, firstTime) {
  const p = byId.get(rec.speciesId);
  openModal(`
    <div class="catch-anim"><span class="ball-icon"></span></div>
    <p style="text-align:center;font-family:var(--font-title);font-size:13px;line-height:1.8;margin:6px 0 4px">
      PEGUEI!<br/>${esc(displayName(rec))} foi capturado!
    </p>
    ${firstTime ? `<p style="text-align:center;margin:4px 0;color:var(--muted)">Dados de ${esc(p.n)} adicionados à Pokédex.</p>` : ''}
    <div class="form-actions" style="justify-content:center">
      <button class="btn" data-close>CONTINUAR</button>
    </div>
  `);
  sfx('shake');
  setTimeout(() => sfx('catch'), 1250);
  refresh();
}

function confirmRelease(cid) {
  const c = store.captures.find((x) => x.id === cid);
  if (!c) return;
  openModal(`
    <p style="font-family:var(--font-title);font-size:12px;line-height:1.8;margin:6px 0 14px">
      Soltar ${esc(displayName(c))}?<br/><span style="color:var(--muted);font-size:10px">O registro será apagado da agenda.</span>
    </p>
    <div class="form-actions">
      <button class="btn" data-close>NÃO</button>
      <button class="btn primary" data-confirm-del="${c.id}">SIM, SOLTAR</button>
    </div>
  `);
}

function releaseCapture(cid) {
  const c = store.captures.find((x) => x.id === cid);
  if (!c) return;
  store.captures = store.captures.filter((x) => x.id !== cid);
  saveStore(store);
  closeModal();
  refresh();
  sfx('release');
  toast(`Tchau, ${esc(displayName(c))}! Cuide-se!`);
}

/* ------------------------------------------------------------------ */
/* Caixa de mensagem                                                  */
/* ------------------------------------------------------------------ */
let toastTimer;
function toast(html) {
  const el = $('#toast');
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2800);
}
$('#toast').addEventListener('click', () => ($('#toast').hidden = true));

/* ------------------------------------------------------------------ */
/* Backup                                                             */
/* ------------------------------------------------------------------ */
$('#export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ app: 'agenda-pokemon', version: 1, exportedAt: new Date().toISOString(), captures: store.captures }, null, 2)], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `agenda-pokemon-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  sfx('save');
  toast(`Backup exportado com ${store.captures.length} registro(s).`);
});

$('#import').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.captures;
    if (!Array.isArray(list)) throw new Error('formato');
    const known = new Set(store.captures.map((c) => c.id));
    let added = 0;
    for (const raw of list) {
      const speciesId = Number(raw.speciesId);
      if (!byId.has(speciesId)) continue;
      const id = typeof raw.id === 'string' && raw.id ? raw.id : newId();
      if (known.has(id)) continue;
      known.add(id);
      store.captures.push({
        id,
        speciesId,
        nickname: String(raw.nickname || '').slice(0, 24),
        level: Number.isFinite(Number(raw.level)) && raw.level !== null ? Math.min(100, Math.max(1, Number(raw.level))) : null,
        date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '',
        location: String(raw.location || '').slice(0, 60),
        ball: BALLS[raw.ball] ? raw.ball : 'poke',
        gender: raw.gender === 'M' || raw.gender === 'F' ? raw.gender : '',
        shiny: !!raw.shiny,
        notes: String(raw.notes || '').slice(0, 500),
        createdAt: Number(raw.createdAt) || Date.now(),
      });
      added++;
    }
    saveStore(store);
    refresh();
    sfx('save');
    toast(added ? `${added} registro(s) importado(s)!` : 'Nenhum registro novo encontrado no arquivo.');
  } catch {
    sfx('error');
    toast('Arquivo inválido. Use um backup exportado pela agenda.');
  }
});

/* ------------------------------------------------------------------ */
/* Inicialização                                                      */
/* ------------------------------------------------------------------ */
function refresh() {
  renderStatus();
  renderDex();
  if (!$('#tab-agenda').hidden) renderAgenda();
}

function fillSelects() {
  $('#f-type').insertAdjacentHTML(
    'beforeend',
    Object.entries(TYPES_PT)
      .sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join('')
  );
  $('#f-gen').insertAdjacentHTML('beforeend', GENS.map((g, i) => `<option value="${i + 1}">${g.label} (${g.region})</option>`).join(''));
}

async function init() {
  applyPalette(store.prefs.palette || 'color');
  setSound(store.prefs.sound !== false);
  renderSoundBtn();
  fillSelects();
  switchTab(location.hash === '#agenda' ? 'agenda' : 'dex');
  $('#grid').innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big">CARREGANDO...</div></div>`;
  try {
    const res = await fetch('data/pokedex.json');
    DEX = await res.json();
    byId = new Map(DEX.map((p) => [p.id, p]));
  } catch {
    $('#grid').innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big">ERRO AO CARREGAR</div>Recarregue a página.</div>`;
    return;
  }
  refresh();
}

window.addEventListener('storage', (e) => {
  if (e.key && e.key.startsWith('agenda-pokemon')) {
    store = loadStore();
    refresh();
  }
});

init();
