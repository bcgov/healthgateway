import { afterEach, describe, expect, it } from "@jest/globals";

import { getConfigUrl } from "@/stores/config.store";
import { resetStores } from "@/test/fixtures";

describe("config store selectors", () => {
    afterEach(resetStores);

    it("appends to the CLI's base URI, or asks the server that hosted it", () => {
        const saved = process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI;
        delete process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI;
        expect(getConfigUrl()).toBe("/configuration");
        process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI = "/";
        expect(getConfigUrl()).toBe("/configuration");
        process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI = "https://cfg.test/";
        expect(getConfigUrl()).toBe("https://cfg.test/configuration");
        if (saved === undefined) {
            delete process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI;
        } else {
            process.env.EXPO_PUBLIC_WEB_CLIENT_BASE_URI = saved;
        }
    });
});
