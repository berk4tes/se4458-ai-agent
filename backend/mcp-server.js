/**
 * Minimal MCP-style tool server.
 *
 * Exposes two HTTP endpoints that follow the spirit of the Model Context
 * Protocol tool interface:
 *
 *   GET  /mcp/tools          -> returns the list of available tool definitions
 *   POST /mcp/tools/call     -> { name, arguments } -> executes the tool and
 *                               returns the result wrapped in an MCP-style
 *                               content array
 *
 * The agent (agent.js) talks to this server rather than calling gateway
 * functions directly, so tool execution always flows through the MCP layer.
 */

const express = require('express');
const { getToolDefinitions, callTool } = require('./tools');

function createMcpRouter() {
  const router = express.Router();

  router.get('/tools', (_req, res) => {
    res.json({ tools: getToolDefinitions() });
  });

  router.post('/tools/call', async (req, res) => {
    const { name, arguments: args } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name is required' });
    try {
      const result = await callTool(name, args);
      res.json({
        content: [{ type: 'text', text: JSON.stringify(result) }],
        structured: result,
        isError: false,
      });
    } catch (err) {
      res.json({
        content: [{ type: 'text', text: `Error: ${err.message}` }],
        isError: true,
      });
    }
  });

  return router;
}

module.exports = { createMcpRouter };
