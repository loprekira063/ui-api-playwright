# UI and API Playwright framework

This repository demonstrates browser tests, API tests, local environment variables,
GitHub Actions secrets, and Playwright sharding against the Practice Software
Testing Toolshop demo.

## Run locally

```sh
npm ci
npx playwright install chromium
cp .env.example .env
npm test
```

`.env` is intentionally ignored by Git. Set `PW_USERNAME` and `PW_PASSWORD` in it
to enable the optional authenticated API test. Without those values, the rest of
the public UI and API tests still run. Do not put credentials in the example file.

Useful focused commands:

```sh
npm run test:ui
npm run test:api
npm run test:smoke
npm run test:regression
npm run typecheck
npm run report
```

Every test is tagged. Public UI/API tests inherit `@regression`; a focused subset
also has `@smoke`. The auth setup has `@setup`, and the optional authenticated
test has `@authenticated`. Run the subsets locally with the npm scripts above,
or select `all`, `smoke`, or `regression` from **Actions → Playwright Tests →
Run workflow**.

`PW_BASE_URL` and `PW_API_URL` select the storefront and API under test. They
default to the public demo URLs in `.env.example`.

## Configure GitHub Actions secrets

In the repository on GitHub, open **Settings → Secrets and variables → Actions**
and add repository secrets named `PW_USERNAME` and `PW_PASSWORD`, containing the
demo account email and password. The workflow passes them to the optional auth
setup; they are not printed or written to tracked files. Pull requests from forks
do not receive repository secrets, so authenticated tests are skipped there.

The workflow already sets `PW_BASE_URL` and `PW_API_URL` as non-secret environment
variables. Change those values in `.github/workflows/playwright.yml` to test a
different deployment.

## How sharding works

The workflow runs two independent jobs with `--shard=1/2` and `--shard=2/2`.
Each job uploads a Playwright blob report. The `merge-reports` job downloads both
blobs and combines them into one HTML report artifact named
`playwright-html-report`. This shortens CI wall-clock time while preserving one
combined report. Download that artifact from the completed Actions run to view it.

## Test coverage

The suite contains 60 public UI/API tests plus one optional authenticated API
test. API coverage includes product detail, search, categories, brands, sorting,
pagination, filtering, and authentication responses. UI coverage exercises
storefront navigation, product search, category controls, and the contact form.

Authentication tokens are generated only into the ignored `.auth/` directory.
The old tracked JSON credential/token files were removed. If they contained real
credentials and were pushed previously, rotate those credentials: removing a file
does not erase its earlier Git history.
