import assert from 'node:assert/strict';
import test from 'node:test';
import { augmentItems, availableStyles, bootsOptions, buildPath, fullSkillOrder, itemTier, suggestBuild, rankStarters, rankAugments } from '../src/lib/build.js';

const item = (id, name, styles, extra = {}) => [id, { id, name, styles, price: 3000, from: [], into: [], tags: [], ...extra }];
const items = new Map([
  item(1, 'Kiếm Một', ['crit'], { from: [10, 10] }), item(2, 'Kiếm Hai', ['crit']), item(3, 'Trượng Ba', ['ap']),
  item(4, 'Trượng Bốn', ['ap']), item(9, 'Giày', [], { tags: ['Boots'], price: 1000 }),
  item(10, 'Mảnh', [], { price: 400, into: [1] }), item(3036, 'Dominik', ['crit'], { groups: ['LastWhisper'] }),
  item(3033, 'Lời Nhắc', ['crit'], { groups: ['LastWhisper'] }),
]);
const one = (id, pick) => ({ ids: [id], pick, play: 5, win: 50 });
const champ = {
  builds: [{ ids: [10, 1, 2], pick: 20, play: 5, win: 50 }], boots: [one(9, 90)],
  items: [one(1, 70), one(2, 60), one(3036, 50), one(3033, 40), one(3, 30), one(4, 20), one(10, 15)],
};

test('mặc định dùng build thống kê, bỏ mảnh ghép, không trùng món cùng nhóm', () => {
  const b = suggestBuild(champ, items);
  assert.deepEqual(b.core, [1, 9, 2]);
  assert.deepEqual(b.rest, [3036, 3, 4]);
  assert.equal(b.derived, false);
});

test('chọn lối chơi thì ưu tiên món đúng chỉ số', () => {
  const b = suggestBuild(champ, items, { style: 'ap' });
  assert.deepEqual(b.core, [3, 9, 4]);
  assert.equal(b.derived, true);
});

test('lõi nhắc tên món nào thì món đó lên đầu', () => {
  const augment = { name: 'Nâng Cấp Trượng Bốn', desc: [], styles: [] };
  assert.equal(suggestBuild(champ, items, { augment }).core[0], 4);
});

test('chọn nhiều lõi thì món mỗi lõi nhắc tới đều có, và bộ đồ thành gợi ý', () => {
  const augments = [{ name: 'Nâng Cấp Trượng Bốn', desc: [], styles: [] }, { name: 'x', desc: [['kèm Trượng Ba', '']], styles: [] }];
  const b = suggestBuild(champ, items, { augments });
  assert.equal(b.derived, true);
  assert.deepEqual([b.order[0], b.order[2]], [4, 3]);
});

test('lõi tăng theo AP thì bộ đồ ưu tiên đồ AP, dù tướng thường lên đồ khác', () => {
  const augment = { name: 'x', desc: [], styles: [], focus: ['ap'] };
  const b = suggestBuild(champ, items, { augment });
  assert.deepEqual([b.order[0], b.order[2]], [3, 4]);
  assert.deepEqual(suggestBuild(champ, items, { augment: { ...augment, focus: [] } }).order[0], 1);
});

test('không vỡ khi tướng chưa có dữ liệu', () => {
  const b = suggestBuild({ builds: [], boots: [], items: [] }, items);
  assert.deepEqual([b.core, b.rest, b.order], [[], [], []]);
});

test('lối chơi chỉ hiện khi đủ món', () => {
  assert.deepEqual(availableStyles(champ, items).map((s) => s.id), ['crit', 'ap']);
});

test('lối chơi không tính món cùng nhóm hoặc chỉ có 1 trận', () => {
  // Dominik và Lời Nhắc cùng nhóm Cung Xanh: chỉ mua được một món.
  const lone = { ...champ, items: [one(3036, 50), one(3033, 40), one(3, 30), { ...one(4, 20), play: 1 }] };
  assert.deepEqual(availableStyles(lone, items).map((s) => s.id), []);
});

