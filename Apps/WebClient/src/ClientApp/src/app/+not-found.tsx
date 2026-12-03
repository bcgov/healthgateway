import { PageScroll } from "@/components/site/PageScroll";
import { NotFoundView } from "@/views/errors/NotFoundView";

export default function NotFound() {
    return (
        <PageScroll>
            <NotFoundView />
        </PageScroll>
    );
}
