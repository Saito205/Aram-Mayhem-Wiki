// Đọc phần "build path" trên trang tướng của MetaBot.GG.
// Điều khoản của họ cho dùng lại số liệu khi có link ghi nguồn tới đúng trang, nên giữ lại `url`.

export const metabotUrl = (championImage) => `https://metabot.gg/en/league/champion/${championImage}/aram-mayhem`;

const between = (text, from, to) => {
  const start = text.indexOf(from);
  if (start === -1) return '';
  const end = text.indexOf(to, start + from.length);
  return text.slice(start, end === -1 ? undefined : end);
};

/** Mỗi hình trang bị mở đầu một mục: mã món, rồi tới các con số của món đó. */
function entries(html) {
  return html.split('<img ').slice(1).flatMap((part) => {
    const id = Number(part.match(/%2Fitem%2F(\d+)\.png/)?.[1]);
    const text = part.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '|');
    const [win, pick] = [...text.matchAll(/([\d.]+)%(?![\dA-F]{2})/g)].map((m) => Number(m[1]));
    if (!id || win === undefined || pick === undefined) return [];
    const minute = Number(text.match(/Done by (\d+) min/)?.[1]);
    return [{ id, pick, win, ...(minute ? { minute } : {}) }];
  });
}

const count = (text) => Number(text.replace(/,/g, ''));

/** Kiểu trang mới (12/2026): bộ 3 món hay lên nhất, rồi món thứ 4 và món 5–6 của những người đã lên bộ đó. */
function parseCore(section) {
  const steps = between(section, '<ol', '</ol>').split('<li').slice(1);
  const total = section.replace(/<[^>]+>/g, '|').match(/three-item builds · ([\d,]+) games/);
  if (steps.length !== 4 || !total) return null;
  const itemId = (li) => Number(li.match(/%2Fitem%2F(\d+)\.png/)?.[1]);
  const ids = steps.map(itemId);
  if (!ids.every(Boolean)) return null;
  // Tỉ lệ ở đây chỉ tính trong nhóm người đã lên đủ bộ cốt lõi.
  const after = (title) => between(section, `>${title}</h3>`, '<h3').split('<li').slice(1).flatMap((li) => {
    const pick = Number(li.match(/([\d.]+)% of players/)?.[1]);
    return itemId(li) && pick ? [{ id: itemId(li), pick }] : [];
  });
  return {
    core: ids.slice(0, 3), coreGames: count(total[1]),
    boots: { id: ids[3], pick: Number(steps[3].match(/built in ([\d.]+)%/)?.[1] ?? 0) },
    fourth: after('4th item'), late: after('5th and 6th item'),
  };
}

/**
 * null khi trang không có phần trang bị (tướng quá ít trận).
 * Kiểu mới trả về { core, coreGames, boots, fourth, late }; kiểu cũ (vài tướng ít trận còn dùng) có thêm `items` với tỉ lệ thắng từng món.
 */
export function parseBuildPath(page, url) {
  const html = page.replace(/<!--.*?-->/g, '');
  const summary = html.match(/winning ([\d.]+)% of ([\d,]+) games/);
  const section = between(html, 'id="mayhem-build"', '</section>');
  const latest = summary && parseCore(section);
  if (latest) return { url, win: Number(summary[1]), games: count(summary[2]), ...latest };
  const path = entries(between(section, '<ol', '</ol>'));
  if (!summary || path.length !== 3) return null;
  const [first, second, boots] = path;
  const after = section.slice(section.indexOf('</ol>'));
  const [situational, others] = after.split('Other first items');
  const items = new Map();
  for (const e of [first, second, ...entries(situational), ...entries(others ?? '')]) {
    const known = items.get(e.id);
    // Một món có thể xuất hiện ở nhiều mục: giữ số liệu của mục có nhiều trận hơn.
    if (!known || e.pick > known.pick) items.set(e.id, { ...known, ...e });
  }
  return {
    url, win: Number(summary[1]), games: count(summary[2]),
    core: [first.id, second.id], boots, items: [...items.values()],
  };
}
