// Snowplow is on unless switched off, and Jest reads no .env file: keep unit tests from starting a real tracker.
// Set here, before any transform or worker, so it holds whether babel-preset-expo inlines it or the code reads it.
process.env.EXPO_PUBLIC_SNOWPLOW_ENABLED ??= "false";

const shared = {
    setupFiles: ["<rootDir>/jest.setup.js"],
    setupFilesAfterEnv: ["<rootDir>/jest.afterEnv.js"],
    moduleNameMapper: {
        "\\.svg$": "<rootDir>/tests/unit/support/svgMock.js",
        "\\.css$": "<rootDir>/tests/unit/support/cssMock.js",
        "^@react-native/assets-registry/registry$":
            "<rootDir>/tests/unit/support/assetsRegistryStub.js",
        "^@/assets/(.*)$": "<rootDir>/assets/$1",
        "^@/test/(.*)$": "<rootDir>/tests/unit/support/$1",
        "^@/(.*)$": "<rootDir>/src/$1",
    },
};

/**
 * One Jest project per platform, each resolving `./X` to that platform's file as Metro does. A test's own suffix picks
 * the platforms it runs on: `X.test.ts(x)` on all three, `X.web.test.ts(x)` on web, `X.native.test.ts(x)` on iOS and
 * Android, `X.ios.test.ts(x)` on iOS, and `X.android.test.ts(x)` on Android.
 */
const project = (displayName, preset, otherPlatforms, options = {}) => ({
    ...shared,
    displayName,
    preset,
    testMatch: ["<rootDir>/tests/unit/**/*.test.{ts,tsx,js}"],
    testPathIgnorePatterns: [
        "/node_modules/",
        `\\.(${otherPlatforms.join("|")})\\.test\\.[jt]sx?$`,
    ],
    ...options,
});

/** @type {import('jest').Config} */
module.exports = {
    // `npm run test:coverage`: the logic folders (gate 80%); views are covered by component and Maestro tests instead.
    // Root-level: in `projects` mode Jest reads coverage settings from the root config, not each project.
    collectCoverageFrom: [
        "src/{stores,services,navigation,utils,hooks}/**/*.{ts,tsx}",
        "!src/**/*.d.ts",
        "!src/**/index.ts",
        "!src/services/**/*.impl.*",
    ],
    // Watchman's file list can lag right after files change (it reports repeated recrawls here), and a full crawl costs little
    watchman: false,
    projects: [
        project("web", "jest-expo/web", ["native", "ios", "android"], {
            testEnvironment:
                "<rootDir>/tests/unit/support/webTestEnvironment.js",
        }),
        project("ios", "jest-expo/ios", ["web", "android"]),
        project("android", "jest-expo/android", ["web", "ios"], {
            setupFiles: [
                ...shared.setupFiles,
                "<rootDir>/tests/unit/support/androidSetup.js",
            ],
        }),
    ],
};
