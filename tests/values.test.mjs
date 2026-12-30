import assert from 'node:assert/strict';
import test from 'node:test';
import { augmentDescriber, hashName, resolve } from '../scripts/lib/values.mjs';

const part = (type, rest) => ({ __type: `${type}CalculationPart`, ...rest });
const number = (mNumber) => part('Number', { mNumber });
const spell = {
  DataValues: [{ name: 'Crit', values: [0, 0.25] }, { name: hashName('Hidden'), values: [0, 7] }],
  mSpellCalculations: {
    Vamp: { mDisplayAsPercent: true, mFormulaParts: [number(0.1), part('StatByCoefficient', { mCoefficient: 0.00035 })] },
    Damage: { mFormulaParts: [part('ByCharLevelInterpolation', { mStartValue: 50, mEndValue: 175 }), part('StatByCoefficient', { mStat: 2, mStatFormula: 2, mCoefficient: 0.4 })] },
    Range: { mFormulaParts: [number(75)], mRangedMultiplier: number(0.667) },
    Odd: { mFormulaParts: [{ __type: 'LaLa' }] },
  },
};

test('tính số liệu từ công thức của game', () => {
  assert.equal(resolve(spell, 'Crit*100'), '25');
  assert.equal(resolve(spell, 'hidden'), '7');
  assert.equal(resolve(spell, 'Vamp'), '10% <scaleap>(+0,035% AP)</scaleap>');
  assert.equal(resolve(spell, 'Damage'), '50–175 (theo cấp) <scalead>(+40% AD cộng thêm)</scalead>');
  assert.equal(resolve(spell, 'Range'), '75 (tướng đánh xa: 50)');
  assert.equal(resolve(spell, 'Odd'), null);
  assert.equal(resolve(spell, 'KhongCo'), null);
});

test('mô tả lõi: điền số, bỏ bộ đếm, thiếu số thì dùng câu tóm tắt', () => {
  const augment = (id, extra) => ({ __type: 'AugmentData', AugmentNameId: `A${id}`, AugmentPlatformId: id, RootSpell: 's', AugmentTooltipTra: `T${id}`, DescriptionTra: `D${id}`, ...extra });
  const describe = augmentDescriber({
    s: { mSpell: spell }, q: { Milestones: [{ '{7fec0982}': 50 }, { '{7fec0982}': 250 }] },
    1: augment(1), 2: augment(2, { QuestData: { Quest: 'q' } }), 3: augment(3),
  }, {
    t1: 'Dùng {{SpellName}} nhận @Crit*100@%.<br><br>Đã gây: @f1@', d1: 'x',
    t2: '{{Bac_@f2@}}', d2: 'Đánh trúng @QuestRequirement@ lần.',
    t3: 'Hồi @f1@ Máu<br>Bằng @Range@.', d3: 'Hồi Máu.',
  });
  assert.match(describe(1), /^Dùng <spellname>\[Kỹ Năng\]<\/spellname> nhận 25%\.(<br>)*$/);
  assert.equal(describe(2), 'Đánh trúng 50 lần (các cấp sau: 250).');
  assert.equal(describe(3), 'Hồi Máu.<br>Bằng 75 (tướng đánh xa: 50).');
  assert.equal(describe(99), null);
});

test('trang bị: thay số 0 của Data Dragon bằng số thật trong tệp game', async () => {
  const { itemDescriber } = await import('../scripts/lib/items.mjs');
  const describe = itemDescriber({
    a: { itemID: 7, mDataValues: [{ mName: 'Cooldown', mValue: 30 }, { mName: 'ASMelee', mValue: 50 }, { mName: 'ASRanged', mValue: 25 }],
      mItemCalculations: { Dmg: { mFormulaParts: [number(20), part('StatByCoefficient', { mCoefficient: 0.1 })] } } },
  }, {
    item_7_tooltip: '<passive>Nổ</passive> {{ CD }}<br>Gây <magicDamage>@Dmg@ sát thương</magicDamage> trong @Time@ giây.<br>Nhận @AS@% Tốc Độ Đánh.', cd: '(@Cooldown@ giây)',
  });
  assert.equal(describe(7, '<stats><attention>0%</attention> Chí Mạng</stats><br><passive>Nổ</passive> (0 giây)<br>Gây <magicDamage>0 sát thương</magicDamage> trong 3 giây.<br>Nhận 0% Tốc Độ Đánh.'),
    '<stats></stats><br><passive>Nổ</passive> (30 giây)<br>Gây <magicDamage>20 <scaleap>(+10% AP)</scaleap> sát thương</magicDamage> trong 3 giây.<br>Nhận 50% (tướng đánh xa: 25%) Tốc Độ Đánh.');
  assert.equal(describe(8, 'Gây 0 sát thương'), 'Gây 0 sát thương');
});