test('tướng không dùng năng lượng không có lối chơi Năng lượng', () => {
  const manaItems = new Map([...items, item(5, 'Mana Một', ['mana']), item(6, 'Mana Hai', ['mana'])]);
  const c = { ...champ, items: [one(5, 50), one(6, 40)] };
  assert.deepEqual(availableStyles({ ...c, info: { partype: 'Năng Lượng' } }, manaItems).map((s) => s.id), ['mana']);
  assert.deepEqual(availableStyles({ ...c, info: { partype: 'Nộ' } }, manaItems).map((s) => s.id), []);
});

test('thứ tự mua liệt kê mảnh trước món hoàn chỉnh', () => {
  assert.deepEqual(buildPath([1], items).map((s) => s.id), [10, 10, 1]);
});

test('nối thứ tự kỹ năng tới cấp 18', () => {
  const o = [...'QWEQQRQWQWRWWEE'];
  assert.equal(fullSkillOrder(o, ['Q', 'W', 'E']).join(''), 'QWEQQRQWQWRWWEEREE');
  assert.equal(fullSkillOrder(['Q'], ['Q', 'W', 'E']).length, 1);
});

test('bộ đồ dưới 5 trận không được dùng làm cốt lõi', () => {
  const few = { ...champ, builds: [{ ids: [3, 4], pick: 10, play: 2, win: 100 }] };
  const b = suggestBuild(few, items);
  assert.deepEqual(b.core, [1, 9, 2]);
  assert.equal(b.source, null);
});

const metabot = {
  ...champ,
  path: {
    url: 'x', win: 50, games: 1000, core: [4, 3], boots: { id: 9, pick: 60, win: 50 },
    items: [{ id: 4, pick: 50, win: 50, minute: 4 }, { id: 3, pick: 40, win: 50, minute: 8 },
      { id: 3036, pick: 45, win: 52, minute: 16 }, { id: 2, pick: 30, win: 50, minute: 12 }],
  },
};

test('có MetaBot thì theo cốt lõi của MetaBot, món sau xếp theo phút hoàn thành', () => {
  const b = suggestBuild(metabot, items);
  assert.deepEqual(b.order, [4, 9, 3, 2, 3036, 1]);
  assert.deepEqual(b.source, { name: 'MetaBot.GG', ids: [4, 3], games: 1000 });
});

test('ô 4–6 bắt đầu bằng món trong bộ đồ và không gợi ý món đã có', () => {
  const { slots } = suggestBuild(metabot, items);
  assert.deepEqual(slots.map((s) => [s.slot, s.options[0].id]), [[4, 2], [5, 3036], [6, 1]]);
  slots.forEach((s, i) => {
    const owned = [4, 3, 2, 3036].slice(0, i + 2);
    assert.ok(s.options.every((o) => !owned.includes(o.id)));
  });
  assert.ok(!slots[2].options.some((o) => o.id === 3033), 'không gợi ý Lời Nhắc khi đã có Dominik');
});

test('MetaBot kiểu mới: 3 món cốt lõi, rồi món thứ 4 và món 5–6 của những người đó', () => {
  const evolved = new Map([...items, item(7, 'Đã Tiến Hóa', ['ap'], { special: 4 })]);
  const c = {
    ...champ, items: [...champ.items.filter((e) => e.ids[0] !== 4), one(7, 80)],
    path: { url: 'x', win: 50, games: 900, core: [4, 3, 3036], coreGames: 100, boots: { id: 9, pick: 60 },
      fourth: [{ id: 3033, pick: 60 }, { id: 2, pick: 30 }], late: [{ id: 2, pick: 50 }, { id: 1, pick: 20 }] },
  };
  const b = suggestBuild(c, evolved);
  assert.deepEqual(b.order, [4, 9, 3, 3036, 2, 1]);
  assert.equal(b.coreSize, 4);
  assert.deepEqual(b.source, { name: 'MetaBot.GG', ids: [4, 3, 3036], games: 100 });
  // OP.GG ghi món đã tiến hóa: số liệu được gắn cho món mua ở cửa hàng, không gợi ý món tiến hóa.
  assert.ok(!suggestBuild(c, evolved, { style: 'ap' }).order.includes(7));
  assert.equal(suggestBuild(c, evolved, { style: 'ap' }).order[0], 4);
  assert.equal(suggestBuild(c, evolved, { style: 'ap' }).coreSize, 3);
});

