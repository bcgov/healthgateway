import { describe, expect, it, jest } from "@jest/globals";
import { Platform, Pressable, Text } from "react-native";

import { HgMenu } from "@/components/common/HgMenu";
import { press, render, screen, waitFor } from "@/test/ui";

describe("HgMenu (v-menu port)", () => {
    it("opens from its activator and runs the chosen item, then closes", async () => {
        const pdf = jest.fn();
        await render(
            <HgMenu
                testID="menu"
                items={[
                    { title: "PDF", testID: "pdf", onPress: pdf },
                    { title: "CSV", onPress: () => undefined },
                ]}
            >
                {(open) => (
                    <Pressable testID="activator" onPress={open}>
                        <Text>Download Record</Text>
                    </Pressable>
                )}
            </HgMenu>
        );
        expect(screen.queryByTestId("menu")).toBeNull();
        await press(screen.getByTestId("activator"));
        await waitFor(() => expect(screen.getByTestId("menu")).toBeTruthy());
        await press(screen.getByTestId("pdf"));
        expect(pdf).toHaveBeenCalled();
        // web unmounts the modal when its fade-out animation ends, which jsdom never fires
        if (Platform.OS !== "web") {
            expect(screen.queryByTestId("menu")).toBeNull();
        }
    });
});
