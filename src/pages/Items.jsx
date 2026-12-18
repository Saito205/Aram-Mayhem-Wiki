import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SearchBox, Segmented } from '../components/Controls.jsx';
import Drawer from '../components/Drawer.jsx';
import { ChampionIcon, Gold, ItemIcon, Rich } from '../components/Game.jsx';
import { STYLES, isFinished } from '../lib/build.js';
import { fold, img, num, pct, useTitle, useWiki } from '../lib/data.js';

const KINDS = [['finished', 'Hoàn chỉnh'], ['boots', 'Giày'], ['part', 'Mảnh ghép'], ['consumable', 'Tiêu hao'], ['all', 'Tất cả']];
const kindOf = (it) => {
  if (it.tags.includes('Boots')) return 'boots';
  if (it.tags.includes('Consumable')) return 'consumable';
  return isFinished(it) ? 'finished' : 'part';
};
const SORTS = {
  price: (a, b) => b.price - a.price,
  games: (a, b) => b.games - a.games,
  name: () => 0,
};

export default function Items() {
  const { items, itemById, meta } = useWiki();
  const { id } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('finished');
  const [style, setStyle] = useState('all');
  const [sort, setSort] = useState('price');
  const it = itemById.get(Number(id));
  useTitle(it ? `${it.name} — trang bị` : 'Tất cả trang bị');

  const shown = useMemo(() => {
    const q = fold(query.trim());
    return items
      .filter((i) => (kind === 'all' || kindOf(i) === kind) && (style === 'all' || i.styles.includes(style)) && fold(i.name).includes(q))
      .sort((a, b) => SORTS[sort](a, b) || a.name.localeCompare(b.name, 'vi'));
  }, [items, query, kind, style, sort]);

  return (
    <>
      <section className="panel page-head">
        <h1>Trang bị ARAM: Hỗn Loạn</h1>
        <p className="muted">{items.length} món. Bấm vào một món để xem công thức ghép và tướng hay dùng.</p>
        <div className="filters">
          <SearchBox value={query} onChange={setQuery} placeholder="Lọc theo tên trang bị…" />
          <Segmented label="Sắp xếp" value={sort} onChange={setSort} options={[['price', 'Theo giá'], ['games', 'Dùng nhiều'], ['name', 'Theo tên']]} />
          <Segmented label="Loại" value={kind} onChange={setKind} options={KINDS} />
          <Segmented label="Chỉ số" value={style} onChange={setStyle} options={[['all', 'Mọi chỉ số'], ...STYLES]} />
        </div>
      </section>
      <section className="panel">
        {!shown.length && <p className="muted center">Không có trang bị nào khớp bộ lọc.</p>}
        <div className="item-cards">
          {shown.map((i) => (
            <button key={i.id} type="button" onClick={() => navigate(`/trang-bi/${i.id}`)}>
              <img src={img(meta.version).item(i.id)} alt="" width="48" height="48" loading="lazy" />
              <span><b>{i.name}</b><Gold value={i.price} /></span>
            </button>
          ))}
        </div>
      </section>
      {it && (
        <Drawer key={it.id} label={it.name} onClose={() => navigate('/trang-bi')}>
          <header className="detail-head">
            <img src={img(meta.version).item(it.id)} alt="" width="72" height="72" />
            <div><h2>{it.name}</h2><p><Gold value={it.price} /> <span className="muted">· bán lại {num(it.sell)}</span></p></div>
          </header>
          <p><Rich text={it.desc} /></p>
          {it.from.length > 0 && <><h3>Ghép từ</h3><div className="pairs">{it.from.map((f, i) => <ItemIcon key={i} id={f} />)}</div></>}
          {it.into.length > 0 && <><h3>Ghép thành</h3><div className="pairs">{it.into.map((f) => <ItemIcon key={f} id={f} />)}</div></>}
          <h3>Tướng hay dùng</h3>
          {it.champions.length ? (
            <div className="stat-row">
              {it.champions.map((c) => (
                <div key={c.id}><ChampionIcon id={c.id} size={48} /><b>{pct(c.pick)}</b><small>{num(c.play)} trận</small></div>
              ))}
            </div>
          ) : <p className="muted">Nguồn chưa có đủ trận để thống kê.</p>}
        </Drawer>
      )}
    </>
  );
}
