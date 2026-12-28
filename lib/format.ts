// Formatting shared by the HTML and Markdown pages.

const UNITS = ["B", "kB", "MB", "GB"];

const round = (n: number) => Math.round(n * 100) / 100;

/** 8724612 -> "8.72 MB" */
export const filesize = (bytes: number): string => {
  let unit = 0;
  while (round(bytes) >= 1000 && unit < UNITS.length - 1) {
    bytes /= 1000;
    unit++;
  }
  return `${round(bytes)} ${UNITS[unit]}`;
};

/** 8724612 -> "8,724,612" */
export const count = (n: number): string => n.toLocaleString("en-US");
