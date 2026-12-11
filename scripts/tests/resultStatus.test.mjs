// Tests for the status layer (src/lib/resultStatus.mjs).  Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyResultStatus, rowKeys, withheldName, isEmailName, isPlaceholderName,
} from '../../src/lib/resultStatus.mjs';

const rows = [
  { pos: 1, name: 'Ann Smith', bib: 7, cat: 'W 40–44', time: '35:00', sec: 2100 },
  { pos: 369, name: 'Grant Ayson', bib: 1011, cat: 'M Open', time: '01:49:40', sec: 6580 },
  { pos: 369, name: 'Unknown Entrant', bib: 1339, cat: 'M Open', time: '01:49:40', sec: 6580 },
  { pos: 400, name: 'JO@EXAMPLE.COM', bib: '0064', cat: 'W', time: '02:00:00', sec: 7200 },
  { pos: 401, name: '"JANICE', bib: 0, cat: 'M 1:45:13', time: '9993', sec: 0 },
];

test('rowKeys numbers only the rows of an exact tie', () => {
  assert.deepEqual(rowKeys(rows), ['p1:2100', 'p369:6580#0', 'p369:6580#1', 'p400:7200', 'p401:0']);
});

test('a status on one tied row leaves the other alone', () => {
  const out = applyResultStatus(rows, { 'p369:6580#1': { withheld: 'placeholder' } });
  assert.equal(out[1].name, 'Grant Ayson');
  assert.equal(out[1].withheld, undefined);
  assert.equal(out[2].name, 'Name withheld · bib 1339');
});

test('a withheld name keeps no trace of the published one', () => {
  const out = applyResultStatus(rows, { 'p400:7200': { withheld: 'email', set: { cat: '—' } } });
  assert.equal(out[3].name, 'Name withheld · bib 64');
  assert.ok(!JSON.stringify(out[3]).includes('EXAMPLE'));
  assert.deepEqual(out[3].published, { cat: 'W' });
});

test('corrections keep the published values, and unchanged rows are the same objects', () => {
  const out = applyResultStatus(rows, { 'p401:0': { set: { name: 'Janice Li', time: '01:45:13', sec: 6313, cat: 'W 20–29' } } });
  assert.equal(out[4].sec, 6313);
  assert.deepEqual(out[4].published, { name: '"JANICE', time: '9993', sec: 0, cat: 'M 1:45:13' });
  assert.equal(out[0], rows[0]);
  assert.equal(rows[4].sec, 0, 'the published row is not mutated');
});

test('unverified is carried, hidden removes the row, positions never change', () => {
  const out = applyResultStatus(rows, { 'p1:2100': { unverified: 'age-grade-over-100' }, 'p400:7200': { hidden: true } });
  assert.equal(out.length, rows.length - 1);
  assert.equal(out[0].unverified, 'age-grade-over-100');
  assert.deepEqual(out.map(r => r.pos), [1, 369, 369, 401]);
});

test('name rules', () => {
  assert.ok(isEmailName('Kirsty@ Moran'));
  assert.ok(isPlaceholderName('N.N. 664'));
  assert.ok(isPlaceholderName('Unknown Partic. 1179'));
  assert.ok(!isPlaceholderName('Grant Ayson'));
  assert.equal(withheldName(0), 'Name withheld');
  assert.equal(withheldName('—'), 'Name withheld');
});

test('a corrected bib replaces the published one and keeps it as published', () => {
  const out = applyResultStatus(rows, { 'p401:0': { set: { name: 'Janice XiaoJun Li', bib: 9993, time: '01:45:13', sec: 6313 } } });
  assert.equal(out[4].bib, 9993);
  assert.equal(out[4].published.bib, 0);
  assert.equal(out[4].sec, 6313);
});

test('one code per country, applied to every row', async () => {
  const { displayNat } = await import('../../src/lib/nationality.mjs');
  assert.equal(displayNat('GER'), 'DEU');
  assert.equal(displayNat('eng'), 'GBR');
  assert.equal(displayNat('SNG'), 'SGP');
  assert.equal(displayNat('NZL'), 'NZL');
  assert.equal(displayNat('US2'), '');
  assert.equal(displayNat('—'), '');
  assert.equal(displayNat('ATA'), '');
  const plain = [{ pos: 1, name: 'A', nat: 'NED', sec: 1 }, { pos: 2, name: 'B', nat: 'NZL', sec: 2 }];
  const out = applyResultStatus(plain, undefined);
  assert.equal(out[0].nat, 'NLD');
  assert.equal(out[1], plain[1]);
});
