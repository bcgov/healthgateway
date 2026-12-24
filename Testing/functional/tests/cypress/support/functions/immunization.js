/*
----------------------------------------------------------------------------------------------------
Immunization API version

The ClientApp calls Immunization V1 while Test and Production serve V1 only (`useV1` in
Apps/WebClient/src/ClientApp/src/services/immunization.service.ts). Set `immunizationApiVersion` to
the version the app under test calls: "1" by default, in cypress.config.js `expose`, or override it
with `--env immunizationApiVersion=2`.

The versions differ only in the envelope; the immunizations and recommendations are the same:
    V1: GET Immunization?hdid=X                  → RequestResult { resourcePayload: { loadState, immunizations, recommendations }, resultStatus, ... }
    V2: GET Immunization?hdid=X&api-version=2.0  → { immunizations, recommendations }

Fixtures hold the V2 body. immunizationResponse() wraps it for V1.
----------------------------------------------------------------------------------------------------
*/

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The Immunization API version the app under test calls: 1 or 2. */
export function immunizationApiVersion() {
    const version = String(Cypress.expose("immunizationApiVersion") ?? "1");
    if (version !== "1" && version !== "2") {
        throw new Error(
            `immunizationApiVersion must be 1 or 2, not "${version}".`
        );
    }
    return Number(version);
}

/** `version` when a call names one (a dependent's immunizations are always V2), otherwise the configured version. */
function versionOrConfigured(version) {
    return version === undefined ? immunizationApiVersion() : version;
}

/** Matches the app's immunization request for one HDID, or for any HDID when none is given. */
export function immunizationUrl(hdid, { version } = {}) {
    const hdidPattern = hdid ? escapeRegExp(hdid) : "[^&]+";
    const versionPattern =
        versionOrConfigured(version) === 2 ? "&api-version=2\\.0" : "";
    return new RegExp(`/Immunization\\?hdid=${hdidPattern}${versionPattern}$`);
}

/** The response body for the configured version, from a V2 body (the fixtures' shape). */
export function immunizationResponse(body, { version } = {}) {
    if (versionOrConfigured(version) === 2) {
        return body;
    }
    return {
        resourcePayload: {
            loadState: { refreshInProgress: false },
            immunizations: body.immunizations,
            recommendations: body.recommendations,
        },
        totalResultCount: 1,
        pageIndex: 0,
        pageSize: 0,
        resultStatus: 1,
        resultError: null,
    };
}

/**
 * Stubs the immunization request with a V2 body or a fixture holding one, in the configured
 * version's shape. Pass `alias` to wait on it with `cy.wait("@<alias>")`, and `version` to stub that version
 * instead of the configured one: a dependent's immunizations are always V2.
 */
export function stubImmunizations(
    fixtureOrBody,
    { hdid, alias, version } = {}
) {
    const body =
        typeof fixtureOrBody === "string"
            ? cy.fixture(fixtureOrBody)
            : cy.wrap(fixtureOrBody, { log: false });
    body.then((v2Body) => {
        const intercept = cy.intercept(
            { method: "GET", url: immunizationUrl(hdid, { version }) },
            { statusCode: 200, body: immunizationResponse(v2Body, { version }) }
        );
        if (alias) {
            intercept.as(alias);
        }
    });
}
