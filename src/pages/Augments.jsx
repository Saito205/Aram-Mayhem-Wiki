import { useNavigate, useParams } from 'react-router-dom';
import AugmentTable from '../components/AugmentTable.jsx';
import Drawer from '../components/Drawer.jsx';
import { ChampionIcon, Rich, Tier } from '../components/Game.jsx';
import { num, rarityLabel, useTitle, useWiki } from '../lib/data.js';

export default function Augments() {
  const { augments, augmentById } = useWiki();
  const { id } = useParams();
  const navigate = useNavigate();
  const a = augmentById.get(Number(id));
  useTitle(a ? `${a.name} — lõi` : 'Tất cả lõi');

  return (
    <>
      <section className="panel page-head">
        <h1>Lõi ARAM: Hỗn Loạn</h1>
        <p className="muted">{augments.length} lõi, xếp bậc chung cho toàn chế độ. Bấm vào một lõi để xem mô tả và tướng hợp nhất.</p>
      </section>
      <section className="panel"><AugmentTable rows={augments} tall /></section>
      {a && (
        <Drawer key={a.id} label={a.name} onClose={() => navigate('/loi')}>
          <header className="detail-head">
            <img className={`b-${a.rarity}`} src={a.icon} alt="" width="72" height="72" />
            <div>
              <h2>{a.name}</h2>
              <p><span className={`r-${a.rarity}`}>{rarityLabel(a.rarity)}</span> · Bậc <Tier tier={a.tier} /></p>
              <p className="muted">Điểm hiệu suất {num(a.perf)} · Phổ biến {num(a.pop)}</p>
            </div>
          </header>
          <p><Rich text={a.desc} /></p>
          {a.desc.some(([t]) => /(^|[\s(])\?/.test(t)) && <p className="note">Dấu “?” là con số mà nguồn dữ liệu không cung cấp.</p>}
          <h3>Tướng hợp nhất</h3>
          {a.champions.length ? (
            <div className="stat-row">
              {a.champions.map((c) => <div key={c.id}><ChampionIcon id={c.id} size={48} /><Tier tier={c.tier} /></div>)}
            </div>
          ) : <p className="muted">Chưa có tướng nào đạt bậc A trở lên với lõi này.</p>}
        </Drawer>
      )}
    </>
  );
}
