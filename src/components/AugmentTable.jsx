import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RARITIES, useWiki } from '../lib/data.js';
import AugmentFilter from './AugmentFilter.jsx';
import { Segmented } from './Controls.jsx';
import { AugmentIcon, Rich, Tier } from './Game.jsx';

const COLUMNS = [['name', 'Tên'], ['tier', 'Bậc']];
const FIT = [[4, 'Chỉ theo chỉ số này', 'Rất hợp'], [3, 'Tăng theo chính chỉ số này', 'Rất hợp'], [2, 'Có tăng theo hoặc cho chỉ số này', 'Hợp'], [1, 'Lõi tiện ích', '—'], [0, 'Tăng theo chỉ số khác', 'Không']];
const fitText = (n) => FIT.find(([min]) => n >= min);
const compare = {
  fit: (a, b) => b.order - a.order,
  name: (a, b) => a.name.localeCompare(b.name, 'vi'),
  tier: (a, b) => a.tier - b.tier,
};

/**
 * rows: [{ id, tier, perf, pop, fit? }], bậc tính theo một tướng hoặc toàn chế độ.
 * fitLabel: tên phong cách đang chọn; khi có, bảng mặc định xếp theo mức hợp phong cách (thứ tự của rows).
 */
export default function AugmentTable({ rows, tall = false, fitLabel = null }) {
  const { augmentById } = useWiki();
  const navigate = useNavigate();
  const [view, setView] = useState('table');
  const [rarity, setRarity] = useState('all');
  const [picked, setPicked] = useState([]);
  const [sort, setSort] = useState({ by: fitLabel ? 'fit' : 'tier', dir: 1 });
  const columns = fitLabel ? [...COLUMNS, ['fit', `Hợp ${fitLabel}`]] : COLUMNS;

  const all = useMemo(() => rows.map((r, i) => ({ ...augmentById.get(r.id), ...r, order: rows.length - i })), [rows, augmentById]);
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
            <article key={a.id}>
              <AugmentIcon id={a.id} size={48} />
              <div><h3>{a.name} <Tier tier={a.tier} /></h3><p><Rich text={a.desc} /></p></div>
            </article>
          ))}
        </div>
      )}
      {shown.length > 0 && view === 'table' && (
        <div className={`table-wrap ${tall ? '' : 'scroll'}`}>
          <table>
            <thead>
              <tr>
                {columns.map(([by, label]) => {
                  const on = sort.by === by;
                  return (
                    <th key={by} className={by !== 'name' ? 'tier-col' : undefined} aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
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
                  {fitLabel && <td className={`fit fit-${Math.floor(a.fit)}`} title={fitText(a.fit)[1]}>{fitText(a.fit)[2]}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
