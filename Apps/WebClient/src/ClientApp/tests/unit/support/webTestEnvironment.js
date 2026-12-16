const { TestEnvironment } = require("jest-environment-jsdom");

/**
 * jsdom, plus the parts of a browser it leaves out that the app uses (the fetch API, taken from Node), and Node's
 * `setImmediate`, which tests use to let pending promises settle.
 */
class WebTestEnvironment extends TestEnvironment {
    constructor(config, context) {
        super(config, context);
        for (const name of [
            "fetch",
            "Request",
            "Response",
            "Headers",
            "setImmediate",
            "clearImmediate",
        ]) {
            this.global[name] ??= globalThis[name];
        }
    }
}

module.exports = WebTestEnvironment;
