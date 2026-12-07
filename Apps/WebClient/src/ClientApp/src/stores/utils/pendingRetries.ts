interface PendingRetry {
    timer: ReturnType<typeof setTimeout>;
    /** Resolves when this retry has run, or was cancelled or replaced. */
    done: Promise<void>;
    finish: () => void;
}

/**
 * PHSA's "refresh in progress": a store keeps what came back and asks again after `retryin`. One retry per person, so one
 * person's never cancels another's. `whenSettled` lets the saved copy wait for the answer, rather than count the first,
 * unfinished one as a failed sync.
 */
export function pendingRetries() {
    const retries = new Map<string, PendingRetry>();

    const cancel = (key: string) => {
        const retry = retries.get(key);
        if (retry) {
            clearTimeout(retry.timer);
            retries.delete(key);
            retry.finish();
        }
    };

    return {
        /** Runs `retry` after `delayMs`, in place of any retry already waiting for `key`. */
        schedule(key: string, delayMs: number, retry: () => Promise<unknown>) {
            cancel(key);
            let finish: () => void = () => undefined;
            const done = new Promise<void>((resolve) => {
                finish = resolve;
            });
            const entry: PendingRetry = {
                timer: setTimeout(() => {
                    // still pending while it runs: its answer may schedule the next one, which replaces it
                    const ended = () => {
                        if (retries.get(key) === entry) {
                            retries.delete(key);
                        }
                        entry.finish();
                    };
                    // a callback that throws still ends its retry
                    Promise.resolve().then(retry).then(ended, ended);
                }, delayMs),
                done,
                finish,
            };
            retries.set(key, entry);
        },
        /** The records came in some other way: nothing more to wait for. */
        cancel,
        /**
         * Undefined when no retry is waiting or running for `key`. Otherwise resolves once there is none, following each
         * retry that schedules another.
         */
        whenSettled(key: string): Promise<void> | undefined {
            if (!retries.has(key)) {
                return undefined;
            }
            return (async () => {
                for (
                    let retry = retries.get(key);
                    retry;
                    retry = retries.get(key)
                ) {
                    await retry.done;
                }
            })();
        },
        /** Logged out: nothing waits on, or re-queries for, whoever was here. */
        clear() {
            [...retries.keys()].forEach(cancel);
        },
    };
}
