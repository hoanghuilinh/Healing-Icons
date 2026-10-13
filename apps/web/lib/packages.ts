// npm packages per framework, in the order the site lists them.
export const FRAMEWORKS = [
  { id: "react", label: "React", short: "React", pkg: "@healing-icons/react" },
  { id: "vue", label: "Vue", short: "Vue", pkg: "@healing-icons/vue" },
  { id: "svelte", label: "Svelte", short: "Svelte", pkg: "@healing-icons/svelte" },
  { id: "angular", label: "Angular", short: "Angular", pkg: "@healing-icons/angular" },
  { id: "react-native", label: "React Native", short: "RN", pkg: "@healing-icons/react-native" },
  { id: "elements", label: "Web Component", short: "HTML", pkg: "@healing-icons/elements" },
  { id: "svg", label: "SVG", short: "SVG", pkg: "healing-icons" },
] as const;

export type Framework = (typeof FRAMEWORKS)[number]["id"];

export const PACKAGES = Object.fromEntries(FRAMEWORKS.map((f) => [f.id, f.pkg])) as Record<Framework, string>;

/** Shell command that installs a framework's package. */
export const installCommand = (framework: Framework) =>
  framework === "react-native" ? `npm install ${PACKAGES[framework]} react-native-svg` : `npm install ${PACKAGES[framework]}`;

/** "arrow-left" -> "ArrowLeftIcon"; names starting with a digit become "Icon2fa". */
export const componentName = (name: string) => {
  const pascal = name
    .split("-")
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("");
  return /^\d/.test(pascal) ? `Icon${pascal}` : `${pascal}Icon`;
};
