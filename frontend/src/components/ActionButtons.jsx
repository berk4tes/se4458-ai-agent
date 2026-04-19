import React from 'react';

const DEFAULT_ACTIONS = [
  { label: '🔍 Query Flight', prompt: 'I want to search for a flight.' },
  { label: '✈️ Book Flight', prompt: 'I want to book a flight.' },
  { label: '✅ Check In', prompt: 'I want to check in for my flight.' },
];

function contextualActions(context) {
  if (context?.toolUsed === 'query_flights' && context?.flightData?.outbound?.length) {
    const first = context.flightData.outbound[0];
    return [
      {
        label: `✈️ Book ${first.flightNumber}`,
        prompt: `Please book flight ${first.flightNumber} on ${first.dateFrom} for me.`,
      },
      { label: '🔍 New search', prompt: 'I want to search for a different flight.' },
    ];
  }
  if (context?.toolUsed === 'book_flight' && context?.flightData?.tickets?.length) {
    const t = context.flightData.tickets[0];
    return [
      {
        label: '✅ Check In',
        prompt: `Check me in. Passenger name: ${t.passengerName}.`,
      },
    ];
  }
  return null;
}

export default function ActionButtons({ context, onPick }) {
  const actions = contextualActions(context) || (context?.showActions ? DEFAULT_ACTIONS : null);
  if (!actions) return null;
  return (
    <div className="flex flex-wrap gap-2 pl-2">
      {actions.map((a, i) => (
        <button
          key={i}
          onClick={() => onPick(a.prompt)}
          className="bg-white border border-slate-300 hover:border-sky-500 hover:bg-sky-50 text-slate-700 text-xs px-3 py-1.5 rounded-full shadow-sm"
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}
