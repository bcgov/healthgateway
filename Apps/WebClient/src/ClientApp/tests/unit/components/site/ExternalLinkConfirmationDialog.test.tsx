import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Linking } from "react-native";

import { ExternalLinkConfirmationDialog } from "@/components/site/ExternalLinkConfirmationDialog";
import {
    Action,
    Destination,
    Origin,
    Text,
    TrackedExternalUrl,
    Type,
} from "@/constants/tracking";
import { services } from "@/services/container";
import { press, render, screen } from "@/test/ui";

describe("ExternalLinkConfirmationDialog", () => {
    beforeEach(() => {
        jest.spyOn(services.tracking, "trackEvent").mockImplementation(
            () => undefined
        );
        jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("tracks a body link with the tracking values it is given", async () => {
        await render(
            <ExternalLinkConfirmationDialog
                visible
                trackingOrigin={Origin.OtherRecordSources}
                title="Do you want to open AccessMyHealth?"
                body={[
                    {
                        text: Text.AccessMyHealth,
                        trackingText: Text.AccessMyHealthDialogUrl,
                        trackingDestination: Destination.AccessMyHealth,
                        trackingType: Type.RecordSourceTile,
                        href: TrackedExternalUrl.AccessMyHealth,
                    },
                ]}
                onConfirm={() => undefined}
                onCancel={() => undefined}
            />
        );
        await press(
            screen.getByTestId("external-link-confirmation-dialog-link-0")
        );
        expect(services.tracking.trackEvent).toHaveBeenCalledWith({
            action: Action.ExternalLink,
            text: Text.AccessMyHealthDialogUrl,
            destination: Destination.AccessMyHealth,
            origin: Origin.OtherRecordSources,
            type: Type.RecordSourceTile,
            url: TrackedExternalUrl.AccessMyHealth,
        });
    });
});
