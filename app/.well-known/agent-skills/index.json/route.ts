import { createHash } from "crypto";
import { readFileSync } from "fs";
import { join } from "path";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const SKILL_PATH = "/.well-known/agent-skills/jsgrids/SKILL.md";

// Generated, rather than a file in public/, so the digest always matches.
export function GET() {
  const skill = readFileSync(join(process.cwd(), "public", SKILL_PATH));
  return Response.json({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "jsgrids",
        type: "skill-md",
        description:
          "Compare and choose a JavaScript spreadsheet or data grid library by framework, features, license, popularity, and size.",
        url: SITE_URL + SKILL_PATH,
        digest: `sha256:${createHash("sha256").update(skill).digest("hex")}`,
      },
    ],
  });
}
