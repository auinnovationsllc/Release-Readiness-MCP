import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerPrompts } from "./prompts/index.js";
import { registerResources } from "./resources/index.js";
import { registerTools } from "./tools/index.js";

/**
 * Release Readiness MCP Server
 *
 * Demonstrates the three core MCP primitives:
 * - Tools:   executable actions (analyze, run tests, detect flaky, review suite, generate report, check signals, search knowledge, run release review)
 * - Resources: read-only data exposed to clients (reports, QA gates, release history)
 * - Prompts: reusable conversation templates for structured LLM workflows
 */
const server = new McpServer({
  name: "release-readiness-mcp",
  version: "1.0.0",
});

registerTools(server);
registerResources(server);
registerPrompts(server);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`release-readiness-mcp startup error: ${message}`);
  process.exit(1);
});
