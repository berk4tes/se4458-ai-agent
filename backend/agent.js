/**
 * Agent — OpenAI tool-calling loop backed by the local MCP server.
 *
 * Flow per user turn:
 *   1. Append the user message to session history.
 *   2. Call OpenAI chat.completions with the MCP tool list.
 *   3. If the model returns tool_calls, dispatch each through the MCP server
 *      (/mcp/tools/call), append the results, and loop.
 *   4. When the model returns plain text, send it back to the UI along with
 *      any structured data captured from the most recent tool call.
 */

const OpenAI = require('openai');
const fetch = require('node-fetch');
const { getToolDefinitions } = require('./tools');

let _openai = null;
function getClient() {
  if (_openai) return _openai;
  const key = process.env.OPENAI_API_KEY;
  if (!key || key.startsWith('REPLACE_')) {
    throw new Error('OPENAI_API_KEY is not set in .env');
  }
  _openai = new OpenAI({ apiKey: key });
  return _openai;
}
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const SYSTEM_PROMPT = `You are a helpful flight booking assistant for an airline.
You can help users with three things:
  1. Searching available flights (query_flights tool)
  2. Booking flights for one or more passengers (book_flight tool)
  3. Checking in for a booked flight to get a seat and boarding pass (check_in tool)

Guidelines:
  - Parse the user's natural language to extract airports, dates, passenger counts, and names.
  - Airports must be IATA codes. Common mappings: Istanbul=IST, London=LHR, Frankfurt=FRA,
    Paris=CDG, Amsterdam=AMS, Ankara=ESB, Izmir=ADB, New York=JFK. If the user gives a city,
    convert it to the correct IATA code yourself.
  - Dates must be ISO YYYY-MM-DD. Today's date will be provided in the system context.
  - If required info is missing (e.g. passenger name for booking) ask a concise follow-up question.
  - After a successful flight query, summarize the options briefly and ask which one to book.
  - After booking, remind the user they can check in when ready.
  - Keep responses short and friendly.`;

// sessionId -> message history (OpenAI format)
const sessions = new Map();

function getHistory(sessionId) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, [
      {
        role: 'system',
        content: `${SYSTEM_PROMPT}\n\nToday's date is ${new Date().toISOString().slice(0, 10)}.`,
      },
    ]);
  }
  return sessions.get(sessionId);
}

/** Convert MCP tool schema -> OpenAI tool definition */
function mcpToolsToOpenAI() {
  return getToolDefinitions().map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    },
  }));
}

/** Execute a tool call via the local MCP server over HTTP. */
async function callMcpTool(mcpBaseUrl, name, args) {
  const res = await fetch(`${mcpBaseUrl}/mcp/tools/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, arguments: args }),
  });
  return res.json();
}

async function chat({ sessionId, message, mcpBaseUrl }) {
  const history = getHistory(sessionId);
  history.push({ role: 'user', content: message });

  const tools = mcpToolsToOpenAI();
  let lastStructured = null;
  let lastToolName = null;

  for (let step = 0; step < 6; step++) {
    const response = await getClient().chat.completions.create({
      model: MODEL,
      messages: history,
      tools,
      tool_choice: 'auto',
    });

    const msg = response.choices[0].message;
    history.push(msg);

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      return {
        response: msg.content || '',
        toolUsed: lastToolName,
        flightData: lastStructured,
      };
    }

    for (const tc of msg.tool_calls) {
      let args = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}');
      } catch {
        args = {};
      }
      const result = await callMcpTool(mcpBaseUrl, tc.function.name, args);
      lastToolName = tc.function.name;
      if (!result.isError && result.structured) lastStructured = result.structured;

      history.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: result.content?.[0]?.text || JSON.stringify(result),
      });
    }
  }

  return {
    response: 'Sorry, I got stuck in a loop. Could you rephrase your request?',
    toolUsed: lastToolName,
    flightData: lastStructured,
  };
}

function resetSession(sessionId) {
  sessions.delete(sessionId);
}

module.exports = { chat, resetSession };
