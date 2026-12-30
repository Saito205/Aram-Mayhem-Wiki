import assert from 'node:assert/strict';
import test from 'node:test';
import { flightText, parseChampionList, parseItems, parseSkills, parseSpells } from '../scripts/lib/opgg.mjs';
import { activeAugmentIds, isCurrent } from '../scripts/lib/pool.mjs';
import { parseBuildPath } from '../scripts/lib/metabot.mjs';
import { plain, richText } from '../scripts/lib/text.mjs';
import { itemStyles } from '../scripts/lib/styles.mjs';

const wrap = (...parts) => parts.map((p) => `<script>self.__next_f.push([1,${JSON.stringify(p)}])</script>`).join('');

test('ghép dữ liệu bị chia giữa nhiều đoạn script', () => {
  const html = wrap('{"champions":[{"key":"jhin","id":202,"na', 'me":"Jhin ]\\" x","tier":3,"rank":9}]}');
  assert.deepEqual(parseChampionList(flightText(html)), [{ key: 'jhin', id: 202, name: 'Jhin ]" x', tier: 3, rank: 9 }]);
});

test('báo lỗi khi trang không có dữ liệu', () => {
  assert.throws(() => flightText('<html></html>'), /không chứa dữ liệu/);
});

test('phân biệt giày với trang bị thường', () => {
  const row = (id, meta) => JSON.stringify({ data: [{ ids: [id], pick_rate: 75, play: 18, win_rate: 38.888, [meta]: {} }] });
  const r = parseItems(row(3009, 'metaItem') + row(6676, 'metaItem') + row(1001, 'metaStarterItems'), (id) => id === 3009);
  assert.deepEqual(r.boots, [{ ids: [3009], play: 18, pick: 75, win: 38.89 }]);
  assert.equal(r.items[0].ids[0], 6676);
  assert.equal(r.starters[0].ids[0], 1001);
});

test('kỹ năng được đổi sang phần trăm, bỏ tham chiếu không đọc được', () => {
  const t = '"skill_masteries":[{"ids":["Q","W","E"],"play":3,"pick_rate":0.5,"win_rate":1,"builds":[{"order":["Q"],"play":2,"pick_rate":0.25,"win_rate":0},{"order":"$6f:x","play":1,"pick_rate":1,"win_rate":0}]}]';
  const [m] = parseSkills(t);
  assert.equal(m.pick, 50);
  assert.deepEqual(m.orders, [{ order: ['Q'], play: 2, pick: 25, win: 0 }]);
});

test('phép bổ trợ theo cặp, không lặp', () => {
  const s = (id) => `"metaId":${id},"metaType":"spell"`;
  assert.deepEqual(parseSpells([4, 6, 4, 21, 4, 6].map(s).join()), [[4, 6], [4, 21]]);
});

test('mô tả giữ màu, bỏ thẻ và biến chưa có giá trị', () => {
  const r = richText('Tăng <scaleAD>40 SMCK</scaleAD>.<br><br>Hồi @X*100@ máu<script>x</script>');
  assert.deepEqual(r[1], ['40 SMCK', 'ad']);
  assert.ok(!plain(r).includes('<') && !plain(r).includes('@'));
  assert.equal(plain(richText('a<br><br><b><br><rules> <br>b</rules></b> <gold>c</gold>')), 'a\n\nb c');
  assert.deepEqual(richText(undefined), []);
});

test('hút máu màu đỏ, hồi máu màu xanh dù thẻ của Riot không phân biệt', () => {
  assert.deepEqual(richText('Nhận <healing>10% <scaleAP>(+1% AP)</scaleAP> Hút Máu Toàn Phần</healing>.'),
    [['Nhận ', ''], ['10% ', 'ls'], ['(+1% AP)', 'ap'], [' Hút Máu Toàn Phần', 'ls'], ['.', '']]);
  assert.deepEqual(richText('<attention>12%</attention> Hút Máu<br>Hồi lại <healing>50 Máu</healing>, hồi máu đồng minh'),
    [['12% Hút Máu', 'ls'], ['\n', ''], ['Hồi lại 50 Máu', 'hp'], [', ', ''], ['hồi máu', 'hp'], [' đồng minh', '']]);
});

