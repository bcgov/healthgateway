import { NotFoundView } from "@/views/errors/NotFoundView";

/** Web: device security is native only (`SecurityView.native.tsx`), so its address is not found. */
export function SecurityView() {
    return <NotFoundView />;
}
