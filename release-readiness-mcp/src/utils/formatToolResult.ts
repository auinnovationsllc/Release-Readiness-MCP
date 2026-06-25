import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

/** Standard MCP tool response wrapper — returns plain text for LLM consumption. */
export function textResult(text: string, isError = false): CallToolResult {
  return {
    content: [{ type: "text", text }],
    ...(isError ? { isError: true } : {}),
  };
}

export function textError(message: string): CallToolResult {
  return textResult(message, true);
}
