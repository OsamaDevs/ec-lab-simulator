// Turns a Check result into plain-language cards: which item, what is wrong, where it should go.
// Places are always named by terminals (supply outputs, meter jacks, component terminals),
// never by hole numbers, because any electrically equivalent position is accepted.
//
// A card's text is a list of segments: plain strings, or { tok } for symbols/values that must be
// shown left-to-right inside Arabic text.

const JACK_NAME = { mA: 'µA/mA', V: 'VΩHz', COM: 'COM', '10A': '10A' };

const W = {
  ar: {
    missingTitle: 'توصيلة ناقصة',
    wireTitle: 'سلك في مكان غلط',
    bridgeTitle: 'وصلة بيضاء في مكان غلط',
    moduleTitle: 'مكوّن متوصّل غلط',
    unplacedTitle: 'مكوّن لسه في القائمة',
    meterTitle: 'وضع جهاز القياس غلط',
    output: (x) => ['مخرج ', { tok: x }],
    jack: (j, m) => ['مدخل ', { tok: j }, ' في جهاز ', { tok: m }],
    pin: (side, n) => [`الطرف ${side} من `, { tok: n }],
    comp: (n) => ['المكوّن ', { tok: n }],
    side: { a: { h: 'الشمال', v: 'اللي فوق' }, b: { h: 'اليمين', v: 'اللي تحت' }, w: { h: 'الأوسط (S)', v: 'الأوسط (S)' } },
    oneEnd: (n) => ['طرف من ', { tok: n }],
    otherEnd: (n) => ['الطرف التاني من ', { tok: n }],
    and: ' و ',
    or: ' أو ',
    nothing: 'ولا حاجة',
    missing: (A, B) => [...A, ' لازم يتوصّل بـ', ...B, '.'],
    missingHow: 'وصّلهم بسلك، أو بوصلة بيضاء لو جنب بعض على البورد.',
    wireJoins: (X, Y) => ['السلك ده بيوصّل ', ...X, ' بـ', ...Y, '، ودول مش المفروض يتوصّلوا ببعض.'],
    bridgeJoins: (X, Y) => ['الوصلة دي بتوصّل ', ...X, ' بـ', ...Y, '، ودول مش المفروض يتوصّلوا ببعض.'],
    wiresJoin: (X, Y) => ['الأسلاك دي مع بعض بتوصّل ', ...X, ' بـ', ...Y, '، ودول مش المفروض يتوصّلوا ببعض.'],
    bridgesJoin: (X, Y) => ['الوصلات دي مع بعض بتوصّل ', ...X, ' بـ', ...Y, '، ودول مش المفروض يتوصّلوا ببعض.'],
    wiresTitle: 'أسلاك في مكان غلط',
    bridgesTitle: 'وصلات بيضاء في مكان غلط',
    removeThem: 'شيل واحدة منهم على الأقل أو انقلها.',
    moduleJoins: (n) => ['المكوّن ', { tok: n }, ' متوصّل بين نقطتين غلط.'],
    moduleNow: (P1, P2) => ['دلوقتي: طرف ', ...(P1 ? ['متوصّل بـ', ...P1] : ['مش متوصّل بحاجة']),
      '، والطرف التاني ', ...(P2 ? ['متوصّل بـ', ...P2] : ['مش متوصّل بحاجة']), '.'],
    should: (X, P) => ['المفروض: ', ...X, ' يتوصّل بـ', ...P, '.'],
    moduleShould: (n, P1, P2) => ['المفروض: طرف من ', { tok: n }, ' يتوصّل بـ', ...P1, '، والطرف التاني بـ', ...P2, '.'],
    unplaced: (n) => ['المكوّن ', { tok: n }, ' لسه في قائمة المكونات. اسحبه وحطه على البورد.'],
    meter: (m, need, jacks, now) => ['جهاز ', { tok: m }, ': لازم يكون على ', { tok: need }, '، والسلكين في المدخلين ', ...jacks, '. القرص دلوقتي على ', { tok: now }, '.'],
    removeIt: 'شيله أو انقله.',
    tapHint: 'اضغط على الكارت عشان تشوف مكانه على البورد.',
  },
  en: {
    missingTitle: 'Missing connection',
    wireTitle: 'Wire in the wrong place',
    bridgeTitle: 'Bridge plug in the wrong place',
    moduleTitle: 'Component connected wrongly',
    unplacedTitle: 'Component still in the tray',
    meterTitle: 'Meter set wrongly',
    output: (x) => ['the ', { tok: x }, ' output'],
    jack: (j, m) => ['the ', { tok: j }, ' jack of meter ', { tok: m }],
    pin: (side, n) => [`the ${side} terminal of `, { tok: n }],
    comp: (n) => ['component ', { tok: n }],
    side: { a: { h: 'left', v: 'top' }, b: { h: 'right', v: 'bottom' }, w: { h: 'middle (wiper S)', v: 'middle (wiper S)' } },
    oneEnd: (n) => ['one terminal of ', { tok: n }],
    otherEnd: (n) => ['the other terminal of ', { tok: n }],
    and: ' and ',
    or: ' or ',
    nothing: 'nothing',
    missing: (A, B) => [...A, ' must be connected to ', ...B, '.'],
    missingHow: 'Join them with a wire, or with a bridge plug if they are next to each other on the board.',
    wireJoins: (X, Y) => ['This wire joins ', ...X, ' to ', ...Y, ', which must not be connected.'],
    bridgeJoins: (X, Y) => ['This bridge plug joins ', ...X, ' to ', ...Y, ', which must not be connected.'],
    wiresJoin: (X, Y) => ['Together these wires join ', ...X, ' to ', ...Y, ', which must not be connected.'],
    bridgesJoin: (X, Y) => ['Together these bridge plugs join ', ...X, ' to ', ...Y, ', which must not be connected.'],
    wiresTitle: 'Wires in the wrong place',
    bridgesTitle: 'Bridge plugs in the wrong place',
    removeThem: 'Remove or move at least one of them.',
    moduleJoins: (n) => ['Component ', { tok: n }, ' sits between the wrong points.'],
    moduleNow: (P1, P2) => ['Now: one terminal is ', ...(P1 ? ['connected to ', ...P1] : ['not connected to anything']),
      ', the other ', ...(P2 ? ['to ', ...P2] : ['is not connected to anything']), '.'],
    should: (X, P) => ['It should be: ', ...X, ' connected to ', ...P, '.'],
    moduleShould: (n, P1, P2) => ['It should be: one terminal of ', { tok: n }, ' to ', ...P1, ', the other to ', ...P2, '.'],
    unplaced: (n) => ['Component ', { tok: n }, ' is still in the components tray. Drag it onto the board.'],
    meter: (m, need, jacks, now) => ['Meter ', { tok: m }, ': set it to ', { tok: need }, ', with the leads in the ', ...jacks, ' jacks. The dial is now on ', { tok: now }, '.'],
    removeIt: 'Remove it or move it.',
    tapHint: 'Click a card to see where it is on the board.',
  },
};

