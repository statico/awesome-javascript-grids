/** What a library offers to AI coding agents, each as a URL in the YAML file. */
export const AgentResources = {
  skill: {
    title: "Agent skill",
    description:
      "Instructions that teach a coding agent, such as Claude Code or Codex, how to use the library.",
  },
  mcp: {
    title: "MCP server",
    description:
      "Lets an AI agent search the current documentation or use other tools of the library, through the Model Context Protocol.",
  },
  llmsTxt: {
    title: "llms.txt",
    description:
      "An index of the documentation that is made for AI agents. It may cover all products of the vendor.",
  },
};

export type AgentResourceName = keyof typeof AgentResources;

/** In display order. */
export const AgentResourceNames = Object.keys(
  AgentResources,
) as AgentResourceName[];
