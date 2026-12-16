import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Text } from "react-native";

import { PageScroll } from "@/components/site/PageScroll";
import { usePageRefresh } from "@/components/site/PageScrollContext";
import { Path } from "@/constants/path";
import { usePageRefreshStore } from "@/stores/pageRefresh.store";
import { resetRouter, routerState } from "@/test/expoRouterMock";
import { resetStores, updateStores } from "@/test/fixtures";
import { advanceTimers, inAct, render, screen, unmount } from "@/test/ui";

// native only: web has no navigation bar Refresh, and no pull to refresh

jest.mock("@/utils/refreshFeedback", () => ({
    playRefreshFeedback: () => Promise.resolve(),
}));

let pulls = 0;
function RefreshablePage() {
    usePageRefresh(async () => {
        pulls += 1;
    });
    return <Text>page</Text>;
}

const page = (refreshable: boolean) => (
    <PageScroll refreshable={refreshable}>
        {refreshable ? <RefreshablePage /> : <Text>page</Text>}
    </PageScroll>
);

/** A refreshable route whose page hasn't registered its pull. */
const unregisteredPage = () => (
    <PageScroll refreshable>
        <Text>page</Text>
    </PageScroll>
);

const control = () =>
    (
        screen.queryByTestId("pageScroll")?.props as
            | {
                  refreshControl?: {
                      props: {
                          enabled?: boolean;
                          onRefresh: () => Promise<void>;
                      };
                  };
              }
            | undefined
    )?.refreshControl;

describe("PageScroll: pull to refresh", () => {
    beforeEach(() => resetRouter(Path.Timeline));
    afterEach(async () => {
        await unmount();
        pulls = 0;
        updateStores(() =>
            usePageRefreshStore.setState({
                refresh: undefined,
                refreshing: false,
            })
        );
        resetStores();
    });

    it("has the control from the first render, off until the page registers its pull", async () => {
        await render(unregisteredPage());
        expect(control()?.props.enabled).toBe(false);
        expect(usePageRefreshStore.getState().refresh).toBeUndefined();
    });

    it("a pull before the page can refresh does nothing", async () => {
        await render(unregisteredPage());
        await inAct(() => void control()?.props.onRefresh());
        expect(screen.queryByTestId("pageRefreshIndicator")).toBeNull();
        expect(usePageRefreshStore.getState().refreshing).toBe(false);
    });

    it("is not offered on a route without it, even when the page registers a pull", async () => {
        await render(
            <PageScroll>
                <RefreshablePage />
            </PageScroll>
        );
        expect(control()).toBeUndefined();
        expect(usePageRefreshStore.getState().refresh).toBeUndefined();
    });
});

describe("PageScroll: the navigation bar's Refresh", () => {
    beforeEach(() => resetRouter(Path.Timeline));
    afterEach(() => {
        jest.useRealTimers();
        pulls = 0;
        routerState.focused = true;
        updateStores(() =>
            usePageRefreshStore.setState({
                refresh: undefined,
                refreshing: false,
            })
        );
        resetStores();
    });

    it("runs the page's pull to refresh, once at a time", async () => {
        jest.useFakeTimers();
        await render(page(true));
        const refresh = usePageRefreshStore.getState().refresh;
        expect(refresh).toBeDefined();
        await inAct(() => refresh?.());
        expect(pulls).toBe(1);
        expect(usePageRefreshStore.getState().refreshing).toBe(true);
        // a second press while it runs does nothing
        await inAct(() => usePageRefreshStore.getState().refresh?.());
        expect(pulls).toBe(1);
        await advanceTimers(1500);
        expect(usePageRefreshStore.getState().refreshing).toBe(false);
    });

    it("starts one refresh for presses in the same moment", async () => {
        jest.useFakeTimers();
        await render(page(true));
        const refresh = usePageRefreshStore.getState().refresh;
        await inAct(() => {
            refresh?.();
            refresh?.();
        });
        expect(pulls).toBe(1);
        await advanceTimers(1500);
    });

    it("is not offered by a page without pull to refresh", async () => {
        await render(page(false));
        expect(usePageRefreshStore.getState().refresh).toBeUndefined();
    });

    it("is not offered by a page in the background", async () => {
        routerState.focused = false;
        await render(page(true));
        expect(usePageRefreshStore.getState().refresh).toBeUndefined();
    });

    it("goes when the page does", async () => {
        await render(page(true));
        await unmount();
        expect(usePageRefreshStore.getState().refresh).toBeUndefined();
    });
});
