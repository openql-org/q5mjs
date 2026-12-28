# Changelog

All notable changes to the published package of this repository (`@q5m/q5m`)
are recorded in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
While the version is 0.x, a minor or patch release may change the public API.

## [Unreleased]

## [0.1.2] - 2026-12-29

### Changed

- `Circuit.execute()` and `Circuit.run()` apply gates in place on typed arrays.
  On an Apple M1, a dense 16-qubit, 63-gate circuit takes about 20 ms instead
  of 1.6 s. The public API is unchanged.

### Fixed

- `require('@q5m/q5m')` returns the library. It returned an empty object, because
  Node.js loaded the CommonJS bundle as an ES module. The CommonJS bundles are
  now `dist/index.cjs` and `dist/q5m.core.cjs`; `dist/index.js` is removed.
- `Circuit.toUnitary()` and `Circuit.toMatrix()` agree with `execute()`. They
  multiplied the gates in reverse order and treated `cnot(1, 0)` as
  `cnot(0, 1)`, so the returned matrix changes for the affected circuits.
  Remove any workaround, such as reversing the circuit.
- `complex()` returns exactly the values it is given. It could return an earlier
  value that agreed to 15 significant digits, for example `0.3` for `0.1 + 0.2`.
- `exportToOpenQASM()`, `exportToQiskit()`, `exportToCirq()` and
  `Circuit.toJSON()` write the angles of `RX`, `RY`, `RZ`, `P` and `CP` gates
  as given. They wrote them rounded to three decimal places, for example
  `rz(0.975)` for 0.9746318461970762, because they took the angle from the gate
  name. The gates have an `angle` property with the exact value; their names
  are unchanged.
- `Circuit.fromJSON()` restores a `P` gate written by `toJSON()`. It returned an
  `S` gate, because it did not read the `phi` parameter that `toJSON()` writes.
- The README and the documentation use the published package name, `@q5m/q5m`,
  instead of `q5m`.

## [0.1.1] - 2025-09-07

Published to npm. The changes were not recorded.

## [0.1.0] - 2025-09-07

First version. It is no longer available on npm.

[Unreleased]: https://github.com/openql-org/q5mjs/compare/v0.1.2...develop/0.1.x
[0.1.2]: https://github.com/openql-org/q5mjs/releases/tag/v0.1.2
[0.1.1]: https://github.com/openql-org/q5mjs/releases/tag/v0.1.1
[0.1.0]: https://github.com/openql-org/q5mjs/commit/b77708f
