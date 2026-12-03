import { afterEach, describe, expect, it } from "@jest/globals";

import { getConfigUrl } from "@/stores/config.store";
import { useEnvironmentStore } from "@/stores/environment.store";
import { resetStores } from "@/test/fixtures";

describe("config store selectors", () => {
    afterEach(resetStores);

    it("reads the configuration from the chosen environment's gateway", () => {
        // a development build starts on Local
        expect(getConfigUrl()).toBe(
            "http://localhost:3025/api/mobileservice/configuration"
        );
        useEnvironmentStore.setState({ selected: "dev", effective: "dev" });
        expect(getConfigUrl()).toBe(
            "https://hg.dev.api.gov.bc.ca/api/mobileservice/configuration"
        );
        useEnvironmentStore.setState({ selected: "test", effective: "test" });
        expect(getConfigUrl()).toBe(
            "https://hg.test.api.gov.bc.ca/api/mobileservice/configuration"
        );
        useEnvironmentStore.setState({ selected: "prod", effective: "prod" });
        expect(getConfigUrl()).toBe(
            "https://hg.api.gov.bc.ca/api/mobileservice/configuration"
        );
        useEnvironmentStore.setState({
            selected: undefined,
            effective: "local",
        });
    });
});
