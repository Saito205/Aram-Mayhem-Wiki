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

const AUGMENT_RULES = {
  crit: /chí mạng/i,
  onhit: /tốc độ đánh|trên đòn đánh|đòn đánh/i,
  lethality: /sát lực|xuyên giáp/i,
  ad: /sức mạnh công kích|SMCK|sát thương vật lý/i,
  ap: /sức mạnh phép thuật|SMPT|sát thương phép/i,
  cdr: /điểm hồi|hồi chiêu|hồi kỹ năng/i,
  hp: /máu tối đa|máu cộng thêm|lượng máu/i,
  ar: /(?<!xuyên )giáp(?! ảo)/i,
  mr: /kháng phép/i,
  ls: /hút máu|hút hồn/i,
  ms: /tốc độ di chuyển/i,
  mana: /năng lượng/i,
};

export function augmentStyles(text) {
  return Object.keys(AUGMENT_RULES).filter((k) => AUGMENT_RULES[k].test(text));
}
