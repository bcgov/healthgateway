import { afterEach, describe, expect, it } from "@jest/globals";

import { DevBanner, isProduction } from "@/components/site/DevBanner";
import { setBreakpoint } from "@/test/breakpointMock";
import { render, screen } from "@/test/ui";

describe("DevBanner", () => {
    it("keeps the web client's non-production text", async () => {
        setBreakpoint(1366);
        await render(<DevBanner />);
        expect(screen.getByText(/Non-production environment/)).toBeTruthy();
    });

    it("names the host it was loaded from, as the web client does", async () => {
        await render(<DevBanner />);
        expect(
            screen.getByText(globalThis.location.hostname.toLocaleUpperCase())
        ).toBeTruthy();
    });

    describe("production hosts, as the web client decides them", () => {
        const setDev = (value: boolean) =>
            Object.defineProperty(globalThis, "__DEV__", {
                configurable: true,
                writable: true,
                value,
            });

        afterEach(() => {
            setDev(true);
        });

        it.each([
            "HEALTHGATEWAY.GOV.BC.CA",
            "WWW.HEALTHGATEWAY.GOV.BC.CA",
            "CLASSIC.HEALTHGATEWAY.GOV.BC.CA",
            "SECURE.HEALTHGATEWAY.GOV.BC.CA",
            "LEGACY.HEALTHGATEWAY.GOV.BC.CA",
        ])("%s is production in a release build only", (host) => {
            setDev(false);
            expect(isProduction(host)).toBe(true);
            setDev(true);
            expect(isProduction(host)).toBe(false);
        });

        it.each([
            "DEV.HEALTHGATEWAY.GOV.BC.CA",
            "TEST.HEALTHGATEWAY.GOV.BC.CA",
            "LOCALHOST",
        ])("%s is not", (host) => {
            setDev(false);
            expect(isProduction(host)).toBe(false);
        });

        it("a release build keeps the banner on any other host", async () => {
            setDev(false);
            await render(<DevBanner />);
            expect(screen.getByText(/Non-production environment/)).toBeTruthy();
        });
    });
});
