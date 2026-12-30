// Data Dragon ghi "0" ở những con số tính theo chỉ số hoặc hồi chiêu của trang bị ("gây 0 sát thương", "(0 giây)").
// Ở đây tìm lại đúng câu đó trong tệp chữ của game rồi điền số thật.
import { resolve, viNumber } from './values.mjs';

const ZERO = /(?<![\d.,])0(?![\d.,]*\d)/;
const strip = (s) => s.replace(/<[^>]*>/g, '').replace(/%i:\w+%/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, '');

/**
 * Tạo hàm (id, mô tả của Data Dragon) → mô tả đã điền số thật.
 * itemData: tệp trang bị của game; strings: bảng chữ tiếng Việt của game.
 */
export function itemDescriber(itemData, strings) {
  const text = new Map(Object.entries(strings).map(([k, v]) => [k.toLowerCase(), v]));
  const byItem = new Map();
  for (const [k, v] of text) {
    const id = Number(k.match(/item_(\d+)_/)?.[1]);
    if (id && /@|\{\{/.test(v)) byItem.set(id, [...(byItem.get(id) ?? []), v]);
  }
  const expand = (s) => {
    for (let i = 0; i < 4 && s.includes('{{'); i++) s = s.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (all, k) => text.get(k.toLowerCase()) ?? '');
    return s;
  };
  const items = new Map(Object.values(itemData).filter((v) => v?.itemID).map((v) => [v.itemID, v]));

  return (id, description) => {
    const item = items.get(id);
    if (!item || !description || !ZERO.test(description)) return description;
    const spell = {
      DataValues: (item.mDataValues ?? []).map((d) => ({ name: d.mName, values: [d.mValue ?? 0] })),
      mSpellCalculations: item.mItemCalculations,
    };
    const templates = (byItem.get(id) ?? []).flatMap((s) => expand(s).split(/<br\s*\/?>/i)).filter((l) => l.includes('@'));
    const cooldown = resolve(spell, 'Cooldown');
    return description
      .replace(/<attention>0%?<\/attention>[^<]*(?:<br>)?/g, '') // chỉ số bằng 0 thì không cần ghi
      .replace(/\s*\((?:<[^>]*>)*0(?:<[^>]*>)*\)/g, '') // số đang có trong trận
      .split(/<br\s*\/?>/i)
      .map((line) => (ZERO.test(line.replace(/\(0 giây\)/g, '')) ? refill(line, templates, spell) : line))
      .join('<br>')
      .replace(/\s*\(0 giây\)/g, cooldown && cooldown !== '0' ? ` (${cooldown} giây)` : '');
  };
}

/** Câu trong tệp game khớp từng chữ với câu của Data Dragon thì dùng câu đó, điền số từ công thức. */
function refill(line, templates, spell) {
  const target = strip(line);
  for (const t of templates) {
    const pattern = strip(t).split(/@[^@]+@/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\d.,]+)');
    const found = target.match(new RegExp(`${pattern}(?:</mainText>)?$`));
    if (!found) continue;
    let i = 0;
    const filled = t.replace(/@([^@]+)@(%?)/g, (all, token, sign) => {
      const shown = found[++i];
      if (shown !== '0') return shown + sign;
      return split(spell, token, sign) ?? resolve(spell, token, Boolean(sign)) ?? shown + sign;
    });
    // Phần đứng trước câu khớp (ví dụ các dòng dính liền nhau) được giữ nguyên.
    if (found.index === 0) return filled;
  }
  return line;
}

/** Số khác nhau giữa tướng cận chiến và đánh xa, game chỉ ghi thành hai biến riêng. */
function split(spell, token, sign) {
  const base = token.replace(/MeleeRangedSplit$/, '');
  const first = (...names) => names.map((n) => spell.DataValues.find((d) => d.name === n)?.values[0]).find((v) => v !== undefined);
  const melee = first(`${base}Melee`, base, `${base}s`);
  const ranged = first(`${base}Ranged`, `${base}Range`, `${base}sRange`);
  return melee === undefined || ranged === undefined ? null
    : `${viNumber(melee)}${sign} (tướng đánh xa: ${viNumber(ranged)}${sign})`;
}
