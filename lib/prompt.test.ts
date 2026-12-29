import { expect, test } from "bun:test";
import { promptFor } from "./prompt.ts";

const none = {
  framework: "",
  license: "",
  features: [],
};

test("the prompt has the active filters and the first matches", () => {
  const titles = Array.from({ length: 12 }, (_, i) => `Grid ${i + 1}`);
  const prompt = promptFor(
    {
      ...none,
      framework: "react",
      license: "MIT License",
      features: ["sorting", "mcp"],
    },
    titles,
  );
  expect(prompt).toContain(`- Works with React
- Has these features: Sorting
- Has these for AI agents: MCP server
- License: MIT License
`);
  expect(prompt).toContain("Grid 9, Grid 10, and 2 more.");
});

test("the prompt makes sense without filters or matches", () => {
  expect(promptFor(none, ["Grid"])).toContain("which framework it uses");
  expect(promptFor({ ...none, framework: "vanilla" }, [])).toMatch(
    /- Works without a framework\n[^]*No library on jsgrids matches/,
  );
});
