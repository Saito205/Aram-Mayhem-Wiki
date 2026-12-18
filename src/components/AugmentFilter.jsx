import { useEffect, useId, useRef, useState } from 'react';
import { fold } from '../lib/data.js';
import { AugmentTip } from './Game.jsx';
import { Icon } from './Icons.jsx';

/** Ô tìm lõi có danh sách gợi ý; lõi đã chọn thành thẻ lọc. augments: các lõi có thể chọn. */
export default function AugmentFilter({ augments, picked, onChange }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const list = useRef(null);
  const id = useId();

  const q = fold(query.trim());
  const found = q
    ? augments.filter((a) => !picked.includes(a.id) && fold(a.name).includes(q))
      .sort((a, b) => fold(b.name).startsWith(q) - fold(a.name).startsWith(q) || a.name.localeCompare(b.name, 'vi'))
    : [];
  const showing = open && q !== '';
  const chips = picked.map((p) => augments.find((a) => a.id === p)).filter(Boolean);

  useEffect(() => {
    if (showing) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [showing, active]);

  const add = (a) => {
    onChange([...picked, a.id]);
    setQuery('');
    setActive(0);
  };
  const remove = (ids) => {
    onChange(ids);
    input.current.focus();
  };
  const onKeyDown = (e) => {
    if (e.key === 'Backspace' && !query && picked.length) onChange(picked.slice(0, -1));
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'Enter' && showing && found[active]) add(found[active]);
    else if (showing && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(i + step, found.length - 1)));
    }
  };

  return (
    <div className="augment-filter">
      {chips.length > 0 && (
        <div className="filter-chips">
          {chips.map((a) => (
            <AugmentTip key={a.id} id={a.id}>
              <button type="button" aria-label={`Bỏ lọc ${a.name}`} onClick={() => remove(picked.filter((p) => p !== a.id))}>
                <img src={a.icon} alt="" width="24" height="24" />{a.name}
              </button>
            </AugmentTip>
          ))}
          <button type="button" aria-label="Bỏ tất cả lõi đang lọc" title="Bỏ tất cả" onClick={() => remove([])}><Icon name="close" size={16} /></button>
        </div>
      )}
      <div className="picker">
        <input ref={input} className="search" type="search" value={query} placeholder="Bộ lọc lõi…" aria-label="Bộ lọc lõi"
          role="combobox" aria-expanded={showing} aria-controls={id} autoComplete="off"
          aria-activedescendant={showing && found[active] ? `${id}-${active}` : undefined}
          onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
        {showing && (
          // Giữ con trỏ trong ô nhập khi bấm hoặc kéo danh sách.
          <div className="picker-panel" onMouseDown={(e) => e.preventDefault()}>
            <ul id={id} role="listbox" aria-label="Lõi tìm thấy" ref={list}>
              {found.map((a, i) => (
                <li key={a.id} id={`${id}-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : ''}
                  onPointerMove={() => i !== active && setActive(i)} onClick={() => add(a)}>
                  <img src={a.icon} alt="" width="28" height="28" /><span>{a.name}</span>
                </li>
              ))}
              {!found.length && <li className="muted">Không tìm thấy lõi nào</li>}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
