import { createContext, use, useEffect } from 'react';

const getJson = async (path) => {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(`Không đọc được ${path}`);
  return res.json();
};

const byId = (list) => new Map(list.map((x) => [x.id, x]));

async function loadWiki() {
  const [meta, champions, augments, items] = await Promise.all(
    ['meta', 'champions', 'augments', 'items'].map((f) => getJson(`${f}.json`)),
  );
  return {
    meta, champions, augments, items,
    championById: byId(champions), augmentById: byId(augments), itemById: byId(items),
  };
}

export const wikiPromise = loadWiki();

const details = new Map();
export function championDetail(key) {
  if (!details.has(key)) details.set(key, getJson(`champion/${key}.json`));
  return details.get(key);
}

export const WikiContext = createContext(null);
export const useWiki = () => use(WikiContext);

export const TIERS = ['S+', 'S', 'A', 'B', 'C', 'D'];
export const RARITIES = [['silver', 'Bạc'], ['gold', 'Vàng'], ['prismatic', 'Lăng kính']];
export const rarityLabel = (r) => RARITIES.find(([id]) => id === r)[1];
export const ROLES = {
  Fighter: 'Đấu sĩ', Tank: 'Đỡ đòn', Mage: 'Pháp sư', Assassin: 'Sát thủ', Marksman: 'Xạ thủ', Support: 'Hỗ trợ',
};

const CDN = 'https://ddragon.leagueoflegends.com/cdn';
export const img = (version) => ({
  champion: (image) => `${CDN}/${version}/img/champion/${image}.png`,
  item: (id) => `${CDN}/${version}/img/item/${id}.png`,
  spell: (file) => `${CDN}/${version}/img/spell/${file}`,
  passive: (file) => `${CDN}/${version}/img/passive/${file}`,
  splash: (image) => `${CDN}/img/champion/splash/${image}_0.jpg`,
});

/** So khớp không phân biệt hoa thường và dấu tiếng Việt. */
export const fold = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** Mùa 2026 hiển thị là 26.x trong game, còn dữ liệu kỹ thuật ghi 16.x. */
export const patchLabel = (patch) => {
  const [major, minor] = patch.split('.');
  return `${Number(major) + 10}.${minor}`;
};

const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
export const num = (n) => nf.format(n);
export const pct = (n) => `${nf.format(n)}%`;

export const useTitle = (title) => useEffect(() => {
  document.title = `${title} | ARAM Hỗn Loạn Wiki`;
}, [title]);
