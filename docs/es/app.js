(() => {
  'use strict';

  const CATEGORY_ES = {
    Outfit: 'Armadura', 'Hunter Bow': 'Arco de cazador', 'Warrior Bow': 'Arco de guerrero', 'Sharpshot Bow': 'Arco de precisión',
    Blastsling: 'Hondero', Tripcaster: 'Tripcaster', Ropecaster: 'Ropecaster', 'Shredder Gauntlet': 'Guantelete triturador',
    Boltblaster: 'Boltblaster', 'Spike Thrower': 'Lanzapúas', Spear: 'Lanza', Special: 'Arma especial',
  };
  const ORIGIN_ES = { base: 'Juego base', arena: 'Arena', ngplus: 'New Game+', dlc: 'Burning Shores', preorder: 'Reserva o edición especial' };
  const ARMOR_ES = { Hunter: 'Cazador', Warrior: 'Guerrero', Infiltrator: 'Infiltrador', Survivor: 'Superviviente', Trapper: 'Trampero', 'Machine Master': 'Maestro de máquinas', 'Mixed Gear': 'Mixta' };
  const LEVEL_ES = { max: 'Stats a nivel 5', base: 'Stats sin mejorar' };
  const RARITY_ES = { Uncommon: 'Poco común', Rare: 'Raro', 'Very Rare': 'Muy raro', Legendary: 'Legendario' };

  const PHASE_ART = { early: 'img/phase-early.webp', mid: 'img/phase-mid.webp', late: 'img/phase-late.webp', post: 'img/phase-post.webp', ngplus: 'img/phase-ngplus.webp' };
  const CLASS_ART = {
    hunter: 'img/class-hunter.webp', warrior: 'img/class-warrior.webp', survivor: 'img/class-survivor.webp',
    'machine-master': 'img/class-machine-master.webp', infiltrator: 'img/class-infiltrator.webp', trapper: 'img/class-trapper.webp',
  };

  const $ = (id) => document.getElementById(id);
  const state = { meta: null, phase: 'early', classCode: null };

  // Crea elementos sin usar innerHTML
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
    return el;
  }
  const api = async (url) => {
    const res = await fetch(url);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'No se pudo cargar la información.');
    return body;
  };
  const showError = (msg) => {
    const box = $('build'); box.hidden = false; box.replaceChildren(h('p', { class: 'status', role: 'alert', text: msg }));
  };

  // ---------- Estado en la URL (para compartir) ----------
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.get('fase')) state.phase = p.get('fase');
    state.classCode = p.get('clase') || null;
  }
  function writeHash() {
    const p = new URLSearchParams();
    p.set('fase', state.phase);
    if (state.classCode) p.set('clase', state.classCode);
    history.replaceState(null, '', '#' + p.toString());
  }

  // ---------- Selector ----------
  function renderPhases() {
    const box = $('phases'); box.replaceChildren();
    for (const p of state.meta.phases) {
      box.append(h('button', {
        type: 'button', 'aria-pressed': String(p.code === state.phase), text: p.name,
        onclick: () => { state.phase = p.code; renderPhases(); if (state.classCode) loadBuild(); else writeHash(); goTo($('class-step'), $('class-title')); },
      }));
    }
    setBackdrop(state.phase);
    if (window.HFWSave) HFWSave.refresh();
    $('phase-hint').textContent = (state.meta.phases.find((p) => p.code === state.phase) || {}).hint || '';
  }
  // Fondo del artbook: una capa por imagen y fundido entre ellas al cambiar de fase.
  const backdrop = { on: 0, url: null, pending: null };
  function setBackdrop(code) {
    const url = PHASE_ART[code]; const layers = document.querySelectorAll('.backdrop-layer');
    if (!url || layers.length < 2 || url === backdrop.url) return;
    backdrop.pending = url;
    const img = new Image();
    img.onload = () => {
      if (backdrop.pending !== url) return; // llegó tarde: ya se pidió otra fase
      const next = layers[backdrop.on ^ 1], cur = layers[backdrop.on];
      next.style.backgroundImage = `url(${url})`; next.classList.add('is-on'); cur.classList.remove('is-on');
      backdrop.on ^= 1; backdrop.url = url;
    };
    img.src = url;
  }

  // Lleva la vista al siguiente paso. El foco pasa al título para que lectores de pantalla sepan dónde están.
  function goTo(el, focusEl) {
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el.scrollIntoView) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (focusEl && focusEl.focus) focusEl.focus({ preventScroll: true });
  }

  // ---------- Clases ----------
  function renderClasses() {
    const list = $('classes'); list.replaceChildren();
    for (const c of state.meta.classes) {
      list.append(h('li', {}, h('button', {
        type: 'button', class: 'class-row', 'aria-current': c.code === state.classCode ? 'true' : null,
        onclick: async () => { state.classCode = c.code; renderClasses(); await loadBuild(); goTo($('build'), $('build-title')); },
      }, h('span', { class: 'class-name', text: c.name }), h('span', { class: 'class-tag', text: c.tagline }))));
    }
  }

  // ---------- Detalle de la build ----------
  const rarityClass = (r) => 'r-' + r.replace(' ', '-');
  const ownTag = (i) => (window.HFWSave && HFWSave.has(i.name) ? h('span', { class: 'own-tag', text: HFWSave.t('owned') }) : null);
  function itemRow(i) {
    return h('li', { class: 'item' },
      h('div', { class: 'item-top' },
        h('span', { class: 'item-name', text: i.name }),
        h('span', { class: 'rarity ' + rarityClass(i.rarity), text: RARITY_ES[i.rarity] || i.rarity }),
        ownTag(i)),
      h('span', { class: 'item-cat', text: i.origin && i.origin !== 'base' ? `${kindOf(i)} · ${originOf(i)}` : kindOf(i) }),
      h('span', { class: 'item-how', text: i.howToGet }),
      h('div', { class: 'item-actions' },
        h('button', { type: 'button', class: 'btn btn-small', text: 'Ver ficha', onclick: () => openItem(i) }),
        pinButton(i, true)));
  }
  function surgeCard(v, withBadge) {
    return h('div', { class: 'surge-card' + (v.isPrimary ? ' primary' : '') },
      h('div', { class: 'surge-top' },
        h('span', { class: 'surge-name', text: v.name }),
        h('span', { class: 'tier t-' + v.tier, text: v.tier, title: 'Nivel ' + v.tier }),
        withBadge ? h('span', { class: 'tag' + (v.isPrimary ? '' : ' alt'), text: v.isPrimary ? 'Recomendado' : 'Alternativa' }) : null),
      h('p', { text: v.description }));
  }

  async function loadBuild() {
    writeHash();
    const box = $('build');
    try {
      const b = await api(`/api/builds/${encodeURIComponent(state.classCode)}/${encodeURIComponent(state.phase)}`);
      const cls = state.meta.classes.find((c) => c.code === b.classCode);
      const phase = state.meta.phases.find((p) => p.code === b.phaseCode);
      const outfits = b.items.filter((i) => i.category === 'Outfit');
      const weapons = b.items.filter((i) => i.category !== 'Outfit');
      const main = b.skills.filter((s) => !s.followUp);
      const follow = b.skills.filter((s) => s.followUp);

      const skillsBlock = h('div', { class: 'block' }, h('h3', { text: 'Habilidades' }),
        b.skillNote ? h('p', { class: 'note', text: b.skillNote }) : null,
        main.length ? h('ol', { class: 'skill-list' }, main.map((s) => h('li', { text: s.name }))) : null,
        follow.length ? [h('p', { class: 'sub', text: 'Después, prioriza' }),
          h('ul', { class: 'skill-chips' }, follow.map((s) => h('li', { text: s.name })))] : null);

      const modsBlock = h('div', { class: 'block' }, h('h3', { text: 'Mejoras recomendadas' }),
        b.weaponMods.length ? [h('p', { class: 'sub', text: 'Para las armas' }), h('ul', { class: 'mod-chips' }, b.weaponMods.map((m) => h('li', { text: m })))] : null,
        b.outfitMods.length ? [h('p', { class: 'sub', text: 'Para la armadura' }), h('ul', { class: 'mod-chips' }, b.outfitMods.map((m) => h('li', { text: m })))] : null,
        !b.weaponMods.length && !b.outfitMods.length ? h('p', { text: 'Esta build no indica mejoras.' }) : null);

      box.hidden = false;
      box.replaceChildren(
        h('div', { class: 'build-head', style: CLASS_ART[b.classCode] ? `--art:url(${CLASS_ART[b.classCode]})` : null },
          h('div', { class: 'tags' }, h('span', { class: 'tag', text: cls.name }), h('span', { class: 'tag alt', text: 'Fase: ' + phase.name })),
          h('h2', { id: 'build-title', tabindex: '-1', text: b.name }),
          h('p', { text: b.summary }),
          window.HFWSave ? HFWSave.buildLine(b.items) : null),
        h('div', { class: 'build-grid' },
          h('div', {},
            h('div', { class: 'block' }, h('h3', { text: 'Equipo' }),
              outfits.length ? [h('p', { class: 'sub', text: 'Armadura' }), h('ul', { class: 'items' }, outfits.map(itemRow))] : null,
              weapons.length ? [h('p', { class: 'sub', text: 'Armas' }), h('ul', { class: 'items' }, weapons.map(itemRow))] : null),
            modsBlock),
          h('div', {},
            h('div', { class: 'block' }, h('h3', { text: 'Valor Surge' }),
              h('div', { class: 'surge-cards' }, b.valorSurges.map((v) => surgeCard(v, b.valorSurges.length > 1)))),
            skillsBlock)),
        b.phaseCode === 'ngplus'
          ? h('p', { class: 'build-source', text: 'Build propia: combina el catálogo de equipo de Game8 con los stats de las capturas del jugador. No es una build de Game8.' })
          : h('p', { class: 'build-source' }, 'Fuente: ', h('a', { href: b.sourceUrl, target: '_blank', rel: 'noopener', text: 'Best Builds Guide de Game8' })));
    } catch (e) { showError(e.message); }
  }

  // ---------- Valor Surges ----------
  async function renderSurges() {
    try {
      const list = await api('/api/valor-surges');
      const grid = $('surges'); grid.replaceChildren();
      for (const v of list) {
        const cls = state.meta.classes.find((c) => c.code === v.classCode);
        grid.append(h('div', { class: 'surge-card' },
          h('div', { class: 'surge-top' }, h('span', { class: 'surge-name', text: v.name }),
            h('span', { class: 'tier t-' + v.tier, text: v.tier, title: 'Nivel ' + v.tier }),
            h('span', { class: 'tag', text: cls ? cls.name : '' })),
          h('p', { text: v.description })));
      }
    } catch { /* la lista es secundaria */ }
  }

  // ---------- Catálogo de equipo ----------
  const gear = { items: [], category: '', rarity: '', origin: '', q: '', owned: '' };
  function option(value, label) { return h('option', { value, text: label }); }
  function filterSelect(id, label, options, key) {
    const sel = h('select', { id, onchange: (e) => { gear[key] = e.target.value; renderGearList(); } },
      option('', 'Todos'), options.map(([v, l]) => option(v, l)));
    return h('label', { class: 'gear-field', for: id }, h('span', { text: label }), sel);
  }
  // ---------- Ficha, carrito y lista de equipo ----------
  // Orden de las clases de arma y de armadura en la lista
  const WEAPON_ORDER = ['Hunter Bow', 'Warrior Bow', 'Sharpshot Bow', 'Blastsling', 'Spike Thrower', 'Tripcaster', 'Shredder Gauntlet', 'Boltblaster', 'Ropecaster', 'Special', 'Spear'];
  const ARMOR_ORDER = ['Hunter', 'Warrior', 'Infiltrator', 'Survivor', 'Trapper', 'Machine Master', 'Mixed Gear'];
  const RARITY_ORDER = ['Uncommon', 'Rare', 'Very Rare', 'Legendary'];
  const ORIGIN_HOW = {
    base: 'Está en el juego base.',
    arena: 'Se compra en la Arena con fichas de la Arena.',
    ngplus: 'Solo se consigue en New Game+, con Champion\'s Tokens.',
    dlc: 'Requiere la expansión Burning Shores.',
    preorder: 'Viene con una reserva o una edición especial del juego.',
  };
  const groupLabel = (i) => i.armorType ? `Armaduras de ${ARMOR_ES[i.armorType] || i.armorType}` : (CATEGORY_ES[i.category] || i.category);
  const groupRank = (i) => i.armorType ? 100 + ARMOR_ORDER.indexOf(i.armorType) : WEAPON_ORDER.indexOf(i.category);
  const kindOf = (i) => i.armorType ? `${CATEGORY_ES[i.category] || i.category} ${ARMOR_ES[i.armorType] || i.armorType}` : (CATEGORY_ES[i.category] || i.category);
  const originOf = (i) => ORIGIN_ES[i.origin] || 'Juego base';
  const maxLevelOf = (i) => (i.upgrades ? i.upgrades.length : 0);
  const costText = (list) => list.map((c) => `${c.n} ${c.item}`).join(', ');

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs = {}, ...children) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    for (const c of children) if (c) el.append(c);
    return el;
  }

  // ----- Carrito: objetos fijados, guardados en el navegador -----
  const CART_KEY = 'hfw-cart-v1';
  const cart = new Map(); // nombre -> nivel objetivo
  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      for (const [name, lvl] of raw) if (typeof name === 'string') cart.set(name, Number(lvl) || 0);
    } catch { /* sin almacenamiento: el carrito vive solo en esta página */ }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify([...cart])); } catch { /* sin almacenamiento */ }
  }
  const inCart = (i) => cart.has(i.name);
  function toggleCart(i) {
    if (cart.has(i.name)) cart.delete(i.name); else cart.set(i.name, maxLevelOf(i));
    saveCart(); refreshCartUi();
  }
  function refreshCartUi() {
    const btn = $('cart-fab');
    if (btn) { btn.querySelector('.cart-count').textContent = String(cart.size); btn.setAttribute('aria-label', `Abrir el carrito, ${cart.size} objetos`); }
    document.querySelectorAll('[data-pin]').forEach((b) => {
      const on = cart.has(b.dataset.pin);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
      if (b.classList.contains('pin-label')) b.textContent = on ? 'Quitar del carrito' : 'Añadir al carrito';
      else { b.title = on ? 'Quitar del carrito' : 'Añadir al carrito'; b.setAttribute('aria-label', (on ? 'Quitar del carrito: ' : 'Añadir al carrito: ') + b.dataset.pin); }
    });
    if (cartDialog && cartDialog.open) drawCart();
  }
  function pinButton(i, withLabel) {
    return h('button', { type: 'button', class: 'pin-btn' + (withLabel ? ' pin-label' : ''), 'data-pin': i.name, 'aria-pressed': String(inCart(i)),
      text: withLabel ? (inCart(i) ? 'Quitar del carrito' : 'Añadir al carrito') : '★', onclick: (e) => { e.stopPropagation(); toggleCart(i); } });
  }

  // Suma de materiales de lo que hay en el carrito (compra + mejoras hasta el nivel elegido)
  function cartTotals(items) {
    const total = new Map();
    const add = (list) => list.forEach((c) => total.set(c.item, (total.get(c.item) || 0) + c.n));
    for (const i of items) {
      add(i.buyCost || []);
      (i.upgrades || []).filter((u) => u.level <= (cart.get(i.name) ?? 0)).forEach((u) => add(u.cost));
    }
    return [...total.entries()].sort((a, b) => (a[0] === 'Esquirlas de metal' ? -1 : b[0] === 'Esquirlas de metal' ? 1 : b[1] - a[1]));
  }
  let cartDialog = null;
  function cartItems() {
    return [...cart.keys()].map((n) => gear.items.find((i) => i.name === n)).filter(Boolean)
      .sort((a, b) => groupRank(a) - groupRank(b) || RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || a.name.localeCompare(b.name));
  }
  function cartAsText(items, totals) {
    const lines = ['Lista de objetos:'];
    for (const i of items) {
      const lv = maxLevelOf(i) ? ` (mejorada al nivel ${cart.get(i.name)})` : '';
      lines.push(`- ${i.name}${lv} · ${kindOf(i)} · ${RARITY_ES[i.rarity] || i.rarity} · ${originOf(i)}`);
    }
    if (totals.length) { lines.push('', 'Materiales necesarios:'); totals.forEach(([n, q]) => lines.push(`- ${q} ${n}`)); }
    return lines.join('\n');
  }
  function drawCart() {
    const items = cartItems();
    const totals = cartTotals(items);
    const body = [];
    if (!items.length) {
      body.push(h('p', { class: 'cart-empty', text: 'El carrito está vacío. Pulsa la estrella de un objeto, o «Añadir al carrito» en su ficha, para guardarlo aquí.' }));
    } else {
      body.push(h('ul', { class: 'cart-list' }, items.map((i) => h('li', { class: 'cart-row' },
        i.image ? h('img', { src: i.image, alt: '', width: 48, height: 48 }) : h('span', { class: 'cart-noimg', 'aria-hidden': 'true' }),
        h('div', { class: 'cart-info' },
          h('button', { type: 'button', class: 'link-btn', text: i.name, onclick: () => { cartDialog.close(); openItem(i); } }),
          h('span', { class: 'item-cat', text: `${kindOf(i)} · ${RARITY_ES[i.rarity] || i.rarity}` }),
          h('span', { class: 'item-cat', text: i.howToGet })),
        maxLevelOf(i) ? h('label', { class: 'cart-level' }, h('span', { text: 'Mejorar hasta' }),
          h('select', { onchange: (e) => { cart.set(i.name, Number(e.target.value)); saveCart(); drawCart(); } },
            Array.from({ length: maxLevelOf(i) + 1 }, (_, k) => h('option', { value: String(k), selected: k === cart.get(i.name), text: k === 0 ? 'Sin mejorar' : `Nivel ${k}` })))) : null,
        h('button', { type: 'button', class: 'cart-remove', 'aria-label': 'Quitar ' + i.name, text: '×', onclick: () => toggleCart(i) })))));
      body.push(h('h4', { text: 'Materiales necesarios' }));
      body.push(totals.length
        ? h('ul', { class: 'mat-list' }, totals.map(([n, q]) => h('li', {}, h('span', { class: 'mat-n', text: String(q) }), h('span', { text: n }))))
        : h('p', { class: 'item-note', text: 'Ninguno de los objetos del carrito tiene datos de compra o mejora.' }));
      body.push(h('div', { class: 'cart-actions' },
        h('button', { type: 'button', class: 'btn', text: 'Copiar lista', onclick: async (e) => {
          const b = e.currentTarget;
          try { await navigator.clipboard.writeText(cartAsText(items, totals)); b.textContent = 'Copiada'; } catch { b.textContent = 'No se pudo copiar'; }
          setTimeout(() => { b.textContent = 'Copiar lista'; }, 1800);
        } }),
        h('button', { type: 'button', class: 'btn btn-quiet', text: 'Vaciar carrito', onclick: () => { cart.clear(); saveCart(); refreshCartUi(); drawCart(); } })));
    }
    cartDialog.replaceChildren(
      h('header', { class: 'dlg-head' }, h('div', {}, h('h3', { id: 'cart-title', text: 'Carrito' }), h('p', { class: 'item-cat', text: `${items.length} objetos fijados` })),
        h('button', { type: 'button', class: 'dlg-close', 'aria-label': 'Cerrar', text: '×', onclick: () => cartDialog.close() })),
      h('div', { class: 'dlg-body' }, body));
  }
  function openCart() {
    if (!cartDialog) {
      cartDialog = h('dialog', { class: 'item-dialog', 'aria-labelledby': 'cart-title' });
      cartDialog.addEventListener('click', (e) => { if (e.target === cartDialog) cartDialog.close(); });
      document.body.append(cartDialog);
    }
    drawCart();
    cartDialog.showModal();
  }
  function mountCartButton() {
    const b = h('button', { type: 'button', id: 'cart-fab', class: 'cart-fab', onclick: openCart },
      h('span', { class: 'cart-ico', 'aria-hidden': 'true', text: '★' }), h('span', { text: 'Carrito' }), h('span', { class: 'cart-count', text: '0' }));
    document.body.append(b);
    refreshCartUi();
  }

  // ----- Tarjetas y lista agrupada -----
  function itemCard(i) {
    return h('li', { class: 'gear-item' },
      h('button', { type: 'button', class: 'gear-card', onclick: () => openItem(i) },
        h('span', { class: 'item-name', text: i.name }),
        h('span', { class: 'rarity ' + rarityClass(i.rarity), text: RARITY_ES[i.rarity] || i.rarity }),
        ownTag(i),
        h('span', { class: 'item-cat', text: originOf(i) }),
        maxLevelOf(i) ? h('span', { class: 'card-tag', text: `${maxLevelOf(i)} niveles` }) : null),
      pinButton(i, false));
  }
  function renderGearList() {
    const q = gear.q.trim().toLowerCase();
    const shown = gear.items.filter((i) => (!gear.category || i.category === gear.category) && (!gear.rarity || i.rarity === gear.rarity)
      && (!gear.origin || i.origin === gear.origin) && (!q || i.name.toLowerCase().includes(q))
      && (!gear.owned || !window.HFWSave || !HFWSave.active() || (gear.owned === 'yes') === HFWSave.has(i.name)));
    $('gear-count').textContent = shown.length === gear.items.length ? `${shown.length} objetos` : `${shown.length} de ${gear.items.length} objetos`;
    const groups = new Map();
    for (const i of shown) {
      const key = groupLabel(i);
      if (!groups.has(key)) groups.set(key, { rank: groupRank(i), items: [] });
      groups.get(key).items.push(i);
    }
    const sections = [...groups.entries()].sort((a, b) => a[1].rank - b[1].rank).map(([label, g]) => {
      g.items.sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || a.name.localeCompare(b.name));
      return h('section', { class: 'gear-group' },
        h('h3', { text: `${label} · ${g.items.length}` }),
        h('ul', { class: 'gear-cards' }, g.items.map(itemCard)));
    });
    $('gear-list').replaceChildren(...sections);
    $('gear-empty').hidden = shown.length > 0;
  }

  // ----- Ficha del objeto -----
  let dialog = null;
  function ensureDialog() {
    if (dialog) return dialog;
    dialog = h('dialog', { class: 'item-dialog', 'aria-labelledby': 'item-dialog-title' });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    document.body.append(dialog);
    return dialog;
  }
  function damageChart(damage, level) {
    const W = 320, H = 110, pad = 22;
    const min = Math.min(...damage), max = Math.max(...damage);
    const x = (k) => pad + (k * (W - 2 * pad)) / Math.max(1, damage.length - 1);
    const y = (v) => H - 24 - ((v - min) / Math.max(0.0001, max - min)) * (H - 48);
    const pts = damage.map((v, k) => `${x(k)},${y(v)}`).join(' ');
    return svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Daño relativo por nivel: ' + damage.map((v, k) => `nivel ${k} ${Math.round(v * 100)}%`).join(', ') },
      svg('polyline', { points: pts, class: 'chart-line', fill: 'none' }),
      ...damage.map((v, k) => svg('g', { class: 'chart-pt' + (k === level ? ' is-on' : '') },
        svg('circle', { cx: x(k), cy: y(v), r: k === level ? 6 : 4 }),
        (() => { const t = svg('text', { x: x(k), y: y(v) - 10, 'text-anchor': 'middle' }); t.textContent = Math.round(v * 100) + '%'; return t; })(),
        (() => { const t = svg('text', { x: x(k), y: H - 6, 'text-anchor': 'middle', class: 'axis' }); t.textContent = k; return t; })())));
  }
  function perkBars(perks, level, unit) {
    const rows = perks.map((p) => ({ label: p.label, now: p.values[level], max: Math.max(...p.values) })).filter((r) => r.now > 0);
    if (!rows.length) return h('p', { class: 'item-note', text: level === 0 ? 'Sin perks al comprarla.' : 'Sin perks en este nivel.' });
    return h('ul', { class: 'perk-bars' }, rows.map((r) => h('li', {},
      h('span', { class: 'perk-label', text: r.label }),
      h('span', { class: 'perk-val', text: unit === 'level' ? 'Nv. ' + r.now : '+' + r.now + '%' }),
      h('span', { class: 'perk-track', 'aria-hidden': 'true' }, h('span', { class: 'perk-fill', style: `width:${Math.round((r.now / r.max) * 100)}%` })))));
  }
  function howSection(i) {
    const rows = [['Origen', originOf(i)], ['Cómo conseguirlo', i.howToGet]];
    if (ORIGIN_HOW[i.origin]) rows.push(['Requisito', ORIGIN_HOW[i.origin]]);
    if (i.buyCost && i.buyCost.length) rows.push(['Precio base de compra', costText(i.buyCost)]);
    return h('section', { class: 'dlg-sec' }, h('h4', { text: 'Cómo conseguirlo' }),
      h('dl', { class: 'how-list' }, rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])));
  }
  function upgradeTable(i, level) {
    return h('div', { class: 'up-wrap' }, h('table', { class: 'up-table' },
      h('caption', { class: 'sr-only', text: 'Mejoras por nivel' }),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Nivel' }), h('th', { scope: 'col', text: 'Qué añade' }), h('th', { scope: 'col', text: 'Materiales' }))),
      h('tbody', {}, i.upgrades.map((u) => h('tr', { class: u.level === level ? 'is-on' : '' },
        h('th', { scope: 'row', text: String(u.level) }),
        h('td', {}, u.perks.length || u.poweredShot
          ? h('ul', { class: 'up-perks' }, [...u.perks.map((p) => h('li', { text: p })), u.poweredShot ? h('li', { class: 'up-power', text: 'Desbloquea el disparo potenciado' }) : null])
          : h('span', { class: 'item-note', text: i.chart && i.chart.unit === 'level' ? 'Sin nuevas habilidades (solo materiales)' : 'Solo sube el daño' })),
        h('td', {}, h('ul', { class: 'up-cost' }, u.cost.map((c) => h('li', {}, h('span', { class: 'mat-n', text: String(c.n) }), h('span', { text: c.item }))))))))));
  }
  function openItem(i) {
    const d = ensureDialog();
    const chart = i.chart;
    const maxLevel = maxLevelOf(i);
    let level = maxLevel;
    const stats = h('section', { class: 'dlg-sec' });
    const upgrades = h('section', { class: 'dlg-sec' });

    function draw() {
      const parts = [];
      if (chart) {
        parts.push(h('h4', { text: 'Stats por nivel' }));
        parts.push(h('div', { class: 'level-tabs', role: 'group', 'aria-label': 'Nivel de mejora' },
          Array.from({ length: maxLevel + 1 }, (_, k) => h('button', {
            type: 'button', 'aria-pressed': String(k === level), class: k === level ? 'is-on' : '', text: String(k),
            title: k === 0 ? 'Al comprarla' : `Nivel ${k}`, onclick: () => { level = k; draw(); } }))));
        parts.push(h('p', { class: 'sub', text: level === 0 ? 'Al comprarla (nivel 0)' : `Nivel ${level}` }));
        parts.push(perkBars(chart.perks || [], level, chart.unit));
        if (chart.damage) {
          parts.push(h('p', { class: 'sub', text: 'Daño relativo por nivel' }));
          parts.push(damageChart(chart.damage, level));
          parts.push(h('p', { class: 'item-note', text: 'Cada nivel de mejora sube el daño del arma respecto al nivel 0 (100 %).' }));
        }
      } else if (i.stats && i.stats.length) {
        parts.push(h('h4', { text: LEVEL_ES[i.statsLevel] || 'Datos del objeto' }));
        parts.push(h('ul', { class: 'dlg-list' }, i.stats.map((s) => h('li', { text: s }))));
        if (i.baseStats && i.baseStats.length) {
          parts.push(h('p', { class: 'sub', text: 'Al comprarla (nivel 0)' }));
          parts.push(h('ul', { class: 'dlg-list' }, i.baseStats.map((s) => h('li', { text: s }))));
        }
      }
      stats.replaceChildren(...parts);
      stats.hidden = parts.length === 0;
      upgrades.replaceChildren(...(maxLevel ? [h('h4', { text: 'Mejoras por nivel' }), upgradeTable(i, level)] : []));
      upgrades.hidden = !maxLevel;
    }
    draw();
    const notes = [];
    if (i.sellValue) notes.push(h('p', { class: 'item-note', text: `Valor de venta: ${i.sellValue} fragmentos de metal` }));
    if (i.note) notes.push(h('p', { class: 'item-note', text: i.note }));
    d.replaceChildren(
      h('header', { class: 'dlg-head' },
        h('div', {},
          h('h3', { id: 'item-dialog-title', text: i.name }),
          h('p', { class: 'item-cat', text: `${kindOf(i)} · ${originOf(i)}` }),
          h('span', { class: 'rarity ' + rarityClass(i.rarity), text: RARITY_ES[i.rarity] || i.rarity })),
        h('button', { type: 'button', class: 'dlg-close', 'aria-label': 'Cerrar', text: '×', onclick: () => d.close() })),
      h('div', { class: 'dlg-art ' + rarityClass(i.rarity) },
        i.image ? h('img', { class: 'dlg-img', alt: 'Icono de ' + i.name, src: i.image, width: 360, height: 360 }) : h('span', { class: 'dlg-noimg', text: 'Sin imagen' })),
      h('div', { class: 'dlg-pin' }, pinButton(i, true)),
      h('div', { class: 'dlg-body' }, howSection(i), stats, upgrades, ...notes));
    d.showModal();
  }

  async function renderGear() {
    try {
      gear.items = (await api('/api/items')).items;
      const cats = [...new Set(gear.items.map((i) => i.category))];
      const order = ['Outfit', ...Object.keys(CATEGORY_ES).filter((c) => c !== 'Outfit')];
      cats.sort((x, y) => order.indexOf(x) - order.indexOf(y));
      const rars = Object.keys(RARITY_ES).filter((r) => gear.items.some((i) => i.rarity === r)).reverse();
      const orgs = Object.keys(ORIGIN_ES).filter((o) => gear.items.some((i) => i.origin === o));
      $('gear-filters').replaceChildren(
        h('label', { class: 'gear-field gear-search', for: 'gear-q' }, h('span', { text: 'Buscar por nombre' }),
          h('input', { id: 'gear-q', type: 'search', autocomplete: 'off', oninput: (e) => { gear.q = e.target.value; renderGearList(); } })),
        filterSelect('gear-cat', 'Tipo', cats.map((c) => [c, CATEGORY_ES[c] || c]), 'category'),
        filterSelect('gear-rar', 'Rareza', rars.map((r) => [r, RARITY_ES[r]]), 'rarity'),
        filterSelect('gear-org', 'Dónde se consigue', orgs.map((o) => [o, ORIGIN_ES[o]]), 'origin'),
        window.HFWSave ? filterSelect('gear-own', HFWSave.label(), [['yes', HFWSave.yes()], ['no', HFWSave.no()]], 'owned') : null);
      renderGearList();
      window.dispatchEvent(new Event('hfwready'));
    } catch (e) { $('gear-count').textContent = e.message; }
  }

  // ---------- Arranque ----------
  (async function init() {
    try {
      state.meta = await api('/api/meta');
      readHash();
      if (!state.meta.phases.some((p) => p.code === state.phase)) state.phase = state.meta.phases[0].code;
      if (!state.meta.classes.some((c) => c.code === state.classCode)) state.classCode = null;
      $('data-source').textContent = ' Datos incluidos en la aplicación, sin base de datos.';
      window.HFWApp = { phase: () => state.phase, meta: () => state.meta, items: () => gear.items, setPhase: (p) => { state.phase = p; renderPhases(); if (state.classCode) loadBuild(); else writeHash(); goTo($('class-step'), $('class-title')); }, openBuild: async (c, ph) => { state.classCode = c; if (ph) { state.phase = ph; renderPhases(); } renderClasses(); await loadBuild(); goTo($('build'), $('build-title')); } };
      window.addEventListener('hfwsave', () => { if (state.classCode) loadBuild(); renderGearList(); });
      loadCart(); mountCartButton();
      renderPhases(); renderClasses(); renderSurges(); renderGear();
      if (state.classCode) await loadBuild(); else writeHash();
      setTimeout(() => Object.values({ ...PHASE_ART, ...CLASS_ART }).forEach((u) => { new Image().src = u; }), 2000);
    } catch (e) { showError(e.message); }
  })();
})();
