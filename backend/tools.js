/**
 * MCP-style tool definitions exposed to the LLM agent.
 *
 * Each tool has:
 *   - name / description / input JSON schema (used both for the LLM tool-use
 *     contract AND for the MCP server's tool list endpoint).
 *   - handler: the function that executes the tool against the gateway.
 */

const gateway = require('./gateway');

const tools = [
  {
    name: 'query_flights',
    description:
      'Search for available flights between two airports on a given date range. Use IATA codes (e.g. IST, LHR, FRA). Dates must be ISO format YYYY-MM-DD.',
    input_schema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Origin airport IATA code, e.g. IST' },
        to: { type: 'string', description: 'Destination airport IATA code, e.g. FRA' },
        date: {
          type: 'string',
          description: 'Single departure date (YYYY-MM-DD). Use this OR dateFrom+dateTo.',
        },
        dateFrom: { type: 'string', description: 'Range start date (YYYY-MM-DD).' },
        dateTo: { type: 'string', description: 'Range end date (YYYY-MM-DD).' },
        numberOfPassengers: { type: 'integer', default: 1, description: 'Number of seats needed.' },
        oneWay: { type: 'boolean', default: true },
      },
      required: ['from', 'to'],
    },
    handler: (args) => gateway.queryFlights(args),
  },
  {
    name: 'book_flight',
    description:
      'Book a specific flight for one or more passengers. Requires the flight number (from a previous query_flights result), the flight date, and passenger full names.',
    input_schema: {
      type: 'object',
      properties: {
        flightNumber: { type: 'string', description: 'Flight number, e.g. TK101' },
        date: { type: 'string', description: 'Flight date (YYYY-MM-DD)' },
        passengerNames: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of passenger full names',
        },
      },
      required: ['flightNumber', 'date', 'passengerNames'],
    },
    handler: (args) => gateway.bookFlight(args),
  },
  {
    name: 'check_in',
    description:
      'Check in a booked passenger for their flight. Assigns a seat number and returns a boarding pass.',
    input_schema: {
      type: 'object',
      properties: {
        flightNumber: { type: 'string', description: 'Flight number, e.g. TK101' },
        date: { type: 'string', description: 'Flight date (YYYY-MM-DD)' },
        passengerName: { type: 'string', description: 'Full name used when booking' },
      },
      required: ['flightNumber', 'date', 'passengerName'],
    },
    handler: (args) => gateway.checkIn(args),
  },
];

function getToolDefinitions() {
  return tools.map(({ name, description, input_schema }) => ({ name, description, input_schema }));
}

async function callTool(name, args) {
  const tool = tools.find((t) => t.name === name);
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  return tool.handler(args || {});
}

module.exports = { tools, getToolDefinitions, callTool };
