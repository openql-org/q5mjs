// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

import Q5M, * as named from '@/index';
import { Circuit } from '@/core/Circuit';
import { QubitState } from '@/core/QubitState';
import { H, CNOT } from '@/core/Gates';
import { complex } from '@/math/complex';
import { exportToOpenQASM } from '@/converters';
import { qft } from '@/algorithms';
import { NotebookRenderer } from '@/notebook/NotebookRenderer';
import { enableNotebookMode } from '@/notebook/notebook-extensions';

describe('index (full entry point)', () => {
  it('groups the library in the default export', () => {
    expect(Q5M.Circuit).toBe(Circuit);
    expect(Q5M.QubitState).toBe(QubitState);
    expect(Q5M.H).toBe(H);
    expect(Q5M.CNOT).toBe(CNOT);
    expect(Q5M.math.complex).toBe(complex);
    expect(Q5M.converters.exportToOpenQASM).toBe(exportToOpenQASM);
    expect(Q5M.algorithms.qft).toBe(qft);
    expect(Q5M.notebook.NotebookRenderer).toBe(NotebookRenderer);
    expect(Q5M.notebook.enableNotebookMode).toBe(enableNotebookMode);
  });

  it('keeps the named exports', () => {
    expect(named.Circuit).toBe(Circuit);
    expect(named.complex).toBe(complex);
  });

  it('runs a circuit built from the default export', () => {
    const circuit = new Q5M.Circuit(2).h(0).cnot(0, 1);
    const probabilities = circuit.execute().state.probabilities();

    // Bell state (|00⟩ + |11⟩)/√2
    expect(probabilities[0]).toBeCloseTo(0.5);
    expect(probabilities[1]).toBeCloseTo(0);
    expect(probabilities[2]).toBeCloseTo(0);
    expect(probabilities[3]).toBeCloseTo(0.5);
  });
});
