// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

import { Circuit } from '@/core/Circuit';
import { exportToOpenQASM, exportToOpenQASM3 } from '@/converters/openqasm';
import { exportToQiskit } from '@/converters/qiskit';
import { exportToCirq } from '@/converters/cirq';

// Regression tests for #95: angles were taken from gate names built with toFixed(3).
describe('Gate angles keep full precision', () => {
  const theta = 0.9746318461970762;
  const phi = -2.0943951023931953;

  const circuit = (): Circuit =>
    new Circuit(2).rx(0, theta).ry(1, theta).rz(0, theta).phase(1, phi).cp(0, 1, phi);

  it('exportToOpenQASM() writes the exact angles (OpenQASM 2.0)', () => {
    const qasm = exportToOpenQASM(circuit(), { includeComments: false });
    expect(qasm).toContain(`rx(${theta}) q[0];`);
    expect(qasm).toContain(`ry(${theta}) q[1];`);
    expect(qasm).toContain(`rz(${theta}) q[0];`);
    expect(qasm).toContain(`p(${phi}) q[1];`);
    expect(qasm).toContain(`cp(${phi}) q[0], q[1];`);
  });

  it('exportToOpenQASM3() writes the exact angles', () => {
    const qasm = exportToOpenQASM3(circuit(), { includeComments: false });
    expect(qasm).toContain(`rz(${theta}) q[0];`);
    expect(qasm).toContain(`cp(${phi}) q[0], q[1];`);
  });

  it('exportToQiskit() writes the exact angles', () => {
    const code = exportToQiskit(circuit());
    expect(code).toContain(`circuit.rx(${theta}, qreg[0])`);
    expect(code).toContain(`circuit.p(${phi}, qreg[1])`);
    expect(code).toContain(`circuit.cp(${phi}, qreg[0], qreg[1])`);
  });

  it('exportToCirq() writes the exact angles', () => {
    const code = exportToCirq(circuit());
    expect(code).toContain(`cirq.rz(${theta})(qubits[0])`);
    expect(code).toContain(`cirq.ZPowGate(exponent=${phi}/np.pi)(qubits[1])`);
    expect(code).toContain(`cirq.CZPowGate(exponent=${phi}/np.pi)(qubits[0], qubits[1])`);
  });

  it('writes very small angles as valid OpenQASM 2.0 reals', () => {
    const qasm = exportToOpenQASM(new Circuit(1).rz(0, 1e-7), { includeComments: false });
    expect(qasm).toContain('rz(1.0e-7) q[0];');
  });

  it('toJSON() keeps the exact angles', () => {
    const params = circuit()
      .toJSON()
      .gates.map((g) => g.parameters);
    expect(params).toEqual([{ theta }, { theta }, { theta }, { phi }, { theta: phi }]);
  });

  it('fromJSON(toJSON()) gives back the same circuit', () => {
    const original = circuit();
    const restored = Circuit.fromJSON(original.toJSON());
    expect(restored.instructionsList().map((i) => i.gate.name)).toEqual(
      original.instructionsList().map((i) => i.gate.name),
    );
    const a = original.toUnitary();
    const b = restored.toUnitary();
    for (let r = 0; r < a.length; r++) {
      for (let c = 0; c < a.length; c++) {
        expect(b[r]![c]!.re).toBeCloseTo(a[r]![c]!.re, 15);
        expect(b[r]![c]!.im).toBeCloseTo(a[r]![c]!.im, 15);
      }
    }
  });
});
