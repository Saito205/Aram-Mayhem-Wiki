// Dựng bộ trang bị từ thống kê của tướng. Khi có chọn lối chơi hoặc lõi, kết quả là
// gợi ý suy ra từ chỉ số trang bị, không phải thống kê.

export const STYLES = [
  ['ad', 'AD'], ['crit', 'Chí mạng'], ['lethality', 'Sát lực'], ['onhit', 'Trên đòn đánh'],
  ['ap', 'AP'], ['mpen', 'Xuyên kháng phép'], ['cdr', 'Hồi chiêu'], ['hp', 'Máu'], ['ar', 'Giáp'],
  ['mr', 'Kháng phép'], ['ls', 'Hút máu'], ['mana', 'Năng lượng'], ['ms', 'Tốc độ di chuyển'],
];

// Các món không thể (hoặc không nên) mua cùng nhau.
const EXCLUSIVE = [
  [3036, 3033, 6694], // Cung Xanh
  [3053, 3156, 6673, 3155], // Phao cứu sinh
  [3078, 3100, 6662], // Kiếm phép
  [3003, 3004, 3040, 3042, 3119, 3121], // Nước Mắt
  [3074, 3748, 6698, 6631, 3077], // Tiamat
  [3135, 3137], // Trượng xuyên
];
const clash = (a, b) => a === b || EXCLUSIVE.some((g) => g.includes(a) && g.includes(b));

const MIN_BUILD_GAMES = 5;

const isBoots = (it) => it.tags.includes('Boots');
/** Món hoàn chỉnh: không phải giày, đồ dùng một lần hay mảnh ghép. */
export const isFinished = (it) =>
  Boolean(it) && !isBoots(it) && !it.tags.includes('Consumable') && it.price >= 1600 && !it.into.length;

const round = (n) => Math.round(n * 10) / 10;

/**
 * Bậc S+…D (0–5) của một món, tính từ tỉ lệ chọn và mức thắng hơn trung bình của tướng.
 * Chênh lệch thắng bị kéo về 0 khi có ít trận.
 */
export function itemTier({ pick, win, games }, average) {
  const edge = average ? Math.max(-6, Math.min(6, win - average)) * (games / (games + 300)) : 0;
  const score = 2 * Math.log2(Math.max(pick, 0.5) / 5) + edge;
  const at = [6, 4, 2, 0, -2].findIndex((min) => score >= min);
  return at === -1 ? 5 : at;
}

/** Gộp MetaBot (nhiều trận) với OP.GG (ít trận, chỉ để bổ sung món còn thiếu). */
function merge(main, total, extra, average, cap) {
  const known = new Set(main.map((e) => e.id));
  const rest = extra.filter((e) => !known.has(e.ids[0])).map((e) => ({
    id: e.ids[0], win: e.win, games: e.play,
    // Ít trận thì tỉ lệ chọn kém tin cậy; món ngoài danh sách MetaBot cũng không thể phổ biến hơn danh sách đó.
    pick: round(Math.min(e.pick * (e.play / (e.play + 2)), cap)),
  }));
  return [...main.map((e) => ({ ...e, games: Math.round((total * e.pick) / 100) })), ...rest]
    .map((e) => ({ ...e, tier: itemTier(e, average) }))
    .sort((a, b) => b.pick - a.pick);
}

/** Tỉ lệ thắng trung bình của các món theo OP.GG, dùng làm mốc khi xếp bậc. */
function averageWin(list) {
  const games = list.reduce((n, e) => n + e.play, 0);
  return games ? list.reduce((n, e) => n + e.win * e.play, 0) / games : undefined;
}

/** Mọi món hoàn chỉnh có thống kê của tướng: [{ id, pick, win, games, tier, minute? }]. */
export function itemPool(champ, items) {
  const path = champ.path;
  if (path && !path.items) {
    // MetaBot chỉ cho thứ tự lên đồ, còn tỉ lệ từng món lấy từ OP.GG. OP.GG ghi món đã tiến hóa
    // (Quyền Trượng Đại Thiên Sứ), MetaBot ghi món mua ở cửa hàng: quy về món mua để hai bên khớp nhau.
    const bought = (id) => (isFinished(items.get(items.get(id)?.special)) ? items.get(id).special : id);
    const byId = new Map();
    for (const e of champ.items) {
      const id = bought(e.ids[0]);
      if (isFinished(items.get(id)) && !(byId.get(id)?.play >= e.play)) byId.set(id, { ...e, ids: [id] });
    }
    const list = [...byId.values()];
    return merge([], 0, list, averageWin(list), 100);
  }
  const main = (path?.items ?? []).filter((e) => isFinished(items.get(e.id)));
  return merge(main, path?.games, champ.items.filter((e) => isFinished(items.get(e.ids[0]))),
    path?.win, Math.min(100, ...main.map((e) => e.pick)));
}

export function bootsOptions(champ) {
  const path = champ.path;
  if (path && !path.items) {
    const list = merge([], 0, champ.boots, averageWin(champ.boots), 100);
    return list.length ? list : [{ id: path.boots.id }];
  }
  return merge(path ? [path.boots] : [], path?.games, champ.boots, path?.win, path ? 100 - path.boots.pick : 100);
}

