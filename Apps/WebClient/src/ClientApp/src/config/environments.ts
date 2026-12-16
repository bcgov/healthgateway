import type { TrackingConfig } from "@/services/tracking/trackingService";

export type EnvironmentId = "local" | "dev" | "test" | "prod";

export interface Environment {
    id: EnvironmentId;
    /** in the Environment Selector */
    name: string;
    /** the banner on mobile; production has none */
    banner?: string;
    /** The environment's API gateway (Kong): every address of ours is a path under it. */
    apiBaseUrl: string;
    /** Where this environment's analytics go */
    tracking: TrackingConfig;
}

/**
 * The web client's values (`public/snowplow.js`), the same on every environment: its analytics are told apart by the
 * page's host, so native reports the matching host too.
 */
const tracking = (host: string): TrackingConfig => ({
    enabled: true,
    collector: "spt.apps.gov.bc.ca",
    appId: "Snowplow_standalone",
    origin: `https://${host}`,
});

/** The app's configuration, under an environment's `apiBaseUrl`. */
export const CONFIGURATION_PATH = "/api/mobileservice/configuration";
/** The last released build, under Production's `apiBaseUrl`. */
export const ENVIRONMENT_PATH = "/api/mobileservice/environment";

const PRODUCTION_API_BASE_URL = "https://hg.api.gov.bc.ca";

/** Native. Everything else about an environment comes from its configuration. */
export const environments: Environment[] = [
    {
        id: "local",
        name: "Local",
        banner: "Local Development",
        // no Kong locally, so the WebClient answers CONFIGURATION_PATH itself; Android reaches it through `adb reverse`
        // (scripts/mobile-dev.js), and a phone on Wi-Fi needs EXPO_PUBLIC_LOCAL_BASE_URL
        apiBaseUrl:
            process.env.EXPO_PUBLIC_LOCAL_BASE_URL || "http://localhost:3025",
        // reports as Development
        tracking: tracking("dev.healthgateway.gov.bc.ca"),
    },
    {
        id: "dev",
        name: "Development",
        banner: "Development",
        apiBaseUrl: "https://hg.dev.api.gov.bc.ca",
        tracking: tracking("dev.healthgateway.gov.bc.ca"),
    },
    {
        id: "test",
        name: "Test",
        banner: "Test",
        apiBaseUrl: "https://hg.test.api.gov.bc.ca",
        tracking: tracking("test.healthgateway.gov.bc.ca"),
    },
    {
        id: "prod",
        name: "Production",
        apiBaseUrl: PRODUCTION_API_BASE_URL,
        tracking: tracking("www.healthgateway.gov.bc.ca"),
    },
];

/**
 * Production's gateway says which build was last released to the public on both stores (Apps/MobileEnvironment,
 * environmentSelector.md). Always Production's, whichever environment the app is on, so a lower environment can never
 * widen the choice. `EXPO_PUBLIC_ENVIRONMENTS_BASE_URL` points a test build at another gateway
 * (`https://hg.dev.api.gov.bc.ca`).
 */
export const ENVIRONMENTS_URL = `${
    process.env.EXPO_PUBLIC_ENVIRONMENTS_BASE_URL || PRODUCTION_API_BASE_URL
}${ENVIRONMENT_PATH}`;

/** What a release build above the released one offers (store reviewers and staff), and starts on. */
export const UNRELEASED_ENVIRONMENTS: readonly EnvironmentId[] = [
    "dev",
    "test",
    "prod",
];
export const UNRELEASED_DEFAULT: EnvironmentId = "test";

/** Development builds: every environment, Local (the services this computer runs, e.g. the Aspire host) first. */
export const DEVELOPMENT_ENVIRONMENTS: readonly EnvironmentId[] =
    environments.map((e) => e.id);
export const DEVELOPMENT_DEFAULT: EnvironmentId = "local";

/** These environments, in the selector's order. */
export const environmentsOf = (ids: readonly EnvironmentId[]): Environment[] =>
    environments.filter((e) => ids.includes(e.id));

export const isEnvironmentId = (value: unknown): value is EnvironmentId =>
    environments.some((e) => e.id === value);