test('lối chơi từ chỉ số trang bị', () => {
  assert.deepEqual(itemStyles(['Damage', 'CriticalStrike'], '10 Sát Lực'), ['ad', 'crit', 'lethality']);
});

test('chỉ giữ lõi có trong bản hiện tại', () => {
  const data = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [`a${i}`, { __type: 'AugmentData', AugmentNameId: `A${i}`, AugmentPlatformId: i }]));
  data.a1.Enabled = false;
  data.a2.AugmentNameId = 'GoH_PentakillAug_Generic';
  const ids = activeAugmentIds(data);
  const keep = (id, popular = 1, key = 'x') => isCurrent({ id, popular, key }, ids);
  assert.deepEqual([keep(0), keep(1), keep(2), keep(999), keep(3, 0)], [true, false, false, false, true]);
  assert.equal(isCurrent({ id: 999, popular: 1, key: 'x' }, null), true);
  assert.equal(isCurrent({ id: 999, popular: 0, key: 'x' }, null), false);
  assert.throws(() => activeAugmentIds({}), /chỉ có 0 lõi/);
});

test('đọc phần trang bị của MetaBot', () => {
  const img = (id) => `<img src="/api/image?src=x%2Fimg%2Fitem%2F${id}.png&amp;w=96&amp;q=75"/>`;
  const step = (id, win, pick, min) => `<li>${img(id)}<a>Tên</a><small>${win}%<!-- --> · <!-- -->built in ${pick}%</small>${min ? `<small>Done by ${min} min</small>` : ''}</li>`;
  const html = `<p>winning 50.9% of 1,461 games</p><section id="mayhem-build"><ol>${step(1, '49.0', '45.8', 4)}${step(2, '50.2', '36.5', 8)}${step(3, '51.7', '62.8')}</ol>`
    + `<h3>Situational items</h3><ol>${step(5, '53.8', '54.2', 14)}</ol><h3>Other first items</h3><ol>${step(2, '56.2', '15.0')}</ol></section>`;
  assert.deepEqual(parseBuildPath(html, 'u'), {
    url: 'u', win: 50.9, games: 1461, core: [1, 2], boots: { id: 3, pick: 62.8, win: 51.7 },
    items: [{ id: 1, pick: 45.8, win: 49, minute: 4 }, { id: 2, pick: 36.5, win: 50.2, minute: 8 }, { id: 5, pick: 54.2, win: 53.8, minute: 14 }],
  });
  assert.equal(parseBuildPath('<html></html>', 'u'), null);
});

test('đọc phần trang bị kiểu mới của MetaBot', () => {
  const img = (id) => `<img src="/api/image?src=x%2Fimg%2Fitem%2F${id}.png&amp;w=96&amp;q=75"/>`;
  const step = (id, more = '') => `<li><span>x</span>${img(id)}<a>Tên</a>${more}</li>`;
  const next = (id, pick) => `<li>${img(id)}<a>Tên</a><small>${pick}<!-- -->% of players</small></li>`;
  const core = `<h2>x</h2><p>31.6<!-- -->% of three-item builds · <!-- -->1,107<!-- --> games</p><ol>${step(1)}${step(2)}${step(3, '<small>Done by 11 min</small>')}${step(4, '<small>built in 43.1%</small>')}</ol>`;
  const page = (body) => `<p>winning 49.3% of 4,434 games</p><section id="mayhem-build">${core}${body}</section>`;
  const base = { url: 'u', win: 49.3, games: 4434, core: [1, 2, 3], coreGames: 1107, boots: { id: 4, pick: 43.1 } };
  assert.deepEqual(parseBuildPath(page(`<h3>4th item</h3><ul>${next(5, 33)}${next(6, 25.8)}</ul><h3>5th and 6th item</h3><ul>${next(6, 42.6)}</ul><h3>Other X builds</h3><ol><li>${img(1)}${img(9)}38.1%</li></ol>`), 'u'),
    { ...base, fourth: [{ id: 5, pick: 33 }, { id: 6, pick: 25.8 }], late: [{ id: 6, pick: 42.6 }] });
  // Tướng ít trận chỉ có bộ cốt lõi.
  assert.deepEqual(parseBuildPath(page(''), 'u'), { ...base, fourth: [], late: [] });
});

