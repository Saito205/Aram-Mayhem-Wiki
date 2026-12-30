import { use, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AugmentPicker from '../components/AugmentPicker.jsx';
import AugmentTable from '../components/AugmentTable.jsx';
import { Picker } from '../components/Controls.jsx';
import { AugmentIcon, AugmentTip, Gold, ItemIcon, Rich, SpellIcon, Tier } from '../components/Game.jsx';
import { Icon } from '../components/Icons.jsx';
import Tooltip from '../components/Tooltip.jsx';
import { STYLES, availableStyles, buildPath, fullSkillOrder, rankAugments, suggestBuild } from '../lib/build.js';
import { RARITIES, ROLES, championDetail, img, num, pct, rarityLabel, useTitle, useWiki } from '../lib/data.js';

export default function Champion() {
  const { key } = useParams();
  const { champions } = useWiki();
  const champ = champions.find((c) => c.key === key);
  if (!champ) {
    return (
      <section className="panel page-head">
        <h1>Không có tướng này</h1>
        <p><Link to="/">Về bảng xếp hạng tướng</Link></p>
      </section>
    );
  }
  return <ChampionPage key={key} champ={champ} />;
}

const Panel = ({ title, className = '', children }) => <section className={`panel ${className}`}><h2>{title}</h2>{children}</section>;
const Empty = () => <p className="muted center">Nguồn chưa có đủ trận để thống kê.</p>;

/** Hàng trang bị kèm bậc; món đầu là món trong bộ đồ đứng đầu. */
function TierRow({ entries }) {
  if (!entries.length) return <Empty />;
  return (
    <div className="tier-items">
      {entries.map((e, i) => (
        <div key={e.id}>
          <span className={`group ${i === 0 ? 'on' : ''}`}><ItemIcon id={e.id} size={48} stat={e.games ? e : null} /></span>
          {e.tier !== undefined && <Tier tier={e.tier} />}
        </div>
      ))}
    </div>
  );
}

function SkillGrid({ skills, info, url }) {
  const main = skills[0];
  if (!main?.orders.length) return <Empty />;
  const order = fullSkillOrder(main.orders[0].order, main.ids);
  return (
    <>
      <div className="skill-wrap">
        <div className="skill-grid" role="img" aria-label={`Thứ tự cộng kỹ năng từ cấp 1: ${order.join(', ')}`}
          style={{ gridTemplateColumns: `30px repeat(${order.length}, minmax(22px, 1fr))` }}>
          {['Q', 'W', 'E', 'R'].flatMap((k, row) => [
            info ? <img key={k} src={url.spell(info.spells[row].image)} alt="" width="26" height="26" /> : <b key={k} className={`t-${k}`}>{k}</b>,
            ...order.map((o, i) => <span key={k + i} className={o === k ? `sk sk-${k}` : 'sk'}>{o === k ? i + 1 : ''}</span>),
          ])}
        </div>
      </div>
      <p className="priority">
        <span className="label">Ưu tiên</span>
        {main.ids.map((k, i) => <span key={k}>{i > 0 && <i aria-hidden="true">›</i>}<b className={`key t-${k}`}>{k}</b></span>)}
        <small className="muted">· chọn {pct(main.pick)}, {num(main.play)} trận</small>
      </p>
    </>
  );
}

/** Vết nứt băng trang trí trên ảnh tướng. */
const Cracks = () => (
  <svg className="cracks" viewBox="0 0 1440 600" preserveAspectRatio="none" aria-hidden="true">
    <path d="M700 0 L760 120 L730 190 L820 300 L800 360 L900 470 L880 600" />
    <path d="M760 120 L860 150 L940 110" /><path d="M820 300 L930 290 L1010 330 L1120 310" /><path d="M800 360 L700 420 L640 410" />
  </svg>
);

function Hero({ champ, info, url, children }) {
  const abilities = info ? [
    { ...info.passive, key: 'P', src: url.passive(info.passive.image) },
    ...info.spells.map((s) => ({ ...s, src: url.spell(s.image) })),
  ] : [];
  return (
    <section className="hero" style={{ '--splash': `url("${url.splash(champ.image)}")` }}>
      <div className="hero-bg" aria-hidden="true"><Cracks /></div>
      <span className="hero-cut" aria-hidden="true" />
      <div className="hero-body">
        <p className="eyebrow">{champ.title} · {champ.tags.map((t) => ROLES[t] ?? t).join(', ')}</p>
        <h1>{champ.name}<span className="sr-only"> ARAM: Hỗn Loạn</span></h1>
        <div className="hero-meta">
          <span className="stamp-lg"><Tier tier={champ.tier} /></span>
          <span className="rank"><small>Hạng</small><b>#{champ.rank}</b></span>
          {abilities.length > 0 && <span className="divider" aria-hidden="true" />}
          <span className="abilities">
            {abilities.map((s) => (
              <Tooltip key={s.key} content={<><strong>{s.name}</strong> <span className="muted">[{s.key === 'P' ? 'Nội tại' : s.key}]</span><p><Rich text={s.desc} /></p></>}>
                <span className={`ability ${s.key === 'R' ? 'ult' : ''}`} tabIndex={0} role="img" aria-label={s.name}>
                  <img src={s.src} alt="" width="40" height="40" /><small>{s.key}</small>
                </span>
              </Tooltip>
            ))}
          </span>
        </div>
        {children}
      </div>
    </section>
  );
}

/** Lá bài lõi: lá mạnh nhất của một độ hiếm. */
function AugmentCard({ entry }) {
  const a = useWiki().augmentById.get(entry.id);
  return (
    <AugmentTip id={a.id} className={`aug-card r-${a.rarity}`}>
      <Link to={`/loi/${a.id}`} className="aug-card-face">
        <span className="ring"><img src={a.icon} alt="" width="60" height="60" loading="lazy" /></span>
        <b>{a.name}</b>
        <small className={`r-${a.rarity}`}>{rarityLabel(a.rarity)}</small>
        <Tier tier={entry.tier} />
      </Link>
    </AugmentTip>
  );
}

/** Thứ tự lên đồ vẽ như cây cầu: mỗi món là một trụ, coreSize món đầu là cốt lõi. */
function Bridge({ order, coreSize, quests }) {
  const { itemById } = useWiki();
  return (
    <div className="bridge">
      <ol>
        {order.map((id, i) => (
          <li key={id} className={i < coreSize ? 'core' : undefined}>
            <small className="step">{String(i + 1).padStart(2, '0')}</small>
            <ItemIcon id={id} size={56} />
            <span className="name">{itemById.get(id).name}</span>
            {quests.some((q) => q.reward === id) ? <span className="prize">Phần thưởng</span> : <Gold value={itemById.get(id).price} />}
          </li>
        ))}
      </ol>
      <p className="bridge-legend" style={{ gridTemplateColumns: `${coreSize}fr ${Math.max(1, order.length - coreSize)}fr` }}><span className="core-label">Cốt lõi</span><span>Tiếp theo</span></p>
    </div>
  );
}

function BuildPanels({ champ, data, build, url, style }) {
  const { itemById, augmentById } = useWiki();
  const styleLabel = STYLES.find(([id]) => id === style)?.[1];
  const suggested = useMemo(() => rankAugments(data.augments, augmentById, style), [data, augmentById, style]);
  const byRarity = RARITIES.map(([r, label]) => [r, label, suggested.filter((a) => augmentById.get(a.id).rarity === r).slice(0, 3)]);
  const isPrize = (id) => build.quests.some((q) => q.reward === id);
  const note = build.derived
    ? 'Gợi ý tự suy ra từ chỉ số trang bị và lựa chọn của bạn, không phải thống kê.'
    : build.source
      ? build.coreSize === 4
        ? `Cốt lõi là bộ 3 món được lên nhiều nhất trên ${build.source.name} (${num(build.source.games)} trận), các món sau theo lựa chọn của chính những người đó.`
        : `Cốt lõi theo hai món lên đầu phổ biến nhất trên ${build.source.name} (${num(build.source.games)} trận), phần còn lại theo tỉ lệ chọn từng món.`
      : 'Ghép theo tỉ lệ chọn từng món, vì chưa có bộ đồ nào đủ 5 trận.';
  return (
    <>
      {styleLabel && <p className="note style-note">Bậc lõi đã chỉnh theo phong cách {styleLabel}: lõi tăng theo {styleLabel} được nâng bậc, lõi theo chỉ số khác bị hạ bậc.</p>}
      <div className="cols aug-cols">
        <Panel title="Ván bài lõi" className="hand-panel">
          <p className="muted">Lá mạnh nhất mỗi độ hiếm cho {champ.name}.</p>
          <div className="hand">
            {byRarity.filter(([, , list]) => list.length).map(([r, , list]) => <AugmentCard key={r} entry={list[0]} />)}
          </div>
        </Panel>
        <Panel title={`Lõi cho ${champ.name}`}>
          {byRarity.map(([r, label, list]) => (
            <div key={r} className="aug-group">
              <h3 className={`r-${r}`}>{label}</h3>
              {list.length ? list.map((a) => (
                <div key={a.id} className="aug-row">
                  <AugmentIcon id={a.id} size={36}>
                    <Link to={`/loi/${a.id}`}>{augmentById.get(a.id).name}</Link>
                  </AugmentIcon>
                  <Tier tier={a.tier} />
                </div>
              )) : <p className="muted">Chưa có thống kê.</p>}
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="Cây cầu lên đồ" className="bridge-panel">
        {build.order.length ? (
          <>
            <div className="bridge-head">
              <p className="muted">{note}</p>
              <span className="total"><small>Tổng</small><Gold value={build.order.reduce((n, id) => n + (isPrize(id) ? 0 : itemById.get(id).price), 0)} /></span>
            </div>
            {build.quests.map((q) => (
              <p key={q.reward} className="note">
                {q.needs.length
                  ? `Nhiệm vụ của lõi: có đủ ${q.needs.map((id) => itemById.get(id).name).join(', ')} thì nhận ${itemById.get(q.reward).name}, các món đó gộp lại còn một ô.`
                  : `${itemById.get(q.reward).name} là phần thưởng nhiệm vụ của lõi, không phải mua.`}
              </p>
            ))}
            <Bridge order={build.order} coreSize={build.coreSize} quests={build.quests} />
          </>
        ) : <Empty />}
      </Panel>
      <div className="cols three">
        <Panel title="Phép bổ trợ">
          {data.spells.length ? (
            <div className="pairs">
              {data.spells.map((p, i) => (
                <span key={p.join()} className={`group ${i === 0 ? 'on' : ''}`}>{p.map((s) => <SpellIcon key={s} id={s} />)}</span>
              ))}
            </div>
          ) : <Empty />}
        </Panel>
        <Panel title="Khởi đầu">
          {build.starters.length ? (
            <div className="pairs">
              {build.starters.slice(0, 3).map((s, i) => (
                <span key={i} className="with-caption">
                  <span className={`group ${i === 0 ? 'on' : ''}`}>
                    {[...new Set(s.ids)].map((id) => <ItemIcon key={id} id={id} count={s.ids.filter((x) => x === id).length} />)}
                  </span>
                  <small>{pct(s.pick)} · {num(s.play)} trận</small>
                </span>
              ))}
            </div>
          ) : <Empty />}
        </Panel>
        <Panel title="Thứ tự kỹ năng"><SkillGrid skills={data.skills} info={data.info} url={url} /></Panel>
      </div>
      <Panel title="Thứ tự xây dựng vật phẩm">
        {build.order.length ? (
          <ol className="path">
            {buildPath(build.order, itemById).map((s, i) => (
              <li key={i}><ItemIcon id={s.id} size={s.done ? 48 : 40} highlight={s.done} />{s.done && (isPrize(s.id) ? <span className="prize">Phần thưởng</span> : <Gold value={itemById.get(s.id).price} />)}</li>
            ))}
          </ol>
        ) : <Empty />}
      </Panel>
      {build.slots.length > 0 && (
        <div className="cols three">
          {build.slots.map((s) => <Panel key={s.slot} title={`Tùy chọn trang bị ô ${s.slot}`}><TierRow entries={s.options} /></Panel>)}
        </div>
      )}
      <div className="cols">
        <Panel title="Thuốc tiên">
          <TierRow entries={build.elixirs.map((id) => ({ id }))} />
          <p className="note">Xếp theo chỉ số của bộ đồ, vì chưa nguồn nào có thống kê về thuốc.</p>
        </Panel>
        <Panel title={`Giày ${champ.name}`}><TierRow entries={build.boots.slice(0, 5)} /></Panel>
      </div>
      <p className="note source">
        Bậc trang bị do wiki tính từ tỉ lệ chọn và tỉ lệ thắng; rê chuột vào từng món để xem số liệu.
        {data.path && <> Số liệu từng món từ OP.GG, bộ đồ cốt lõi từ <a href={data.path.url} target="_blank">MetaBot.GG</a>, {num(data.path.games)} trận trong 30 ngày.</>}
      </p>
      <Panel title={`Tất cả lõi của ${champ.name}`}>
        <p className="muted panel-sub">{suggested.length} lõi · lướt trong bảng để xem hết · bậc đổi theo phong cách đang chọn</p>
        <AugmentTable rows={suggested} />
      </Panel>
    </>
  );
}

function ChampionPage({ champ }) {
  const data = use(championDetail(champ.key));
  const { itemById, augmentById, augments, meta } = useWiki();
  const url = img(meta.version);
  const [tab, setTab] = useState('build');
  const [style, setStyle] = useState(null);
  const [augmentIds, setAugmentIds] = useState([]);
  useTitle(`${champ.name} — lõi và trang bị`);

  // Bậc lõi đã chỉnh theo phong cách đang chọn, giống bảng lõi bên dưới.
  const tierById = useMemo(() => new Map(rankAugments(data.augments, augmentById, style).map((a) => [a.id, a.tier])),
    [data, augmentById, style]);
  const chosen = useMemo(() => augmentIds.map((id) => augmentById.get(id)).filter(Boolean), [augmentIds, augmentById]);
  const build = useMemo(() => suggestBuild(data, itemById, { style, augments: chosen }), [data, itemById, style, chosen]);

  const styleOptions = useMemo(() => {
    const first = suggestBuild(data, itemById).core[0];
    return [
      { id: null, label: 'Đề xuất', icon: first && url.item(first) },
      ...availableStyles(data, itemById).map((s) => ({ ...s, icon: url.item(s.item) })),
    ];
  }, [data, itemById, meta.version]);
  const augmentOptions = useMemo(() => augments.filter((a) => tierById.has(a.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi')), [augments, tierById]);

  return (
    <>
      <Hero champ={champ} info={data.info} url={url}>
        <div className="hero-pickers">
          <div>
            <p className="field-label">Phong cách xây dựng</p>
            <Picker label="Phong cách xây dựng trang bị" value={style} onChange={setStyle} options={styleOptions}
              hint={`${styleOptions.length} phong cách`} />
          </div>
          <div>
            <p className="field-label">Lõi đang có</p>
            <AugmentPicker label="Lõi đang có" augments={augmentOptions} value={augmentIds} onChange={setAugmentIds} />
          </div>
        </div>
      </Hero>
      <div className="tabs" role="tablist" aria-label={champ.name}>
        {[['build', 'Build'], ['info', 'Thông tin']].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'info' ? <Info info={data.info} url={url} /> : (
        <>
          {chosen.map((augment) => (
            <section key={augment.id} className={`panel chosen r-${augment.rarity}`}>
              <AugmentIcon id={augment.id} size={56} />
              <div>
                <h3>{augment.name} <small className={`r-${augment.rarity}`}>{rarityLabel(augment.rarity)}</small></h3>
                <p><Rich text={augment.desc} /></p>
              </div>
              <p className="chosen-tier">Với {champ.name} <Tier tier={tierById.get(augment.id)} /></p>
              <button type="button" className="remove" aria-label={`Bỏ lõi ${augment.name}`} title="Bỏ lõi này"
                onClick={() => setAugmentIds((ids) => ids.filter((id) => id !== augment.id))}><Icon name="close" size={18} /></button>
            </section>
          ))}
          <BuildPanels champ={champ} data={data} build={build} url={url} style={style} />
        </>
      )}
    </>
  );
}

const STATS = [
  ['hp', 'hpperlevel', 'Máu'], ['mp', 'mpperlevel', 'Năng lượng'], ['attackdamage', 'attackdamageperlevel', 'Sức mạnh công kích'],
  ['attackspeed', null, 'Tốc độ đánh'], ['armor', 'armorperlevel', 'Giáp'], ['spellblock', 'spellblockperlevel', 'Kháng phép'],
  ['attackrange', null, 'Tầm đánh'], ['movespeed', null, 'Tốc độ di chuyển'],
];

function Info({ info, url }) {
  if (!info) return <Panel title="Thông tin"><Empty /></Panel>;
  const tips = [['Mẹo khi chơi', info.allytips], ['Mẹo khi đối đầu', info.enemytips]].filter(([, t]) => t.length);
  return (
    <>
      <Panel title="Kỹ năng">
        <ul className="spell-list">
          <li>
            <img src={url.passive(info.passive.image)} alt="" width="52" height="52" />
            <div><h3>{info.passive.name} <small className="muted">Nội tại</small></h3><p><Rich text={info.passive.desc} /></p></div>
          </li>
          {info.spells.map((s) => (
            <li key={s.key}>
              <img src={url.spell(s.image)} alt="" width="52" height="52" />
              <div>
                <h3>{s.name} <small className={`key t-${s.key}`}>{s.key}</small></h3>
                <p className="muted">Hồi chiêu {s.cooldown}s · Tiêu hao {s.cost}{Number(s.range) < 20000 && ` · Tầm ${s.range}`}</p>
                <p><Rich text={s.desc} /></p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <div className="cols">
        <Panel title="Chỉ số cơ bản">
          <dl className="stats">
            {STATS.filter(([k]) => info.stats[k]).map(([k, per, label]) => (
              <div key={k}>
                <dt>{k === 'mp' ? info.partype : label}</dt>
                <dd>{num(info.stats[k])}{info.stats[per] > 0 && <small className="muted"> +{num(info.stats[per])}/cấp</small>}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Tiểu sử"><p>{info.lore}</p></Panel>
        {tips.map(([title, list]) => (
          <Panel key={title} title={title}><ul className="tips">{list.map((t) => <li key={t}>{t}</li>)}</ul></Panel>
        ))}
      </div>
    </>
  );
}
