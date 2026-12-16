import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { Breadcrumb } from "@/components/site/Breadcrumb";
import { resetRouter } from "@/test/expoRouterMock";
import { resetStores, signInRegistered } from "@/test/fixtures";
import { render, screen } from "@/test/ui";

describe("Breadcrumb", () => {
    beforeEach(() => resetRouter("/profile"));
    afterEach(() => {
        resetStores();
    });

    it("renders nothing (the navigation bar's back and title replace it)", async () => {
        signInRegistered();
        await render(
            <Breadcrumb
                items={[
                    { text: "Profile", active: true, testId: "bc-profile" },
                ]}
            />
        );
        expect(screen.queryByTestId("breadcrumbs")).toBeNull();
    });
});
