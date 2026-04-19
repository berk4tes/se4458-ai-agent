import React from 'react';
import FlightCard from './FlightCard.jsx';

function TicketBlock({ tickets }) {
  return (
    <div className="mt-2 space-y-1.5">
      {tickets.map((t, i) => (
        <div key={i} className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-sm">
          <div className="font-medium text-emerald-900">🎫 {t.passengerName}</div>
          <div className="text-emerald-700 font-mono text-xs">{t.ticketNumber}</div>
        </div>
      ))}
    </div>
  );
}

function BoardingPass({ data }) {
  return (
    <div className="mt-2 bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-sm">
      <div className="font-semibold text-indigo-900 mb-1">✅ Boarding Pass</div>
      <div className="grid grid-cols-2 gap-2 text-xs text-indigo-900">
        <div><span className="text-indigo-600">Passenger:</span> {data.passengerName}</div>
        <div><span className="text-indigo-600">Flight:</span> {data.flightNumber}</div>
        <div><span className="text-indigo-600">Seat:</span> <span className="font-bold">{data.seatNumber}</span></div>
      </div>
    </div>
  );
}

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const data = message.flightData;

  const flights =
    data && (Array.isArray(data.outbound) ? data.outbound : Array.isArray(data.flights) ? data.flights : null);
  const tickets = data && Array.isArray(data.tickets) ? data.tickets : null;
  const boarding = data && data.seatNumber !== undefined ? data : null;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
          isUser
            ? 'bg-sky-600 text-white rounded-br-sm'
            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
        }`}
      >
        <div>{message.content}</div>
        {!isUser && flights && flights.length > 0 && (
          <div className="mt-2 space-y-2">
            {flights.map((f, i) => (
              <FlightCard key={i} flight={f} />
            ))}
          </div>
        )}
        {!isUser && tickets && <TicketBlock tickets={tickets} />}
        {!isUser && boarding && <BoardingPass data={boarding} />}
      </div>
    </div>
  );
}
