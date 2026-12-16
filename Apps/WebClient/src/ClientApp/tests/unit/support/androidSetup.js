/* global jest, __dirname */
const path = require("path");

const expoUiModule = path.join(
    __dirname,
    "../../../node_modules/@expo/ui/build/jetpack-compose/ExpoUIModule.js"
);

// Android project only. jest-expo's mock of the ExpoUI native module has no Material palette, which every Compose `Host`
// reads as it renders.
jest.doMock(expoUiModule, () => {
    const { ExpoUIModule } = jest.requireActual(expoUiModule);
    return {
        ExpoUIModule: new Proxy(ExpoUIModule, {
            get: (target, key) =>
                key === "getMaterialColors" ? () => ({}) : target[key],
        }),
    };
});

// Compose's tooltip shows its content only between show() and dismiss(): see expoUiJetpackComposeMock.
jest.mock("@expo/ui/jetpack-compose", () =>
    require("./expoUiJetpackComposeMock")
);
