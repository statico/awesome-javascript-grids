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

/** 0.4 -> "+40%" */
export const change = (ratio: number): string =>
  ratio.toLocaleString("en-US", {
    style: "percent",
    signDisplay: "exceptZero",
  });

/** 0.996 -> "99%", because 100% would mean all of them. */
export const percent = (ratio: number): string => `${Math.floor(ratio * 100)}%`;

export const count = (n: number): string => n.toLocaleString("en-US");

// Always in UTC, like the times that GitHub and npm report.
const dateFormat =
  (options: Intl.DateTimeFormatOptions) => (date: Date | string) =>
    new Date(date).toLocaleString("en-US", { ...options, timeZone: "UTC" });

/** Dec 28, 2026 */
export const formatDate = dateFormat({ dateStyle: "medium" });

/** Dec 2026 */
export const formatMonth = dateFormat({ year: "numeric", month: "short" });
