import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { useEffect } from "react";
import { Text } from "react-native";

import { PageScroll } from "@/components/site/PageScroll";
import { usePageRefresh } from "@/components/site/PageScrollContext";
import { resetStores } from "@/test/fixtures";
import { render, unmount } from "@/test/ui";

// The preset's ScrollView mock keeps the content in one slot whatever the refresh control does. React Native's own
// iOS ScrollView renders the RefreshControl as a first child before the content, so adding one later moves the content
// and React mounts it again (Android wraps the scroll view instead, with the same effect). This mock lays it out the
// iOS way.
jest.mock("react-native/Libraries/Components/ScrollView/ScrollView", () => {
    const { createElement: h } =
        jest.requireActual<typeof import("react")>("react");
    const View = jest.requireActual<{
        default: (props: object) => unknown;
    }>("react-native/Libraries/Components/View/View").default;
    function ScrollView({
        refreshControl,
        children,
        ...props
    }: {
        refreshControl?: unknown;
        children?: unknown;
    }) {
        const content = h(View as never, null, children as never);
        return refreshControl
            ? h(View as never, props, refreshControl as never, content)
            : h(View as never, props, content);
    }
    return { __esModule: true, default: ScrollView };
});

jest.mock("@/utils/refreshFeedback", () => ({
    playRefreshFeedback: () => Promise.resolve(),
}));

let mounts = 0;
/** Counts its mounts, and registers its pull as a page does: in an effect, after the first render. */
function Page() {
    useEffect(() => {
        mounts += 1;
    }, []);
    usePageRefresh(async () => undefined);
    return <Text>page</Text>;
}

describe("PageScroll keeps the page mounted", () => {
    afterEach(async () => {
        await unmount();
        mounts = 0;
        resetStores();
    });

    it("when the page registers its pull to refresh", async () => {
        await render(
            <PageScroll refreshable>
                <Page />
            </PageScroll>
        );
        expect(mounts).toBe(1);
    });
});
