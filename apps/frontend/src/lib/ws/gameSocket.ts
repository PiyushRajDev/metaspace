import { ClientMessage, ServerMessage, ServerMessageSchema, WS_RECONNECT_MAX_ATTEMPTS } from '@metaspace/shared'

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'failed'

type MsgHandler<T extends ServerMessage['type']> = (msg: Extract<ServerMessage, { type: T }>) => void

class GameSocket {
  private ws: WebSocket | null = null
  private handlers = new Map<string, Set<(msg: ServerMessage) => void>>()
  private spaceId: string | null = null
  private token: string | null = null
  private reconnectAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null

  onStatusChange?: (state: ConnectionState, attempt: number) => void

  connect(spaceId: string, token: string): void {
    this.spaceId = spaceId
    this.token = token
    this.reconnectAttempts = 0
    this._open()
  }

  private _open(): void {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'
    const wsUrl = apiUrl.replace(/^http/, 'ws')

    this.onStatusChange?.('connecting', this.reconnectAttempts)

    const ws = new WebSocket(wsUrl)
    this.ws = ws

    ws.onopen = () => {
      this.reconnectAttempts = 0
      ws.send(JSON.stringify({ type: 'JOIN', spaceId: this.spaceId, token: this.token }))
      this.onStatusChange?.('connected', 0)
    }

    ws.onmessage = (event: MessageEvent) => {
      let msg: ServerMessage
      try {
        msg = ServerMessageSchema.parse(JSON.parse(event.data as string))
      } catch (error) {
        console.error('Ignored a message that does not match the shared schema', error)
        return
      }
      this.handlers.get(msg.type)?.forEach(h => h(msg))
    }

    ws.onclose = () => {
      if (!this.spaceId) return // intentional disconnect — no reconnect
      if (this.reconnectAttempts >= WS_RECONNECT_MAX_ATTEMPTS) {
        this.onStatusChange?.('failed', this.reconnectAttempts)
        return
      }
      this.onStatusChange?.('disconnected', this.reconnectAttempts + 1)
      this._scheduleReconnect()
    }

    ws.onerror = () => { /* onclose fires next */ }
  }

  private _scheduleReconnect(): void {
    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30_000)
    this.reconnectAttempts++
    this.reconnectTimer = setTimeout(() => this._open(), delay)
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.spaceId = null   // clears reconnect guard in onclose
    this.token = null
    this.reconnectAttempts = 0
    if (this.ws) {
      this.ws.onclose = null  // suppress the auto-reconnect path
      this.ws.close()
      this.ws = null
    }
    this.handlers.clear()
    this.onStatusChange?.('idle', 0)
  }

  send(msg: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg))
    }
  }

  sendMove(x: number, y: number, direction: 'up' | 'down' | 'left' | 'right'): void {
    this.send({ type: 'MOVE', x, y, direction })
  }

  sendStop(): void {
    this.send({ type: 'STOP' })
  }

  sendLeave(): void {
    this.send({ type: 'LEAVE' })
  }

  on<T extends ServerMessage['type']>(type: T, handler: MsgHandler<T>): () => void {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set())
    this.handlers.get(type)!.add(handler as (msg: ServerMessage) => void)
    return () => {
      this.handlers.get(type)?.delete(handler as (msg: ServerMessage) => void)
    }
  }
}

export const gameSocket = new GameSocket()
