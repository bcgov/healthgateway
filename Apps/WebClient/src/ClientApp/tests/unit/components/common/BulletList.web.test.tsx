import { describe, expect, it } from "@jest/globals";

import { BulletList, BulletListItem } from "@/components/common/BulletList";
import { render, screen, tagOf, textOf } from "@/test/ui";

describe("BulletList", () => {
    it("renders as a ul of li items, each with its bullet", async () => {
        await render(
            <BulletList testID="list">
                <BulletListItem testID="item">HealthLink BC</BulletListItem>
            </BulletList>
        );
        expect(tagOf(screen.getByTestId("list"))).toBe("ul");
        const item = screen.getByTestId("item");
        expect(tagOf(item)).toBe("li");
        expect(textOf(item)).toBe("•HealthLink BC");
    });
});
