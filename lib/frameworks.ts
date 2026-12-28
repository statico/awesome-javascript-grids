export const FrameworkTitles = {
  react: "React",
  svelte: "Svelte",
  vue: "Vue.js",
  angular: "Angular",
  solid: "SolidJS",
  qwik: "Qwik",
  lit: "Lit",
  ember: "Ember.js",
  jquery: "jQuery",
  vanilla: "Vanilla JavaScript (no framework)",
};

export type FrameworkName = keyof typeof FrameworkTitles;

/** In display order. */
export const FrameworkNames = Object.keys(FrameworkTitles) as FrameworkName[];
