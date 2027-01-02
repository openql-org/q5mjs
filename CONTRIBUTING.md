# Contributing to q5m.js

q5m.js is a quantum computing library for TypeScript and JavaScript, published
on npm as `@q5m/q5m`. These rules hold for every change, whether it is written
by a person or an agent.

Everyone taking part in the project follows the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

The published package runs on Node.js 18 or later. Development needs Node.js
22.12 or later (for vitest) and npm. Fork the repository on GitHub, clone your
fork and install the dependencies from the lockfile:

```sh
git clone https://github.com/<your-account>/q5mjs.git
cd q5mjs
npm ci
```

`npm ci` installs the versions in `package-lock.json`, which CI uses too; the
formatting check in particular depends on the Prettier version. A dependency
change updates `package-lock.json` in the same pull request.

## Checks every change must pass

```sh
node scripts/authors.mjs                # every commit author is in .mailmap
npm run format:check                    # Prettier, no differences
npm run typecheck                       # tsc --noEmit, no errors
npm run lint                            # ESLint, no errors
npm test                                # unit tests (vitest)
npm run test:coverage                   # unit tests, every file in src/ fully covered
npm run test:integration                # integration tests
npm run build && npm run test:package   # the built package loads with import and require()
```

`npm run format` and `npm run lint:fix` fix most formatting and lint problems.
The tests run on vitest, and `npm run test:watch` reruns them on changes. The end-to-end tests
(`npm run test:e2e:headless`) run Cypress.

`.github/workflows/ci.yml` runs these checks on pushes to `main`, `develop/**`
and `feature/**` and on pull requests to `main` and `develop/**`: the tests on
Ubuntu with Node.js 22 and 24 and on Windows with Node.js 22, the
built package loaded with Node.js 18 and 20, the end-to-end tests, the bundle
sizes, coverage and `npm audit`.

## Tests

- Tests mirror the source tree: the tests of `src/<path>/<name>.ts` are in
  `tests/unit/<path>/<name>.test.ts`. A new test goes into the file of the
  source it exercises.
- Tests that exercise several modules together are in `tests/integration/`,
  and performance tests in `tests/benchmark/`.
- Expected values are computed independently of q5m.js: by hand, from the
  definition of the gate or algorithm, or with another simulator such as
  Qiskit. They are never copied from what q5m.js currently returns. A fixed bug
  keeps a test that fails without the fix.
- Floating-point results are compared with `toBeCloseTo()` or an explicit
  tolerance.
- The unit tests cover every file in `src/` fully: 100% of statements,
  branches, functions and lines, per file. `npm run test:coverage` fails
  otherwise, and the report is in `coverage/unit/`. Coverage-ignore comments
  and excluding source files from coverage are not allowed; only declaration
  files (`*.d.ts`) are left out. Code that cannot be reached is removed or
  restructured instead, and the commit message says why it could not be
  reached.
- Tests are self-contained: expected values are written in the test or in a
  file in the repository. No file in the repository refers to local paths such
  as a home directory or a temporary directory, which can contain personal
  information.

## Code

- Source files are in `src/`: `core/` (circuits, states, gates), `algorithms/`,
  `converters/` (OpenQASM, Qiskit, Cirq), `math/`, `visualization/` and
  `notebook/`. The entry points are `src/index.ts`, `src/core-entry.ts`,
  `src/full-entry.ts` and `src/packages-entry.ts`.
- `any` is not used. Prefer specific types; use `unknown` only for values that
  are truly unknown, and narrow them before use.
- Use type-only imports (`import type`) for types, and named exports rather
  than default exports.
- Every export and public class member has a TSDoc comment, with an `@example`
  where it helps. The API reference is generated from them with TypeDoc
  (`npm run docs`).
- Every source and test file starts with the SPDX header:

  ```ts
  // SPDX-License-Identifier: MIT
  // SPDX-FileCopyrightText: Copyright 2025 OpenQL Project
  ```

