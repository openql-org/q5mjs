// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright 2025 OpenQL Project

/**
 * @fileoverview Helpers for writing gate angles in the exported code.
 * @internal
 */

/**
 * Returns the exact angle of a rotation or phase gate, or undefined for other gates.
 * Gate names show the angle rounded, so the exporters use this value instead.
 * @internal
 */
function gateAngle(gate: object): number | undefined {
  const angle = (gate as { angle?: unknown }).angle;
  return typeof angle === 'number' ? angle : undefined;
}

/**
 * Writes an angle with full precision, as a literal that OpenQASM, Python and Cirq accept.
 * OpenQASM 2.0 reals need a decimal point before an exponent, so 1e-7 becomes 1.0e-7.
 * @internal
 */
function formatAngle(angle: number): string {
  const text = String(angle);
  return text.includes('e') && !text.includes('.') ? text.replace('e', '.0e') : text;
}

export { gateAngle, formatAngle };
