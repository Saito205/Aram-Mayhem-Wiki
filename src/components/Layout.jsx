import { use, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { WikiContext, fold, img, patchLabel, wikiPromise } from '../lib/data.js';
import { Icon } from './Icons.jsx';

function GlobalSearch({ wiki }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const navigate = useNavigate();

  const index = useMemo(() => {
    const url = img(wiki.meta.version);
    return [
      ...wiki.champions.map((c) => ({ to: `/tuong/${c.key}`, name: c.name, kind: 'Tướng', icon: url.champion(c.image) })),
      ...wiki.augments.map((a) => ({ to: `/loi/${a.id}`, name: a.name, kind: 'Lõi', icon: a.icon })),
      ...wiki.items.map((i) => ({ to: `/trang-bi/${i.id}`, name: i.name, kind: 'Trang bị', icon: url.item(i.id) })),
    ].map((e) => ({ ...e, key: fold(e.name) }));
  }, [wiki]);

  const q = fold(query.trim());
  const results = q
    ? index.filter((e) => e.key.includes(q)).sort((a, b) => b.key.startsWith(q) - a.key.startsWith(q)).slice(0, 10)
    : [];

  useEffect(() => {
    const slash = (e) => {
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      input.current.focus();
    };
    document.addEventListener('keydown', slash);
    return () => document.removeEventListener('keydown', slash);
  }, []);

  const go = (r) => {
    navigate(r.to);
    setQuery('');
    input.current.blur();
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') input.current.blur();
    else if (e.key === 'Enter' && results[active]) go(results[active]);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(i + step, results.length - 1)));
    }
  };

  const showing = Boolean(open && q);
  return (
    <div className="global-search">
      <input ref={input} type="search" value={query} placeholder="Tìm tướng, lõi, trang bị… ( / )" aria-label="Tìm tướng, lõi, trang bị"
        role="combobox" aria-expanded={showing} aria-controls="global-results"
        aria-activedescendant={showing && results[active] ? `gs-${active}` : undefined}
        onChange={(e) => { setQuery(e.target.value); setActive(0); }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={onKeyDown} />
      {showing && (
        <ul id="global-results" role="listbox" aria-label="Kết quả">
          {results.map((r, i) => (
            <li key={r.to} id={`gs-${i}`} role="option" aria-selected={i === active} className={i === active ? 'active' : ''}
              onPointerMove={() => i !== active && setActive(i)} onMouseDown={(e) => { e.preventDefault(); go(r); }}>
              <img src={r.icon} alt="" width="30" height="30" /><span>{r.name}</span><small>{r.kind}</small>
            </li>
          ))}
          {!results.length && <li className="muted">Không tìm thấy “{query}”</li>}
        </ul>
      )}
    </div>
  );
}

const NAV = [['/', 'champions', 'Tướng'], ['/loi', 'augments', 'Lõi'], ['/trang-bi', 'items', 'Trang bị']];

export default function Layout({ children }) {
  const wiki = use(wikiPromise);
  const { pathname } = useLocation();
  const section = `/${pathname.split('/')[1]}`;

  // Đổi trang thì về đầu; mở hộp chi tiết trong cùng trang thì giữ nguyên vị trí cuộn.
  const scrollKey = section === '/tuong' ? pathname : section;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [scrollKey]);

  return (
    <WikiContext value={wiki}>
      <a className="skip" href="#main">Bỏ qua điều hướng</a>
      <header className="topbar">
        <Link to="/" className="logo" aria-label="ARAM Hỗn Loạn Wiki, về trang chủ">
          <span>ARAM</span><i aria-hidden="true">/</i><b>HỖN LOẠN</b>
        </Link>
        <nav className="nav" aria-label="Chính">
          {NAV.map(([to, icon, label]) => (
            <Link key={to} to={to} className={section === to || (to === '/' && section === '/tuong') ? 'active' : undefined}>
              <Icon name={icon} size={22} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <GlobalSearch wiki={wiki} />
        <p className="patch" title={`Cập nhật ${new Date(wiki.meta.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`}>
          <i aria-hidden="true" />Bản vá {patchLabel(wiki.meta.patch)}
        </p>
      </header>
      <main id="main">{children}</main>
      <footer>
        <p>Thống kê từ OP.GG, riêng trang bị từ <a href="https://metabot.gg/en/league/aram-mayhem">MetaBot.GG</a>; tên, mô tả và hình từ Riot Data Dragon và CommunityDragon.</p>
        <p>Dữ liệu cập nhật {new Date(wiki.meta.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}.</p>
        <p>Wiki cá nhân, không thuộc và không được Riot Games bảo trợ.</p>
      </footer>
    </WikiContext>
  );
}
