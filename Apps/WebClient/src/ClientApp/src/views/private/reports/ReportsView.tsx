import { View } from "react-native";

import { PageTitle } from "@/components/common";
import { Breadcrumb } from "@/components/site/Breadcrumb";
import { OfflineNotice } from "@/components/site/OfflineNotice";
import { PageTitles } from "@/constants/pageTitles";
import { Path } from "@/constants/path";
import {
    selectIsLive,
    useConnectivityStore,
} from "@/stores/connectivity.store";
import { useUserStore } from "@/stores/user.store";

import { ReportsComponent } from "./ReportsComponent";

/** Port of ReportsView.vue */
export function ReportsView() {
    const hdid = useUserStore((s) => s.user.hdid);
    const isLive = useConnectivityStore(selectIsLive);
    return (
        <View>
            <Breadcrumb
                items={[
                    {
                        text: PageTitles.Download,
                        to: Path.Reports,
                        active: true,
                        testId: "breadcrumb-download-records",
                    },
                ]}
            />
            <PageTitle title={PageTitles.Download} />
            {isLive ? (
                <ReportsComponent hdid={hdid} />
            ) : (
                <OfflineNotice testID="downloadOfflineNotice">
                    {
                        "Downloads aren't available right now. Health Gateway creates your reports, so this page needs a connection and a working login."
                    }
                </OfflineNotice>
            )}
        </View>
    );
}
