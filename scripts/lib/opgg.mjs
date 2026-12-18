// Đọc dữ liệu nhúng sẵn trong HTML của OP.GG (Next.js flight data).

/** Ghép mọi đoạn self.__next_f.push([1,"..."]) thành một chuỗi. */
export function flightText(html) {
  let out = '';
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) out += JSON.parse(m[1]);
  if (!out) throw new Error('Trang OP.GG không chứa dữ liệu nhúng (cấu trúc có thể đã đổi)');
  return out;
}

/** Cắt và parse mảng JSON bắt đầu tại vị trí `start` (ký tự '['). */
export function readArray(text, start) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new Error('Mảng JSON bị cắt cụt');
}

/** Mọi mảng đứng sau `"key":` mà phần đầu khớp với `head`. */
function arraysAfter(text, key, head) {
  const marker = `"${key}":`;
  const found = [];
  for (let i = text.indexOf(marker + head); i !== -1; i = text.indexOf(marker + head, i + 1)) {
    found.push(readArray(text, i + marker.length));
  }
  return found;
}

const round = (n) => Math.round(n * 100) / 100;

export function parseChampionList(text) {
  const [list] = arraysAfter(text, 'champions', '[{"key":');
  if (!list) throw new Error('Không tìm thấy bảng xếp hạng tướng');
  return list.map(({ key, id, name, tier, rank }) => ({ key, id, name, tier, rank }));
}

export function parseAugments(text) {
  const [list] = arraysAfter(text, 'data', '[{"id":');
  return list ?? [];
}

export function parsePatch(html) {
  return html.match(/bản vá (\d+\.\d+)/i)?.[1] ?? null;
}

const stat = (e, scale = 1) => ({
  ids: e.ids,
  play: e.play,
  pick: round(e.pick_rate * scale),
  win: round(e.win_rate * scale),
});

export function parseItems(text, isBoots) {
  const out = { builds: [], starters: [], boots: [], items: [] };
  for (const raw of arraysAfter(text, 'data', '[{"ids":')) {
    const list = raw.filter((e) => Array.isArray(e.ids));
    if (!list.length) continue;
    if ('metaBuildItems' in raw[0]) out.builds = list.map((e) => stat(e));
    else if ('metaStarterItems' in raw[0]) out.starters = list.map((e) => stat(e));
    else if ('metaItem' in raw[0]) {
      const target = list.every((e) => isBoots(e.ids[0])) ? 'boots' : 'items';
      out[target] = list.map((e) => stat(e));
    }
  }
  return out;
}

export function parseSkills(text) {
  const [list] = arraysAfter(text, 'skill_masteries', '[{"ids":');
  return (list ?? []).filter((m) => Array.isArray(m.ids)).map((m) => ({
    ...stat(m, 100),
    orders: (m.builds ?? [])
      .filter((b) => Array.isArray(b.order))
      .map((b) => ({ order: b.order, play: b.play, pick: round(b.pick_rate * 100), win: round(b.win_rate * 100) })),
  }));
}

/** Các cặp phép bổ trợ, theo đúng thứ tự OP.GG hiển thị. */
export function parseSpells(text) {
  const ids = [...text.matchAll(/"metaId":(\d+),"metaType":"spell"/g)].map((m) => Number(m[1]));
  const pairs = [];
  for (let i = 0; i + 1 < ids.length; i += 2) {
    const pair = [ids[i], ids[i + 1]];
    if (!pairs.some((p) => p.join() === pair.join())) pairs.push(pair);
  }
  return pairs;
}
