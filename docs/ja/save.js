/* Lector de guardados de Horizon Forbidden West.
 * El guardado (.dat) no está cifrado: guarda el UUID de cada objeto que la partida conoce. Se buscan esos UUID
 * (tabla hfw-uuids.json) dentro del archivo, en el navegador; el guardado nunca sale del equipo.
 * Con el servidor Java (/api/save) puede leerse solo desde la carpeta de guardados del PC. */
(function () {
  'use strict';
  const LANG = ['en', 'ja'].includes((document.documentElement.lang || 'es').slice(0, 2)) ? (document.documentElement.lang || 'es').slice(0, 2) : 'es';
  const TXT = {
    es: {
      title: 'Mi partida', lead: 'Lee tu guardado de Horizon Forbidden West y la página marcará qué armas y armaduras tienes y qué build puedes montar ya. El archivo se lee en tu navegador y no se sube a ningún sitio.',
      upload: 'Subir mi guardado (.dat)', auto: 'Leer desde mi PC', clear: 'Quitar', where: 'Suele estar en Documentos\\Horizon Forbidden West Complete Edition\\<tu id>\\ (quicksave, autosave, manualsave…). No uses profile.dat.',
      owned: 'Lo tienes', loaded: (f, w, o, d) => `Partida leída: ${f}${d ? ' · ' + d : ''} · ${w} armas y ${o} armaduras encontradas`,
      badFile: 'Ese archivo no es un guardado de Horizon Forbidden West (.dat).', profile: 'Ese es el perfil (profile.dat), no una partida. Elige quicksave, autosave o manualsave.',
      none: 'No se ha encontrado ningún guardado en este equipo; sube el archivo a mano.', reading: 'Leyendo…',
      rank: 'Qué build puedes montar con lo que tienes', rankAll: 'Las mejores builds de todas las fases según el equipo que ya tienes (a igualdad, la fase más avanzada).', rankOne: 'Ordenado por objetos que ya tienes en la fase elegida.', phaseLabel: 'Fase:', allPhases: 'Todas las fases',
      have: (a, b) => `Tienes ${a} de ${b} objetos`, missing: 'Te falta: ', all: 'Tienes todo el equipo de esta build.',
      levelLabel: 'Mi nivel:', levelHint: 'Del 1 al 10: Inicio · 11-20: Mitad · 21-30: Final · 31-40: Post-juego · 41 o más: NG+ y DLC.', levelPhase: (p) => `Con tu nivel te toca la fase: ${p}.`, levelGo: 'Ver las builds de esta fase', byLevel: (l, p) => `Según mi nivel (${l}: ${p})`,
      mine: 'Mi partida', haveIt: 'Lo tengo', dontHave: 'No lo tengo', note: 'Se ignoran los objetos sin datos del juego.',
    },
    en: {
      title: 'My save', lead: 'Read your Horizon Forbidden West save and the page will mark which weapons and outfits you own and which build you can assemble now. The file is read in your browser and is never uploaded anywhere.',
      upload: 'Upload my save (.dat)', auto: 'Read from my PC', clear: 'Remove', where: 'Usually in Documents\\Horizon Forbidden West Complete Edition\\<your id>\\ (quicksave, autosave, manualsave…). Do not use profile.dat.',
      owned: 'You own it', loaded: (f, w, o, d) => `Save read: ${f}${d ? ' · ' + d : ''} · ${w} weapons and ${o} outfits found`,
      badFile: 'That file is not a Horizon Forbidden West save (.dat).', profile: 'That is the profile (profile.dat), not a game save. Pick quicksave, autosave or manualsave.',
      none: 'No save was found on this computer; upload the file by hand.', reading: 'Reading…',
      rank: 'Which build you can assemble with what you own', rankAll: 'The best builds across all phases for the gear you already own (ties go to the later phase).', rankOne: 'Sorted by how many items you own in the chosen phase.', phaseLabel: 'Phase:', allPhases: 'All phases',
      have: (a, b) => `You own ${a} of ${b} items`, missing: 'Missing: ', all: 'You own all the gear of this build.',
      levelLabel: 'My level:', levelHint: 'Level 1-10: Early · 11-20: Mid · 21-30: Late · 31-40: Post-game · 41 or more: NG+ and DLC.', levelPhase: (p) => `At your level you are in phase: ${p}.`, levelGo: 'See the builds for this phase', byLevel: (l, p) => `By my level (${l}: ${p})`,
      mine: 'My save', haveIt: 'I own it', dontHave: 'I do not own it', note: 'Items without game data are ignored.',
    },
    ja: {
      title: 'セーブデータ', lead: 'Horizon Forbidden Westのセーブデータを読み込むと、持っている武器と防具に印が付き、今すぐ組めるビルドがわかります。ファイルはブラウザ内で読み取られ、どこにもアップロードされません。',
      upload: 'セーブデータ（.dat）をアップロード', auto: 'このPCから読み込む', clear: '解除', where: '通常の場所: ドキュメント\\Horizon Forbidden West Complete Edition\\<あなたのID>\\（quicksave、autosave、manualsave…）。profile.datは使わないでください。',
      owned: '所持', loaded: (f, w, o, d) => `セーブデータを読み込みました: ${f}${d ? ' · ' + d : ''} · 武器${w}個、防具${o}個を検出`,
      badFile: 'このファイルはHorizon Forbidden Westのセーブデータ（.dat）ではありません。', profile: 'これはプロフィール（profile.dat）で、セーブデータではありません。quicksave、autosave、manualsaveのいずれかを選んでください。',
      none: 'このPCでセーブデータが見つかりませんでした。ファイルを手動でアップロードしてください。', reading: '読み込み中…',
      rank: '持っている装備で組めるビルド', rankAll: 'すべての進行度のうち、今の装備で最も組みやすいビルド（同点なら後の進行度を優先）。', rankOne: '選択した進行度で、持っているアイテムの多い順。', phaseLabel: '進行度:', allPhases: 'すべての進行度',
      have: (a, b) => `${b}個中${a}個を所持`, missing: '不足: ', all: 'このビルドの装備はすべてそろっています。',
      levelLabel: 'マイレベル:', levelHint: 'レベル1〜10: 序盤 · 11〜20: 中盤 · 21〜30: 終盤 · 31〜40: クリア後 · 41以上: ニューゲーム＋・DLC。', levelPhase: (p) => `あなたのレベルでの進行度: ${p}。`, levelGo: 'この進行度のビルドを見る', byLevel: (l, p) => `レベル別（${l}: ${p}）`,
      mine: 'セーブデータ', haveIt: '所持している', dontHave: '所持していない', note: 'ゲームデータのないアイテムは無視されます。',
    },
  }[LANG];
  const KEY = 'hfw-save-ja-v1';
  const S = { owned: null, info: null, table: null, auto: false, level: null };
  const LKEY = 'hfw-level-v1';

  // ---------- Lectura del archivo ----------
  const uuidLE = (u) => {
    const h = u.replace(/-/g, ''); const b = [];
    for (let i = 0; i < 16; i++) b.push(parseInt(h.substr(i * 2, 2), 16));
    return Uint8Array.from([...b.slice(0, 4).reverse(), ...b.slice(4, 6).reverse(), ...b.slice(6, 8).reverse(), ...b.slice(8)]);
  };
  async function loadTable() {
    if (S.table) return S.table;
    const raw = await (await fetch('hfw-uuids.json')).json();
    const byKey = new Map();
    for (const [name, list] of Object.entries(raw)) for (const u of list) {
      const b = uuidLE(u); const key = (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push({ name, b });
    }
    return (S.table = byKey);
  }
  function title(buf) {
    let s = ''; for (let i = 20; i < 148 && buf[i]; i++) s += String.fromCharCode(buf[i]); return s;
  }
  async function parseSave(arrayBuffer) {
    const buf = new Uint8Array(arrayBuffer);
    if (buf.length < 500 || String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== 'GGDS') throw new Error(TXT.badFile);
    const dv = new DataView(arrayBuffer);
    const name = title(buf);
    if (dv.getUint32(8, true) === 0) throw new Error(TXT.profile);
    const len = dv.getUint32(12, true);
    const payload = buf.subarray(404, Math.min(buf.length, 404 + len));
    const table = await loadTable(); const owned = new Set();
    const pdv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    for (let i = 0; i + 16 <= payload.length; i++) {
      const cands = table.get(pdv.getUint32(i, true));
      if (!cands) continue;
      for (const c of cands) { let ok = true; for (let k = 4; k < 16; k++) if (payload[i + k] !== c.b[k]) { ok = false; break; } if (ok) owned.add(c.name); }
    }
    return { owned: [...owned], title: name };
  }

  // ---------- Estado ----------
  function persist() { try { localStorage.setItem(KEY, JSON.stringify({ owned: [...(S.owned || [])], info: S.info })); } catch { /* sin almacenamiento */ } }
  function restoreLevel() { try { const v = parseInt(localStorage.getItem(LKEY) || '', 10); if (v >= 1 && v <= 99) S.level = v; } catch { /* ignorar */ } }
  function setLevel(v) {
    const n = parseInt(v, 10); S.level = n >= 1 && n <= 99 ? n : null;
    try { if (S.level) localStorage.setItem(LKEY, String(S.level)); else localStorage.removeItem(LKEY); } catch { /* ignorar */ }
    rankPhase = S.level ? 'level' : 'all'; render();
  }
  function levelPhase() {
    const meta = window.HFWApp && window.HFWApp.meta(); if (!meta || !S.level) return null;
    return meta.phases[Math.min(Math.floor((S.level - 1) / 10), meta.phases.length - 1)];
  }
  function restore() {
    restoreLevel();
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.owned)) { S.owned = new Set(v.owned); S.info = v.info; } } catch { /* ignorar */ }
  }
  function apply(owned, info) {
    S.owned = new Set(owned); S.info = info; persist(); render(); window.dispatchEvent(new CustomEvent('hfwsave'));
  }
  function clearSave() { S.owned = null; S.info = null; persist(); render(); window.dispatchEvent(new CustomEvent('hfwsave')); }
  const has = (name) => !!(S.owned && S.owned.has(name));

  // ---------- Interfaz ----------
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    for (const c of kids.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  };
  let status = '';
  async function fromFile(file) {
    status = TXT.reading; render();
    try {
      const r = await parseSave(await file.arrayBuffer());
      const d = file.lastModified ? new Date(file.lastModified).toLocaleDateString(LANG === 'es' ? 'es-ES' : 'en-GB') : '';
      status = ''; apply(r.owned, { file: file.name, title: r.title, date: d });
    } catch (e) { status = e.message; render(); }
  }
  async function fromPc() {
    status = TXT.reading; render();
    try {
      const res = await fetch('/api/save'); const b = await res.json().catch(() => ({}));
      if (!res.ok) { status = TXT.none; render(); return; }
      status = ''; apply(b.owned, { file: b.file, title: b.title, date: b.modified ? new Date(b.modified).toLocaleDateString(LANG === 'es' ? 'es-ES' : 'en-GB') : '' });
    } catch { status = TXT.none; render(); }
  }
  const counts = () => {
    let w = 0, o = 0; const items = window.HFWApp ? window.HFWApp.items() : [];
    for (const i of items) if (has(i.name)) (i.category === 'Outfit' ? o++ : w++);
    return [w, o];
  };
  function levelBox() {
    const ph = levelPhase();
    const inp = el('input', { type: 'number', min: '1', max: '99', inputmode: 'numeric', id: 'my-level', class: 'level-input', value: S.level ? String(S.level) : '', 'aria-label': TXT.levelLabel, onchange: (e) => setLevel(e.target.value) });
    return el('div', { class: 'level-box' },
      el('label', { for: 'my-level', text: TXT.levelLabel + ' ' }), inp,
      el('p', { class: 'hint', text: TXT.levelHint }),
      ph ? el('p', { class: 'status', role: 'status' }, TXT.levelPhase(ph.name) + ' ',
        el('button', { type: 'button', class: 'btn btn-quiet', text: TXT.levelGo, onclick: () => window.HFWApp.setPhase(ph.code) })) : null);
  }
  function render() {
    const box = document.getElementById('mysave'); if (!box) return;
    const input = el('input', { type: 'file', accept: '.dat', class: 'sr-only', id: 'save-file', onchange: (e) => { if (e.target.files[0]) fromFile(e.target.files[0]); e.target.value = ''; } });
    const [w, o] = counts();
    box.replaceChildren(...[
      el('h2', { text: TXT.title }),
      el('p', { class: 'lead', text: TXT.lead }),
      el('div', { class: 'mysave-actions' }, input,
        el('label', { for: 'save-file', class: 'btn', role: 'button', tabindex: '0', text: TXT.upload, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } } }),
        S.auto ? el('button', { type: 'button', class: 'btn btn-quiet', text: TXT.auto, onclick: fromPc }) : null,
        S.owned ? el('button', { type: 'button', class: 'btn btn-quiet', text: TXT.clear, onclick: clearSave }) : null),
      el('p', { class: 'hint', text: TXT.where }),
      status ? el('p', { class: 'status', role: 'status', text: status }) : null,
      S.owned && S.info ? el('p', { class: 'note', text: TXT.loaded(S.info.file, w, o, S.info.date) }) : null,
      levelBox(),
      el('div', { id: 'mysave-rank' })].filter(Boolean));
    refresh();
  }
  const CACHE = { builds: null };
  let rankPhase = 'all';
  rankPhase = (() => { try { return parseInt(localStorage.getItem('hfw-level-v1') || '', 10) >= 1 ? 'level' : 'all'; } catch { return 'all'; } })();
  async function allBuilds(meta) {
    if (CACHE.builds) return CACHE.builds;
    const jobs = [];
    meta.phases.forEach((p, pi) => meta.classes.forEach((c) => jobs.push(
      fetch(`/api/builds/${encodeURIComponent(c.code)}/${encodeURIComponent(p.code)}`).then((r) => (r.ok ? r.json() : null)).then((b) => (b ? { c, p, pi, b } : null)).catch(() => null))));
    CACHE.builds = (await Promise.all(jobs)).filter(Boolean);
    return CACHE.builds;
  }
  async function refresh() {
    const host = document.getElementById('mysave-rank'); const app = window.HFWApp;
    if (!host || !app || !S.owned) return;
    const meta = app.meta(); if (!meta) return;
    const all = await allBuilds(meta);
    const lp = levelPhase(); const eff = rankPhase === 'level' && !lp ? 'all' : rankPhase;
    const rows = all.filter((r) => eff === 'all' || r.p.code === (eff === 'level' ? lp.code : eff)).map((r) => {
      const gear = r.b.items.filter((i) => !/Spear/.test(i.category));
      const miss = gear.filter((i) => !has(i.name)).map((i) => i.name);
      return { ...r, have: gear.length - miss.length, total: gear.length, miss };
    });
    // Mejor cobertura primero; a igualdad, la fase más avanzada y la que más objetos tenga.
    rows.sort((x, y) => (y.have / (y.total || 1)) - (x.have / (x.total || 1)) || y.pi - x.pi || y.have - x.have);
    if (document.getElementById('mysave-rank') !== host) return;
    const shown = eff === 'all' ? rows.slice(0, 8) : rows;
    const sel = el('select', { id: 'rank-phase', 'aria-label': TXT.phaseLabel, onchange: (e) => { rankPhase = e.target.value; refresh(); } },
      lp ? el('option', { value: 'level', text: TXT.byLevel(S.level, lp.name) }) : null,
      el('option', { value: 'all', text: TXT.allPhases }),
      ...meta.phases.map((p) => el('option', { value: p.code, text: p.name })));
    sel.value = eff;
    host.replaceChildren(el('h3', { text: TXT.rank }), el('p', { class: 'hint', text: eff === 'all' ? TXT.rankAll : TXT.rankOne }),
      el('label', { class: 'rank-filter' }, el('span', { text: TXT.phaseLabel + ' ' }), sel),
      el('ul', { class: 'rank-list' }, shown.map((r) => el('li', { class: 'rank-row' + (r.miss.length === 0 ? ' full' : '') },
        el('button', { type: 'button', class: 'class-row', onclick: () => window.HFWApp.openBuild(r.c.code, r.p.code) },
          el('span', { class: 'class-name', text: `${r.c.name} · ${r.b.name} (${r.p.name})` }),
          el('span', { class: 'class-tag', text: `${TXT.have(r.have, r.total)}${r.miss.length ? ' · ' + TXT.missing + r.miss.join(', ') : ' · ' + TXT.all}` }))))),
      el('p', { class: 'hint', text: TXT.note }));
  }
  // Línea dentro de la ficha de una build
  function buildLine(items) {
    if (!S.owned) return null;
    const g = items.filter((i) => !/Spear/.test(i.category)); const miss = g.filter((i) => !has(i.name));
    return el('p', { class: 'own-line' + (miss.length ? '' : ' full'), text: TXT.have(g.length - miss.length, g.length) + (miss.length ? ' · ' + TXT.missing + miss.map((i) => i.name).join(', ') : ' · ' + TXT.all) });
  }

  window.HFWSave = { has, t: (k) => TXT[k], buildLine, refresh, active: () => !!S.owned, label: () => TXT.mine, yes: () => TXT.haveIt, no: () => TXT.dontHave };
  restore();
  window.addEventListener('hfwready', render);
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const r = await fetch('/api/save'); const b = await r.json().catch(() => ({}));
      S.auto = r.ok || b.error === 'no-save';
      if (r.ok && !S.owned) { apply(b.owned, { file: b.file, title: b.title, date: b.modified ? new Date(b.modified).toLocaleDateString(LANG === 'es' ? 'es-ES' : 'en-GB') : '' }); return; }
    } catch { S.auto = false; }
    render();
  });
})();
