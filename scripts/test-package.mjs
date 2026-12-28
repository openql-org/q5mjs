#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

/**
 * Load the built package through the "exports" of package.json with both
 * import and require(), and check that they give the same exports.
 * Run "npm run build" first.
 */

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

for (const entry of ['@q5m/q5m', '@q5m/q5m/core']) {
  assert.ok(require.resolve(entry).endsWith('.cjs'), `${entry}: require() must load a .cjs file`);

  const esm = Object.keys(await import(entry)).sort();
  const cjs = Object.keys(require(entry)).sort();
  assert.ok(esm.length > 0, `${entry}: no exports`);
  assert.deepEqual(cjs, esm, `${entry}: import and require() differ`);
  console.log(`${entry}: ${esm.length} exports`);
}

for (const { Circuit } of [await import('@q5m/q5m'), require('@q5m/q5m')]) {
  const amplitudes = new Circuit(2).h(0).cnot(0, 1).execute().state.amplitudes();
  const expected = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  amplitudes.forEach((a, i) => assert.ok(Math.abs(a.re - expected[i]) < 1e-12));
}
console.log('Bell state: ok');
