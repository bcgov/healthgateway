# Disabled Cypress tests

Cypress tests that are switched off on purpose, why, and how to switch them back on. This covers the Web Client suite (`Testing/functional/tests`) and the Admin suite (`Apps/Admin/Tests/Functional`).

To re-enable a test, change `it.skip(` back to `it(`, delete the comment above it, run the spec, and remove its entry here. List every skipped test in both suites with:

```bash
grep -rn -B1 "it\\.skip(" Testing/functional/tests/cypress/integration Apps/Admin/Tests/Functional/cypress/integration
```

Tests disabled from 2026-12-04 on have a comment ending `See Testing/functional/tests/disabled.md` (find them with `grep -rn "disabled.md"` over the same folders). Older skips have their own comment, or none; they are listed under [Disabled before 2026-12-04](#disabled-before-2026-12-04).

## Admin: PHSA dev admin API returns 500 (disabled 2026-12-04)

### Why

`Apps/Admin/Tests/Functional/cypress/integration/e2e/patient-details-write.cy.js` › Patient details page as admin user › Verify profile, account, dataset access and manage tab details.

The PHSA admin API in dev (`https://phsa-ccd-dev.azure-api.net/healthgatewayadmin`) returns 500 after about 13 seconds for `POST personal-accounts/status` and `POST patient/health-data/queue-refresh`. The Admin server turns those into 502 for `GET /v1/api/Support/PatientSupportDetails` and `POST /v1/api/Support/Patient/RefreshHealthData`. After a failed refresh the Account tab does not reload the patient details, so the test cannot continue. This failed in dev runs 8672, 8676 and 8680 (Cypress Cloud project `rccf87`) and fails the same way against a local Admin. The PHSA team is looking at it.

The spec checks that each refresh returns 200, so while PHSA is still failing it stops at the refresh with `expected 502 to equal 200` instead of timing out.

### How to re-enable

1. In `patient-details-write.cy.js`, delete the `// Disabled: ...` comment and change `it.skip(` back to `it(`.
2. Run it:

```bash
cd Apps/Admin/Tests/Functional
npx cypress run --browser chrome --spec "cypress/integration/e2e/patient-details-write.cy.js"
npm run lint
```

3. Delete this section.

## Admin: BC Cancer screening letter e2e tests (disabled 2026-12-18)

### Why

Both tests are in `Apps/Admin/Tests/Functional/cypress/integration/e2e/patient-details-write.cy.js` › Patient details page as admin user.

- **Verify BC Cancer screening letter not found:** the PHSA admin API in dev (`https://phsa-ccd-dev.azure-api.net/healthgatewayadmin`) returns 501 (Not Implemented) for `POST patient/health-data/bc-cancer-screening/letters/lookup`. The Admin server turns that into 502, so the result area stays blank instead of showing "No letter found". The PHSA team has been contacted.
- **Verify BC Cancer screening letter found and removed:** it needs a real BC Cancer screening letter notice ID for the test patient, and there is no such test data in dev yet. The test uses a dummy notice ID (`bcCancerLetterNoticeId`) that never matches a letter. It also needs the PHSA `letters/remove` endpoint.

The stubbed tests in `ui/patient-details.cy.js` cover the section's behaviour without PHSA. These two e2e tests are the only ones that exercise the real PHSA calls.

### How to re-enable

1. Check that the PHSA dev lookup and remove endpoints no longer return 501.
2. In `patient-details-write.cy.js`, delete the `// Disabled: ...` comment and change `it.skip(` back to `it(` on both tests. For "found and removed", first replace the value of `bcCancerLetterNoticeId` with a real notice ID.
3. Run them against a local Admin:

```bash
cd Apps/Admin/Tests/Functional
CYPRESS_BASE_URL=http://localhost:5027 npx cypress run --browser chrome --spec "cypress/integration/e2e/patient-details-write.cy.js"
npm run lint
```

4. Delete this section.

## Web Client: recommendations test runs only on Immunization V2 (from 2026-12-04)

### Why

`Testing/functional/tests/cypress/integration/e2e/pages/home.js` › Home Page › Home - Link should open recommendations dialog.

The ClientApp calls Immunization V1 while Test and Production serve V1 only (`useV1` in `Apps/WebClient/src/ClientApp/src/services/immunization.service.ts`). The suite follows the `immunizationApiVersion` setting in `cypress.config.js` (`expose`, default `"1"`); see `cypress/support/functions/immunization.js`. Stubbed (`ui/`) specs use the V2-shaped fixtures, wrapped in the V1 envelope when the setting is 1, so they pass on either version.

This e2e test reads real data for the `keycloak.username` user. On 2026-12-04, V1 returned 10 immunizations and **no recommendations** for that user, and V2 returned 8 immunizations and 11 recommendations. So the test runs only when `immunizationApiVersion` is 2 and is reported as pending on V1.

### How to re-enable

- **When the ClientApp moves back to V2:** set `useV1 = false` in the client and `immunizationApiVersion: "2"` in `cypress.config.js`. The test runs again with no spec change. Setting only the Cypress value is not enough while the client still calls V1.
- **To run it on V1:** pick a test user whose V1 data has recommendations, then replace `itOnImmunizationV2(` with `it(` and delete `itOnImmunizationV2` and its comment.

## Disabled before 2026-12-04

These Web Client tests were already skipped before the 2026-12-04 review. The reason is the comment above each test, or the commit that skipped it. Check with the ticket's owner before re-enabling: several depend on a feature or test data that may still be missing.

| Spec (`Testing/functional/tests/cypress/integration/`) | Test | Skipped by | Reason |
| --- | --- | --- | --- |
| `ui/user/notificationCentre.js` | Dismiss individual notification | `e76a2ebe9` (2025-07-22) | AB#16927: notifications disabled while aligning Classic with the Salesforce version |
| `ui/user/notificationCentre.js` | Dismiss all notifications | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `ui/user/notificationCentre.js` | Verify notification badge | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `ui/user/notificationCentre.js` | Web alert category to pre-filtered timeline | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `ui/user/notificationCentre.js` | Web alert category to services | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `ui/user/notificationCentre.js` | Web alert category to other internal link | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `e2e/user/notificationCentre.js` | Get notifications | `e76a2ebe9` (2025-07-22) | AB#16927 |
| `ui/report/reportSorting.js` | Validate Covid19 Report with Unsorted Data | `0aece68ef` (2025-08-22) | AB#16941: Covid19 removed from the report list |
| `ui/user/profile.js` | Validate Login History Sorted Descending | `0aece68ef` (2025-08-22) | AB#16941: login history hidden, as in the Salesforce version |
| `ui/user/appTour.js` | Header tour button should be visible and have badge when tour changes present | `95ded2691` (2025-09-03) | AB#16942: App Tour access disabled |
| `ui/user/appTour.js` | User should be able to move through all slides and use done to close modal | `95ded2691` (2025-09-03) | AB#16942 |
| `ui/user/appTour.js` | User should be able to navigate forwards and backwards if greater than 2 slides | `95ded2691` (2025-09-03) | AB#16942 |
| `e2e/services/organDonorDetailsCard.js` | Verify donor registration card is registered and download is successful | `1da5e62d7` (2025-06-17) | AB#16924: PHSA whitelisting issue for Organ Donor Registration |
| `e2e/services/organDonorDetailsCard.js` | Verify donor registration card is not registered and download button is not displayed | `1da5e62d7` (2025-06-17) | AB#16924 |
| `e2e/user/dependents.js` | Validate Lab Results - Verify result and download | `aecbcf17b` (2024-05-10) | AB#16730: waiting on PHSA to fix this dependent's test data |
| `e2e/user/dependents.js` | Validate Immunization History and Schedule - Verify result and download | `627e248c1` (2026-09-21) | "Skip dependent functional tests and decrease pipeline parallelism" (#6824); no comment |
| `e2e/user/dependents.js` | Validate Adding, Viewing, and Removing Dependents | `627e248c1` (2026-09-21) | #6824; no comment |
| `e2e/dependent/report.js` | Downloads an Immunization report | `627e248c1` (2026-09-21) | #6824; no comment |
| `e2e/dependent/dashboard.js` | Validate download of vaccine recommendations | `627e248c1` (2026-09-21) | #6824; no comment |
| `e2e/dependent/management.js` | Validate text fields on add dependent modal | `4e80f8da0` (2023-10-04) | AB#16214: duplicates of old dependent page tests with parallelization issues |
| `e2e/dependent/management.js` | Validate maximum age check on add dependent modal | `4e80f8da0` (2023-10-04) | AB#16214 |
| `e2e/dependent/management.js` | Validate data mismatch on add dependent modal | `4e80f8da0` (2023-10-04) | AB#16214 |
| `e2e/dependent/management.js` | Validate no hdid on add dependent modal | `4e80f8da0` (2023-10-04) | AB#16214 |
| `e2e/dependent/management.js` | Validate adding, viewing, duplicate prevention and removing dependents | Before 2023-04-12 (renamed in `69539cd0b`) | Comment: skipped until the similar test for the old dependent page is removed |
