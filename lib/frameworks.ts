export const FrameworkTitles = {
  vanilla: "No framework",
  react: "React",
  svelte: "Svelte",
  vue: "Vue.js",
  angular: "Angular",
  solid: "SolidJS",
  ember: "Ember.js",
  jquery: "jQuery",
};

export type FrameworkName = keyof typeof FrameworkTitles;

/** In display order. */
export const FrameworkNames = Object.keys(FrameworkTitles) as FrameworkName[];
