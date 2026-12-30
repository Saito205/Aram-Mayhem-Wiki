// npm run update — tải dữ liệu ARAM: Hỗn Loạn mới nhất về public/data.
// Nguồn: OP.GG (thống kê), MetaBot.GG (trang bị), Riot Data Dragon và CommunityDragon (tên, mô tả, hình).
// Dữ liệu chỉ được ghi ra đĩa khi đã tải và kiểm tra xong.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flightText, parseAugments, parseChampionList, parseItems, parsePatch, parseSkills, parseSpells } from './lib/opgg.mjs';
import { metabotUrl, parseBuildPath } from './lib/metabot.mjs';
import { plain, richText } from './lib/text.mjs';
import { augmentDescriber } from './lib/values.mjs';
import { itemDescriber } from './lib/items.mjs';
import { activeAugmentIds, isCurrent } from './lib/pool.mjs';
import { assignGroups, exclusiveGroups } from './lib/groups.mjs';
import { augmentFocus, itemStyles } from './lib/styles.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const OPGG = 'https://op.gg/vi/lol/modes/aram-mayhem';
const DDRAGON = 'https://ddragon.leagueoflegends.com';
const CDRAGON = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global';
const MODE_DATA = 'https://raw.communitydragon.org/latest/game/maps/modespecificdata/kiwi.bin.json';
const GAME_ITEMS = 'https://raw.communitydragon.org/latest/game/items.cdtb.bin.json';
const GAME_TEXT = 'https://raw.communitydragon.org/latest/game/vi_vn/data/menu/en_us/lol.stringtable.json';
const CONCURRENCY = 3;
const DELAY_MS = 150;
const MAX_FAILED = 0.05;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { tries = 4, timeout = 45_000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      return await res.text();
    } catch (err) {
      // 403/404 là câu trả lời dứt khoát, không thử lại.
      if (attempt >= tries || err.status === 403 || err.status === 404) throw new Error(`${url}: ${err.message}`);
      await sleep(1500 * 2 ** (attempt - 1));
    }
  }
}
const getJson = async (url, options) => JSON.parse(await get(url, options));

async function pool(jobs, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < jobs.length) await worker(jobs[next++]);
  }));
}

async function loadChampion(key, image, isBoots) {
  const page = async (name) => {
    const text = flightText(await get(`${OPGG}/${key}/${name}`));
    await sleep(DELAY_MS);
    return text;
  };
  const spells = parseSpells(await page('build'));
  const augments = parseAugments(await page('augments'))
    .map((a) => ({ id: a.id, tier: a.tier, perf: a.performance, pop: a.popular }));
  const skills = parseSkills(await page('skills'));
  const items = parseItems(await page('items'), isBoots);
  if (!augments.length) throw new Error('không có dữ liệu lõi');
  // Thiếu MetaBot thì trang bị vẫn ghép được từ số liệu OP.GG.
  const url = image && metabotUrl(image);
  const path = url ? await get(url).then((html) => parseBuildPath(html, url)).catch(() => null) : null;
  return { spells, skills, ...items, path, augments };
}

const assetUrl = (p) => `${CDRAGON}/default${p.replace('/lol-game-data/assets', '').toLowerCase()}`;
const RARITY = { kSilver: 'silver', kGold: 'gold', kPrismatic: 'prismatic', 1: 'silver', 4: 'gold', 8: 'prismatic' };

