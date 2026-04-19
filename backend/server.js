/**
 * Express server hosting:
 *   - POST /api/chat         — chat endpoint consumed by the React UI
 *   - GET  /api/health       — health check
 *   - /mcp/*                 — the local MCP tool server (mounted router)
 *
 * The agent (agent.js) calls /mcp/tools/call on this same server, so tool
 * execution always flows: LLM → agent → MCP server → gateway → midterm API.
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const { chat, resetSession } = require('./agent');
const { createMcpRouter } = require('./mcp-server');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/mcp', createMcpRouter());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' });
});

app.post('/api/chat', async (req, res) => {
  const { message, sessionId } = req.body || {};
  if (!message || !sessionId) {
    return res.status(400).json({ error: 'message and sessionId are required' });
  }
  try {
    const mcpBaseUrl = `http://localhost:${PORT}`;
    const result = await chat({ sessionId, message, mcpBaseUrl });
    res.json(result);
  } catch (err) {
    console.error('chat error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reset', (req, res) => {
  const { sessionId } = req.body || {};
  if (sessionId) resetSession(sessionId);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`AI Agent backend listening on http://localhost:${PORT}`);
  console.log(`MCP tools:   http://localhost:${PORT}/mcp/tools`);
  console.log(`Chat:        POST http://localhost:${PORT}/api/chat`);
});
