// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const {
    allExtensions,
} = require("eslint-config-expo/flat/utils/extensions.js");
const eslintConfigPrettier = require("eslint-config-prettier/flat");
const simpleImportSort = require("eslint-plugin-simple-import-sort");
const typescriptEslint = require("@typescript-eslint/eslint-plugin");
const unusedImports = require("eslint-plugin-unused-imports");

// Presets come first and project overrides after, so the overrides take precedence.
module.exports = defineConfig([
    {
        // `*.web.*` files get Expo's web settings, which would lint tsconfig.web.json as code
        ignores: [
            "dist/*",
            "ios/*",
            "android/*",
            ".expo/*",
            "coverage/*",
            "tsconfig*.json",
        ],
    },
    expoConfig,
    {
        // `@/` imports resolve through the TypeScript resolver: like Expo's node resolver, it needs the platform
        // suffixes, as a split module (`X.web.ts` + `X.native.ts`) has no suffix-free file
        settings: {
            "import/resolver": { typescript: { extensions: allExtensions } },
        },
    },
    {
        files: ["**/*.ts", "**/*.tsx"], // TypeScript rules
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: module.path, // use this directory, not cwd, so linting works in ClientApp tests workspace folders
            },
        },
        rules: Object.assign(
            {},
            ...typescriptEslint.configs["flat/recommended-type-checked"].map(
                (config) => config.rules ?? {}
            )
        ),
    },
    eslintConfigPrettier,
    {
        rules: { curly: ["error", "all"] }, // ensure consistent control flow brace format
    },
    {
        plugins: { "unused-imports": unusedImports },
        rules: {
            // unused-imports/no-unused-vars replaces both
            "no-unused-vars": "off",
            "@typescript-eslint/no-unused-vars": "off",
            "unused-imports/no-unused-imports": "warn",
            "unused-imports/no-unused-vars": [
                "warn",
                {
                    vars: "all",
                    args: "after-used",
                    argsIgnorePattern: "^_",
                    ignoreRestSiblings: true,
                },
            ],
        },
    },
    {
        plugins: { "simple-import-sort": simpleImportSort },
        rules: {
            "simple-import-sort/imports": "error",
            "simple-import-sort/exports": "error",
        },
    },
    {
        // async mocks and expect(obj.method) are normal in tests
        files: ["tests/unit/**/*.ts", "tests/unit/**/*.tsx"],
        rules: {
            "@typescript-eslint/require-await": "off",
            "@typescript-eslint/unbound-method": "off",
        },
    },
]);
