# Contributing

This guide covers setting up a local environment and running the build, linting and tests. To release a version, follow [`RELEASING.md`](RELEASING.md).

Install the dependencies and run each check:

    npm install
    npm run build
    npm run lint
    npm run test

`npm run build` runs `scripts/build.js`, which writes every bundle in the matrix from `scripts/bundles.js` to `dist/`, plain and minified, plus `dist/axel.esm.js`. `npm run test`, `npm run test-coverage` and `npm run test-functional` run the build first, because the suites also test the built bundles. `npm run test-coverage` fails below 100% coverage.

The project's `.npmrc` sets `ignore-scripts=true`, so npm skips the install scripts of dependencies and any `pre` or `post` script around `npm run`. When a script needs another one first, call it inside that script, as `test` calls `npm run build`.

To add a bundle for another destination, add its adapter to `src/adapters/` and to `ADAPTERS` in `scripts/bundles.js`. The build and the bundle tests pick it up for both integrations.

## Test cases

`tests/fixtures/cases.html` holds every behavior of the library as a case on 1 page. Each case is a section with a title, its markup, the steps to run in `data-steps` and the events it pushes in a `<pre class="expected">` block. The comment at the top of the page lists the steps.

The 2 suites run every case on the page:

- `npm run test` runs them in jsdom through `tests/core/cases.test.js`, which also counts toward coverage.
- `npm run test-functional` runs them in Chromium through `tests/functional/cases.spec.js`, against `dist/axel.gtm.js`.

Before the first functional run, install Chromium for Playwright:

    npx playwright install chromium

To add a case, add a section to the page. Both suites pick it up. To try a case by hand, run `npm run build` and open `tests/fixtures/cases.html` in a browser. The **Events** panel and the console list every event the page pushes, and the buttons in the `form_submit` cases run their insert and hook steps. Add `#axel-debug` to the URL to also see the library's own log and GA4 limit warnings.

## Issues and pull requests

Report a bug or request a feature in [GitHub issues](https://github.com/drevops/axel/issues). Report a vulnerability privately instead, as [`SECURITY.md`](SECURITY.md) describes.

To submit a change, open a pull request against `main`. A pull request merges after these checks pass:

- `npm run lint` reports no errors.
- `npm run test-coverage` passes with 100% coverage.
- `npm run test-functional` passes in Chromium.
- New behavior has a case in `tests/fixtures/cases.html`.
- The **Audit** and **Security** checks from `audit.yml` pass, and CodeQL finds no new high or critical alert.

The `main` ruleset requires the **Node.js 22, ubuntu-latest**, **Node.js 24, ubuntu-latest**, **Audit**, **Security**, **CodeQL**, **codecov/patch** and **codecov/project** checks. The **Audit** job skips pull requests and passes as skipped, because Scorecard rates repository settings and history that a pull request can't change.

## Maintain the project

Only the project's maintainers need the steps in this section.

### Update from the template

This project was generated from the [Scaffold](https://getscaffold.dev/) template. To pull the template's latest infrastructure into this project, ask Claude Code to "update scaffold". [`AGENTS.md`](AGENTS.md) lists the steps the agent follows.

### Configure the GitHub repository

To apply the Scaffold repository settings, labels, security settings and rulesets to this project's GitHub repository, run this command in the project's root directory:

```bash
curl -fsSL https://getscaffold.dev/install.sh | bash -s -- github
```

The command needs [GitHub CLI](https://cli.github.com) and a GitHub token in `SCAFFOLD_GITHUB_TOKEN`. The [GitHub repository setup](https://getscaffold.dev/github) page lists the permissions the token needs. Add `--dry-run` to print the changes without making them. The labels section deletes every label outside the Scaffold list, so add `--no-github-labels-prune` to keep the project's own labels.

After the repository is configured, follow [Harden your project](https://getscaffold.dev/harden) for the security steps that only the project's owner can take.
