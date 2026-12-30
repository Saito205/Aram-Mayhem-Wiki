// Điền số liệu thật vào mô tả lõi.
// Mô tả trong game có biến dạng @Tên@; giá trị và công thức nằm ở kỹ năng của lõi trong tệp chế độ chơi.

// Mã chỉ số của Riot: [tên hiển thị, thẻ màu, có phải chỉ số tính bằng phần trăm].
const STATS = {
  0: ['AP', 'scaleap'], 1: ['Giáp', 'scalearmor'], 2: ['AD', 'scalead'], 4: ['Tốc Độ Đánh', 'attackspeed', true],
  6: ['Kháng Phép', 'scalemr'], 7: ['Tốc Độ Di Chuyển', 'speed'], 8: ['Tỉ Lệ Chí Mạng', 'crit', true],
  9: ['Sát Thương Chí Mạng', 'crit', true], 11: ['Điểm Hồi Kỹ Năng', 'attention'], 12: ['Máu tối đa', 'scalehealth'],
  15: ['Máu đã mất', 'scalehealth'], 22: ['Xuyên Kháng Phép', 'scaleap'], 29: ['Sát Lực', 'scalead'], 34: ['Sức Mạnh Hồi Máu và Lá Chắn', 'healing', true],
};

// Câu chữ của Riot cần sửa trước khi điền số, theo tên lõi trong tệp game.
const WORDING = {
  ARAM_Earthwake: [/sau 1 giây/, 'sau @ExplosionDelayTime@ giây'], // chữ ghi 1 giây, số liệu là 0,75
  BurstingTeeth: [/Bộ sưu tập .*?@f1@.*? của bạn hiện đang cho bạn/, 'Nhặt <keyword>Răng</keyword> sẽ cho bạn vĩnh viễn'],
};

