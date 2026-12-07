import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { pendingRetries } from "@/stores/utils/pendingRetries";

/** Whether `promise` has resolved, without waiting for it. */
const tracked = (promise: Promise<void> | undefined) => {
    const state = { settled: false };
    void promise?.then(() => (state.settled = true));
    return state;
};

describe("pendingRetries", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });

    it("runs the retry after its delay, and has nothing to wait for before or after", async () => {
        const retries = pendingRetries();
        const retry = jest.fn(async () => undefined);
        expect(retries.whenSettled("H1")).toBeUndefined();
        retries.schedule("H1", 1000, retry);
        const wait = tracked(retries.whenSettled("H1"));
        await jest.advanceTimersByTimeAsync(999);
        expect(retry).not.toHaveBeenCalled();
        expect(wait.settled).toBe(false);
        await jest.advanceTimersByTimeAsync(1);
        expect(retry).toHaveBeenCalledTimes(1);
        expect(wait.settled).toBe(true);
        expect(retries.whenSettled("H1")).toBeUndefined();
    });

    it("waits through a chain: each retry that schedules the next", async () => {
        const retries = pendingRetries();
        let runs = 0;
        const retry = async () => {
            runs += 1;
            if (runs < 3) {
                retries.schedule("H1", 1000, retry);
            }
        };
        retries.schedule("H1", 1000, retry);
        const wait = tracked(retries.whenSettled("H1"));
        await jest.advanceTimersByTimeAsync(2000);
        expect(runs).toBe(2);
        expect(wait.settled).toBe(false);
        await jest.advanceTimersByTimeAsync(1000);
        expect(runs).toBe(3);
        expect(wait.settled).toBe(true);
    });

    it("is still pending while its retry runs", async () => {
        const retries = pendingRetries();
        let answer: () => void = () => undefined;
        retries.schedule(
            "H1",
            1000,
            () => new Promise<void>((resolve) => (answer = resolve))
        );
        await jest.advanceTimersByTimeAsync(1000);
        const wait = tracked(retries.whenSettled("H1"));
        await jest.advanceTimersByTimeAsync(0);
        expect(wait.settled).toBe(false);
        answer();
        await jest.advanceTimersByTimeAsync(0);
        expect(wait.settled).toBe(true);
    });

    it("a new schedule replaces the waiting one: only the new retry runs", async () => {
        const retries = pendingRetries();
        const first = jest.fn(async () => undefined);
        const second = jest.fn(async () => undefined);
        retries.schedule("H1", 1000, first);
        const wait = tracked(retries.whenSettled("H1"));
        retries.schedule("H1", 3000, second);
        await jest.advanceTimersByTimeAsync(1000);
        expect(first).not.toHaveBeenCalled();
        expect(wait.settled).toBe(false);
        await jest.advanceTimersByTimeAsync(2000);
        expect(second).toHaveBeenCalledTimes(1);
        expect(wait.settled).toBe(true);
    });

    it.each([
        ["rejects", () => Promise.reject(new Error("down"))],
        [
            "throws before returning a promise",
            () => {
                throw new Error("down");
            },
        ],
    ])("settles when the retry %s", async (_, retry) => {
        const retries = pendingRetries();
        retries.schedule("H1", 1000, retry);
        const wait = tracked(retries.whenSettled("H1"));
        await jest.advanceTimersByTimeAsync(1000);
        expect(wait.settled).toBe(true);
        expect(retries.whenSettled("H1")).toBeUndefined();
    });

    it("cancel ends the wait, and the retry never runs", async () => {
        const retries = pendingRetries();
        const retry = jest.fn(async () => undefined);
        retries.schedule("H1", 1000, retry);
        const wait = tracked(retries.whenSettled("H1"));
        retries.cancel("H1");
        await jest.advanceTimersByTimeAsync(0);
        expect(wait.settled).toBe(true);
        await jest.advanceTimersByTimeAsync(1000);
        expect(retry).not.toHaveBeenCalled();
    });

    it("clear ends everyone's waits, and no retry runs", async () => {
        const retries = pendingRetries();
        const retry = jest.fn(async () => undefined);
        retries.schedule("H1", 1000, retry);
        retries.schedule("D1", 1000, retry);
        const waits = [
            tracked(retries.whenSettled("H1")),
            tracked(retries.whenSettled("D1")),
        ];
        retries.clear();
        await jest.advanceTimersByTimeAsync(1000);
        expect(waits.map((w) => w.settled)).toEqual([true, true]);
        expect(retry).not.toHaveBeenCalled();
        expect(retries.whenSettled("H1")).toBeUndefined();
    });

    it("two people's retries are their own: one doesn't replace or settle the other", async () => {
        const retries = pendingRetries();
        const forUser = jest.fn(async () => undefined);
        const forDependent = jest.fn(async () => undefined);
        retries.schedule("H1", 3000, forUser);
        retries.schedule("D1", 1000, forDependent);
        const user = tracked(retries.whenSettled("H1"));
        const dependent = tracked(retries.whenSettled("D1"));
        await jest.advanceTimersByTimeAsync(1000);
        expect(forDependent).toHaveBeenCalledTimes(1);
        expect(dependent.settled).toBe(true);
        expect(user.settled).toBe(false);
        retries.cancel("D1");
        await jest.advanceTimersByTimeAsync(2000);
        expect(forUser).toHaveBeenCalledTimes(1);
        expect(user.settled).toBe(true);
    });
});
