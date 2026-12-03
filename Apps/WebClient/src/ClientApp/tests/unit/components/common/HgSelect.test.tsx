import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { HgSelect } from "@/components/common/HgSelect";
import { press, render, screen } from "@/test/ui";

const items = [
    { title: "One", value: "1" },
    { title: "Two", value: "2" },
];

function Multi({ onChange }: { onChange: (v: string[]) => void }) {
    const [value, setValue] = useState<string[]>([]);
    return (
        <HgSelect
            multiple
            testID="s"
            hint="Pick"
            items={items}
            value={value}
            onChange={(v) => {
                setValue(v);
                onChange(v);
            }}
        />
    );
}

describe("HgSelect (v-select)", () => {
    it("shows the label until a value is chosen, then reports the pick and shows its title", async () => {
        const onChange = jest.fn();
        await render(
            <HgSelect
                testID="s"
                label="Record Type"
                items={items}
                value={undefined}
                onChange={onChange}
            />
        );
        expect(screen.getByText("Record Type")).toBeTruthy();
        await press(screen.getByTestId("s"));
        await press(screen.getByText("Two"));
        expect(onChange).toHaveBeenCalledWith("2");

        await render(
            <HgSelect
                testID="s"
                label="Record Type"
                items={items}
                value="1"
                onChange={onChange}
            />
        );
        expect(screen.getByText("One")).toBeTruthy();
    });

    it("toggles values in a multi-select", async () => {
        const onChange = jest.fn();
        await render(<Multi onChange={onChange} />);
        await press(screen.getByTestId("s"));
        await press(screen.getByText("One"));
        expect(onChange).toHaveBeenLastCalledWith(["1"]);
    });

    it("does not open while disabled", async () => {
        await render(
            <HgSelect
                testID="s"
                hint="Pick"
                disabled
                items={items}
                value={undefined}
                onChange={() => undefined}
            />
        );
        await press(screen.getByTestId("s"));
        expect(screen.queryByText("One")).toBeNull();
    });
});