/** Tên biến trong tệp có khi chỉ còn mã băm FNV-1a của tên viết thường. */
export function hashName(name) {
  let h = 0x811c9dc5;
  for (const c of name.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return `{${h.toString(16).padStart(8, '0')}}`;
}

/** Bỏ sai số dấu phẩy động (0,10000000149) và hệ số làm tròn của Riot (75 × 0,667 = 50,02). */
const trim = (n) => {
  const whole = Math.round(n);
  return whole && Math.abs(n - whole) / Math.abs(n) < 0.001 ? whole : Number(n.toPrecision(4));
};
export const viNumber = (n) => String(trim(n)).replace('.', ',');

/** Một kết quả gồm phần số (có thể là khoảng theo cấp) và các phần cộng theo chỉ số. */
class Formula {
  constructor(from = 0, to = from, extras = [], note = '') { Object.assign(this, { from, to, extras, note }); }
}
class Unknown extends Error {}

function evaluate(spell, name, depth = 0) {
  const calcs = spell.mSpellCalculations ?? {};
  const find = (n) => Object.entries(calcs).find(([k]) => [n.toLowerCase(), hashName(n)].includes(k.toLowerCase()))?.[1];
  const data = (n) => {
    const v = dataValue(spell, n);
    if (v === null) throw new Unknown(n);
    return v;
  };
  const calc = find(name);
  if (!calc || depth > 4) throw new Unknown(name);
  const percent = Boolean(calc.mDisplayAsPercent);

  const number = (p) => {
    if (p.__type === 'NumberCalculationPart') return p.mNumber ?? 0;
    if (p.__type === 'NamedDataValueCalculationPart') return data(p.mDataValue);
    if (p.mSpellCalculationKey) {
      const f = evaluate(spell, p.mSpellCalculationKey, depth + 1);
      if (f.from === f.to && !f.extras.length) return f.from;
    }
    throw new Unknown(p.__type);
  };
  const stat = (p, coefficient) => {
    const s = STATS[p.mStat ?? 0];
    if (!s) throw new Unknown(`mStat ${p.mStat}`);
    const kind = { 1: ' cơ bản', 2: ' cộng thêm' }[p.mStatFormula] ?? '';
    return { coefficient, label: s[0] + kind, tag: s[1], ratio: s[2] };
  };
  const add = (out, p) => {
    const coefficient = () => p.mCoefficient ?? data(p.mDataValue);
    switch (p.__type) {
      case 'NumberCalculationPart':
      case 'NamedDataValueCalculationPart': { const n = number(p); out.from += n; out.to += n; break; }
      case 'ProductOfSubPartsCalculationPart': { const n = number(p.mPart1) * number(p.mPart2); out.from += n; out.to += n; break; }
      case 'ByCharLevelInterpolationCalculationPart': out.from += p.mStartValue ?? 0; out.to += p.mEndValue ?? 0; break;
      case '{ee18a47b}': out.from += data(p.StartDataValue); out.to += data(p.EndDataValue); break;
      case 'ByCharLevelBreakpointsCalculationPart': {
        const base = p.mLevel1Value ?? 0;
        let end = base;
        let perLevel = p.mInitialBonusPerLevel ?? 0;
        for (let level = 2; level <= 18; level++) {
          for (const b of p.mBreakpoints ?? []) {
            if ((b.mLevel ?? 1) !== level) continue;
            perLevel = b.mBonusPerLevelAtAndAfter ?? perLevel;
            end += b.mAdditionalBonusAtThisLevel ?? 0;
          }
          end += perLevel;
        }
        out.from += base; out.to += end;
        break;
      }
      case 'SumOfSubPartsCalculationPart': for (const s of p.mSubparts) add(out, s); break;
      case 'StatByCoefficientCalculationPart':
      case 'StatByNamedDataValueCalculationPart': out.extras.push(stat(p, coefficient())); break;
      case 'AbilityResourceByCoefficientCalculationPart': out.extras.push({ coefficient: coefficient(), label: 'Năng Lượng tối đa', tag: 'scalemana' }); break;
      case '{2b25a73a}': out.extras.push({ coefficient: data(p.DataValue), label: 'Năng Lượng tối đa', tag: 'scalemana' }); break;
      case 'BuffCounterByCoefficientCalculationPart':
      case 'BuffCounterByNamedDataValueCalculationPart': out.extras.push({ coefficient: coefficient(), label: 'mỗi cộng dồn', tag: 'attention', stack: true }); break;
      default: throw new Unknown(p.__type);
    }
  };

  let out;
  if (calc.mModifiedGameCalculation) {
    out = evaluate(spell, calc.mModifiedGameCalculation, depth + 1);
    const m = calc.mMultiplier;
    if (m.mStat !== undefined) out.note += ` × ${stat(m, 1).label}`;
    else {
      const k = number(m);
      out.from *= k; out.to *= k;
      out.extras = out.extras.map((e) => ({ ...e, coefficient: e.coefficient * k }));
    }
    out.percent ||= percent;
  } else {
    out = new Formula();
    for (const p of calc.mFormulaParts ?? []) add(out, p);
    out.percent = percent;
    if (calc.mMultiplier) {
      const k = number(calc.mMultiplier);
      out.from *= k; out.to *= k;
      out.extras = out.extras.map((e) => ({ ...e, coefficient: e.coefficient * k }));
    }
  }
  if (calc.mRangedMultiplier) out.ranged = number(calc.mRangedMultiplier);
  return out;
}

function dataValue(spell, name) {
  const entry = (spell.DataValues ?? []).find((v) => [name.toLowerCase(), hashName(name)].includes(v.name.toLowerCase()) || hashName(v.name) === name);
  return entry ? entry.values?.[1] ?? entry.values?.[0] ?? 0 : null;
}

/** literalPercent: mô tả đã viết sẵn dấu % ngay sau biến. */
function format(f, scale, literalPercent) {
  const percent = f.percent || literalPercent;
  const k = (f.percent ? 100 : 1) * scale;
  const unit = percent ? '%' : '';
  const same = trim(f.from) === trim(f.to);
  const base = f.from || f.to || !f.extras.length;
  const extras = f.extras.map((e) => {
    const c = e.coefficient * k;
    let text;
    if (e.stack) text = `${viNumber(c)}${unit} ${e.label}`;
    else if (e.ratio) text = `${viNumber(c / 100)}${unit} mỗi 1% ${e.label}`;
    else if (percent) text = `${viNumber(c)}% ${/^A[PD]/.test(e.label) ? '' : 'mỗi 1 '}${e.label}`;
    else if (c >= 10) text = `${viNumber(c)} mỗi 1 ${e.label}`;
    else text = `${viNumber(c * 100)}% ${e.label}`;
    return `<${e.tag}>(${base ? '+' : ''}${text})</${e.tag}>`;
  });
  let text = extras.join(' ');
  if (base) {
    const range = same ? viNumber(f.from * k) : `${viNumber(f.from * k)}–${viNumber(f.to * k)}`;
    text = [range + unit + (same ? '' : ' (theo cấp)'), ...extras].join(' ');
  }
  text += f.note;
  if (f.ranged !== undefined) {
    text += f.extras.length || !same
      ? ` (tướng đánh xa chỉ nhận ${viNumber(f.ranged * 100)}%)`
      : ` (tướng đánh xa: ${viNumber(f.from * k * f.ranged)}${unit})`;
  }
  return text;
}

/** Công thức của biến (để biết lõi tăng theo chỉ số nào); null khi không đọc được. */
function formulaOf(spell, token) {
  try {
    return evaluate(spell, token.replace(/\*.*$/, ''));
  } catch {
    return null;
  }
}

/** Giá trị hiển thị của biến, ví dụ "CritChance*100"; null khi tệp game không có. */
export function resolve(spell, token, literalPercent = false) {
  const [, name, times] = token.match(/^(.+?)(?:\*(-?[\d.]+))?$/);
  const scale = times ? Number(times) : 1;
  const value = dataValue(spell, name);
  if (value !== null) return viNumber(value * scale) + (literalPercent ? '%' : '');
  try {
    return format(evaluate(spell, name), scale, literalPercent);
  } catch (err) {
    if (process.env.DEBUG) console.warn(name, err.message);
    if (err instanceof Unknown) return null;
    throw err;
  }
}

/**
 * Tạo hàm mô tả lõi: id → chuỗi có thẻ màu của Riot, hoặc null khi không dựng được.
 * strings: bảng chữ tiếng Việt của game.
 */
export function augmentDescriber(modeData, strings) {
  const text = new Map(Object.entries(strings).map(([k, v]) => [k.toLowerCase(), v]));
  const augments = new Map(Object.values(modeData).filter((v) => v?.__type === 'AugmentData').map((a) => [a.AugmentPlatformId, a]));
  const ability = '<spellname>[Kỹ Năng]</spellname>'; // người chơi tự chọn kỹ năng khi nhận lõi

  const expand = (key) => {
    let out = text.get(key?.toLowerCase());
    for (let i = 0; i < 5 && out?.includes('{{'); i++) {
      out = out.replace(/\{\{\w*tracker\w*\}\}/gi, '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, (all, k) =>
        (/^spellname/i.test(k) ? ability : text.get(k.toLowerCase()) ?? '@?@'));
    }
    return out;
  };

  const describe = (id) => pick(id)?.text ?? null;
  /** Chỉ số mà các con số của lõi tăng theo: [{ stat, coefficient, label }], ví dụ AP 0,75. */
  describe.scaling = (id) => (pick(id)?.formulas ?? []).flatMap((f) => f.extras.filter((e) => !e.stack)
    .map((e) => ({ tag: e.tag, label: e.label, coefficient: e.coefficient * (f.percent ? 100 : 1) })));
  return describe;

  function pick(id) {
    const a = augments.get(id);
    if (!a) return null;
    const spell = modeData[a.RootSpell]?.mSpell ?? {};
    const quest = modeData[a.QuestData?.Quest];
    const fill = (raw, summary) => {
      if (!raw) return null;
      let missing = false;
      const formulas = [];
      const lines = raw
        .replace(...(WORDING[a.AugmentNameId] ?? ['', '']))
        .replace(/@SpellName@/gi, ability)
        .replace(/ \+ @f\d[^@]*@[^<(]*/g, '') // "6% Máu tối đa + (số đang có) sát thương": bỏ vế sau
        .replace(/%i:goldCoins%\s*(@[^@]+@)(?=(?:<[^>]*>|\s)*[^\sV<])/gi, '$1 Vàng') // biểu tượng vàng thay cho chữ
        // @f1@, @f2@… là bộ đếm trong trận (sát thương đã gây, số lần kích hoạt), không có giá trị cố định.
        .replace(/\s*\([^()]*@f\d[^()]*\)/g, '')
        // Câu chính có kèm bộ đếm thì chỉ bỏ vế chứa bộ đếm.
        .replace(/(@[a-z]\w{2,}[^@]*@(?:(?!<br)[^@])*?) và ((?:(?!<br)[^@])*)@f\d[^@]*@((?:(?!<br|\.).)*)/gi, (all, main, a, b) => main + [a, b].join('').replace(/[^<>]+(?=<|$)/g, ''))
        .split(/<br\s*\/?>/i)
        .filter((line) => !/^-{5,}$/.test(line.replace(/<[^>]*>/g, '').trim()))
        // Câu đầu là câu chính: nếu không nêu được số thì lấy câu tóm tắt thay vào.
        .map((line, i) => (/@f\d/.test(line) ? (i === 0 && summary) || (line.match(/<[^>]*>/g) ?? []).join('') : line)); // giữ thẻ để không hỏng màu
      const filled = lines.join('<br>').replace(/@([^@<>]+)@(%?)(?=(\p{L})?)/gu, (all, token, sign, letter) => {
        const value = /^QuestRequirement$/i.test(token) ? questGoal(quest) : resolve(spell, token, Boolean(sign));
        const formula = value !== null && formulaOf(spell, token);
        if (formula) formulas.push(formula);
        if (value === null) missing = true;
        return (value ?? '?') + (letter ? ' ' : '');
      }).replace(/(\(các cấp sau[^)]*\)) lần/g, 'lần $1');
      return filled.replace(/<[^>]*>|\s/g, '') ? { text: filled, missing, formulas } : null;
    };
    const summary = expand(a.DescriptionTra);
    let tooltip = expand(a.AugmentTooltipTra);
    // Phần thưởng vàng có khi chỉ được nhắc ở câu tóm tắt.
    if (tooltip && !/gold/i.test(tooltip)) tooltip += summary?.match(/<br><br>Nhận <gold>[^<]*<\/gold>\.?$/)?.[0] ?? '';
    const options = [fill(tooltip, summary), fill(summary)].filter(Boolean);
    if (process.env.DEBUG && options[0]?.missing) console.warn('thiếu:', a.AugmentNameId, options[0].text);
    return options.find((o) => !o.missing) ?? options[0] ?? null;
  }
}

/** Mốc nhiệm vụ: "18", hoặc "50 (các cấp sau: 250, 700)". */
function questGoal(quest) {
  const [first, ...later] = (quest?.Milestones ?? []).map((m) => m['{7fec0982}']).filter(Number.isFinite);
  if (!first) return null;
  return later.length ? `${first} (các cấp sau: ${later.join(', ')})` : String(first);
}
