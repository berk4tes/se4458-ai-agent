import React, { useState, useRef } from 'react';
import ChatWindow from './components/ChatWindow.jsx';

const SESSION_KEY = 'se4458-session-id';

function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export default function App() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! How can I assist you today?',
      showActions: true,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const sessionId = useRef(getSessionId());

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((m) => [...m, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, sessionId: sessionId.current }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.response || data.error || 'No response',
          toolUsed: data.toolUsed,
          flightData: data.flightData,
        },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const newChat = async () => {
    await fetch('/api/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionId.current }),
    }).catch(() => {});
    localStorage.removeItem(SESSION_KEY);
    sessionId.current = getSessionId();
    setMessages([
      {
        role: 'assistant',
        content: 'Hello! How can I assist you today?',
        showActions: true,
      },
    ]);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl h-[90vh] flex flex-col bg-white shadow-xl rounded-2xl overflow-hidden border border-slate-200">
        <header className="px-5 py-4 bg-gradient-to-r from-sky-600 to-indigo-600 text-white flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">AI Agent — Flight Actions</h1>
            <p className="text-xs text-sky-100">Search flights, book, and check in with natural language.</p>
          </div>
          <button
            onClick={newChat}
            className="text-xs bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-md"
          >
            New chat
          </button>
        </header>

        <ChatWindow messages={messages} loading={loading} onQuickAction={sendMessage} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 border-t border-slate-200 bg-white flex gap-2"
        >
          <input
            className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            placeholder="Type your request… e.g. Find flights from IST to FRA on 2026-05-10"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            {loading ? '…' : 'Send'}
          </button>
        </form>
      </div>
      <p className="text-xs text-slate-500 mt-3">SE 4458 — Final Assignment · Session: {sessionId.current}</p>
    </div>
  );
}
