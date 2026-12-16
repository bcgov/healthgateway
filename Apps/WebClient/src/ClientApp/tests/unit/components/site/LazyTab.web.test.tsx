import { afterEach, describe, expect, it } from "@jest/globals";
import { Text } from "react-native";

import { LazyTab } from "@/components/site/LazyTab";
import { routerState } from "@/test/expoRouterMock";
import { render, screen } from "@/test/ui";

describe("LazyTab", () => {
    afterEach(() => {
        routerState.focused = true;
    });

    it("is a pass-through", async () => {
        routerState.focused = false;
        await render(
            <LazyTab>
                <Text>tab content</Text>
            </LazyTab>
        );
        expect(screen.getByText("tab content")).toBeTruthy();
    });
});