const joinList = (lists, w) => lists.flatMap((l, i) => (i === 0 ? l : [i === lists.length - 1 ? w.and : '، ', ...l]));

export function buildCards({ result, circuit, placements, lang, dialName }) {
  const w = W[lang];
  const meter = (id) => circuit.meters.find((m) => m.id === id);
  const mod = (id) => circuit.modules.find((m) => m.id === id);
  const isMod = (owner) => !!mod(owner);

  // human name of a terminal (taking the chosen pin reading into account)
  const name = (term, generic = false) => {
    const [owner, pin] = term.split('.');
    if (owner === 'psu') return w.output(pin);
    if (meter(owner)) {
      const jack = result.flips?.has(owner) && (pin === 'V' || pin === 'COM') ? (pin === 'V' ? 'COM' : 'V') : pin;
      return w.jack(JACK_NAME[jack] ?? jack, meter(owner).title);
    }
    const m = mod(owner);
    if (!m) return [term];
    const p = placements[owner];
    if (!p || generic) return w.comp(m.name);
    const physical = result.flips?.has(owner) && pin !== 'w' ? (pin === 'a' ? 'b' : 'a') : pin;
    return w.pin(w.side[physical][p.dir === 'v' ? 'v' : 'h'], m.name);
  };
  // the terminals a terminal should be joined to (its correct net)
  const partners = (term) => (circuit.nets.find((n) => n.includes(term)) ?? []).filter((x) => x !== term);
  const partnerText = (term) => {
    const ps = partners(term);
    return ps.length ? joinList(ps.map((x) => name(x)), w) : [w.nothing];
  };
  // a terminal standing for a side of a wrong join: prefer real circuit terminals
  const pick = (list) => list.find((t) => partners(t).length) ?? list[0];

  const focusOf = (terms) => ({
    nodes: terms.map((t) => {
      const [owner, pin] = t.split('.');
      if (owner === 'psu') return `out:${pin}`;
      if (meter(owner)) return `${owner}:${result.flips?.has(owner) && (pin === 'V' || pin === 'COM') ? (pin === 'V' ? 'COM' : 'V') : pin}`;
      return null;
    }).filter(Boolean),
    pins: terms.filter((t) => isMod(t.split('.')[0])),
    modules: terms.filter((t) => isMod(t.split('.')[0])).map((t) => t.split('.')[0]),
  });

  const cards = [];
  const unplaced = new Set(result.unplaced);

  for (const id of result.unplaced) {
    const m = mod(id);
    const net = (pin) => partnerText(`${id}.${pin}`);
    cards.push({
      key: `u-${id}`, kind: 'bad', title: w.unplacedTitle,
      lines: [w.unplaced(m.name), w.moduleShould(m.name, net('a'), net('b'))],
      focus: { tray: [id] },
    });
  }

  // Wrong wires / bridge plugs. Several items making the SAME wrong join (e.g. a chain of two
  // plugs) become one card that flashes all of them.
  const groupWrong = (ids, kind) => {
    const groups = new Map();
    for (const id of ids) {
      const [A, B] = result.joins[id] ?? [[], []];
      const x = pick(A), y = pick(B);
      const k = [x, y].sort().join('|');
      if (!groups.has(k)) groups.set(k, { x, y, ids: [] });
      groups.get(k).ids.push(id);
    }
    for (const { x, y, ids: list } of groups.values()) {
      const many = list.length > 1;
      const joins = kind === 'w' ? (many ? w.wiresJoin : w.wireJoins) : (many ? w.bridgesJoin : w.bridgeJoins);
      const lines = [x && y ? joins(name(x), name(y)) : [w.removeIt]];
      if (x && partners(x).length) lines.push(w.should(name(x), partnerText(x)));
      lines.push([many ? w.removeThem : w.removeIt]);
      cards.push({
        key: `${kind}-${list.join(',')}`, kind: 'bad',
        title: kind === 'w' ? (many ? w.wiresTitle : w.wireTitle) : (many ? w.bridgesTitle : w.bridgeTitle),
        lines,
        focus: kind === 'w' ? { wires: list } : { bridges: list },
      });
    }
  };
  groupWrong([...result.wrongWires], 'w');
  groupWrong([...result.wrongBridges], 'b');
  for (const id of result.wrongModules) {
    const m = mod(id);
    cards.push({
      key: `m-${id}`, kind: 'bad', title: w.moduleTitle,
      lines: [
        w.moduleJoins(m.name),
        w.moduleNow(...(result.joins[id] ?? [[], []]).map((side) => {
          const others = side.filter((t) => t.split('.')[0] !== id);
          return others.length ? name(pick(others)) : null;
        })),
        w.moduleShould(m.name, partnerText(`${id}.a`), partnerText(`${id}.b`)),
      ],
      focus: { modules: [id] },
    });
  }

  for (const [a, b] of result.missing) {
    if (unplaced.has(a.split('.')[0]) || unplaced.has(b.split('.')[0])) continue;
    cards.push({
      key: `x-${a}-${b}`, kind: 'bad', title: w.missingTitle,
      lines: [w.missing(name(a), name(b)), [w.missingHow]],
      focus: focusOf([a, b]),
    });
  }

  for (const id of result.meterErrors) {
    const m = meter(id);
    const need = circuit.meterModes[id];
    const jacks = [...new Set(circuit.nets.flat().filter((t) => t.startsWith(`${id}.`)).map((t) => t.split('.')[1]))]
      .map((j) => [{ tok: JACK_NAME[j] ?? j }]);
    cards.push({
      key: `d-${id}`, kind: 'bad', title: w.meterTitle,
      lines: [w.meter(m.title, dialName(need), joinList(jacks, w), dialName(state0(result, id)))],
      focus: { meters: [id] },
    });
  }
  return { cards, hint: w.tapHint };
}

// the meter mode at the time of the check (stored on the result by LabBench)
function state0(result, id) {
  return result.meterModesNow?.[id] ?? { dial: 'OFF' };
}