test('bậc trang bị tăng theo tỉ lệ chọn, ít trận thì tỉ lệ thắng gần như không tính', () => {
  assert.equal(itemTier({ pick: 60, win: 50, games: 900 }, 50), 0);
  assert.equal(itemTier({ pick: 1, win: 50, games: 900 }, 50), 5);
  assert.equal(itemTier({ pick: 6, win: 100, games: 2 }, 50), itemTier({ pick: 6, win: 50, games: 2 }, 50));
});

test('giày bổ sung từ OP.GG không thể phổ biến hơn phần MetaBot còn lại', () => {
  const boots = bootsOptions({ ...metabot, boots: [{ ids: [8], pick: 90, play: 20, win: 50 }] });
  assert.deepEqual(boots.map((b) => [b.id, b.pick]), [[9, 60], [8, 40]]);
});

test('trang bị khởi đầu theo phong cách đang chọn', () => {
  const items = new Map([[1, { styles: ['ap'] }], [2, { styles: ['hp'] }], [3, { styles: ['hp'] }], [4, { styles: [] }]]);
  const starters = [{ ids: [4, 1], pick: 50 }, { ids: [2, 4], pick: 7 }, { ids: [2, 3], pick: 3 }];
  assert.deepEqual(rankStarters(starters, items, ['hp']).map((s) => s.pick), [3, 7, 50]);
  assert.equal(rankStarters(starters, items, []), starters);
});

test('bậc lõi đổi theo phong cách: lõi tăng theo chỉ số đó được nâng, lõi theo chỉ số khác bị hạ', () => {
  const byId = new Map([[1, { focus: ['ad'], styles: [] }], [2, { focus: [], styles: [] }], [3, { focus: ['ap'], styles: ['ap'] }], [4, { focus: ['ap'], styles: [] }]]);
  const list = [{ id: 1, tier: 0, perf: 9 }, { id: 2, tier: 0, perf: 8 }, { id: 3, tier: 2, perf: 5 }, { id: 4, tier: 5, perf: 1 }];
  const r = rankAugments(list, byId, 'ap');
  assert.deepEqual(r.map((a) => [a.id, a.tier]), [[3, 1], [2, 1], [1, 2], [4, 4]]);
  assert.equal(rankAugments(list, byId, null), list);
});

const hydra = (id, name, extra = {}) => item(id, name, ['ad'], { groups: ['Cleave'], ...extra });
const quest = {
  name: 'Siêu Mãng Xà', styles: [], focus: [],
  desc: [['Nhận 1 Rìu Tiamat.\nNHIỆM VỤ: Nhận Rìu Mãng Xà, Mãng Xà Kích và Rìu Đại Mãng Xà.\nPHẦN THƯỞNG: Nhận Siêu Mãng Xà.', '']],
};
const hydras = new Map([...items, hydra(20, 'Mãng Xà Kích'), hydra(21, 'Rìu Mãng Xà'), hydra(22, 'Rìu Đại Mãng Xà'),
  hydra(23, 'Siêu Mãng Xà', { reward: true })]);

test('lõi nhiệm vụ: đủ mọi món cần có rồi tới phần thưởng, bộ đồ cuối vẫn 5 món', () => {
  const b = suggestBuild(champ, hydras, { augment: quest });
  assert.deepEqual(new Set([b.order[0], b.order[2], b.order[3]]), new Set([20, 21, 22]));
  assert.equal(b.order[4], 23);
  assert.equal(b.coreSize, 5);
  // Ba món gộp thành một ô: phần thưởng + 4 món khác + giày.
  assert.deepEqual(b.order.slice(5), [1, 2, 3036, 3]);
  assert.ok(b.slots.every((s) => s.options.every((o) => ![20, 21, 22, 23].includes(o.id))));
});

