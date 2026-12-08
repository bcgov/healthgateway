import { Redirect } from "expo-router";

import { PageScroll } from "@/components/site/PageScroll";
import { useCaseInsensitiveRoute } from "@/hooks/useCaseInsensitiveRoute";
import { NotFoundView } from "@/views/errors/NotFoundView";

export default function NotFound() {
    // a link to a page in other letter case, e.g. /validateEmail/{key} for /ValidateEmail/{key}, goes on to the page
    const href = useCaseInsensitiveRoute();
    if (href) {
        return <Redirect href={href} />;
    }
    return (
        <PageScroll>
            <NotFoundView />
        </PageScroll>
    );
}
