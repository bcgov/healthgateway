import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { Breadcrumb } from "@/components/site/Breadcrumb";
import { resetRouter } from "@/test/expoRouterMock";
import { resetStores } from "@/test/fixtures";
import { render, screen } from "@/test/ui";

describe("Breadcrumb", () => {
    beforeEach(() => resetRouter("/profile"));
    afterEach(() => {
        resetStores();
    });

    it("renders nothing for a signed-out visitor", async () => {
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
