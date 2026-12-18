import { createSolidEslintConfig } from "@apadgett/standards/eslint-solid";

export default createSolidEslintConfig({
  files: ["src/solid/**/*.{ts,tsx}", "preview/**/*.{ts,tsx}"],
});
