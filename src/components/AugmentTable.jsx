import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RARITIES, useWiki } from '../lib/data.js';
import AugmentFilter from './AugmentFilter.jsx';
import { Segmented } from './Controls.jsx';
import { AugmentIcon, Rich, Tier } from './Game.jsx';

const COLUMNS = [['name', 'Tên'], ['tier', 'Bậc']];
const compare = {
  name: (a, b) => a.name.localeCompare(b.name, 'vi'),
  tier: (a, b) => a.tier - b.tier,
};

/** rows: [{ id, tier, perf, pop }], bậc tính theo một tướng hoặc toàn chế độ. */
export default function AugmentTable({ rows, tall = false, defaultView = 'table' }) {
  const { augmentById } = useWiki();
  const navigate = useNavigate();
  const [view, setView] = useState(defaultView);
  const [rarity, setRarity] = useState('all');
  const [picked, setPicked] = useState([]);
  const [sort, setSort] = useState({ by: 'tier', dir: 1 });

  const all = useMemo(() => rows.map((r) => ({ ...augmentById.get(r.id), ...r })), [rows, augmentById]);
  const shown = useMemo(() => all
    .filter((a) => (rarity === 'all' || a.rarity === rarity) && (!picked.length || picked.includes(a.id)))
    .sort((a, b) => compare[sort.by](a, b) * sort.dir || a.tier - b.tier || b.pop - a.pop), [all, rarity, picked, sort]);

  const sortBy = (by) => setSort((s) => ({ by, dir: s.by === by ? -s.dir : 1 }));
  // Đang chọn một độ hiếm thì ô tìm chỉ gợi ý lõi của độ hiếm đó.
  const inRarity = (r) => (a) => r === 'all' || a.rarity === r;
  const choosable = useMemo(() => all.filter(inRarity(rarity)), [all, rarity]);
  const changeRarity = (r) => {
    setRarity(r);
    setPicked((ids) => ids.filter((id) => all.some((a) => a.id === id && inRarity(r)(a))));
  };

  return (
    <>
      <div className="filters">
        <Segmented label="Cách xem" value={view} onChange={setView} options={[['table', 'Bảng xếp hạng', 'table'], ['grid', 'Lưới', 'grid']]} />
        <Segmented label="Độ hiếm" value={rarity} onChange={changeRarity} options={[['all', 'Tất cả'], ...RARITIES]} />
      </div>
      <AugmentFilter augments={choosable} picked={picked} onChange={setPicked} />
      {!shown.length && <p className="muted center">Không có lõi nào khớp bộ lọc.</p>}
      {shown.length > 0 && view === 'grid' && (
        <div className="augment-cards">
          {shown.map((a) => (
            <article key={a.id} className={`card-${a.rarity}`}>
              <AugmentIcon id={a.id} size={56} />
              <div><h3>{a.name}</h3><p><Rich text={a.desc} /></p></div>
              <Tier tier={a.tier} />
            </article>
          ))}
        </div>
      )}
      {shown.length > 0 && view === 'table' && (
        <div className={`table-wrap ${tall ? '' : 'scroll'}`}>
          <table>
            <thead>
              <tr>
                {COLUMNS.map(([by, label]) => {
                  const on = sort.by === by;
                  return (
                    <th key={by} className={by === 'tier' ? 'tier-col' : undefined} aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                      <button type="button" onClick={() => sortBy(by)}>
                        {label}<i aria-hidden="true">{on ? (sort.dir === 1 ? '▲' : '▼') : '↕'}</i>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id} className="clickable" onClick={(e) => !e.target.closest('a') && navigate(`/loi/${a.id}`)}>
                  <td><AugmentIcon id={a.id} size={42}><b>{a.name}</b></AugmentIcon></td>
                  <td><Tier tier={a.tier} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
