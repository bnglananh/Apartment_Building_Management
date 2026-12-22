import { Injectable, signal } from '@angular/core';

type MessageHandler = (body: unknown) => void;

/**
 * Lightweight STOMP 1.2 client over native WebSocket (/ws).
 * Hỗ trợ CONNECT với JWT, SUBSCRIBE /topic/** hoặc /user/queue/**, và SEND tới /app/**.
 */
@Injectable({ providedIn: 'root' })
export class StompService {
  private ws: WebSocket | null = null;
  private subSeq = 0;
  private readonly handlers = new Map<string, { id: string; cb: MessageHandler }>();

  readonly connected = signal(false);

  connect(token: string) {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.sendFrame('CONNECT', {
        'accept-version': '1.2',
        Authorization: `Bearer ${token}`,
      });
    };

    this.ws.onmessage = (ev) => {
      const raw = String(ev.data);
      const [headerPart, ...bodyParts] = raw.split('\n\n');
      const lines = headerPart.split('\n');
      const cmd = lines[0]?.trim();
      const headers: Record<string, string> = {};
      for (let i = 1; i < lines.length; i++) {
        const idx = lines[i].indexOf(':');
        if (idx > 0) headers[lines[i].slice(0, idx).trim()] = lines[i].slice(idx + 1).trim();
      }
      if (cmd === 'CONNECTED') {
        this.connected.set(true);
        for (const [dest, entry] of this.handlers.entries()) {
          this.sendFrame('SUBSCRIBE', { id: entry.id, destination: dest });
        }
      } else if (cmd === 'MESSAGE') {
        const dest = headers['destination'];
        const entry = this.handlers.get(dest);
        if (entry) {
          const text = bodyParts.join('\n\n').replace(/\0$/, '');
          try {
            entry.cb(JSON.parse(text));
          } catch {
            entry.cb(text);
          }
        }
      }
    };

    this.ws.onclose = () => {
      this.connected.set(false);
    };
  }

  subscribe(destination: string, cb: MessageHandler): () => void {
    const id = `sub-${++this.subSeq}`;
    this.handlers.set(destination, { id, cb });
    if (this.connected()) {
      this.sendFrame('SUBSCRIBE', { id, destination });
    }
    return () => {
      this.handlers.delete(destination);
      if (this.connected()) {
        this.sendFrame('UNSUBSCRIBE', { id });
      }
    };
  }

  publish(destination: string, payload: unknown) {
    if (!this.connected()) return;
    const body = JSON.stringify(payload);
    this.sendFrame('SEND', { destination, 'content-type': 'application/json' }, body);
  }

  disconnect() {
    if (this.ws) {
      try {
        this.sendFrame('DISCONNECT', {});
      } catch {
        // ignore
      }
      this.ws.close();
      this.ws = null;
      this.connected.set(false);
    }
  }

  private sendFrame(command: string, headers: Record<string, string>, body = '') {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const headerLines = Object.entries(headers)
      .map(([k, v]) => `${k}:${v}`)
      .join('\n');
    this.ws.send(`${command}\n${headerLines}\n\n${body}\0`);
  }
}
