import assert from 'node:assert/strict';
import test from 'node:test';
import { availableStyles, bootsOptions, buildPath, fullSkillOrder, itemTier, suggestBuild, rankStarters, rankAugments } from '../src/lib/build.js';

const item = (id, name, styles, extra = {}) => [id, { id, name, styles, price: 3000, from: [], into: [], tags: [], ...extra }];
const items = new Map([
  item(1, 'Kiếm Một', ['crit'], { from: [10, 10] }), item(2, 'Kiếm Hai', ['crit']), item(3, 'Trượng Ba', ['ap']),
  item(4, 'Trượng Bốn', ['ap']), item(9, 'Giày', [], { tags: ['Boots'], price: 1000 }),
  item(10, 'Mảnh', [], { price: 400, into: [1] }), item(3036, 'Dominik', ['crit']), item(3033, 'Lời Nhắc', ['crit']),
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
