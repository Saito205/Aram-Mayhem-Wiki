import { useEffect, useRef } from 'react';
import { Icon } from './Icons.jsx';

/** Hộp chi tiết mở bên trên danh sách, đóng bằng Esc hoặc bấm ra ngoài. */
export default function Drawer({ label, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="drawer" aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}>
      <div>
        <button type="button" className="close" aria-label="Đóng" onClick={onClose}><Icon name="close" /></button>
        {children}
      </div>
    </dialog>
  );
}