test('phần thưởng nhiệm vụ không cần món nào thì không đứng đầu bộ đồ', () => {
  const spade = new Map([...items, item(30, 'Xẻng Vàng', ['ad'], { reward: true })]);
  const augment = { name: 'URF', styles: [], focus: [], desc: [['NHIỆM VỤ: Hạ gục 18 lần. PHẦN THƯỞNG: Xẻng Vàng', '']] };
  const b = suggestBuild(champ, spade, { augment });
  assert.deepEqual(b.order, [1, 9, 2, 3036, 30, 3]);
  assert.ok(!suggestBuild(champ, spade, { style: 'ad' }).order.includes(30));
});

test('lõi nâng cấp mảnh ghép thì gợi ý món ghép từ mảnh đó; hai món cùng nhóm thì chọn món hợp tướng hơn', () => {
  assert.deepEqual(augmentItems({ name: 'Nâng Cấp Mảnh', desc: [] }, items), { needs: [1] });
  const b = suggestBuild(champ, items, { augment: { name: 'x', styles: [], desc: [['Lời Nhắc và Dominik mạnh hơn', '']] } });
  assert.equal(b.order[0], 3036);
  assert.ok(!b.order.includes(3033));
});

test('tên món dài không bị nhận nhầm thành món tên ngắn', () => {
  const m = new Map([item(1, 'Băng Giáp', []), item(2, 'Băng Giáp Vĩnh Cửu', [])]);
  assert.deepEqual(augmentItems({ name: 'Nâng Cấp Băng Giáp Vĩnh Cửu', desc: [] }, m), { needs: [2] });
});

test('món thay thế không xung đột với món đứng sau trong bộ đồ', () => {
  const m = new Map([...items, item(5, 'Phép Một', ['ap'], { groups: ['Sheen'] }), item(6, 'Phép Hai', ['ap'], { groups: ['Sheen'] })]);
  const c = { ...champ, builds: [], items: [one(1, 70), one(2, 60), one(3, 50), one(5, 40), one(6, 35), one(4, 30)] };
  const b = suggestBuild(c, m);
  assert.deepEqual(b.order, [1, 9, 2, 3, 5, 4]);
  assert.ok(!b.slots[0].options.some((o) => o.id === 6));
  assert.ok(b.slots[1].options.some((o) => o.id === 6));
});

test('tướng chưa từng lên món nào của lõi thì chọn món giống đồ tướng hay lên', () => {
  const m = new Map([...items, item(40, 'Thủy Kiếm', [], { price: 900, into: [41, 42] }),
    item(41, 'Phép Đỡ Đòn', ['hp'], { from: [40] }), item(42, 'Phép Trượng', ['ap'], { from: [40] })]);
  const augment = { name: 'Nâng Cấp Thủy Kiếm', desc: [], styles: [] };
  assert.equal(suggestBuild({ ...champ, items: [one(3, 60), one(4, 50)] }, m, { augment }).order[0], 42);
});

test('món hợp lõi bị trùng nhóm thì lấy thêm món hợp lõi trong toàn chế độ', () => {
  const ap = (id, extra) => item(id, `AP ${id}`, ['ap'], extra);
  const m = new Map([...items, ap(51, { groups: ['Pen'] }), ap(52, { groups: ['Pen'] }), ap(53, { games: 9 }), ap(54, { games: 8 })]);
  const c = { ...champ, items: [one(3, 60), one(4, 50), one(51, 40), one(52, 30), one(1, 90)] };
  const b = suggestBuild(c, m, { augment: { name: 'x', desc: [], styles: ['ap'], focus: ['ap'] } });
  assert.deepEqual(b.order.filter((id) => m.get(id).styles.includes('ap')), [3, 4, 51, 53]);
});
