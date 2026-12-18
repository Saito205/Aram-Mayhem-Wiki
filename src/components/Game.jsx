import { Link } from 'react-router-dom';
import { TIERS, img, num, pct, rarityLabel, useWiki } from '../lib/data.js';
import Tooltip from './Tooltip.jsx';

export const Tier = ({ tier }) => <b className={`tier tier-${tier}`}>{TIERS[tier] ?? '?'}</b>;

export const Rich = ({ text, empty = 'Nguồn dữ liệu chưa có mô tả.' }) =>
  text?.length
    ? <span className="rich">{text.map(([t, c], i) => <span key={i} className={c ? `c-${c}` : undefined}>{t}</span>)}</span>
    : <span className="muted">{empty}</span>;

export const Gold = ({ value }) => <span className="gold"><i aria-hidden="true" />{num(value)}</span>;

const TipHead = ({ src, name, children }) => (
  <div className="tip-head"><img src={src} alt="" width="56" height="56" /><div><strong>{name}</strong>{children}</div></div>
);

export function ChampionIcon({ id, size = 44, label = false }) {
  const { championById, meta } = useWiki();
  const c = championById.get(id);
  if (!c) return null;
  return (
    <Tooltip content={<><strong>{c.name}</strong><p className="muted">Hạng {c.rank} · Bậc <Tier tier={c.tier} /></p></>}>
      <Link to={`/tuong/${c.key}`} className={`champ-icon edge-${c.tier}`} aria-label={c.name}>
        <img src={img(meta.version).champion(c.image)} alt="" width={size} height={size} loading="lazy" />
        {label && <span>{c.name}</span>}
      </Link>
    </Tooltip>
  );
}

/** stat: thống kê của món với tướng đang xem, { pick, win, games }. */
export function ItemIcon({ id, size = 44, highlight = false, count = 1, stat = null }) {
  const { itemById, meta } = useWiki();
  const it = itemById.get(id);
  if (!it) return null;
  return (
    <Tooltip content={(
      <>
        <TipHead src={img(meta.version).item(id)} name={it.name}><Gold value={it.price} /></TipHead>
        <p><Rich text={it.desc} /></p>
        {stat && <p className="tip-stat">Chọn <b>{pct(stat.pick)}</b> · thắng <b>{pct(stat.win)}</b> · khoảng {num(stat.games)} trận</p>}
      </>
    )}>
      <Link to={`/trang-bi/${id}`} className={`item-icon ${highlight ? 'on' : ''}`} aria-label={it.name}>
        <img src={img(meta.version).item(id)} alt="" width={size} height={size} loading="lazy" />
        {count > 1 && <small>{count}</small>}
      </Link>
    </Tooltip>
  );
}

/** Rê chuột vào bất cứ gì bên trong (hình hoặc tên) đều hiện chi tiết lõi. */
export function AugmentTip({ id, className, children }) {
  const a = useWiki().augmentById.get(id);
  return (
    <Tooltip className={className} content={(
      <>
        <TipHead src={a.icon} name={a.name}><span className={`r-${a.rarity}`}>{rarityLabel(a.rarity)}</span></TipHead>
        <p><Rich text={a.desc} /></p>
      </>
    )}>
      {children}
    </Tooltip>
  );
}

/** children: tên lõi đặt cạnh hình, cũng hiện chi tiết khi rê chuột. */
export function AugmentIcon({ id, size = 44, children }) {
  const a = useWiki().augmentById.get(id);
  if (!a) return null;
  return (
    <AugmentTip id={id} className={children ? 'with-name' : ''}>
      <Link to={`/loi/${id}`} className={`augment-icon b-${a.rarity}`} aria-label={a.name}>
        <img src={a.icon} alt="" width={size} height={size} loading="lazy" />
      </Link>
      {children}
    </AugmentTip>
  );
}

export function SpellIcon({ id, size = 44 }) {
  const { meta } = useWiki();
  const s = meta.spells[id];
  if (!s) return null;
  return (
    <Tooltip content={<><strong>{s.name}</strong> <span className="muted">Hồi chiêu {s.cooldown}s</span><p><Rich text={s.desc} /></p></>}>
      <img tabIndex={0} src={img(meta.version).spell(s.image)} alt={s.name} width={size} height={size} />
    </Tooltip>
  );
}
