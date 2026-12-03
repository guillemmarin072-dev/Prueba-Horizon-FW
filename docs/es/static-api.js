/* Static replacement for the Java API: answers /api/* calls in the browser from hfw-data.json. */
(function () {
  const realFetch = window.fetch.bind(window);
  let dataPromise = null;
  const load = () => dataPromise || (dataPromise = realFetch('hfw-data.json').then((r) => r.json()));
  const TIER = { SS: 0, S: 1, A: 2, B: 3 };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  async function route(url) {
    const d = await load();
    const u = new URL(url, 'http://x');
    const parts = u.pathname.replace(/^\/api\//, '').split('/').map(decodeURIComponent);
    const skillClass = {};
    for (const [c, list] of Object.entries(d.skills)) for (const n of list) skillClass[n] = c;
    const itemList = () => Object.entries(d.items).map(([name, o]) => ({
      name, category: o.category, rarity: o.rarity, origin: o.origin, armorType: o.armorType ?? null,
      howToGet: o.howToGet, statsLevel: o.statsLevel ?? null, stats: o.stats || [], baseStats: o.baseStats || [],
      note: o.note ?? null, sellValue: o.sellValue ?? null, upgrades: o.upgrades || [], buyCost: o.buyCost || [],
      chart: o.chart ?? null, image: o.image ?? null }));

    if (parts[0] === 'meta') {
      return json({ source: 'static', phases: d.phases, styles: d.styles,
        classes: d.classes.map((c) => ({ ...c, styles: d.classStyles[c.code] || {} })) });
    }
    if (parts[0] === 'items') return json({ items: itemList() });
    if (parts[0] === 'valor-surges') {
      return json(d.valorSurges.map((v) => ({ name: v.name, tier: v.tier, description: v.description, classCode: v.cls }))
        .sort((a, b) => TIER[a.tier] - TIER[b.tier] || a.name.localeCompare(b.name)));
    }
    if (parts[0] === 'builds' && parts.length === 3) {
      const b = d.builds.find((x) => x.cls === parts[1] && x.phase === parts[2]);
      if (!b) return json({ error: 'Build not found.' }, 404);
      const byName = Object.fromEntries(itemList().map((i) => [i.name, i]));
      const surge = (n) => d.valorSurges.find((v) => v.name === n);
      return json({
        classCode: b.cls, phaseCode: b.phase, name: b.name, summary: b.summary, skillNote: b.skillNote ?? null,
        sourceUrl: d.SOURCE_URL, items: b.items.map((n) => byName[n]),
        skills: [...(b.skills || []).map((n) => ({ name: n, classCode: skillClass[n], followUp: false })),
                 ...(b.follow || []).map((n) => ({ name: n, classCode: skillClass[n], followUp: true }))],
        valorSurges: b.valor.map(([n, primary]) => ({ name: n, tier: surge(n).tier, description: surge(n).description, isPrimary: !!primary })),
        weaponMods: b.weaponMods || [], outfitMods: b.outfitMods || [] });
    }
    return json({ error: 'Not found.' }, 404);
  }

  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    return url.startsWith('/api/') ? route(url) : realFetch(input, init);
  };
})();
