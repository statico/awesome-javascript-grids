import { type FeatureName, Features } from "./lib/features.ts";
import { promptFor } from "./lib/prompt.ts";
import {
  isUnmaintained,
  matches,
  resultsText,
  SortOptions,
} from "./lib/sorting.ts";

// Makes the home page interactive. The build has already rendered every card
// and table row in the default order, so this only moves, hides and labels
// them.

const root = document.documentElement;
const byId = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const all = <T extends Element>(
  selector: string,
  parent: ParentNode = document,
) => [...parent.querySelectorAll<T>(selector)];
const closest = (event: Event, selector: string) =>
  (event.target as Element).closest?.<HTMLElement>(selector);

// Filters

const cards = byId("cards");
const table = byId("table");
const rows = table.querySelector("tbody")!;
const rowList = [...rows.children];
const hideUnmaintained = byId<HTMLInputElement>("hide-unmaintained");
const checkboxes = all<HTMLInputElement>("input[name=feature]");

const items = all<HTMLElement>(".card").map((card, i) => ({
  card,
  row: rowList[i] as HTMLElement,
  github: { stars: Number(card.dataset.stars) },
  npm: { downloads: Number(card.dataset.downloads) },
  status: { name: card.dataset.status! },
  license: card.dataset.license!,
  frameworks: card.dataset.frameworks!.split(" "),
  features: all<HTMLElement>("[data-feature]", card)
    .filter((feature) => !feature.querySelector(".times"))
    .map((feature) => feature.dataset.feature!),
}));

// The names of the buttons that set them.
const state = {
  framework: "",
  license: "",
  sort: SortOptions[0].key as string,
  view: "cards",
};

const setLabel = (id: string, text: string) => {
  document.querySelector(`#${id}-label .long`)!.textContent = text;
};

const filters = () => ({
  ...state,
  features: checkboxes.filter((c) => c.checked).map((c) => c.value),
});

const update = () => {
  const current = filters();
  const { features } = current;
  const { title, fn } = SortOptions.find(({ key }) => key === state.sort)!;

  let shown = 0;
  let hidden = 0; // Only because they are unmaintained
  for (const item of items.toSorted(fn)) {
    const isMatch = matches(item, current);
    const isHidden = hideUnmaintained.checked && isUnmaintained(item);
    if (isMatch && isHidden) hidden++;
    else if (isMatch) shown++;
    item.card.hidden = item.row.hidden = !isMatch || isHidden;
    cards.append(item.card);
    rows.append(item.row);
  }
  cards.hidden = state.view !== "cards";
  table.hidden = state.view !== "table";

  for (const button of all<HTMLButtonElement>("button[name]")) {
    const pressed = state[button.name as keyof typeof state] === button.value;
    button.ariaPressed = String(pressed);
  }
  setLabel(
    "features",
    features.length ? `${features.length} Features` : "Any Feature",
  );
  setLabel("license", state.license || "Any License");
  setLabel("sort", `Sort by ${title}`);
  byId<HTMLButtonElement>("reset").disabled = features.length === 0;
  document.querySelector(".results")!.textContent = resultsText(shown, hidden);
};

document.addEventListener("click", (event) => {
  const button = closest(event, "button[name]") as HTMLButtonElement | null;
  if (!button) return;
  const name = button.name as keyof typeof state;
  const isOff = name === "framework" && state.framework === button.value;
  Object.assign(state, { [name]: isOff ? "" : button.value });
  update();
  button.closest<HTMLElement>("[popover]")?.hidePopover();
});

document.addEventListener("change", update);

byId("reset").addEventListener("click", () => {
  for (const checkbox of checkboxes) checkbox.checked = false;
  update();
});

const copyButton = byId("copy-prompt");
const copyLabel = copyButton.querySelector("span")!;
const COPY_TEXT = copyLabel.textContent;
let copyTimer: ReturnType<typeof setTimeout>;

copyButton.addEventListener("click", async () => {
  const titles = all(".card:not([hidden]) h3").map((h3) => h3.textContent!);
  try {
    await navigator.clipboard.writeText(promptFor(filters(), titles));
    copyLabel.textContent = "Copied";
  } catch {
    copyLabel.textContent = "Copying is blocked";
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => (copyLabel.textContent = COPY_TEXT), 2000);
});

// The browser opens and closes the menus, except when the focus leaves one.

document.addEventListener("focusin", (event) => {
  const menu = document.querySelector<HTMLElement>(".menu:popover-open");
  if (menu && !closest(event, `.menu, [popovertarget=${menu.id}]`)) {
    menu.hidePopover();
  }
});

// Theme. The script in <head> applies it.

const themeButton = byId("theme");
const nextTheme = () => (root.classList.contains("dark") ? "light" : "dark");

const labelThemeButton = () => {
  themeButton.title =
    themeButton.ariaLabel = `Set color mode to ${nextTheme()}`;
};
labelThemeButton();
new MutationObserver(labelThemeButton).observe(root, {
  attributeFilter: ["class"],
});