/** Tướng dùng năng lượng (mana); không rõ thì coi như có. */
const usesMana = (champ) => !champ.info || champ.info.partype === 'Năng Lượng';

/** Món được nhắc tên trực tiếp trong lõi, ví dụ "Nâng Cấp Vô Cực Kiếm". */
function namedItems(augment, items) {
  if (!augment) return [];
  const text = `${augment.name} ${augment.desc.map((s) => s[0]).join('')}`.toLowerCase();
  return [...items.values()].filter((it) => isFinished(it) && text.includes(it.name.toLowerCase())).map((it) => it.id);
}

/**
 * Lối chơi có ít nhất 2 món hoàn chỉnh mua cùng nhau được (không cùng nhóm, mỗi món từ 2 trận)
 * trong thống kê của tướng, kèm món tiêu biểu. Ít hơn thì chọn lối chơi cũng không đổi được bộ đồ.
 */
export function availableStyles(champ, items) {
  const pool = itemPool(champ, items).filter((e) => e.games >= 2);
  return STYLES.filter(([id]) => id !== 'mana' || usesMana(champ)).flatMap(([id, label]) => {
    const hits = pool.filter((e) => items.get(e.id).styles.includes(id))
      .filter((e, i, all) => !all.slice(0, i).some((p) => clash(p.id, e.id)));
    return hits.length >= 2 ? [{ id, label, item: hits[0].id }] : [];
  });
}

/** augments: các lõi đang có (có thể nhiều); augment: cách gọi cũ cho một lõi. */
export function suggestBuild(champ, items, { style = null, augment = null, augments = augment ? [augment] : [] } = {}) {
  const derived = Boolean(style || augments.length);
  const pool = itemPool(champ, items);
  const byId = new Map(pool.map((e) => [e.id, e]));
  let picked = [];
  const add = (id) => {
    if (picked.length < 5 && isFinished(items.get(id)) && !picked.some((p) => clash(p, id))) picked.push(id);
  };

  // Chỉ số mà lõi tăng theo (ví dụ 75% AP) là bắt buộc; chỉ số lõi chỉ nhắc tới thì cộng điểm nhẹ.
  // Tướng không dùng năng lượng (mana) thì lõi tăng theo năng lượng không có tác dụng lên đồ.
  const focus = [...new Set(augments.flatMap((a) => a.focus ?? []))].filter((s) => s !== 'mana' || usesMana(champ));
  const fits = (id) => focus.filter((s) => items.get(id).styles.includes(s)).length;
  const weight = (id) => {
    const fit = augments.reduce((n, a) => n + Math.min(a.styles.filter((s) => items.get(id).styles.includes(s)).length, 2), 0);
    return (1 + Math.min(fit, 3) * 0.75) * (fits(id) ? 4 + fits(id) : 1);
  };
  const ranked = pool.map((e) => ({ ...e, score: e.pick * weight(e.id) })).sort((a, b) => b.score - a.score);
  // Tướng ít khi lên đồ hợp lõi thì lấy thêm món hợp lõi phổ biến trong toàn chế độ.
  const extra = focus.length && ranked.filter((e) => fits(e.id)).length < 4
    ? [...items.values()].filter((it) => isFinished(it) && !byId.has(it.id) && fits(it.id) && it.games > 0)
      .sort((a, b) => fits(b.id) - fits(a.id) || b.games - a.games).map((it) => it.id)
    : [];

  // Bộ đồ có quá ít trận thì kém tin cậy hơn tỉ lệ chọn từng món.
  const opgg = champ.builds.find((b) => b.play >= MIN_BUILD_GAMES && b.ids.filter((id) => isFinished(items.get(id))).length >= 2);
  const source = champ.path ? { name: 'MetaBot.GG', ids: champ.path.core, games: champ.path.coreGames ?? champ.path.games }
    : opgg ? { name: 'OP.GG', ids: opgg.ids, games: opgg.play } : null;
  for (const a of augments) namedItems(a, items).slice(0, 1).forEach(add);
  if (style) ranked.filter((e) => items.get(e.id).styles.includes(style)).forEach((e) => add(e.id));
  else if (!augments.length) {
    source?.ids.forEach(add);
    // Món thứ 4 rồi món 5–6 của chính những người đã lên bộ cốt lõi đó.
    for (const list of [champ.path?.fourth, champ.path?.late]) {
      const next = list?.find((e) => isFinished(items.get(e.id)) && !picked.some((p) => clash(p, e.id)));
      if (next) add(next.id);
    }
  }
  // 4/5 món hợp lõi, món cuối để dành cho món mạnh nhất của tướng nếu chưa có.
  if (focus.length) [...ranked.filter((e) => fits(e.id)).map((e) => e.id), ...extra].forEach((id) => picked.length < 4 && add(id));
  ranked.forEach((e) => add(e.id));

  // Từ món thứ ba trở đi xếp theo phút hoàn thành trung bình.
  const minute = (id) => byId.get(id)?.minute ?? 99;
  picked = [...picked.slice(0, 2), ...picked.slice(2).sort((a, b) => minute(a) - minute(b))];

  const boots = bootsOptions(champ);
  const bootsId = boots[0]?.id ?? null;
  // Ô 4–6: món trong bộ đồ đứng đầu, rồi tới các món thay thế còn mua được ở thời điểm đó.
  const slots = picked.slice(2).map((id, i) => {
    const owned = picked.slice(0, i + 2);
    const others = ranked.filter((e) => e.id !== id && e.games >= 2 && !owned.some((p) => clash(p, e.id)));
    return { slot: i + 4, options: [byId.get(id) ?? { id }, ...others].slice(0, 4) };
  });
  return {
    derived,
    source: derived ? null : source,
    core: [picked[0], bootsId, picked[1]].filter(Boolean),
    // Số món đầu trong `order` (tính cả giày) là cốt lõi.
    coreSize: !derived && champ.path?.coreGames ? 4 : 3,
    rest: picked.slice(2),
    order: [picked[0], bootsId, ...picked.slice(1)].filter(Boolean),
    slots,
    boots: boots.filter((e, i) => i === 0 || e.games >= 2),
    elixirs: elixirs(picked, items),
    starters: rankStarters(champ.starters ?? [], items, style ? [style] : focus.length ? focus : [...new Set(augments.flatMap((a) => a.styles))]),
  };
}

