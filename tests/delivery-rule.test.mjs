// node --test tests/*.test.mjs   (npm run test; Node 22.18+ / 23.6+ load the .ts module directly, 22.13–22.17 need --experimental-strip-types)
// The parcel delivery rule (src/lib/delivery-rule.ts): a line with no free-delivery threshold always keeps the fee,
// so a cheap accessory can never make a battery ship free. The figures are the live catalogue's: the BYD HVS 10.2 offer
// (302 500 L, fee 2 000 L, no threshold) and a 160 L PV accessory (fee 600 L, free above 20 000 L).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parcelDelivery } from '../src/lib/delivery-rule.ts';

const battery = { price: 302500, fee: 2000, freeOver: null };
const accessory = { price: 160, fee: 600, freeOver: 20000 };
const rule = (...items) => parcelDelivery(items.map((i) => ({ fee: i.fee, freeOver: i.freeOver })), items.reduce((s, i) => s + i.price, 0));

test('battery alone pays its 2 000 L delivery', () => {
  assert.deepEqual(rule(battery), { base: 2000, freeOver: null, free: false });
});

test('battery + 160 L accessory still pays delivery (the accessory threshold does not unlock it)', () => {
  const r = rule(battery, accessory);
  assert.equal(r.free, false);
  assert.equal(r.freeOver, null);
  assert.equal(r.base, 2000);
});

test('accessory alone below its threshold pays 600 L; above it ships free', () => {
  assert.deepEqual(rule(accessory), { base: 600, freeOver: 20000, free: false });
  const many = { ...accessory, price: 160 * 125 }; // 20 000 L of accessories
  assert.equal(rule(many).free, true);
});

test('two lines that both have thresholds ship free only above the higher one', () => {
  const a = { price: 15000, fee: 600, freeOver: 20000 };
  const b = { price: 10000, fee: 1500, freeOver: 30000 };
  assert.deepEqual(rule(a, b), { base: 1500, freeOver: 30000, free: false }); // 25 000 < 30 000
  assert.equal(rule(a, { ...b, price: 15000 }).free, true); // 30 000 reaches both
});

test('the product page (one offer alone) and the basket give the same figure', () => {
  for (const item of [battery, accessory, { price: 25000, fee: 600, freeOver: 20000 }]) {
    const alone = parcelDelivery([{ fee: item.fee, freeOver: item.freeOver }], item.price);
    assert.deepEqual(alone, rule(item));
  }
});
