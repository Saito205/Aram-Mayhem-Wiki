import { useEffect, useId, useRef, useState } from 'react';
import { RARITIES, fold } from '../lib/data.js';
import { Segmented } from './Controls.jsx';
import { Icon } from './Icons.jsx';

/**
 * Ô chọn nhiều lõi, lọc theo độ hiếm và tên. Bấm một lõi để thêm hoặc bỏ, danh sách vẫn mở để chọn tiếp.
 * augments: [{ id, name, icon, rarity }], value: mảng id đã chọn.
 */
export default function AugmentPicker({ label, augments, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [rarity, setRarity] = useState('all');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const list = useRef(null);
  const button = useRef(null);
  const id = useId();

  const q = fold(query.trim());
  const shown = augments.filter((a) => (rarity === 'all' || a.rarity === rarity) && (!q || fold(a.name).includes(q)));
  const picked = value.map((v) => augments.find((a) => a.id === v)).filter(Boolean);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const toggle = (a) => onChange(value.includes(a.id) ? value.filter((v) => v !== a.id) : [...value, a.id]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') setActive((i) => Math.min(i + 1, shown.length - 1));
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(i - 1, 0));
    else if (e.key === 'Enter') {
      if (shown[active]) toggle(shown[active]);
    } else return;
    e.preventDefault();
  };

  const summary = picked.length === 0 ? 'Chọn lối chơi tăng cường'
    : picked.length === 1 ? picked[0].name : `${picked.length} lõi: ${picked.map((a) => a.name).join(', ')}`;

  return (
    <div className={`picker augment-picker ${open ? 'open' : ''}`} ref={root} onKeyDown={onKeyDown}>
      <button ref={button} type="button" className="picker-button" aria-haspopup="listbox" aria-expanded={open}
        aria-label={`${label}: ${summary}`} onClick={() => (open ? close() : (setQuery(''), setActive(0), setOpen(true)))}>
        {picked.slice(0, 4).map((a) => <img key={a.id} src={a.icon} alt="" width="28" height="28" />)}
        <span>{summary}</span>
        <Icon name="chevron" />
      </button>
      {open && (
        // Giữ con trỏ trong ô tìm khi bấm nút lọc hay danh sách, để phím mũi tên và Esc vẫn dùng được.
        <div className="picker-panel" onMouseDown={(e) => e.target.tagName !== 'INPUT' && e.preventDefault()}>
          <div className="picker-tools">
            <Segmented label="Độ hiếm" value={rarity} onChange={(r) => { setRarity(r); setActive(0); }}
              options={[['all', 'Tất cả'], ...RARITIES]} />
            {value.length > 0 && <button type="button" className="clear" onClick={() => onChange([])}>Bỏ chọn ({value.length})</button>}
          </div>
          <input autoFocus className="search" value={query} placeholder="Gõ để tìm…" aria-label={label}
            role="combobox" aria-expanded="true" aria-controls={id}
            aria-activedescendant={shown[active] ? `${id}-${active}` : undefined}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }} />
          <ul id={id} role="listbox" aria-label={label} aria-multiselectable="true" ref={list}>
            {shown.map((a, i) => (
              <li key={a.id} id={`${id}-${i}`} role="option" aria-selected={value.includes(a.id)}
                className={i === active ? 'active' : ''} onPointerMove={() => i !== active && setActive(i)} onClick={() => toggle(a)}>
                <span className="check" aria-hidden="true">{value.includes(a.id) ? '✓' : ''}</span>
                <img src={a.icon} alt="" width="28" height="28" loading="lazy" />
                <span>{a.name}</span>
              </li>
            ))}
            {!shown.length && <li className="muted">Không có kết quả</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