- Code, comments and documentation are written in English. Comments state facts
  about the code; earlier behaviour and the reasons for a change belong in
  commit messages and pull requests.
- Numbers that change with the code (test counts, coverage, bundle sizes) are
  not written into README.md or other hand-written documents.

## Branches and commits

| Branch | Purpose | Merged into |
| --- | --- | --- |
| `feature/<m.n.p>/<alpha\|beta>` | Work on version `<m.n.p>`, e.g. `feature/0.1.2/alpha` | `develop/<m.n>.x` |
| `develop/<m.n>.x` | Integration for the `<m.n>` series, e.g. `develop/0.1.x` | `main` |
| `main` | Released versions | - |

- Work happens on `feature/<m.n.p>/<alpha|beta>` and is merged into
  `develop/<m.n>.x`, then into `main`. Nothing is committed directly to
  `develop/*` or `main`; a ruleset requires a pull request for both.
- A pull request goes to `develop/<m.n>.x`, not `main`. Before opening it,
  merge the current `develop/<m.n>.x` into the feature branch
  (`git fetch origin && git merge origin/develop/0.1.x`).
- A feature branch is **squash-merged** into `develop/<m.n>.x`: its commits
  become one commit whose message summarizes the whole change (for several
  separate changes, the message of each under its own heading).
- `develop/<m.n>.x` is merged into `main` through a pull request with a
  **merge commit** (not squashed or rebased), so that `main` keeps the history
  of `develop/<m.n>.x` and the next pull request shows only the new changes.
  Releases are tagged on that merge commit.
