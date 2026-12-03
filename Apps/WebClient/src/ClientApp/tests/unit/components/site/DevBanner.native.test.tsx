import { afterEach, describe, expect, it } from "@jest/globals";

import { DevBanner } from "@/components/site/DevBanner";
import { useEnvironmentStore } from "@/stores/environment.store";
import { updateStores } from "@/test/fixtures";
import { render, screen, textOf } from "@/test/ui";

describe("DevBanner", () => {
    afterEach(() => {
        updateStores(() =>
            useEnvironmentStore.setState({
                selected: undefined,
                effective: "local",
            })
        );
    });

    it.each([
        ["local", "Local Development"],
        ["dev", "Development"],
        ["test", "Test"],
    ] as const)("%s reads %s, with no URL", async (selected, text) => {
        useEnvironmentStore.setState({ selected, effective: selected });
        await render(<DevBanner />);
        expect(textOf(screen.getByTestId("environmentBanner"))).toBe(text);
    });

    it("has no banner on Production", async () => {
        useEnvironmentStore.setState({ selected: "prod", effective: "prod" });
        await render(<DevBanner />);
        expect(screen.queryByTestId("environmentBanner")).toBeNull();
    });
});
