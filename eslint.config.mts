import config from "@uwu-codes/eslint-config";
import { defineConfig } from "eslint/config";
import globals from "globals";

export default defineConfig([
    // test/run.ts is a local scratch file, see .gitignore
    { ignores: ["dist/**", "test/run.ts", "lib/generated/**"] },
    ...config,
    {
        // keep acronyms like APIError whole
        files: ["lib/**/*"],
        rules: { "unicorn/filename-case": ["error", { cases: { camelCase: true, pascalCase: true }, ignore: [/[A-Z]{2,}/] }] },
    },
    { files: ["scripts/**/*"], languageOptions: { globals: globals.node } },
]);
