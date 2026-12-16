import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { saveBase64File } from "@/utils/saveFile";

describe("saveBase64File", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("downloads the base64 file", async () => {
        const g = globalThis as unknown as {
            URL: { createObjectURL: unknown; revokeObjectURL: unknown };
            fetch: unknown;
        };
        g.URL.createObjectURL = jest.fn(() => "blob:report");
        g.URL.revokeObjectURL = jest.fn();
        g.fetch = jest.fn(async () => ({
            blob: async () => new Blob(["ABC"]),
        }));
        const click = jest
            .spyOn(HTMLAnchorElement.prototype, "click")
            .mockImplementation(() => undefined);
        let anchor: HTMLAnchorElement | undefined;
        click.mockImplementation(function (this: HTMLAnchorElement) {
            // the element the click was on
            // eslint-disable-next-line @typescript-eslint/no-this-alias
            anchor = this;
        });
        await saveBase64File("QUJD", "application/pdf", "report.pdf");
        expect(g.fetch).toHaveBeenCalledWith(
            "data:application/pdf;base64,QUJD"
        );
        expect(anchor?.download).toBe("report.pdf");
        expect(anchor?.href).toBe("blob:report");
    });
});