- Commit messages are in English, follow
  [Conventional Commits](https://www.conventionalcommits.org/)
  (`<type>(<scope>): <subject>`, such as `fix(converters): ...`), and state
  what changed and why. The types are `feat`, `fix`, `perf`, `refactor`,
  `test`, `docs`, `style`, `build`, `ci` and `chore`.
- Every commit author has an entry `Name <email>` in `.mailmap`, with the name
  and address to be listed in `AUTHORS`. A first contribution adds its
  author's line, as the header of `.mailmap` describes; commits under another
  name or address are mapped to that entry there. `node scripts/authors.mjs`
  checks this (and sorts the entries), and so does CI. Do not edit `AUTHORS`:
  it is regenerated at a release.

## Changelog

`CHANGELOG.md` follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

- A change that users can notice (a new or changed export, a fixed result, a
  removal or deprecation, a change in the package or its requirements) adds an
  entry under `## [Unreleased]` in the same pull request, in the section that
  fits: Added, Changed, Deprecated, Removed, Fixed or Security.
- Each entry says what changed for users, in English. Internal changes (tests,
  tools, CI, refactoring) are not listed.
- A release renames `## [Unreleased]` to `## [<version>] - <YYYY-MM-DD>`, with
  the date it is published, adds an empty `## [Unreleased]` above it, updates
  the version links at the end of the file, sets the version in `package.json`
  and `package-lock.json` (`npm version <version> --no-git-tag-version`), and
  regenerates `AUTHORS` (`node scripts/authors.mjs --update-authors`). These
  changes reach `main` in the release pull request; the merge commit on `main`
  is tagged `v<version>` and published.

## Publishing

The package is published by a maintainer from their own machine, from the
release tag:

```sh
git switch --detach v<version>
npm ci
node scripts/authors.mjs --check-authors   # AUTHORS is up to date
npm run build && npm run test:package      # check the built package
npm pack --dry-run                         # the files that will be published
npm publish                                # builds again (prepack), public access
```

The tag is an annotated tag on the merge commit of the release pull request
(`git tag -a v<version> -m "Release <version>"`). The Release workflow
(`.github/workflows/release.yml`) runs on `v*` tags and also tries to publish
to npm, so it is disabled while the tag is pushed and enabled again afterwards
(`gh workflow disable Release`, `git push origin v<version>`,
`gh workflow enable Release`).

npm keeps every published version; a version number cannot be published twice.

### Release candidates

A release can be preceded by release candidates for users to try. A release
candidate is published under the npm dist-tag `next`, so `npm install @q5m/q5m`
keeps installing the release under `latest`, and users opt in with
`@q5m/q5m@next` or the exact version.

- Its version is the coming release with `-rc.<n>`: `0.1.3-rc.1`,
  `0.1.3-rc.2`, ...
- `CHANGELOG.md` keeps its entries under `## [Unreleased]`: a release candidate
  has no section of its own, and the release that follows lists the changes
  since the last release.
- The version change reaches `develop/<m.n>.x` like any change, and the release
  candidate is tagged `v<version>` (`v0.1.3-rc.1`) on that commit of
  `develop/<m.n>.x`, with the Release workflow disabled as above.
- It is published with the dist-tag (npm refuses a pre-release without one):
  `npm publish --tag next`.
- A fix found in a release candidate goes into `develop/<m.n>.x` and the next
  candidate. The release then sets the version without `-rc` and is published
  under `latest` as above.

## Issues

Report bugs and request features in the
[issue tracker](https://github.com/openql-org/q5mjs/issues). A bug report gives
the q5m.js version, the Node.js version or browser, a short program that shows
the problem, and the expected and actual results. Report security problems
privately to the maintainers rather than in a public issue.

## AI-assisted contributions

These rules apply when a meaningful part of a change, its pull request
description or its review comments was produced by a tool rather than written by
the person submitting it. "Tool" includes generative AI, such as large language
models and coding agents, and generators such as code-rewriting scripts.

They do not apply to trivial or mechanical help: spelling and grammar fixes,
identifier completion and boilerplate, purely mechanical renaming, and
formatting. If in doubt, assume they apply.

- **Responsibility.** A person submits every change and is responsible for all
  of it. The submitter is responsible for reviewing what a tool produced, by
  reading it or through tests and checks that cover it, and says in the
  disclosure how it was reviewed. The submitter checks that it can be released
  under the project's license (see Copyright below), and must understand the
  change and be able to explain and defend it in review. Do not
  submit what you cannot explain; maintainers may close such a change without a
  detailed review.
- **Authorship.** A tool is not an author. Commits are authored by the person
  who submits them, and do not name a tool as author or co-author
  (`Co-authored-by:`) or carry other trailers or footers crediting it.
- **Disclosure (required).** Describe how the change was made in the "AI
  disclosure" section of the pull request description, not in the commit
  messages:
  - which tools were used;
  - what they were asked to do: the prompts, or for a longer session a summary
    of them and of the help the tools gave;
  - which parts of the change (files, functions, tests, text) they produced;
  - how the submitter reviewed those parts (read, or covered by which tests
    and checks);
  - how the change was tested, and which tools were used for testing;
  - if a tool found the problem the change fixes, say so.

  Write "None" when the rules do not apply. A pull request without the
  disclosure is not reviewed until it is added.
- **Review.** Maintainers may treat a tool-assisted change like any other, ask
  for more tests or a fuller explanation, review it with extra scrutiny or at a
  lower priority, or decline it. The more of a change was generated, the more
  scrutiny to expect.
- **Correctness.** A tool is not a source of expected values. Expected values
  are computed independently (see [Tests](#tests)), and tool-produced code
  meets every rule in this document.
- **Copyright.** q5m.js is released under the MIT License. You must own the
  copyright of what you submit, or it must come under a license compatible with
  it, with its notice included. Checking that tool-produced code does not copy
  code under other terms is your responsibility; a change whose origin is in
  doubt is not merged.
- **Communication.** Write issues, pull request descriptions and review comments
  yourself. A tool may translate or fix the grammar of what you wrote; say so in
  the disclosure when it translated.

The maintainers develop q5m.js with AI coding agents as well, and the same rules
apply to their changes.