test('lõi cần lên đồ gì', async () => {
  const { augmentFocus } = await import('../scripts/lib/styles.mjs');
  assert.deepEqual(augmentFocus([{ label: 'AP', coefficient: 0.75 }], 'Đòn Đánh gây thêm sát thương vật lý.').focus, ['ap']);
  // 150% AD cộng thêm nặng hơn 70% AP, nhưng cả hai vẫn đáng kể.
  assert.deepEqual(augmentFocus([{ label: 'AD cộng thêm', coefficient: 1.5 }, { label: 'AP', coefficient: 0.7 }], '').focus, ['ad', 'ap']);
  assert.deepEqual(augmentFocus([{ label: 'AP', coefficient: 0.08 }, { label: 'Máu tối đa', coefficient: 0.05 }], '').focus, ['hp']);
  const r = augmentFocus([], 'Nhận 20–80 Sức Mạnh Phép Thuật. Gây 3% Máu tối đa của mục tiêu.');
  assert.deepEqual(r, { focus: [], styles: ['ap'] });
});

test('luật chỉ mua 1 món trong nhóm lấy từ tệp game', async () => {
  const { assignGroups, exclusiveGroups } = await import('../scripts/lib/groups.mjs');
  const data = {
    'Items/ItemGroups/Sheen': { __type: 'ItemGroup', mMaxGroupOwnable: 1 }, '{lone}': { __type: 'ItemGroup', mMaxGroupOwnable: 1 },
    '{three}': { __type: 'ItemGroup', mMaxGroupOwnable: 3 }, '{free}': { __type: 'ItemGroup' },
    ...Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`Items/${i + 1}`, { itemID: i + 1, mItemGroups: ['Items/ItemGroups/Sheen', '{three}', '{free}', ...(i ? [] : ['{lone}'])] }])),
  };
  const items = [{ id: 1 }, { id: 2 }, { id: 99 }];
  assignGroups(items, exclusiveGroups(data));
  assert.deepEqual(items, [{ id: 1, groups: ['Sheen'] }, { id: 2, groups: ['Sheen'] }, { id: 99 }]);
  assert.throws(() => exclusiveGroups({}), /chỉ có 0 món/);
});

test('lõi chuyển đổi chỉ số bằng lời thì đồ cho cả hai chỉ số đều hợp', async () => {
  const { augmentFocus } = await import('../scripts/lib/styles.mjs');
  const focus = (text) => augmentFocus([], text).focus;
  assert.deepEqual(focus('chuyển đổi tất cả Tốc Độ Đánh của bạn thành Điểm Hồi Kỹ Năng.'), ['onhit', 'cdr']);
  assert.deepEqual(focus('Máu Cộng Thêm được chuyển đổi thành Sát Lực. (100 Máu thành 5 Sát Lực)'), ['hp', 'lethality']);
  assert.deepEqual(focus('Năng Lượng từ các trang bị của bạn được chuyển đổi thành Sức Mạnh Phép Thuật.'), ['mana', 'ap']);
  assert.deepEqual(focus('Chuyển hóa Sức Mạnh Công Kích Cộng Thêm thành Sức Mạnh Phép Thuật.'), ['ad', 'ap']);
  assert.deepEqual(focus('Sát thương của [Kỹ Năng] được tăng thêm 75% với mỗi 100 Điểm Hồi Kỹ Năng, nhưng không'), ['cdr']);
  assert.deepEqual(focus('Thiêu Đốt cộng dồn, tăng theo Máu Tối Đa của bạn.'), ['hp']);
  assert.deepEqual(focus('Nhận 60% Tốc Độ Đánh.'), []);
});
