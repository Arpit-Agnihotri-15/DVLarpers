import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
import accessibility from "eslint-plugin-jsx-a11y";

export default [
  ...next,
  ...typescript,
  {
    files: ["src/**/*.tsx"],
    rules: accessibility.flatConfigs.recommended.rules,
  },
];