async function main() {
  const started = Date.now();
  console.log('Đang tải dữ liệu chung...');
  const [versions, homeHtml] = await Promise.all([getJson(`${DDRAGON}/api/versions.json`), get(OPGG)]);
  const home = flightText(homeHtml);
  const patch = parsePatch(homeHtml);
  const version = versions.find((v) => patch && v.startsWith(`${patch}.`)) ?? versions[0];
  const dd = `${DDRAGON}/cdn/${version}/data/vi_VN`;
  const [itemData, champData, spellData, cherry] = await Promise.all([
    getJson(`${dd}/item.json`), getJson(`${dd}/championFull.json`), getJson(`${dd}/summoner.json`),
    getJson(`${CDRAGON}/vi_vn/v1/cherry-augments.json`),
  ]);

  const rawItems = itemData.data;
  const isBoots = (id) => rawItems[id]?.tags?.includes('Boots') ?? false;
  const official = new Map(Object.values(champData.data).map((c) => [Number(c.key), c]));
  const ranking = parseChampionList(home);
  let activeIds = null;
  let describe = Object.assign(() => null, { scaling: () => [] });
  // Tệp chữ của game khá lớn nên cho thêm thời gian; tệp trang bị cũng vậy.
  const strings = getJson(GAME_TEXT, { timeout: 180_000 }).then((t) => t.entries);
  const gameItems = getJson(GAME_ITEMS, { timeout: 180_000 });
  const describeItem = await Promise.all([gameItems, strings]).then(([data, text]) => itemDescriber(data, text)).catch((err) => {
    console.warn(`Không đọc được số liệu trang bị của game (${err.message}). Vài món sẽ hiện số 0.`);
    return (id, desc) => desc;
  });
  try {
    const modeData = await getJson(MODE_DATA);
    activeIds = activeAugmentIds(modeData);
    describe = await strings.then((text) => augmentDescriber(modeData, text)).catch((err) => {
      console.warn(`Không đọc được tệp chữ của game (${err.message}). Mô tả lõi lấy tạm từ OP.GG, sẽ thiếu vài con số.`);
      return Object.assign(() => null, { scaling: () => [] });
    });
  } catch (err) {
    console.warn(`Không đọc được dữ liệu lõi của Riot (${err.message}). Có thể còn sót lõi của bản cũ và thiếu vài con số.`);
  }
  // Không đọc được tệp trang bị thì dùng lại luật của lần cập nhật trước.
  const groups = await gameItems.then(exclusiveGroups).catch(async (err) => {
    console.warn(`Không đọc được luật mua trang bị của game (${err.message}). Dùng luật của lần cập nhật trước.`);
    const old = JSON.parse(await fs.readFile(path.join(OUT, 'items.json'), 'utf8').catch(() => '[]'));
    return new Map(old.filter((i) => i.groups).map((i) => [i.id, i.groups]));
  });
  const listed = parseAugments(home);
  const augmentList = listed.filter((a) => isCurrent(a, activeIds));
  console.log(`Giữ ${augmentList.length} lõi của bản hiện tại, bỏ ${listed.length - augmentList.length} lõi cũ hoặc đang tắt.`);
  if (ranking.length < 150) throw new Error(`Chỉ thấy ${ranking.length} tướng, dữ liệu nguồn có vẻ thiếu`);
  if (augmentList.length < 100) throw new Error(`Chỉ thấy ${augmentList.length} lõi, dữ liệu nguồn có vẻ thiếu`);

  // --- Từng tướng ---
  const details = new Map();
  const failed = [];
  let done = 0;
  await pool(ranking, async (c) => {
    try {
      details.set(c.id, await loadChampion(c.key, official.get(c.id)?.id, isBoots));
    } catch (err) {
      failed.push(`${c.name}: ${err.message}`);
    }
    done++;
    if (done % 10 === 0 || done === ranking.length) console.log(`  ${done}/${ranking.length} tướng`);
    if (failed.length > ranking.length * MAX_FAILED) throw new Error(`Quá nhiều tướng lỗi:\n${failed.join('\n')}`);
  });

  // --- Lõi ---
  const cherryById = new Map(cherry.map((a) => [a.id, a]));
  const augments = [];
  for (const a of augmentList) {
    const meta = cherryById.get(a.id);
    const name = a.name ?? meta?.nameTRA;
    const rarity = RARITY[meta?.rarity] ?? RARITY[a.rarity];
    if (!name || !rarity) continue;
    const desc = richText(describe(a.id) || a.desc || a.tooltip || '');
    const champions = [];
    for (const [id, d] of details) {
      const s = d.augments.find((x) => x.id === a.id);
      if (s && s.tier <= 2) champions.push({ id, tier: s.tier, perf: s.perf });
    }
    champions.sort((x, y) => x.tier - y.tier || y.perf - x.perf);
    augments.push({
      id: a.id, name, rarity, tier: a.tier, perf: a.performance, pop: a.popular, desc,
      icon: meta ? assetUrl(meta.augmentLargeIconPath) : a.largeIcon,
      ...augmentFocus(describe.scaling(a.id), `${name} ${plain(desc)}`),
      champions: champions.slice(0, 15),
    });
  }
  const knownAugments = new Set(augments.map((a) => a.id));
  for (const d of details.values()) d.augments = d.augments.filter((a) => knownAugments.has(a.id));

  // --- Trang bị: mọi món mua được ở Vực Gió Hú, cộng các món xuất hiện trong thống kê ---
  const used = new Map();
  for (const [id, d] of details) {
    for (const list of [d.builds, d.starters, d.boots, d.items]) {
      for (const e of list) for (const item of e.ids) if (!used.has(item)) used.set(item, []);
    }
    const guide = d.path ? [...(d.path.items ?? [...d.path.core.map((item) => ({ id: item })), ...d.path.fourth, ...d.path.late]), d.path.boots] : [];
    for (const e of guide) if (!used.has(e.id)) used.set(e.id, []);
    for (const e of [...d.items, ...d.boots]) used.get(e.ids[0]).push({ id, pick: e.pick, play: e.play, win: e.win });
  }
  // Món lớn không có công thức ghép (Siêu Mãng Xà, Xẻng Vàng...) chỉ nhận được từ phần thưởng của lõi.
  const isReward = (it) => it.gold.total >= 1600 && !it.from?.length && !it.specialRecipe && !it.tags?.includes('Boots');
  const isClassic = (id) => id >= 770000 && id < 780000; // trang bị của chế độ Cổ điển
  const items = new Map();
  const addItem = (id) => {
    const it = rawItems[id];
    if (!it || items.has(id)) return;
    const desc = richText(describeItem(id, it.description));
    const champions = (used.get(id) ?? []).filter((c) => c.play >= 2).sort((x, y) => y.pick - x.pick || y.play - x.play);
    items.set(id, {
      id, name: it.name, desc, price: it.gold.total, sell: it.gold.sell,
      from: (it.from ?? []).map(Number), into: (it.into ?? []).map(Number),
      ...(it.specialRecipe ? { special: it.specialRecipe } : {}),
      ...(isReward(it) ? { reward: true } : {}),
      tags: it.tags ?? [], styles: itemStyles(it.tags ?? [], plain(desc)),
      games: (used.get(id) ?? []).reduce((n, c) => n + c.play, 0),
      champions: champions.slice(0, 15),
    });
  };
  for (const id of used.keys()) addItem(id);
  const names = new Set([...items.values()].map((i) => i.name));
  for (const [key, it] of Object.entries(rawItems)) {
    const id = Number(key);
    if (!it.maps?.['12'] || !it.gold.purchasable || it.inStore === false || it.hideFromAll) continue;
    if (isClassic(id) || it.requiredChampion || names.has(it.name)) continue;
    names.add(it.name);
    addItem(id);
  }
  // Mảnh ghép phải luôn tra được, kể cả khi không bán lẻ.
  for (let grew = true; grew;) {
    const before = items.size;
    for (const it of [...items.values()]) for (const id of [...it.from, it.special ?? 0]) addItem(id);
    grew = items.size > before;
  }
  for (const it of items.values()) it.into = it.into.filter((id) => items.has(id));
  assignGroups([...items.values()], groups);

  // --- Danh sách tướng ---
  const champions = ranking.map((c) => {
    const o = official.get(c.id);
    const d = details.get(c.id);
    return {
      id: c.id, key: c.key, name: o?.name ?? c.name, title: o?.title ?? '', image: o?.id ?? c.name,
      tags: o?.tags ?? [], tier: c.tier, rank: c.rank,
      augments: d ? topAugments(d.augments, augments) : [],
    };
  }).sort((a, b) => a.rank - b.rank);

  // --- Ghi file ---
  await fs.mkdir(path.join(OUT, 'champion'), { recursive: true });
  for (const c of champions) {
    const d = details.get(c.id);
    if (!d) continue; // giữ file cũ nếu có
    const o = official.get(c.id);
    const info = o && {
      lore: o.lore, partype: o.partype, stats: o.stats, allytips: o.allytips, enemytips: o.enemytips,
      passive: { name: o.passive.name, image: o.passive.image.full, desc: richText(o.passive.description) },
      spells: o.spells.map((s, i) => ({
        key: 'QWER'[i], name: s.name, image: s.image.full, desc: richText(s.description),
        cooldown: s.cooldownBurn, cost: s.costBurn, range: s.rangeBurn,
      })),
    };
    await write(`champion/${c.key}.json`, { id: c.id, ...d, info });
  }
  const spells = Object.fromEntries(Object.values(spellData.data)
    .map((s) => [s.key, { name: s.name, image: s.image.full, desc: richText(s.description), cooldown: s.cooldownBurn }]));
  await write('champions.json', champions);
  await write('augments.json', augments);
  await write('items.json', [...items.values()]);
  await write('meta.json', { patch: patch ?? version.split('.').slice(0, 2).join('.'), version, updatedAt: new Date().toISOString(), spells });

  console.log(`\nXong sau ${Math.round((Date.now() - started) / 1000)} giây — bản vá ${patch}: ` +
    `${champions.length} tướng, ${augments.length} lõi, ${items.size} trang bị.`);
  const noPath = [...details.values()].filter((d) => !d.path).length;
  if (noPath) console.warn(`${noPath} tướng không có số liệu trang bị từ MetaBot, dùng tạm số liệu OP.GG.`);
  if (failed.length) console.warn(`Chưa cập nhật được ${failed.length} tướng (giữ dữ liệu cũ nếu có):\n  ${failed.join('\n  ')}`);
}

function topAugments(list, augments) {
  const known = new Map(augments.map((a) => [a.id, a]));
  return ['prismatic', 'gold', 'silver'].map((r) => list.find((a) => known.get(a.id)?.rarity === r)?.id).filter(Boolean);
}

async function write(name, data) {
  const file = path.join(OUT, name);
  await fs.writeFile(`${file}.tmp`, JSON.stringify(data));
  await fs.rename(`${file}.tmp`, file);
}

main().catch((err) => {
  console.error(`\nCập nhật thất bại, dữ liệu cũ được giữ nguyên.\n${err.message}`);
  process.exitCode = 1;
});
