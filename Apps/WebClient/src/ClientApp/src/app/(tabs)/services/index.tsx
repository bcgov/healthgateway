import { LazyTab } from "@/components/site/LazyTab";
import { PageScroll } from "@/components/site/PageScroll";
import { ServicesView } from "@/views/private/services/ServicesView";

export default function Services() {
    return (
        <PageScroll refreshable>
            <LazyTab>
                <ServicesView />
            </LazyTab>
        </PageScroll>
    );
}
