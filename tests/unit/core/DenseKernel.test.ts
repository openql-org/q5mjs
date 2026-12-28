// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

import { Circuit } from '@/core/Circuit';
import type { CircuitInstruction } from '@/core/BaseCircuit';
import { CircuitExecutor } from '@/core/CircuitExecutor';
import { DenseKernel } from '@/core/DenseKernel';
import { QubitState } from '@/core/QubitState';
import { complex, ZERO, type Complex } from '@/math/complex';

/** Small deterministic generator, so failures are reproducible. */
const createRandom = (seed: number) => (): number => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

/** Reference: applies a gate by summing over the full definition for each basis state. */
const applyNaively = (
  amplitudes: Complex[],
  numQubits: number,
  { gate, targets }: CircuitInstruction,
): Complex[] => {
  const shifts = targets.map((target) => numQubits - 1 - target);
  return amplitudes.map((_, row) => {
    const gateRow = shifts.reduce((index, shift) => (index << 1) | ((row >> shift) & 1), 0);
    let sum = ZERO;
    for (let column = 0; column < gate.size; column++) {
      let source = row;
      shifts.forEach((shift, k) => {
        const bit = (column >> (shifts.length - 1 - k)) & 1;
        source = (source & ~(1 << shift)) | (bit << shift);
      });
      sum = sum.add(gate.matrix[gateRow]![column]!.mul(amplitudes[source]!));
    }
    return sum;
  });
};

const buildRandomCircuit = (numQubits: number, gates: number, seed: number): Circuit => {
  const random = createRandom(seed);
  const circuit = new Circuit(numQubits);
  for (let k = 0; k < gates; k++) {
    const a = Math.floor(random() * numQubits);
    const b = (a + 1 + Math.floor(random() * (numQubits - 1))) % numQubits;
    const angle = random() * 2 * Math.PI;
    const choices = [
      () => circuit.h(a),
      () => circuit.y(a),
      () => circuit.t(a),
      () => circuit.rx(a, angle),
      () => circuit.ry(a, angle),
      () => circuit.rz(a, angle),
      () => circuit.cnot(a, b),
      () => circuit.cy(a, b),
      () => circuit.cz(a, b),
      () => circuit.ch(a, b),
      () => circuit.cp(a, b, angle),
      () => circuit.swap(a, b),
    ];
    choices[Math.floor(random() * choices.length)]!();
  }
  return circuit;
};

const maxDifference = (actual: readonly Complex[], expected: readonly Complex[]): number =>
  Math.max(...actual.map((value, i) => value.sub(expected[i]!).abs()));

describe('DenseKernel', () => {
  it.each([
    [2, 1],
    [3, 2],
    [5, 3],
    [8, 4],
    [9, 5],
  ])('should match the naive calculation on random %i-qubit circuits', (numQubits, seed) => {
    const circuit = buildRandomCircuit(numQubits, 80, seed);
    let expected = [...new QubitState(numQubits).amplitudes()];
    for (const instruction of circuit.instructionsList()) {
      expected = applyNaively(expected, numQubits, instruction);
    }

    const result = circuit.execute();

    expect(result.success).toBe(true);
    expect(maxDifference(result.state.amplitudes(), expected)).toBeLessThan(1e-12);
  });

  it('should give the same state as executing gates one at a time', () => {
    const circuit = buildRandomCircuit(6, 60, 7);
    let stepwise = new QubitState(6) as Parameters<typeof CircuitExecutor.executeInstruction>[0];
    for (const instruction of circuit.instructionsList()) {
      stepwise = CircuitExecutor.executeInstruction(stepwise, instruction).state;
    }

    const batched = circuit.execute().state;

    expect(maxDifference(batched.amplitudes(), stepwise.amplitudes())).toBeLessThan(1e-12);
  });

  it('should not modify the initial state', () => {
    const initial = new QubitState(2);
    const before = [...initial.amplitudes()];

    new Circuit(2).h(0).cnot(0, 1).run(initial);

    expect(initial.amplitudes()).toEqual(before);
  });

  it('should apply gates before and after a measurement', () => {
    const result = new Circuit(2).x(0).measure(0).cnot(0, 1).execute();

    expect(result.measurements).toHaveLength(1);
    expect(result.measurements![0]!.outcome).toBe(1);
    expect(result.state.probability(0b11)).toBeCloseTo(1, 12);
  });

  it('should normalize the amplitudes it returns', () => {
    const kernel = new DenseKernel(1, [complex(3, 0), complex(0, 4)]);

    const [first, second] = kernel.toAmplitudes();

    expect(first!.re).toBeCloseTo(0.6, 14);
    expect(second!.im).toBeCloseTo(0.8, 14);
  });

  it('should reject a zero vector', () => {
    expect(() => new DenseKernel(1, [ZERO, ZERO]).toAmplitudes()).toThrow(
      'Cannot normalize zero vector',
    );
  });
});
