// Luật "chỉ được sở hữu 1 món trong nhóm" (Kiếm Phép, Cung Xanh, Mãng Xà...), đọc từ tệp trang bị của game.

/** Map id món → tên các nhóm giới hạn 1 món mà nó thuộc về. */
export function exclusiveGroups(itemData) {
  const entries = Object.entries(itemData);
  const single = new Set(entries.filter(([, v]) => v?.__type === 'ItemGroup' && v.mMaxGroupOwnable === 1).map(([k]) => k));
  const groups = new Map();
  for (const [, v] of entries) {
    const own = v?.itemID ? (v.mItemGroups ?? []).filter((g) => single.has(g)) : [];
    if (own.length) groups.set(v.itemID, own.map((g) => g.split('/').pop()));
  }
  if (groups.size < 50) throw new Error(`tệp trang bị chỉ có ${groups.size} món thuộc nhóm giới hạn`);
  return groups;
}

/** Chỉ giữ nhóm có từ 2 món của wiki trở lên; nhóm một món chỉ là "không mua trùng". */
export function assignGroups(items, groups) {
  const size = new Map();
  for (const it of items) for (const g of groups.get(it.id) ?? []) size.set(g, (size.get(g) ?? 0) + 1);
  for (const it of items) {
    const shared = (groups.get(it.id) ?? []).filter((g) => size.get(g) > 1);
    if (shared.length) it.groups = shared;
  }
}
