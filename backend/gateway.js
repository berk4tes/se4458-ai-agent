/**
 * API Gateway — proxies calls to the midterm Airline API.
 *
 * Responsibilities:
 *   - Log in once with a constant username/password and cache the JWT.
 *   - Attach the JWT to requests that require auth.
 *   - Expose queryFlights / bookFlight / checkIn functions used by the MCP tools.
 */

const fetch = require('node-fetch');

const BASE_URL = (process.env.MIDTERM_API_URL || '').replace(/\/$/, '');
const USERNAME = process.env.MIDTERM_USERNAME || 'airline';
const PASSWORD = process.env.MIDTERM_PASSWORD || 'userpass';

let cachedToken = null;
let tokenExpiresAt = 0;

async function login() {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt) return cachedToken;

  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  const data = await res.json();
  if (!res.ok || !data.token) {
    throw new Error(`Login failed: ${data.message || res.statusText}`);
  }
  cachedToken = data.token;
  // Midterm API issues 8h tokens; cache for 7h to be safe.
  tokenExpiresAt = now + 7 * 60 * 60 * 1000;
  return cachedToken;
}

async function authHeaders() {
  const token = await login();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Query available flights. Auth is not required by the midterm API but we
 * still attach the token — the API ignores it on this endpoint.
 */
async function queryFlights({ from, to, date, dateFrom, dateTo, numberOfPassengers = 1, oneWay = true }) {
  const params = new URLSearchParams();
  params.set('airportFrom', from);
  params.set('airportTo', to);
  params.set('dateFrom', dateFrom || date);
  params.set('dateTo', dateTo || date);
  params.set('numberOfPeople', String(numberOfPassengers));
  params.set('oneWay', String(oneWay));

  const url = `${BASE_URL}/api/v1/flights?${params.toString()}`;
  const res = await fetch(url, { method: 'GET' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`queryFlights failed (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

/**
 * Book one or more passengers onto a flight. Auth required.
 */
async function bookFlight({ flightNumber, date, passengerNames }) {
  const headers = await authHeaders();
  const body = {
    flightNumber,
    date,
    passengerNames: Array.isArray(passengerNames) ? passengerNames : [passengerNames],
  };
  const res = await fetch(`${BASE_URL}/api/v1/tickets/buy`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok && res.status !== 200) {
    throw new Error(`bookFlight failed (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

/**
 * Check in an already-booked passenger. No auth required by midterm API.
 */
async function checkIn({ flightNumber, date, passengerName }) {
  const res = await fetch(`${BASE_URL}/api/v1/tickets/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ flightNumber, date, passengerName }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`checkIn failed (${res.status}): ${data.message || JSON.stringify(data)}`);
  }
  return data;
}

module.exports = { login, queryFlights, bookFlight, checkIn };
