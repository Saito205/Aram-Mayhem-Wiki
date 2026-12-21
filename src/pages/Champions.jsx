import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SearchBox, Segmented } from '../components/Controls.jsx';
import { AugmentIcon, ChampionIcon, Tier } from '../components/Game.jsx';
import { ROLES, TIERS, fold, img, patchLabel, useTitle, useWiki } from '../lib/data.js';

export default function Champions() {
  const { champions, meta } = useWiki();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [tier, setTier] = useState('all');
  const [view, setView] = useState('table');
  useTitle('Bảng xếp hạng tướng');

  const q = fold(query.trim());
  const shown = champions.filter((c) =>
    (role === 'all' || c.tags.includes(role)) && (tier === 'all' || c.tier === tier) && fold(c.name).includes(q));
  const tiers = TIERS.map((t, i) => [i, t]).filter(([i]) => champions.some((c) => c.tier === i));

  const url = img(meta.version);
  const podium = [...champions].sort((a, b) => a.rank - b.rank).slice(0, 3);

  return (
    <>
      <section className="page-hero">
        <div className="page-title">
          <p className="eyebrow">ARAM: Hỗn Loạn · Bản vá {patchLabel(meta.patch)}</p>
          <h1>Ai đang cầm trịch cầu băng?<span className="sr-only"> Bảng xếp hạng tướng ARAM: Hỗn Loạn</span></h1>
          <p className="muted">{champions.length} tướng, xếp theo bậc OP.GG. Chọn một tướng để xem lõi, trang bị và thứ tự kỹ năng.</p>
        </div>
        <ol className="podium" aria-label="Ba tướng đứng đầu">
          {podium.map((c, i) => (
            <li key={c.id} className={`podium-${i + 1}`}>
              <Link to={`/tuong/${c.key}`} style={{ '--pic': `url("${i === 0 ? url.splash(c.image) : url.champion(c.image)}")` }}>
                <span className="place" aria-hidden="true">{String(c.rank).padStart(2, '0')}</span>
                <span className="who"><b>{c.name}</b><small>{c.tags.map((t) => ROLES[t] ?? t).join(', ')}</small></span>
                <Tier tier={c.tier} />
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel page-head">
        <div className="filters">
          <SearchBox value={query} onChange={setQuery} placeholder="Lọc theo tên tướng…" />
          <Segmented label="Cách xem" value={view} onChange={setView} options={[['table', 'Bảng', 'table'], ['grid', 'Lưới', 'grid']]} />
          <Segmented label="Vai trò" value={role} onChange={setRole} options={[['all', 'Tất cả'], ...Object.entries(ROLES)]} />
          <Segmented label="Bậc" value={tier} onChange={setTier} options={[['all', 'Mọi bậc'], ...tiers]} />
        </div>
      </section>
      <section className="panel">
        {!shown.length && <p className="muted center">Không có tướng nào khớp bộ lọc.</p>}
        {view === 'grid' && tiers.map(([i, t]) => {
          const group = shown.filter((c) => c.tier === i);
          return group.length > 0 && (
            <div className="tier-row" key={t}>
              <h2><Tier tier={i} /></h2>
              <div className="icon-grid">{group.map((c) => <ChampionIcon key={c.id} id={c.id} size={56} label />)}</div>
            </div>
          );
        })}
        {view === 'table' && shown.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th className="num">Hạng</th><th>Tướng</th><th className="wide-only">Vai trò</th><th>Bậc</th><th className="wide-only">Lõi hàng đầu</th></tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="clickable" onClick={(e) => !e.target.closest('a') && navigate(`/tuong/${c.key}`)}>
                    <td className="num">{c.rank}</td>
                    <td><span className="cell"><ChampionIcon id={c.id} size={40} /><b>{c.name}</b></span></td>
                    <td className="wide-only muted">{c.tags.map((t) => ROLES[t] ?? t).join(', ')}</td>
                    <td><Tier tier={c.tier} /></td>
                    <td className="wide-only"><span className="cell">{c.augments.map((a) => <AugmentIcon key={a} id={a} size={34} />)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