/**
 * Trang bị khởi đầu hợp phong cách đang chọn lên trước: xếp theo số món đúng chỉ số,
 * cùng số món thì theo tỉ lệ chọn. Không món nào hợp thì giữ thứ tự thống kê.
 */
export function rankStarters(starters, items, styles) {
  if (!styles.length) return starters;
  const fit = (s) => new Set(s.ids.filter((id) => items.get(id)?.styles.some((x) => styles.includes(x)))).size;
  return starters.map((s) => ({ ...s, fit: fit(s) }))
    .sort((a, b) => b.fit - a.fit || b.pick - a.pick);
}

const ELIXIRS = [
  [2140, ['ad', 'crit', 'lethality', 'onhit']], // Phẫn Nộ
  [2139, ['ap', 'mpen']], // Thuật Pháp
  [2138, ['hp', 'ar', 'mr']], // Cứng Cáp
];

/** Chưa nguồn nào thống kê dược phẩm, nên xếp theo chỉ số của bộ đồ. */
export function elixirs(order, items) {
  const fit = (styles) => order.filter((id) => items.get(id).styles.some((s) => styles.includes(s))).length;
  return order.length ? ELIXIRS.filter(([id]) => items.has(id))
    .map(([id, styles]) => ({ id, fit: fit(styles) })).sort((a, b) => b.fit - a.fit).map((e) => e.id) : [];
}

/** Các mảnh cần mua trước khi ghép xong từng món. */
export function buildPath(order, items) {
  const steps = [];
  const owned = [];
  for (const id of order) {
    const it = items.get(id);
    const parts = it.from.length ? it.from : it.special ? [it.special] : [];
    for (const p of parts) {
      const at = owned.indexOf(p);
      if (at !== -1) owned.splice(at, 1);
      else if (items.has(p)) steps.push({ id: p, done: false });
    }
    steps.push({ id, done: true });
  }
  return steps;
}

/** OP.GG chỉ có 15 cấp; 16–18 suy ra được vì điểm còn lại là cố định. */
export function fullSkillOrder(order, priority) {
  const out = [...order];
  const left = (k) => (k === 'R' ? 3 : 5) - out.filter((x) => x === k).length;
  if (out.length !== 15 || left('R') !== 1 || priority.reduce((n, k) => n + left(k), 0) !== 2) return out;
  out.push('R');
  for (const k of priority) while (left(k) > 0) out.push(k);
  return out;
}

/**
 * Lõi theo phong cách đang chọn: bậc của lõi được nâng/hạ theo mức hợp phong cách (tier mới, baseTier là bậc gốc),
 * rồi xếp theo bậc mới. Không chọn phong cách thì giữ nguyên.
 */
export function rankAugments(list, augmentById, style) {
  if (!style) return list;
  const fit = (a) => {
    const x = augmentById.get(a.id);
    if (x?.focus?.[0] === style) return x.focus.length === 1 ? 4 : 3;
    if (x?.focus?.includes(style)) return 2.5;
    if (x?.styles?.includes(style)) return 2;
    return x?.focus?.length ? 0 : 1;
  };
  // Bậc theo phong cách: tăng theo chính chỉ số đó +1 bậc, có liên quan giữ nguyên, lõi tiện ích -1, lõi tăng theo chỉ số khác -2.
  const shift = (n) => (n >= 3 ? -1 : n >= 2 ? 0 : n >= 1 ? 1 : 2);
  return list.map((a) => {
    const n = fit(a);
    return { ...a, baseTier: a.tier, tier: Math.max(0, Math.min(5, a.tier + shift(n))), fit: n };
  }).sort((a, b) => a.tier - b.tier || b.fit - a.fit || b.perf - a.perf);
}
