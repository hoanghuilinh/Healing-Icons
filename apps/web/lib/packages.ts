// npm entry points shown in code snippets, per framework.
export const PACKAGES = {
  react: "@healing-icons/react",
  vue: "@healing-icons/vue",
  svg: "healing-icons",
} as const;

export const importPath = (framework: "react" | "vue", style: string) => `${PACKAGES[framework]}/${style}`;

/** "arrow-left" -> "ArrowLeftIcon"; names starting with a digit become "Icon2fa". */
export const componentName = (name: string) => {
  const pascal = name
    .split("-")
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("");
  return /^\d/.test(pascal) ? `Icon${pascal}` : `${pascal}Icon`;
};
