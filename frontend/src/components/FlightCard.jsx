import React from 'react';

function formatDuration(mins) {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export default function FlightCard({ flight }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-slate-800">{flight.flightNumber}</div>
        <div className="text-xs text-slate-500">{flight.dateFrom}</div>
      </div>
      <div className="flex items-center gap-2 mt-1.5 text-slate-700">
        <div className="text-lg font-bold">{flight.airportFrom}</div>
        <div className="flex-1 flex items-center gap-1 text-slate-400">
          <div className="h-px flex-1 bg-slate-300" />
          <span className="text-xs">✈ {formatDuration(flight.duration)}</span>
          <div className="h-px flex-1 bg-slate-300" />
        </div>
        <div className="text-lg font-bold">{flight.airportTo}</div>
      </div>
      <div className="mt-1.5 text-xs text-slate-600">
        <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
          {flight.availableSeats} seats available
        </span>
      </div>
    </div>
  );
}
