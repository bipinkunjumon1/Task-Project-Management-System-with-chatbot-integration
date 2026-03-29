/**
 * AI Chatbot page with history, sessions, and PDF export.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { Spinner, Alert } from '../components/common/index.jsx';
import { chatAPI } from '../api/index.js';

function TypingIndicator() {
  return (
    <div className="chat-bubble bot d-flex align-items-center gap-1" style={{ width: 72 }}>
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  );
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [exporting, setExporting] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const loadSessions = useCallback(async () => {
    try {
      const { data } = await chatAPI.sessions();
      setSessions(data.results || data);
    } catch {}
  }, []);

  const loadHistory = useCallback(async (sid) => {
    setHistoryLoading(true);
    try {
      const params = sid ? { session_id: sid } : {};
      const { data } = await chatAPI.history(params);
      const history = (data.results || data).map((item) => ([
        { role: 'user', content: item.message, id: `u-${item.id}`, timestamp: item.timestamp },
        { role: 'bot', content: item.response, id: `b-${item.id}`, timestamp: item.timestamp },
      ])).flat();
      setMessages(history);
    } catch {
      setError('Failed to load chat history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
    loadHistory(null);
  }, [loadHistory, loadSessions]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;

    setInput('');
    const userMsg = { role: 'user', content: msg, id: `u-${Date.now()}` };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data } = await chatAPI.send({ message: msg, session_id: sessionId });
      const botMsg = { role: 'bot', content: data.response, id: `b-${Date.now()}` };
      setMessages((prev) => [...prev, botMsg]);
      if (!sessionId) {
        setSessionId(data.session_id);
        loadSessions();
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', content: 'Sorry, something went wrong. Please try again.', id: `err-${Date.now()}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      const params = sessionId ? { session_id: sessionId } : {};
      await chatAPI.clear(params);
      setMessages([]);
      setSessionId(null);
      loadSessions();
    } catch { setError('Failed to clear history.'); }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const params = sessionId ? { session_id: sessionId } : {};
      const { data } = await chatAPI.exportPDF(params);
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'taskflow-chat-history.pdf';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch { setError('Failed to export PDF.'); }
    finally { setExporting(false); }
  };

  const switchSession = async (sid) => {
    setSessionId(sid);
    await loadHistory(sid);
  };

  const newSession = () => {
    setSessionId(null);
    setMessages([]);
  };

  return (
    <AppLayout title="AI Chatbot">
      <div className="row g-3 h-100">
        {/* Sessions sidebar */}
        <div className="col-12 col-md-3">
          <div className="tf-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">Sessions</h6>
              <button className="btn btn-sm btn-tf-primary" onClick={newSession}>
                <i className="bi bi-plus" />
              </button>
            </div>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {sessions.map((s) => (
                <button
                  key={s.id}
                  className={`btn text-start w-100 mb-1 ${sessionId === s.id ? 'btn-tf-primary' : 'btn-outline-secondary'}`}
                  style={{ borderRadius: 8, fontSize: '0.8rem' }}
                  onClick={() => switchSession(s.id)}
                >
                  <div className="fw-semibold text-truncate">{s.title}</div>
                  <div style={{ opacity: 0.7, fontSize: '0.75rem' }}>{s.message_count} messages</div>
                </button>
              ))}
              {sessions.length === 0 && (
                <p className="text-muted text-center" style={{ fontSize: '0.85rem' }}>No sessions yet</p>
              )}
            </div>
          </div>

          {/* Quick tips */}
          <div className="tf-card mt-3">
            <h6 className="fw-bold mb-2" style={{ fontSize: '0.875rem' }}>Try asking:</h6>
            {[
              'How do I prioritize tasks?',
              'Tips for project deadlines',
              'How to manage a remote team?',
              'What is agile methodology?',
            ].map((tip) => (
              <button
                key={tip}
                className="btn btn-outline-secondary w-100 text-start mb-1"
                style={{ fontSize: '0.78rem', borderRadius: 8 }}
                onClick={() => { setInput(tip); }}
              >
                {tip}
              </button>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="col-12 col-md-9">
          <div className="tf-card p-0 d-flex flex-column" style={{ height: 'calc(100vh - 160px)' }}>
            {/* Chat header */}
            <div className="d-flex align-items-center justify-content-between p-3"
              style={{ borderBottom: '1px solid var(--tf-border)' }}>
              <div className="d-flex align-items-center gap-2">
                <div className="tf-avatar" style={{ background: 'linear-gradient(135deg, #6C47FF, #3B82F6)' }}>
                  <i className="bi bi-robot" style={{ fontSize: '0.9rem' }} />
                </div>
                <div>
                  <div className="fw-bold" style={{ fontSize: '0.95rem' }}>TaskFlow Assistant</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>AI-powered task management help</div>
                </div>
              </div>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-sm btn-outline-secondary"
                  onClick={handleExportPDF}
                  disabled={exporting || messages.length === 0}
                  title="Export as PDF"
                >
                  {exporting ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-file-pdf" />}
                </button>
                <button
                  className="btn btn-sm btn-outline-danger"
                  onClick={handleClear}
                  disabled={messages.length === 0}
                  title="Clear chat"
                >
                  <i className="bi bi-trash" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="chat-messages flex-grow-1">
              {historyLoading ? (
                <Spinner text="Loading chat history..." />
              ) : messages.length === 0 ? (
                <div className="text-center py-5">
                  <div className="tf-avatar mx-auto mb-3" style={{
                    width: 64, height: 64, fontSize: '2rem',
                    background: 'linear-gradient(135deg, #6C47FF, #3B82F6)'
                  }}>
                    <i className="bi bi-robot" />
                  </div>
                  <h5 className="fw-bold">Hello! I'm your TaskFlow AI assistant.</h5>
                  <p className="text-muted">Ask me anything about task management, project planning, or productivity!</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className={`d-flex ${msg.role === 'user' ? 'justify-content-end' : 'justify-content-start'}`}>
                    {msg.role === 'bot' && (
                      <div className="tf-avatar me-2 flex-shrink-0"
                        style={{ width: 32, height: 32, fontSize: '0.8rem', background: 'linear-gradient(135deg, #6C47FF, #3B82F6)', alignSelf: 'flex-end' }}>
                        <i className="bi bi-robot" />
                      </div>
                    )}
                    <div className={`chat-bubble ${msg.role}`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {loading && (
                <div className="d-flex justify-content-start">
                  <div className="tf-avatar me-2 flex-shrink-0"
                    style={{ width: 32, height: 32, fontSize: '0.8rem', background: 'linear-gradient(135deg, #6C47FF, #3B82F6)', alignSelf: 'flex-end' }}>
                    <i className="bi bi-robot" />
                  </div>
                  <TypingIndicator />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="chat-input-area">
              <Alert message={error} type="danger" onClose={() => setError('')} />
              <div className="d-flex gap-2">
                <input
                  className="tf-input flex-grow-1"
                  style={{ borderRadius: 24, paddingLeft: '1rem' }}
                  placeholder="Ask me anything about task management..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  disabled={loading}
                />
                <button
                  className="btn btn-tf-primary"
                  style={{ borderRadius: 24, paddingLeft: '1.25rem', paddingRight: '1.25rem' }}
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                >
                  {loading ? (
                    <span className="spinner-border spinner-border-sm" />
                  ) : (
                    <i className="bi bi-send" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
