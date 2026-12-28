/** Text that is already HTML. */
export class Html {
  constructor(readonly text: string) {}
  toString() {
    return this.text;
  }
}

type Value = Html | string | number | null | undefined | false | Value[];

/** Marks a string as HTML. Only for constants that we wrote ourselves. */
export const raw = (text: string) => new Html(text);

/** A template tag that escapes every value, unless it is HTML itself. */
export const html = (strings: TemplateStringsArray, ...values: Value[]) =>
  new Html(String.raw({ raw: strings }, ...values.map(render)));

const render = (value: Value): string => {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(render).join("");
  if (value === null || value === undefined || value === false) return "";
  return Bun.escapeHTML(value);
};
