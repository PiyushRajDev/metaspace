import { create } from 'zustand'
import { MediaConnectionState, MediaParticipant, RemoteVideoEntry } from '../types'

interface MediaState {
  connectionState: MediaConnectionState
  micEnabled: boolean
  cameraEnabled: boolean
  permissionError: string | null
  participants: Record<string, MediaParticipant>
  remoteVideos: RemoteVideoEntry[]

  setConnectionState: (state: MediaConnectionState) => void
  setMicEnabled: (enabled: boolean) => void
  setCameraEnabled: (enabled: boolean) => void
  setPermissionError: (error: string | null) => void
  upsertParticipant: (participant: MediaParticipant) => void
  removeParticipant: (userId: string) => void
  setParticipantSpeaking: (userId: string, speaking: boolean) => void
  addRemoteVideo: (video: RemoteVideoEntry) => void
  removeRemoteVideo: (trackSid: string) => void
  clearRemoteVideos: () => void
  reset: () => void
}

const initialState = {
  connectionState: 'idle' as MediaConnectionState,
  micEnabled: true,
  cameraEnabled: false,
  permissionError: null,
  participants: {},
  remoteVideos: [] as RemoteVideoEntry[],
}

export const useMediaStore = create<MediaState>()((set) => ({
  ...initialState,

  setConnectionState: (state) => set({ connectionState: state }),
  setMicEnabled: (enabled) => set({ micEnabled: enabled }),
  setCameraEnabled: (enabled) => set({ cameraEnabled: enabled }),
  setPermissionError: (error) => set({ permissionError: error }),

  upsertParticipant: (participant) =>
    set((s) => ({
      participants: {
        ...s.participants,
        [participant.userId]: participant,
      },
    })),

  removeParticipant: (userId) =>
    set((s) => {
      const participants = { ...s.participants }
      delete participants[userId]
      return {
        participants,
        remoteVideos: s.remoteVideos.filter((video) => video.userId !== userId),
      }
    }),

  setParticipantSpeaking: (userId, speaking) =>
    set((s) => {
      const participant = s.participants[userId]
      if (!participant) return s
      return {
        participants: {
          ...s.participants,
          [userId]: { ...participant, isSpeaking: speaking },
        },
      }
    }),

  addRemoteVideo: (video) =>
    set((s) => {
      if (s.remoteVideos.some((item) => item.trackSid === video.trackSid)) return s
      return { remoteVideos: [...s.remoteVideos, video] }
    }),

  removeRemoteVideo: (trackSid) =>
    set((s) => ({
      remoteVideos: s.remoteVideos.filter((video) => video.trackSid !== trackSid),
    })),

  clearRemoteVideos: () => set({ remoteVideos: [] }),

  reset: () => set(initialState),
}))
