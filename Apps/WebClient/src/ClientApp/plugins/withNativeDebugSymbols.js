// Plain CommonJS on purpose: Expo's config loader transpiles app.config.ts itself but resolves the modules it
// imports with Node's require, so a nested .ts file is "not found" from the build scripts.
const { withAppBuildGradle } = require("expo/config-plugins");

const ReleaseBlock = /(buildTypes\s*\{[\s\S]*?\n([ \t]*)release\s*\{[^\n]*\n)/;

/**
 * Puts the native libraries' symbol tables in release app bundles (BUNDLE-METADATA), which the Android workflow
 * uploads to Play Console so it can name the functions in native crashes and ANRs. AGP 9 already uses SYMBOL_TABLE for
 * release builds when nothing is set; this pins it so a change of default can't drop them. They aren't in what
 * devices download, and the APK isn't affected. SYMBOL_TABLE gives function names; FULL would add line numbers at
 * several times the size. Prebuild regenerates `android/`, so the setting is applied here rather than edited by hand.
 * @type {import("expo/config-plugins").ConfigPlugin}
 */
const withNativeDebugSymbols = (config) =>
    withAppBuildGradle(config, (c) => {
        if (c.modResults.language !== "groovy") {
            throw new Error(
                "withNativeDebugSymbols: android/app/build.gradle is not Groovy"
            );
        }
        const contents = c.modResults.contents;
        if (contents.includes("debugSymbolLevel")) {
            return c;
        }
        if (!ReleaseBlock.test(contents)) {
            throw new Error(
                "withNativeDebugSymbols: no release block under buildTypes in android/app/build.gradle"
            );
        }
        c.modResults.contents = contents.replace(
            ReleaseBlock,
            (match, _block, indent) =>
                `${match}${indent}    ndk {\n${indent}        debugSymbolLevel 'SYMBOL_TABLE'\n${indent}    }\n`
        );
        return c;
    });

module.exports = withNativeDebugSymbols;
