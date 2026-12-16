import { PageScroll } from "@/components/site/PageScroll";
import { DependentsView } from "@/views/private/dependents/DependentsView";

export default function Dependents() {
    return (
        <PageScroll refreshable>
            <DependentsView />
        </PageScroll>
    );
}
