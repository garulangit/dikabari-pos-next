import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["**/dist/**", "**/.wrangler/**"] },
  ...ts.configs.recommended,
  { rules: { "no-constant-condition": "error", "no-debugger": "error" } },
);
