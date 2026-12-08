# AGENTS.md

This file guides AI agents working with the code in this repository.


## Project overview

Axel, the Analytics Context Layer, is a dependency-free browser library. It reads `data-axel-*` attributes the server renders, turns clicks and form interactions into events and hands them to an adapter. Releases attach every bundle in `dist/` as GitHub release assets: 1 per integration and adapter pair, each plain and minified, plus `dist/axel.esm.js`. The same bundles ship in the `dist/` folder of the `@drevops/axel` npm package, which CDNs such as jsDelivr serve. The `dist/` paths are part of the public contract, like the attributes.

The attributes in `README.md` are the public contract and follow semver: renaming or removing one is a breaking change.

The library is shared across sites, so keep it free of site-specific class names, values and rules. Site-specific behavior goes in the rendered attributes, in settings or in an adapter defined by the site. Google-specific code goes in `src/adapters/`, and Drupal-specific code in `src/integrations/drupal.js`.

Field events must never carry what a visitor typed or chose. The privacy cases in `tests/fixtures/cases.html` guard this for every event type.


## Structure

The source has 3 layers, and each folder holds 1 of them:

- `src/core/` - What every bundle shares. It knows nothing about Google or Drupal.
  - `core.js` - The `Axel` class, `DEFAULT_SETTINGS`, the `TYPES` registry and the shared `init()`.
  - `dom.js` - DOM helpers shared by the event types: listeners, text, labels and parameters.
  - `event-types/` - 1 module per event type: `click`, `form_start`, `field_complete` and `form_submit`.
- `src/adapters/` - Where events go. `gtm.js` and `gtag.js`, with the GA4 rules they share in `ga4.js`.
- `src/integrations/` - How the script starts. `standalone.js` reads `window.axelSettings` on load; `drupal.js` registers a behavior that reads `drupalSettings.axel`.
- `src/index.js` - ES module entry point. Re-exports the core and the adapters.
- `scripts/bundles.js` - The bundle matrix: every integration paired with every adapter, plus 1 bundle per integration that takes its adapter from `window.axelAdapter`.
- `scripts/build.js` - Builds every bundle in the matrix with esbuild into `dist/`, plain and minified, plus `dist/axel.esm.js`.
- `tests/fixtures/cases.html` - Every behavior of the library as a case on 1 page: markup, steps in `data-steps` and the expected events. Add a case here before adding a test in code.
- `tests/cases.js` - Reads the cases from the page; `tests/helpers.js` runs their steps in jsdom.
- `tests/core/cases.test.js` - Runs every case in jsdom. `tests/functional/cases.spec.js` runs every case in Chromium with Playwright against `dist/axel.gtm.js`.
- `tests/` otherwise mirrors `src/`: `core/`, `adapters/` and `integrations/` hold the tests the page can't express. `tests/bundles.test.js` runs every built bundle and checks that it holds only its own integration and adapter. `tests/core/privacy.property.test.js` checks the privacy promises against random URLs and field values with `fast-check`.


## Commands

```bash
# Build every bundle in the matrix and dist/axel.esm.js with esbuild
npm run build

# Run all linters (ESLint, Prettier)
npm run lint

# Auto-fix code style issues
npm run lint-fix

# Build, then run all tests with Vitest and jsdom
npm run test

# Build, then run tests with coverage, failing below 100% (reports in .logs/)
npm run test-coverage

# Build, then run every case in tests/fixtures/cases.html in Chromium
# (install the browser once with "npx playwright install chromium")
npm run test-functional
```


## CI

- `.github/workflows/test-nodejs.yml` - Lint, build, unit test and functional test on Node.js 22 and 24, with a coverage threshold and a coverage comment on pull requests.
- `.github/workflows/audit.yml` - Audit the repository's security practices with OpenSSF Scorecard on pushes to `main` and weekly, and scan the JavaScript and the workflows for vulnerabilities with CodeQL. The results appear under **Security > Code scanning**.
- `.github/workflows/release-nodejs.yml` - Runs on a version tag such as `1.2.3`, made by `npm version`. The `build` job checks the tag against `package.json` and `main`, builds every bundle, packs the npm package and attests all of them. The `publish` job runs in the `release` environment and signs the checksum file with GPG. It then publishes to npm through trusted publishing and renames Release Drafter's draft to the tag. It attaches the bundles, `axel-nodejs-TAG.sha256` with its `.asc` signature and `axel-nodejs-TAG.intoto.jsonl`, adds the SRI hashes to the notes and publishes the release.
- `.github/workflows/draft-release-notes.yml` - Draft release notes with Release Drafter on every push to `main`.
- `.github/workflows/update-dependencies.yml` - Run Renovate on demand. Needs the `RENOVATE_TOKEN` secret.

The root `.npmrc` sets `ignore-scripts=true`, which also skips `pre` and `post` scripts around `npm run`, so a script that needs the build calls `npm run build` itself.


## Releasing

`RELEASING.md` describes how to release the project: where a release starts, what the release workflow publishes and the setup it needs. When asked to release a version, follow it. Update it in the same change as any release workflow.


## Architecture documentation

Architecture documentation lives in `docs/architecture/`. It is generated and maintained by an AI agent via the `update-architecture-docs` skill in `.claude/skills/update-architecture-docs/SKILL.md`.

After any structural change to the codebase, update it by invoking the skill (say "update architecture docs").

The content is derived from the source code. If the documentation and the code disagree, the code wins.


## Updating from the template

This project was generated from a template and can pull the template's latest
infrastructure (CI workflows, linting and test configuration, Docker, and docs)
at any time. When you are asked to "update scaffold", fetch the updater skill
from the template repository into the local `.claude/skills/` directory, then
invoke it:

1. Create the target directory if it does not exist:

   ```bash
   mkdir -p .claude/skills/update-consumer-scaffold
   ```

2. Download the skill:

   ```bash
   curl -sSL https://raw.githubusercontent.com/AlexSkrypnyk/scaffold/main/.scaffold/skills/update-consumer-scaffold/SKILL.md -o .claude/skills/update-consumer-scaffold/SKILL.md
   ```

3. Invoke the `update-consumer-scaffold` skill and follow its steps.

The skill directory is fetched on demand and is git-ignored - it is not
committed to the project.


## Configure the GitHub repository

When you are asked to configure the project's GitHub repository (settings,
labels or branch protection), run the following command in the project root:

```bash
curl -fsSL https://getscaffold.dev/install.sh | bash -s -- github --no-github-labels-prune
```

Keep `--no-github-labels-prune`: without it, the labels section deletes the
repository's own labels, such as `A1`, from every issue and pull request.
Turn off every section the request doesn't name with its `--no-github-*`
option, such as `--no-github-ruleset`, so only the requested section changes.

It needs GitHub CLI (`gh`) and a token in `SCAFFOLD_GITHUB_TOKEN`; it never
uses the logged-in `gh` account. It leaves the project files untouched. Add
`--dry-run` to print the changes without making them, and run with `--help`
for the section options.
