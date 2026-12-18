// Danh sách lõi thật sự có trong bản hiện tại, đọc từ tệp game của Riot.
// OP.GG vẫn giữ các lõi đã bị gỡ ở bản cũ nên không thể dùng làm danh sách gốc.

// Mục giữ chỗ của bộ lõi Pentakill, trong game không có tên và không chọn được.
const PLACEHOLDERS = new Set(['GoH_PentakillAug_Generic']);

/** Tập id các lõi đang bật trong tệp dữ liệu chế độ Hỗn Loạn. */
export function activeAugmentIds(modeData) {
  const entries = Object.values(modeData).filter((e) => e?.__type === 'AugmentData');
  if (entries.length < 100) throw new Error(`tệp game chỉ có ${entries.length} lõi`);
  return new Set(entries
    .filter((e) => e.Enabled !== false && !PLACEHOLDERS.has(e.AugmentNameId))
    .map((e) => e.AugmentPlatformId));
}

/** Lõi có trong bản hiện tại và có người dùng. activeIds = null khi không đọc được tệp game. */
export const isCurrent = (augment, activeIds) =>
  augment.popular > 0 && !PLACEHOLDERS.has(augment.key) && (!activeIds || activeIds.has(augment.id));
