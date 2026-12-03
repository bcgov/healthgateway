import { afterEach, describe, expect, it } from "@jest/globals";
import { Text } from "react-native";

import { LazyTab } from "@/components/site/LazyTab";
import { routerState } from "@/test/expoRouterMock";
import { render, screen } from "@/test/ui";

const page = (
    <LazyTab>
        <Text>tab content</Text>
    </LazyTab>
);

describe("LazyTab", () => {
    afterEach(() => {
        routerState.focused = true;
    });

    it("renders the current tab", async () => {
        await render(page);
        expect(screen.getByText("tab content")).toBeTruthy();
    });
});
