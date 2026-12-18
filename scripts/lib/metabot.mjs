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

/** null khi trang không có phần trang bị (tướng quá ít trận). */
export function parseBuildPath(html, url) {
  const summary = html.replace(/<!--.*?-->/g, '').match(/winning ([\d.]+)% of ([\d,]+) games/);
  const section = between(html, 'id="mayhem-build"', '</section>');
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
    url, win: Number(summary[1]), games: Number(summary[2].replace(/,/g, '')),
    core: [first.id, second.id], boots, items: [...items.values()],
  };
}
