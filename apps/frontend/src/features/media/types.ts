export type MediaConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'failed'

export interface MediaParticipant {
  userId: string
  hasAudio: boolean
  hasVideo: boolean
  isSpeaking: boolean
}

export interface RemoteVideoEntry {
  userId: string
  trackSid: string
}