themeButton.addEventListener("click", () => {
  const theme = nextTheme();
  try {
    localStorage.theme = theme;
  } catch {
    // Storage is blocked, so the choice lasts until the page is closed.
  }
  root.classList.add("no-transitions");
  root.classList.toggle("dark", theme === "dark");
  getComputedStyle(root).opacity; // Apply the styles now.
  root.classList.remove("no-transitions");
});

// Tooltips. One element serves the whole page.

const tooltip = byId("tooltip");
const [tooltipTitle, tooltipText] =
  tooltip.children as HTMLCollectionOf<HTMLElement>;
const ARROW_HEIGHT = 10;
let tipped: HTMLElement | undefined;

const describe = (element: HTMLElement) => {
  const { tip, feature } = element.dataset;
  const cell = element.closest<HTMLTableCellElement>("td, th");
  const heading =
    cell && table.querySelector("thead")!.rows[0].cells[cell.cellIndex];
  const name = (feature ??
    heading?.querySelector<HTMLElement>("[data-feature]")?.dataset.feature) as
    FeatureName | undefined;
  return {
    title: cell && name ? Features[name].title : "",
    text: tip || (name ? Features[name].description : element.ariaLabel!),
  };
};

const showTooltip = (element: HTMLElement) => {
  if (element === tipped) return;
  hideTooltip();
  tipped = element;

  const { title, text } = describe(element);
  tooltipTitle.textContent = title;
  tooltipText.textContent = text;
  // Don't make screen readers say the name of the element twice.
  if (text !== element.ariaLabel) {
    element.setAttribute("aria-describedby", tooltip.id);
  }
  tooltip.showPopover();
  placeTooltip();
  const from = tooltip.classList.contains("below") ? -8 : 8;
  // The moving tooltip must not take the pointer from the element.
  const pointerEvents = "none";
  tooltip.animate(
    [
      {
        opacity: 0,
        transform: `translateY(${from}px) scale(.95)`,
        pointerEvents,
      },
      { pointerEvents },
    ],
    { duration: 150, easing: "ease" },
  );
};

const hideTooltip = () => {
  tipped?.removeAttribute("aria-describedby");
  tipped = undefined;
  tooltip.hidePopover();
};

const placeTooltip = () => {
  if (!tipped) return;
  // A table cell is larger than the icon in it.
  const anchor = tipped.matches("td") ? tipped.firstElementChild! : tipped;
  const { left, top, bottom, width } = anchor.getBoundingClientRect();
  const { offsetHeight } = tooltip;
  const tooltipWidth = parseFloat(getComputedStyle(tooltip).width);
  const center = left + width / 2;
  const x = Math.round(
    Math.max(
      0,
      Math.min(center - tooltipWidth / 2, root.clientWidth - tooltipWidth),
    ),
  );
  const isBelow = top < offsetHeight + ARROW_HEIGHT;
  const y = isBelow ? bottom + ARROW_HEIGHT : top - ARROW_HEIGHT - offsetHeight;
  tooltip.classList.toggle("below", isBelow);
  tooltip.style.left = `${x + scrollX}px`;
  tooltip.style.top = `${Math.round(y + scrollY)}px`;
  tooltip.style.setProperty("--arrow-x", `${center - x}px`);
};

const isControl = (element: Element) => element.matches("a, button");

document.addEventListener("pointerover", (event) => {
  // Keep the tooltip open while the pointer is on it.
  if (event.pointerType === "touch" || closest(event, ".tooltip")) return;
  const element = closest(event, "[data-tip]");
  if (element) showTooltip(element);
  else hideTooltip();
});
root.addEventListener("pointerleave", (event) => {
  // A finger leaves at the end of each tap.
  if (event.pointerType !== "touch") hideTooltip();
});

document.addEventListener("pointerdown", (event) => {
  const element = closest(event, "[data-tip]");
  if (element && isControl(element)) hideTooltip();
});

// A tap shows the tooltip, except on links and buttons, which do their job.
// iOS doesn't send clicks from other elements, so don't wait for those.
document.addEventListener("pointerup", (event) => {
  if (event.pointerType !== "touch") return;
  const element = closest(event, "[data-tip]");
  if (element && !isControl(element)) showTooltip(element);
  else hideTooltip();
});

document.addEventListener("focusin", (event) => {
  const element = closest(event, "[data-tip]");
  if (element?.matches(":focus-visible")) showTooltip(element);
});
document.addEventListener("focusout", ({ target }) => {
  if (target === tipped) hideTooltip();
});

document.addEventListener("scroll", placeTooltip, {
  capture: true,
  passive: true,
});

// Most tooltips belong to plain text. Thousands of tab stops would make the page
// useless with a keyboard, so each card and each table row has one, and the
// arrow keys go from there to the others.

const tipsIn = (group: Element) =>
  all<HTMLElement>("[data-tip]", group).filter((tip) => !isControl(tip));

for (const group of all(".card, .grid tr")) {
  const [first] = tipsIn(group);
  if (first) first.tabIndex = 0;
}

const STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideTooltip();

  const current = closest(event, "[data-tip]");
  const step = STEPS[event.key];
  if (!current || !step || isControl(current)) return;
  event.preventDefault();
  const tips = tipsIn(current.closest(".card, tr")!);
  const next = tips[tips.indexOf(current) + step];
  if (!next) return;
  current.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});
