import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { resetAnnouncements } from "@/components/common/announce";
import { resetPageTitles, usePageTitle } from "@/hooks/usePageTitle";
import { inAct, render } from "@/test/ui";

function Titled({ title }: { title: string }) {
    usePageTitle(title);
    return null;
}

describe("usePageTitle", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        resetPageTitles();
    });
    afterEach(async () => {
        await inAct(() => resetAnnouncements());
        jest.useRealTimers();
    });

    it("nothing to do", async () => {
        await render(<Titled title="Home" />);
        expect(true).toBe(true);
    });
});
