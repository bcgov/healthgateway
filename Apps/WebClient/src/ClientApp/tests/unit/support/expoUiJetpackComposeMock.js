/* global jest */
/**
 * Compose's `TooltipBox` shows its tooltip only between the ref's `show()` and `dismiss()`. jest-expo's native view mock
 * has neither method and renders every slot at once, so `TooltipBox` here gives the ref both and leaves out the tooltip
 * until it is shown.
 */
const {
    Children,
    createElement,
    useImperativeHandle,
    useState,
} = require("react");

const actual = jest.requireActual("@expo/ui/jetpack-compose");

const isTooltip = (child) =>
    child?.type === actual.TooltipBox.RichTooltip ||
    child?.type === actual.TooltipBox.PlainTooltip;

function TooltipBox({ ref, children, ...props }) {
    const [shown, setShown] = useState(false);
    useImperativeHandle(ref, () => ({
        show: () => {
            setShown(true);
            return Promise.resolve();
        },
        dismiss: () => {
            setShown(false);
            return Promise.resolve();
        },
    }));
    return createElement(
        actual.TooltipBox,
        props,
        Children.map(children, (child) =>
            isTooltip(child) && !shown ? null : child
        )
    );
}
TooltipBox.PlainTooltip = actual.TooltipBox.PlainTooltip;
TooltipBox.RichTooltip = actual.TooltipBox.RichTooltip;

module.exports = { ...actual, TooltipBox };
