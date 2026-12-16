export function getCardSelector(hdid) {
    return `[data-testid=dependent-card-${hdid}]`;
}

export function getTabButtonSelector(hdid, tab) {
    return `[data-testid=${tab}-tab-button-${hdid}]`;
}
