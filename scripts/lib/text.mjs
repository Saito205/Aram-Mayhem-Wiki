// Chuyển mô tả có thẻ của Riot thành danh sách đoạn [chữ, loại màu] để giao diện
// hiển thị an toàn mà không phải chèn HTML thô.

const COLORS = {
  scalead: 'ad', physicaldamage: 'ad', attack: 'ad',
  scaleap: 'ap', magicdamage: 'ap',
  attackspeed: 'as', crit: 'crit', scalecrit: 'crit',
  scalehealth: 'hp', healing: 'hp', lifesteal: 'ls', health: 'hp',
  scalearmor: 'ar', scalemr: 'mr', shield: 'shield', scalemana: 'mana',
  truedamage: 'true', gold: 'gold', speed: 'ms', status: 'key', keyword: 'key',
  keywordmajor: 'key', attention: 'num', passive: 'title', active: 'title',
  scaleabilityhaste: 'num', scalelethality: 'ad', armorpen: 'ad', magicpen: 'ap', omnivamp: 'ls', onhit: 'key',
  charge: 'title', release: 'title', recast: 'title', stealth: 'key', prismatic: 'key',
  spellname: 'key', evolve: 'gold', lol: 'key', rules: 'dim', flavortext: 'dim',
};

const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

// Hút máu luôn màu đỏ, hồi máu luôn màu xanh, kể cả khi Riot không gắn thẻ hoặc gắn chung một thẻ.
const LIFESTEAL = /((?:\d[\d.,–]*% )?hút máu(?: toàn phần| thường| vật lý)?)/i;
const HEAL = /(sức mạnh lá chắn (?:và|&) hồi máu|sức mạnh hồi máu (?:và|&) (?:tạo )?lá chắn|hồi máu(?: cơ bản)?|hồi phục)/i;

function retag(src) {
  return src
    .replace(/<(healing|lifesteal|omnivamp|scalehealth)>((?:(?!<\/\1>)[^])*)<\/\1>/gi, (all, tag, body) => {
      if (/hút máu/i.test(body) && !/hồi/i.test(body)) return `<lifesteal>${body}</lifesteal>`;
      return /hồi/i.test(body) ? `<healing>${body}</healing>` : all;
    })
    .replace(/<attention>([^<]*)<\/attention>(\s*)(?=hút máu)/gi, '<lifesteal>$1$2</lifesteal>')
    // "hồi lại <healing>120 Máu</healing>": tô luôn chữ "hồi lại".
    .replace(/(hồi(?: lại| máu| phục| cho \p{L}+)?)(\s*)(?=<(?:healing|health|scalehealth)>)/giu, '<healing>$1$2</healing>');
}

export function richText(raw) {
  if (!raw) return [];
  const src = retag(raw)
    .replace(/%i:\w+%/g, '')
    .replace(/@[^@<>]*@/g, '?')
    .replace(/\{\{[^}]*\}\}/g, '?');
  const out = [];
  const stack = [];
  const add = (text, cls) => {
    if (!text) return;
    const last = out.at(-1);
    if (last && last[1] === cls) last[0] += text;
    else out.push([text, cls]);
  };
  const push = (text) => {
    // Biểu tượng bị bỏ đi có thể để lại hai khoảng trắng liền nhau.
    if (/\s$/.test(out.at(-1)?.[0] ?? '')) text = text.replace(/^ +/, '');
    if (!text) return;
    const color = stack.findLast((t) => COLORS[t]);
    const cls = color ? COLORS[color] : '';
    const plainText = cls === '' || cls === 'dim';
    for (const part of plainText || cls === 'hp' ? text.split(LIFESTEAL) : [text]) {
      if (LIFESTEAL.test(part)) add(part, 'ls');
      else for (const p of plainText ? part.split(HEAL) : [part]) add(p, plainText && HEAL.test(p) ? 'hp' : cls);
    }
  };
  for (const part of src.split(/(<[^>]*>)/)) {
    const tag = part.match(/^<(\/?)\s*([a-zA-Z]+)[^>]*>$/);
    if (!tag) {
      push(part.replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]).replace(/\s+/g, ' '));
      continue;
    }
    const name = tag[2].toLowerCase();
    if (name === 'br' || name === 'p' || name === 'li') push('\n');
    else if (tag[1]) {
      const at = stack.lastIndexOf(name);
      if (at !== -1) stack.splice(at, 1);
    } else stack.push(name);
  }
  // Gọn khoảng trắng và dòng trống thừa.
  let breaks = 0; // đếm xuống dòng liên tiếp, kể cả khi nằm ở hai đoạn khác màu
  const cleaned = out.map(([t, c]) => [t.replace(/ *\n */g, '\n').replace(/[^]/g, (ch) => {
    if (ch === '\n') return ++breaks > 2 ? '' : ch;
    if (ch === ' ' && breaks) return '';
    breaks = 0;
    return ch;
  }), c]).filter(([t]) => t);
  while (cleaned.length && !cleaned[0][0].trim()) cleaned.shift();
  while (cleaned.length && !cleaned.at(-1)[0].trim()) cleaned.pop();
  if (cleaned.length) {
    cleaned[0][0] = cleaned[0][0].trimStart();
    cleaned.at(-1)[0] = cleaned.at(-1)[0].trimEnd();
  }
  return cleaned;
}

export const plain = (segments) => segments.map((s) => s[0]).join('');
