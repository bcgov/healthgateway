import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { fireEvent } from "@testing-library/react-native";
import { act } from "react";

import { ProtectiveWordDialog } from "@/components/site/ProtectiveWordDialog";
import { LoadStatus } from "@/models/datasetState";
import { services } from "@/services/container";
import { useMedicationStore } from "@/stores/medication.store";
import {
    medicationStatementsFixture,
    requestResult,
    resetStores,
    startSignedIn,
    updateStores,
} from "@/test/fixtures";
import { changeText, render, screen } from "@/test/ui";

const protectedState = (attempts: number) =>
    updateStores(() =>
        useMedicationStore.setState({
            states: {
                HDID1: {
                    data: [],
                    status: LoadStatus.PROTECTED,
                    statusMessage: "",
                    protectiveWordAttempts: attempts,
                },
            },
        })
    );

describe("ProtectiveWordDialog (ProtectiveWordComponent.vue port)", () => {
    beforeEach(() => {
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("the field takes the cursor, and the return key submits the word (nothing while it is empty)", async () => {
        protectedState(1);
        const get = jest
            .spyOn(services.medication, "getPatientMedicationStatements")
            .mockResolvedValue(requestResult(medicationStatementsFixture()));
        await render(<ProtectiveWordDialog hdid="HDID1" />);
        const input = screen.getByTestId("protectiveWordInput");
        // and the field takes the cursor as the dialog opens
        expect(input.props.autoFocus).toBe(true);
        await act(async () => {
            await fireEvent(input, "submitEditing");
        });
        expect(get).not.toHaveBeenCalled();
        await changeText(input, "word");
        await act(async () => {
            await fireEvent(input, "submitEditing");
        });
        expect(get).toHaveBeenCalledWith("HDID1", "word");
    });
});
