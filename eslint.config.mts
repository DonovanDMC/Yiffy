import config from "@uwu-codes/eslint-config";
import { defineConfig } from "eslint/config";

export default defineConfig([
    // test/run.ts is a local scratch file, see .gitignore
    { ignores: ["dist/**", "test/run.ts", "lib/generated/**"] },
    ...config,
    {
        // keep acronyms like APIError whole
        files: ["lib/**/*"],
        rules: { "unicorn/filename-case": ["error", { cases: { camelCase: true, pascalCase: true }, ignore: [/[A-Z]{2,}/] }] },
    },
]);
