import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';
import ActionButtons from './ActionButtons.jsx';

export default function ChatWindow({ messages, loading, onQuickAction }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
      {messages.map((m, i) => (
        <React.Fragment key={i}>
          <MessageBubble message={m} />
          {m.role === 'assistant' && (m.showActions || m.toolUsed) && (
            <ActionButtons context={m} onPick={onQuickAction} />
          )}
        </React.Fragment>
      ))}
      {loading && (
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <span className="inline-block w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
          <span className="inline-block w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.15s]" />
          <span className="inline-block w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]" />
          <span>Thinking…</span>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
