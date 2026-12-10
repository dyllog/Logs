import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attachSecondTime } from '../lib/secondTime.mjs';

const toSec = t => t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0);
const row = (pos, sec, other) => ({ pos, sec, time: String(sec), _other: other });

test('a faster second time is kept as net, equal ones included', () => {
  const rows = Array.from({ length: 200 }, (_, i) => row(i + 1, 4000 + i, i % 2 ? `1:06:${String(i % 60).padStart(2, '0')}` : `1:${String(Math.floor((4000 + i) / 60) - 60).padStart(2, '0')}:${String((4000 + i) % 60).padStart(2, '0')}`));
  const res = attachSecondTime(rows, toSec);
  assert.equal(res.kind, 'net');
  assert.ok(res.rows.every(r => !('_other' in r)));
  assert.ok(res.rows.some(r => r.netSec === r.sec), 'equal second time kept');
});

test('a slower second time is kept as gun; a row against the direction is dropped', () => {
  const rows = Array.from({ length: 100 }, (_, i) => row(i + 1, 4000 + i, `1:${String(Math.floor((4030 + i) / 60) - 60).padStart(2, '0')}:${String((4030 + i) % 60).padStart(2, '0')}`));
  rows[5]._other = '1:00:00';                    // faster than official: against a gun column
  const res = attachSecondTime(rows, toSec);
  assert.equal(res.kind, 'gun');
  assert.equal(res.against, 1);
  assert.equal(res.rows[5].gunSec, undefined);
  assert.equal(res.rows[6].gunSec, rows[6].sec + 30);
});

test('a column that copies the official time is not kept; zero times are no time', () => {
  const rows = Array.from({ length: 200 }, (_, i) => row(i + 1, 3600 + i, i === 0 ? '00:00:00' : `1:00:${String(i % 60).padStart(2, '0')}`));
  for (const r of rows) if (r._other !== '00:00:00') r._other = `1:${String(Math.floor((r.sec - 3600) / 60)).padStart(2, '0')}:${String((r.sec - 3600) % 60).padStart(2, '0')}`;
  const res = attachSecondTime(rows, toSec);
  assert.equal(res.reason, 'copy');
  assert.ok(res.rows.every(r => r.netSec === undefined && r.gunSec === undefined));
});
