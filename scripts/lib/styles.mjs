// Phân loại lối chơi từ chỉ số trang bị và từ mô tả lõi.

const ITEM_RULES = {
  ad: (t) => t.has('Damage'),
  crit: (t) => t.has('CriticalStrike'),
  lethality: (_, d) => /Sát Lực/.test(d),
  onhit: (t, d) => t.has('OnHit') || (t.has('AttackSpeed') && /trên đòn đánh/i.test(d)),
  ap: (t) => t.has('SpellDamage'),
  mpen: (t) => t.has('MagicPenetration'),
  cdr: (t) => t.has('AbilityHaste') || t.has('CooldownReduction'),
  hp: (t) => t.has('Health'),
  ar: (t) => t.has('Armor'),
  mr: (t) => t.has('SpellBlock') || t.has('MagicResist'),
  ls: (t) => t.has('LifeSteal') || t.has('SpellVamp'),
  mana: (t) => t.has('Mana'),
  ms: (t) => t.has('NonbootsMovement'),
};

export function itemStyles(tags, description) {
  const set = new Set(tags);
  return Object.keys(ITEM_RULES).filter((k) => ITEM_RULES[k](set, description));
}


// Lõi cần lên đồ gì: ưu tiên chỉ số mà con số của lõi tăng theo (công thức trong tệp game),
// không có thì xem lõi cho chỉ số nào. Lõi tiện ích (không gắn chỉ số) không đổi bộ đồ.
const SCALING = [
  [/Xuyên Kháng Phép/, 'mpen'], [/Sát Lực/, 'lethality'], [/^AP/, 'ap'], [/^AD/, 'ad'],
  [/^Máu tối đa/, 'hp'], [/^Giáp/, 'ar'], [/^Kháng Phép/, 'mr'], [/^Năng Lượng/, 'mana'],
  [/Chí Mạng/, 'crit'], [/^Tốc Độ Di Chuyển/, 'ms'], [/^Điểm Hồi Kỹ Năng/, 'cdr'],
];
// Giá trị chỉ số thường gặp cuối trận, để so hệ số: 75% AP nặng hơn 4% Máu tối đa.
const TYPICAL = { ap: 300, ad: 200, hp: 1500, ar: 120, mr: 100, mana: 1200 };
const GAINS = {
  ap: /sức mạnh phép thuật|\bAP\b/i,
  ad: /sức mạnh công kích|\bAD\b/i,
  crit: /tỉ lệ chí mạng|sát thương chí mạng/i,
  onhit: /tốc độ đánh|trên đòn đánh|khi đánh trúng/i,
  lethality: /sát lực|xuyên giáp/i,
  mpen: /xuyên kháng phép/i,
  cdr: /điểm hồi kỹ năng/i,
  hp: /máu tối đa(?! của (?:mục tiêu|kẻ địch|tướng địch))|máu cộng thêm|\d+ máu\b/i,
  ar: /(?<!xuyên )giáp(?! ảo)/i,
  mr: /(?<!xuyên )kháng phép/i,
  ls: /hút máu/i,
  mana: /năng lượng tối đa|\d+ năng lượng/i,
};

/**
 * scaling: [{ label, coefficient }] từ công thức của lõi; text: mô tả đầy đủ.
 * focus: chỉ số lõi tăng theo (nên lên đồ đó); styles: chỉ số lõi nhắc tới (hợp nhẹ).
 */
export function augmentFocus(scaling, text) {
  const clean = text.replace(/dưới \d+% máu|(?:theo|lên tới \d+%|giảm) máu tối đa|máu tối đa của (?:mục tiêu|kẻ địch|tướng địch|họ)/gi, '');
  const gains = Object.keys(GAINS).filter((s) => GAINS[s].test(clean));
  const styles = gains.length <= 3 ? gains : []; // nhắc quá nhiều chỉ số thì là lõi chung chung
  const focus = scalingFocus(scaling);
  return { focus: focus.length ? focus : convertedFocus(text), styles };
}

const STATS = [
  ['ap', 'Sức Mạnh Phép Thuật'], ['ad', 'Sức Mạnh Công Kích'], ['onhit', 'Tốc Độ Đánh'], ['crit', '(?:Tỉ Lệ|Sát Thương) Chí Mạng'],
  ['cdr', 'Điểm Hồi Kỹ Năng'], ['lethality', 'Sát Lực'], ['mana', 'Năng Lượng'], ['hp', 'Máu (?:Cộng Thêm|Tối Đa)'],
];

/** Lõi đổi chỉ số này thành chỉ số kia, hoặc mạnh theo một chỉ số, mà chỉ nói bằng lời chứ không có công thức. */
function convertedFocus(text) {
  const has = (re) => STATS.filter(([, name]) => new RegExp(re.replace('X', name), 'i').test(text)).map(([s]) => s);
  // "X của bạn được chuyển đổi thành Y", "Chuyển hóa X Cộng Thêm thành Y": đồ cho X hay Y đều có ích.
  const from = [...has('X(?: từ các trang bị)?(?: của bạn)? được chuyển đổi thành'), ...has('chuyển (?:đổi|hóa)(?: tất cả)? X(?: cộng thêm)?(?: của bạn)? thành')];
  if (from.length) return [...new Set([...from, ...has('(?:chuyển đổi|chuyển hóa)[^.]*? thành X')])];
  return [...new Set([...has('được tăng thêm \\d+% với mỗi \\d+ X'), ...has('tăng theo X của bạn')])];
}

function scalingFocus(scaling) {
  const score = {};
  for (const { label, coefficient } of scaling) {
    const style = SCALING.find(([re]) => re.test(label))?.[1];
    if (style) score[style] = (score[style] ?? 0) + coefficient * (TYPICAL[style] ?? 1);
  }
  const main = Object.entries(score).filter(([s]) => TYPICAL[s]);
  if (main.length) {
    const top = Math.max(...main.map(([, v]) => v));
    return main.filter(([, v]) => v >= top * 0.4).sort((a, b) => b[1] - a[1]).map(([s]) => s);
  }
  return Object.keys(score);
}
