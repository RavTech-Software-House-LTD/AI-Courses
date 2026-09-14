#!/usr/bin/env node --experimental-strip-types
/**
 * design-tokens — a custom MCP server in TypeScript (Level 5, "Writing a custom MCP server").
 *
 * Exposes all three MCP capability types over the project's single source of
 * design values, `src/styles/tokens.css`:
 *
 *   tools      list_tokens · get_token · find_hardcoded_colors   (tools/list, tools/call)
 *   resource   tokens://css — the raw stylesheet                  (resources/read, attach with @design-tokens:tokens://css)
 *   prompt     token_audit — a reusable review prompt             (prompts/get, appears as /mcp__design-tokens__token_audit)
 *
 * Least privilege by construction: every tool is read-only and purpose-named.
 * Contrast with the `fs-raw` server in .mcp.json, which hands the model the
 * whole filesystem surface. The zod `inputSchema` becomes the tool's JSON
 * `inputSchema`; the `description` is what the model reads to pick the tool.
 *
 * Runs unbundled: `node --experimental-strip-types mcp_servers/design-tokens.ts`
 * (the same convention as checks/adapter-parity.ts). Smoke-test the wire
 * protocol by hand with scripts/mcp_smoke.sh. Config lives in .mcp.json, where
 * `TOKENS_CSS=${TOKENS_CSS:-./src/styles/tokens.css}` shows env expansion with a default.
 *
 * SDK note: the imports below are the TypeScript SDK **1.x** paths
 * (`@modelcontextprotocol/sdk/server/mcp.js`, pinned ^1.30 in package.json). SDK 2.x
 * moved to the `@modelcontextprotocol/server` package — same `McpServer` +
 * `registerTool` API, different import. Don't mix the two.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const projectDir = process.cwd();
const tokensPath = path.resolve(projectDir, process.env.TOKENS_CSS ?? './src/styles/tokens.css');

type Token = { name: string; value: string; group: string };

function readTokens(): Token[] {
  const css = readFileSync(tokensPath, 'utf8');
  const tokens: Token[] = [];
  for (const m of css.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const name = `--${m[1]}`;
    tokens.push({ name, value: m[2].trim(), group: m[1].split('-')[0] });
  }
  return tokens;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(css|tsx?)$/.test(entry)) out.push(full);
  }
  return out;
}

const server = new McpServer({ name: 'design-tokens', version: '1.0.0' });

server.registerTool(
  'list_tokens',
  {
    title: 'List design tokens',
    description:
      'List the design tokens declared in src/styles/tokens.css, optionally filtered by group (colors, typography, spacing, rounded). Read-only.',
    inputSchema: { group: z.enum(['colors', 'typography', 'spacing', 'rounded']).optional() },
  },
  async ({ group }) => {
    const tokens = readTokens().filter((t) => group === undefined || t.group === group);
    return { content: [{ type: 'text', text: tokens.map((t) => `${t.name}: ${t.value}`).join('\n') }] };
  },
);

server.registerTool(
  'get_token',
  {
    title: 'Get one design token',
    description: 'Return the value of one token by name, e.g. --colors-accent-selected. Read-only.',
    inputSchema: { name: z.string().regex(/^--[a-z0-9-]+$/) },
  },
  async ({ name }) => {
    const hit = readTokens().find((t) => t.name === name);
    return {
      content: [{ type: 'text', text: hit ? `${hit.name}: ${hit.value}` : `no token named ${name}` }],
      isError: hit === undefined,
    };
  },
);

server.registerTool(
  'find_hardcoded_colors',
  {
    title: 'Find hard-coded colours',
    description:
      'Scan src/ for hex colour literals outside tokens.css — every design value must be read through var(--token) (AD-11). Read-only; returns file:line hits.',
    inputSchema: { root: z.string().default('src') },
  },
  async ({ root }) => {
    const hits: string[] = [];
    for (const file of walk(path.resolve(projectDir, root))) {
      if (file.endsWith('tokens.css')) continue;
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const m = line.match(/#[0-9a-fA-F]{3,8}\b/);
          if (m) hits.push(`${path.relative(projectDir, file)}:${i + 1}: ${m[0]}`);
        });
    }
    return { content: [{ type: 'text', text: hits.length ? hits.join('\n') : 'clean — no hard-coded colours outside tokens.css' }] };
  },
);

server.registerResource(
  'tokens-css',
  'tokens://css',
  { title: 'tokens.css', description: 'The raw design-token stylesheet', mimeType: 'text/css' },
  async (uri) => ({ contents: [{ uri: uri.href, text: readFileSync(tokensPath, 'utf8') }] }),
);

server.registerPrompt(
  'token_audit',
  {
    title: 'Token audit',
    description: 'Review a stylesheet for values that should be tokens',
    argsSchema: { file: z.string().describe('stylesheet path relative to the project root') },
  },
  ({ file }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `Read ${file}. List every literal (hex, rgb, px, font-size) that should instead be read through var(--token) from src/styles/tokens.css. For each, name the token to use, or say "no token exists" and propose one. Output file:line · literal · replacement.`,
        },
      },
    ],
  }),
);

const transport = new StdioServerTransport();
await server.connect(transport);
