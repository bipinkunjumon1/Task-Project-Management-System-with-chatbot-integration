/**
 * React hook for WebSocket connection to real-time task updates.
 */
import { useEffect, useRef, useCallback, useState } from 'react';

const WS_BASE = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';

export function useTaskWebSocket(onTaskUpdate) {
  const ws = useRef(null);
  const reconnectTimer = useRef(null);
  const [connected, setConnected] = useState(false);

  const connect = useCallback(() => {
    try {
      ws.current = new WebSocket(`${WS_BASE}/tasks/`);

      ws.current.onopen = () => {
        setConnected(true);
        // Keepalive ping every 30s
        reconnectTimer.current = setInterval(() => {
          if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000);
      };

      ws.current.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'task_update' && onTaskUpdate) {
            onTaskUpdate(data);
          }
        } catch {}
      };

      ws.current.onclose = () => {
        setConnected(false);
        clearInterval(reconnectTimer.current);
        // Auto-reconnect after 3s
        setTimeout(connect, 3000);
      };

      ws.current.onerror = () => {
        ws.current?.close();
      };
    } catch {}
  }, [onTaskUpdate]);

  useEffect(() => {
    connect();
    return () => {
      clearInterval(reconnectTimer.current);
      ws.current?.close();
    };
  }, [connect]);

  return { connected };
}
