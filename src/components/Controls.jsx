import { useEffect, useId, useRef, useState } from 'react';
import { fold } from '../lib/data.js';
import { Icon } from './Icons.jsx';

/** options: [giá trị, nhãn, tên hình?] */
export function Segmented({ label, value, onChange, options }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([id, text, icon]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {icon && <Icon name={icon} size={18} />}{text}
        </button>
      ))}
    </div>
  );
}

export const SearchBox = ({ value, onChange, placeholder }) => (
  <input className="search" type="search" value={value} onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder} aria-label={placeholder} />
);

/** Ô chọn có hình, tìm kiếm và điều khiển được bằng bàn phím. options: [{ id, label, icon }] */
export function Picker({ label, value, onChange, options, searchable = false, hint = null }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const list = useRef(null);
  const button = useRef(null);
  const id = useId();

  const shown = query ? options.filter((o) => fold(o.label).includes(fold(query))) : options;
  const current = options.find((o) => o.id === value) ?? options[0];

  const show = () => {
    setQuery('');
    setActive(Math.max(0, options.indexOf(current)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const choose = (o) => {
    onChange(o.id);
    close();
  };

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
      if (shown[active]) choose(shown[active]);
    } else return;
    e.preventDefault();
  };

  return (
    <div className={`picker ${open ? 'open' : ''}`} ref={root} onKeyDown={onKeyDown}>
      <button ref={button} type="button" className="picker-button" aria-haspopup="listbox" aria-expanded={open}
        aria-label={`${label}: ${current.label}`} onClick={() => (open ? close() : show())}>
        {current.icon && <img src={current.icon} alt="" width="28" height="28" />}
        <span>{current.label}</span>
        {hint && <small className="hint">{hint}</small>}
        <Icon name="chevron" />
      </button>
      {open && (
        <div className="picker-panel">
          <input autoFocus className={searchable ? 'search' : 'sr-only'} value={query} readOnly={!searchable}
            placeholder="Gõ để tìm…" aria-label={label} role="combobox" aria-expanded="true" aria-controls={id}
            aria-activedescendant={shown[active] ? `${id}-${active}` : undefined}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }} />
          <ul id={id} role="listbox" aria-label={label} ref={list}>
            {shown.map((o, i) => (
              <li key={o.id ?? 'none'} id={`${id}-${i}`} role="option" aria-selected={o === current}
                className={i === active ? 'active' : ''} onPointerMove={() => i !== active && setActive(i)} onClick={() => choose(o)}>
                {o.icon && <img src={o.icon} alt="" width="28" height="28" loading="lazy" />}
                <span>{o.label}</span>
              </li>
            ))}
            {!shown.length && <li className="muted">Không có kết quả</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
