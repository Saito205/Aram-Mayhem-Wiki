import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GAP = 10;

/** Bọc một phần tử; hiện chú giải khi rê chuột hoặc focus bằng bàn phím. */
export default function Tooltip({ content, className = '', children }) {
  const [anchor, setAnchor] = useState(null);
  const tip = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!anchor || !tip.current) return;
    const box = anchor.getBoundingClientRect();
    const { width, height } = tip.current.getBoundingClientRect();
    const above = box.top - height - GAP;
    const below = Math.min(box.bottom + GAP, window.innerHeight - height - GAP);
    // Mô tả dài không vừa cả trên lẫn dưới thì đặt sang bên phải để khỏi che phần tử.
    const beside = above < GAP && below < box.bottom && box.right + width + 2 * GAP <= window.innerWidth;
    const left = beside ? box.right + GAP : Math.min(box.left + box.width / 2 - width / 2, window.innerWidth - width - GAP);
    // Vị trí đo được là pixel màn hình, còn style nằm trong trang đã thu nhỏ (zoom).
    const zoom = tip.current.currentCSSZoom ?? 1;
    tip.current.style.left = `${Math.max(GAP, left) / zoom}px`;
    tip.current.style.top = `${(above >= GAP ? above : Math.max(GAP, below)) / zoom}px`;
    // Mũi nhọn luôn chỉ vào giữa phần tử, kể cả khi khung bị đẩy vào trong mép màn hình.
    tip.current.style.setProperty('--arrow', `${(box.left + box.width / 2 - Math.max(GAP, left)) / zoom}px`);
    tip.current.dataset.side = above >= GAP ? 'top' : below < box.bottom ? 'none' : 'bottom';
  }, [anchor]);

  const show = (e) => setAnchor(e.currentTarget);
  const hide = () => setAnchor(null);
  // Chú giải trong <dialog> phải nằm trong chính dialog đó mới hiện lên trên.
  const host = anchor?.closest('dialog') ?? document.body;
  return (
    <span className={`tip-anchor ${className}`} aria-describedby={anchor ? id : undefined}
      onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={hide}>
      {children}
      {anchor && createPortal(<div ref={tip} id={id} role="tooltip" className="tooltip">{content}</div>, host)}
    </span>
  );
}
