// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

import { Circuit } from '@/core/Circuit';
import { QubitState } from '@/core/QubitState';

type Build = (circuit: Circuit) => Circuit;

/** Largest difference between toUnitary() and the columns found by running the circuit. */
const maxDifference = (numQubits: number, build: Build): number => {
  const unitary = build(new Circuit(numQubits)).toUnitary();
  let difference = 0;
  for (let column = 0; column < 1 << numQubits; column++) {
    const initial = QubitState.fromBasisState(numQubits, column);
    const result = build(new Circuit(numQubits)).run(initial);
    expect(result.success).toBe(true);
    result.state.amplitudes().forEach((amplitude, row) => {
      difference = Math.max(difference, unitary[row]![column]!.sub(amplitude).abs());
    });
  }
  return difference;
};

describe('Circuit.toUnitary() agrees with execute()', () => {
  it.each<[string, number, Build]>([
    ['non-commuting gates on one qubit', 1, (c) => c.h(0).s(0)],
    ['a Bell circuit', 2, (c) => c.h(0).cnot(0, 1)],
    ['a CNOT with reversed targets', 2, (c) => c.cnot(1, 0)],
    ['a controlled-H with reversed targets', 2, (c) => c.ch(1, 0)],
    ['reversed targets that are not adjacent', 3, (c) => c.ry(2, 0.7).cnot(2, 0).rz(0, 0.3)],
    [
      'a mixed three-qubit circuit',
      3,
      (c) => c.h(0).ry(1, 0.4).cnot(0, 1).cy(2, 1).rx(2, 1.1).cp(2, 0, 0.9).swap(1, 2).t(1),
    ],
  ])('for %s', (_name, numQubits, build) => {
    expect(maxDifference(numQubits, build)).toBeLessThan(1e-12);
  });
});
