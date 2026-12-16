import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { useSessionRecovery } from "@/hooks/useSessionRecovery";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { probeService, recoverSession } from "@/stores/sessionRecovery";
import { advanceTimers, inAct, renderHook, unmount } from "@/test/ui";

jest.mock("@/stores/sessionRecovery", () => ({
    recoverSession: jest.fn(async () => undefined),
    probeService: jest.fn(async () => undefined),
}));

describe("useSessionRecovery", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        useConnectivityStore.setState({
            isOnline: true,
            serviceUnavailable: false,
        });
    });

    afterEach(async () => {
        await unmount();
        jest.useRealTimers();
    });

    it("recovers the session once the connection is back, not before", async () => {
        useConnectivityStore.setState({ isOnline: false });
        await renderHook(() => useSessionRecovery());
        expect(recoverSession).not.toHaveBeenCalled();
        await inAct(() => useConnectivityStore.setState({ isOnline: true }));
        expect(recoverSession).toHaveBeenCalledTimes(1);
    });

    it("asks Health Gateway every 30 seconds while it is down and the device is online", async () => {
        useConnectivityStore.setState({ serviceUnavailable: true });
        await renderHook(() => useSessionRecovery());
        await advanceTimers(30000);
        expect(probeService).toHaveBeenCalledTimes(1);
        await inAct(() => useConnectivityStore.setState({ isOnline: false }));
        await advanceTimers(60000);
        expect(probeService).toHaveBeenCalledTimes(1);
    });
});
