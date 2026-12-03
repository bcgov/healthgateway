import { describe, expect, it } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { textOfChildren } from "@/components/common/LiveRegion";

describe("LiveRegion", () => {
    it("reads the text out of nested elements for the announcement", () => {
        expect(
            textOfChildren(
                <AppText>
                    Displaying <AppText>1</AppText> to {3} out of{" "}
                    <AppText>3</AppText> records
                </AppText>
            )
        ).toBe("Displaying 1 to 3 out of 3 records");
    });
});
