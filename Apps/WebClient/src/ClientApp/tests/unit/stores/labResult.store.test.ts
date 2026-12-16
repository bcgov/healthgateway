import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { ActionType } from "@/constants/actionType";
import { LoadStatus } from "@/models/datasetState";
import { services } from "@/services/container";
import { useErrorStore } from "@/stores/error.store";
import {
    selectLabResults,
    selectLabResultsAreQueued,
    useLabResultStore,
} from "@/stores/labResult.store";
import {
    laboratoryOrdersFixture,
    requestResult,
    resetStores,
    startSignedIn,
} from "@/test/fixtures";

describe("lab result store (stores/labResult.ts port)", () => {
    beforeEach(() => {
        startSignedIn();
    });
    afterEach(() => {
        jest.useRealTimers();
        resetStores();
        jest.restoreAllMocks();
    });

    it("stores loaded orders with the queued flag", async () => {
        jest.spyOn(
            services.laboratory,
            "getLaboratoryOrders"
        ).mockResolvedValue(
            requestResult({
                loaded: true,
                queued: true,
                retryin: 0,
                orders: laboratoryOrdersFixture(),
            })
        );
        await useLabResultStore.getState().retrieveLabResults("H1");
        expect(
            selectLabResults("H1")(useLabResultStore.getState())
        ).toHaveLength(1);
        expect(
            selectLabResultsAreQueued("H1")(useLabResultStore.getState())
        ).toBe(true);
        expect(services.tracking.trackEvent).toHaveBeenCalled();
    });

    it("REFRESH: keeps the partial orders as loading and re-queries after retryin", async () => {
        jest.useFakeTimers();
        const get = jest
            .spyOn(services.laboratory, "getLaboratoryOrders")
            .mockResolvedValueOnce(
                requestResult(
                    { loaded: false, queued: false, retryin: 5000, orders: [] },
                    2,
                    {
                        errorCode: "x",
                        traceId: "t",
                        actionCode: ActionType.Refresh,
                    }
                )
            )
            .mockResolvedValueOnce(
                requestResult({
                    loaded: true,
                    queued: false,
                    retryin: 0,
                    orders: laboratoryOrdersFixture(),
                })
            );
        await useLabResultStore.getState().retrieveLabResults("H1");
        expect(useLabResultStore.getState().states.H1.status).toBe(
            LoadStatus.REQUESTED
        );
        await jest.advanceTimersByTimeAsync(5000);
        expect(get).toHaveBeenCalledTimes(2);
        expect(useLabResultStore.getState().states.H1.status).toBe(
            LoadStatus.LOADED
        );
    });

    describe("while PHSA refreshes", () => {
        const refreshing = (retryin: number) =>
            requestResult(
                { loaded: false, queued: false, retryin, orders: [] },
                2,
                { errorCode: "x", traceId: "t", actionCode: ActionType.Refresh }
            );
        const loaded = () =>
            requestResult({
                loaded: true,
                queued: false,
                retryin: 0,
                orders: laboratoryOrdersFixture(),
            });

        beforeEach(() => {
            jest.useFakeTimers();
        });

        it("one person's retry doesn't cancel another's", async () => {
            const get = jest
                .spyOn(services.laboratory, "getLaboratoryOrders")
                .mockImplementation(async (hdid) =>
                    get.mock.calls.filter(([h]) => h === hdid).length === 1
                        ? refreshing(hdid === "H1" ? 5000 : 3000)
                        : loaded()
                );
            const store = useLabResultStore.getState();
            await store.retrieveLabResults("H1");
            await store.retrieveLabResults("D1");
            await jest.advanceTimersByTimeAsync(5000);
            expect(get).toHaveBeenCalledTimes(4);
            const { states } = useLabResultStore.getState();
            expect(states.H1.status).toBe(LoadStatus.LOADED);
            expect(states.D1.status).toBe(LoadStatus.LOADED);
        });

        it("whenRefreshSettled waits through each re-query until the results load", async () => {
            jest.spyOn(services.laboratory, "getLaboratoryOrders")
                .mockResolvedValueOnce(refreshing(5000))
                .mockResolvedValueOnce(refreshing(5000))
                .mockResolvedValueOnce(loaded());
            const store = useLabResultStore.getState();
            expect(store.whenRefreshSettled("H1")).toBeUndefined();
            await store.retrieveLabResults("H1");
            let settled = false;
            void store.whenRefreshSettled("H1")?.then(() => (settled = true));
            await jest.advanceTimersByTimeAsync(5000);
            expect(settled).toBe(false);
            await jest.advanceTimersByTimeAsync(5000);
            expect(settled).toBe(true);
            expect(useLabResultStore.getState().states.H1.status).toBe(
                LoadStatus.LOADED
            );
            expect(store.whenRefreshSettled("H1")).toBeUndefined();
        });

        it("results loaded some other way end the wait, and the re-query", async () => {
            const get = jest
                .spyOn(services.laboratory, "getLaboratoryOrders")
                .mockResolvedValueOnce(refreshing(5000))
                .mockResolvedValueOnce(loaded());
            const store = useLabResultStore.getState();
            await store.retrieveLabResults("H1");
            const settled = store.whenRefreshSettled("H1");
            // a page asking again before the re-query: still REQUESTED, so it fetches
            await store.retrieveLabResults("H1");
            await settled;
            await jest.advanceTimersByTimeAsync(5000);
            expect(get).toHaveBeenCalledTimes(2);
        });

        it("logging out ends the wait and the re-query", async () => {
            const get = jest
                .spyOn(services.laboratory, "getLaboratoryOrders")
                .mockResolvedValue(refreshing(5000));
            await useLabResultStore.getState().retrieveLabResults("H1");
            const settled = useLabResultStore
                .getState()
                .whenRefreshSettled("H1");
            useLabResultStore.getState().reset();
            await settled;
            await jest.advanceTimersByTimeAsync(5000);
            expect(get).toHaveBeenCalledTimes(1);
        });
    });

    it("an error result throws and banners 'Unable to retrieve laboratory results'", async () => {
        jest.spyOn(
            services.laboratory,
            "getLaboratoryOrders"
        ).mockResolvedValue(
            requestResult(
                { loaded: false, queued: false, retryin: 0, orders: [] },
                0,
                { errorCode: "E", traceId: "t1", resultMessage: "bad" }
            )
        );
        await expect(
            useLabResultStore.getState().retrieveLabResults("H1")
        ).rejects.toThrow("bad");
        expect(useErrorStore.getState().errors[0].title).toBe(
            "Unable to retrieve laboratory results"
        );
    });
});
