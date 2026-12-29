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

export const count = (n: number): string => n.toLocaleString("en-US");

// Always in UTC, like the times that GitHub and npm report.
const dateFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  });
  return (date: Date | string) => format.format(new Date(date));
};

/** Dec 28, 2026 */
export const formatDate = dateFormat({ dateStyle: "medium" });

/** Dec 2026 */
export const formatMonth = dateFormat({ year: "numeric", month: "short" });
