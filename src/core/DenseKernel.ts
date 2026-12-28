// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

/**
 * @file In-place gate application on dense state vectors.
 *
 * @description
 * Stores the real and imaginary parts of a state vector in two `Float64Array`s
 * and applies one- and two-qubit gates to them without allocating an object per
 * amplitude. This module is internal: callers convert to and from `Complex`
 * only at the boundaries of a run of gates.
 *
 * Basis states use the same big-endian ordering as `QubitState`: qubit 0 is the
 * most significant bit of the basis index.
 *
 * @packageDocumentation
 */

import type { Complex } from '../math/complex';
import { complex } from '../math/complex';

/** Complex gate matrix in row-major order, as nested arrays. */
type GateMatrix = readonly (readonly Complex[])[];

/** Dense state vector with separate real and imaginary parts. */
class DenseKernel {
  private readonly re: Float64Array;
  private readonly im: Float64Array;

  /**
   * @param numQubits Number of qubits in the state.
   * @param amplitudes Initial amplitudes, copied into the kernel.
   */
  constructor(
    private readonly numQubits: number,
    amplitudes: readonly Complex[],
  ) {
    const size = amplitudes.length;
    this.re = new Float64Array(size);
    this.im = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      const amplitude = amplitudes[i]!;
      this.re[i] = amplitude.re;
      this.im[i] = amplitude.im;
    }
  }

  /** Applies a 2×2 gate matrix to one qubit. */
  applySingle(matrix: GateMatrix, target: number): void {
    const { re, im } = this;
    const size = re.length;
    const stride = 1 << (this.numQubits - 1 - target);
    const { re: ar, im: ai } = matrix[0]![0]!;
    const { re: br, im: bi } = matrix[0]![1]!;
    const { re: cr, im: ci } = matrix[1]![0]!;
    const { re: dr, im: di } = matrix[1]![1]!;

    if (br === 0 && bi === 0 && cr === 0 && ci === 0) {
      this.scale(stride, 0, ar, ai);
      this.scale(stride, stride, dr, di);
      return;
    }

    for (let block = 0; block < size; block += 2 * stride) {
      for (let i = block; i < block + stride; i++) {
        const j = i + stride;
        const xr = re[i]!;
        const xi = im[i]!;
        const yr = re[j]!;
        const yi = im[j]!;
        re[i] = ar * xr - ai * xi + br * yr - bi * yi;
        im[i] = ar * xi + ai * xr + br * yi + bi * yr;
        re[j] = cr * xr - ci * xi + dr * yr - di * yi;
        im[j] = cr * xi + ci * xr + dr * yi + di * yr;
      }
    }
  }

  /**
   * Applies a 4×4 gate matrix to two different qubits. `target1` is the more
   * significant qubit of the matrix index.
   */
  applyDouble(matrix: GateMatrix, target1: number, target2: number): void {
    const { re, im } = this;
    const size = re.length;
    const mask1 = 1 << (this.numQubits - 1 - target1);
    const mask2 = 1 << (this.numQubits - 1 - target2);
    const both = mask1 | mask2;
    const offsets = [0, mask2, mask1, both];

    // Keep only the nonzero entries: most two-qubit gates are sparse
    const terms: { column: number; re: number; im: number }[][] = [];
    const changedRows: number[] = [];
    for (let row = 0; row < 4; row++) {
      const entries = [];
      for (let column = 0; column < 4; column++) {
        const { re: valueRe, im: valueIm } = matrix[row]![column]!;
        if (valueRe !== 0 || valueIm !== 0) {
          entries.push({ column, re: valueRe, im: valueIm });
        }
      }
      terms.push(entries);
      const first = entries[0];
      const isIdentityRow =
        entries.length === 1 && first!.column === row && first!.re === 1 && first!.im === 0;
      if (!isIdentityRow) changedRows.push(row);
    }

    // CNOT-like gates: exchange two amplitudes
    if (changedRows.length === 2) {
      const [p, q] = changedRows as [number, number];
      const swaps = (row: number, column: number): boolean => {
        const entry = terms[row]![0];
        return (
          terms[row]!.length === 1 && entry!.column === column && entry!.re === 1 && entry!.im === 0
        );
      };
      if (swaps(p, q) && swaps(q, p)) {
        for (let base = 0; base < size; base++) {
          if ((base & both) !== 0) continue;
          const i = base | offsets[p]!;
          const j = base | offsets[q]!;
          const xr = re[i]!;
          const xi = im[i]!;
          re[i] = re[j]!;
          im[i] = im[j]!;
          re[j] = xr;
          im[j] = xi;
        }
        return;
      }
    }

    const inputRe = new Float64Array(4);
    const inputIm = new Float64Array(4);
    for (let base = 0; base < size; base++) {
      if ((base & both) !== 0) continue;
      for (let k = 0; k < 4; k++) {
        inputRe[k] = re[base | offsets[k]!]!;
        inputIm[k] = im[base | offsets[k]!]!;
      }
      for (const row of changedRows) {
        let sumRe = 0;
        let sumIm = 0;
        for (const term of terms[row]!) {
          const xr = inputRe[term.column]!;
          const xi = inputIm[term.column]!;
          sumRe += term.re * xr - term.im * xi;
          sumIm += term.re * xi + term.im * xr;
        }
        re[base | offsets[row]!] = sumRe;
        im[base | offsets[row]!] = sumIm;
      }
    }
  }

  /**
   * Returns the normalized amplitudes as `Complex` objects.
   * @throws {Error} If the state has zero norm.
   */
  toAmplitudes(): Complex[] {
    const { re, im } = this;
    let squaredNorm = 0;
    for (let i = 0; i < re.length; i++) {
      squaredNorm += re[i]! * re[i]! + im[i]! * im[i]!;
    }
    if (squaredNorm < 1e-12) {
      throw new Error('Cannot normalize zero vector');
    }
    const factor = 1 / Math.sqrt(squaredNorm);
    const amplitudes = new Array<Complex>(re.length);
    for (let i = 0; i < re.length; i++) {
      amplitudes[i] = complex(re[i]! * factor, im[i]! * factor);
    }
    return amplitudes;
  }

  /** Multiplies the half of the amplitudes that starts at `offset` by a constant. */
  private scale(stride: number, offset: number, factorRe: number, factorIm: number): void {
    if (factorRe === 1 && factorIm === 0) return;
    const { re, im } = this;
    for (let block = offset; block < re.length; block += 2 * stride) {
      for (let i = block; i < block + stride; i++) {
        const xr = re[i]!;
        const xi = im[i]!;
        re[i] = factorRe * xr - factorIm * xi;
        im[i] = factorRe * xi + factorIm * xr;
      }
    }
  }
}

export { DenseKernel };
