const { defineConfig } = require("cypress");
const { verifyDownloadTasks } = require("cy-verify-downloads");

module.exports = defineConfig({
    defaultBrowser: "chrome",
    defaultCommandTimeout: 30000,
    blockHosts: ["spt.apps.gov.bc.ca"],
    retries: {
        runMode: 1,
        openMode: 0,
    },
    viewportWidth: 1920,
    viewportHeight: 1080,
    // Keep Azure reporting; local runs can opt in with --reporter mocha-junit-reporter.
    reporter:
        process.env.TF_BUILD?.toLowerCase() === "true"
            ? "mocha-junit-reporter"
            : "spec",
    reporterOptions: {
        mochaFile: "reports/junit/test-results.[hash].xml",
        testsuitesTitle: false,
    },
    expose: {
        loginDiagnostics: false,
        baseWebClientUrl: "",
        "bcsc.username": "hthgtwy11",
        "keycloak.username": "healthgateway",
        "keycloak.accept.tos.username": "hthgtwy04",
        "keycloak.accountclosure.username": "AccountClosure",
        "keycloak.deceased.username": "hthgtwy19",
        "keycloak.healthgateway12.username": "healthgateway12",
        "keycloak.hlthgw401.username": "hlthgw401",
        "keycloak.hthgtwy06.username": "hthgtwy06",
        "keycloak.hthgtwy20.username": "hthgtwy20",
        "keycloak.laboratory.queued.username": "hthgtwy09",
        "keycloak.notfound.username": "hthgtwy03",
        "keycloak.protected.username": "protected",
        "keycloak.unregistered.username": "hthgtwy02",
        "idir.username": "hgateway",
        // The Immunization API version the ClientApp calls ("1" or "2"); see `useV1` in
        // Apps/WebClient/src/ClientApp/src/services/immunization.service.ts and
        // cypress/support/functions/immunization.js. Override with --env immunizationApiVersion=2.
        immunizationApiVersion: "1",
    },
    env: {
        "bcsc.password": "",
        "keycloak.password": "",
        "idir.password": "",
        "keycloak.phsa.client": "",
        "keycloak.phsa.secret": "",
        "keycloak.erebus.client": "",
        "keycloak.erebus.secret": "",
        phoneNumber: "",
        emailAddress: "fakeemail@healthgateway.gov.bc.ca",
        phn: "9735353315",
    },
    projectId: "ofnepc",
    trashAssetsBeforeRuns: true,
    e2e: {
        setupNodeEvents(on, config) {
            on("task", verifyDownloadTasks);
            // Public browser-side values must retain environment overrides.
            for (const key of Object.keys(config.expose)) {
                if (Object.hasOwn(config.env, key)) {
                    config.expose[key] = config.env[key];
                }
            }
            return config;
        },
        baseUrl: "https://dev.healthgateway.gov.bc.ca",
        specPattern: "cypress/integration/**/*.{js,jsx,ts,tsx}",
    },
});
