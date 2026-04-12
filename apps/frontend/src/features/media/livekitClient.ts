import {
  ConnectionState,
  Participant,
  RemoteAudioTrack,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  RemoteVideoTrack,
  Room,
  RoomConnectOptions,
  RoomEvent,
  Track,
} from 'livekit-client'
import { useMediaStore } from './store/mediaStore'

interface ConnectParams {
  token: string
  url: string
}

interface AudioAttachment {
  userId: string
  track: RemoteAudioTrack
  element: HTMLMediaElement
}

interface VideoAttachment {
  userId: string
  track: RemoteVideoTrack
}

const CONNECT_OPTIONS: RoomConnectOptions = {
  autoSubscribe: true,
}

export class LiveKitClient {
  private room: Room | null = null
  private audioTracks = new Map<string, AudioAttachment>()
  private videoTracks = new Map<string, VideoAttachment>()

  async connect(params: ConnectParams): Promise<void> {
    await this.disconnect()
    useMediaStore.getState().setConnectionState('connecting')
    useMediaStore.getState().setPermissionError(null)

    const room = new Room()
    this.room = room

    this.bindRoomEvents(room)

    await room.connect(params.url, params.token, CONNECT_OPTIONS)
    useMediaStore.getState().setConnectionState('connected')

    await this.applyLocalMediaPreferences()
    this.syncRemoteParticipants()
  }

  async disconnect(): Promise<void> {
    if (!this.room) return

    this.cleanupRemoteTracks()

    this.room.removeAllListeners()
    this.room.disconnect()
    this.room = null

    useMediaStore.getState().setConnectionState('disconnected')
    useMediaStore.getState().clearRemoteVideos()
  }

  async setMicEnabled(enabled: boolean): Promise<void> {
    useMediaStore.getState().setMicEnabled(enabled)
    const room = this.room
    if (!room) return

    try {
      await room.localParticipant.setMicrophoneEnabled(enabled)
      useMediaStore.getState().setPermissionError(null)
    } catch {
      useMediaStore.getState().setMicEnabled(false)
      useMediaStore.getState().setPermissionError('Microphone permission denied or unavailable.')
    }
  }

  async setCameraEnabled(enabled: boolean): Promise<void> {
    useMediaStore.getState().setCameraEnabled(enabled)
    const room = this.room
    if (!room) return

    try {
      await room.localParticipant.setCameraEnabled(enabled)
      useMediaStore.getState().setPermissionError(null)
    } catch {
      useMediaStore.getState().setCameraEnabled(false)
      useMediaStore.getState().setPermissionError('Camera permission denied or unavailable.')
    }
  }

  getRemoteVideoTrack(trackSid: string): RemoteVideoTrack | undefined {
    return this.videoTracks.get(trackSid)?.track
  }

  private bindRoomEvents(room: Room): void {
    room.on(RoomEvent.Connected, () => {
      useMediaStore.getState().setConnectionState('connected')
    })

    room.on(RoomEvent.Reconnecting, () => {
      useMediaStore.getState().setConnectionState('reconnecting')
    })

    room.on(RoomEvent.Reconnected, () => {
      useMediaStore.getState().setConnectionState('connected')
    })

    room.on(RoomEvent.Disconnected, () => {
      this.cleanupRemoteTracks()
      useMediaStore.getState().setConnectionState('disconnected')
    })

    room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
      if (state === ConnectionState.Connected) useMediaStore.getState().setConnectionState('connected')
      if (state === ConnectionState.Connecting) useMediaStore.getState().setConnectionState('connecting')
      if (state === ConnectionState.Disconnected) useMediaStore.getState().setConnectionState('disconnected')
      if (state === ConnectionState.Reconnecting) useMediaStore.getState().setConnectionState('reconnecting')
    })

    room.on(RoomEvent.ParticipantConnected, (participant) => {
      this.syncParticipant(participant)
    })

    room.on(RoomEvent.ParticipantDisconnected, (participant) => {
      this.cleanupParticipantTracks(participant.identity)
      useMediaStore.getState().removeParticipant(participant.identity)
    })

    room.on(RoomEvent.TrackPublished, (_publication, participant) => {
      this.syncParticipant(participant)
    })

    room.on(RoomEvent.TrackUnpublished, (publication, participant) => {
      this.handleTrackUnsubscribed(publication, participant)
      this.syncParticipant(participant)
    })

    room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      this.handleTrackSubscribed(track, publication, participant)
      this.syncParticipant(participant)
    })

    room.on(RoomEvent.TrackUnsubscribed, (track, publication, participant) => {
      this.handleTrackUnsubscribed(publication, participant, track)
      this.syncParticipant(participant)
    })

    room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
      const speakingIds = new Set(speakers.map((speaker) => speaker.identity))
      const participants = useMediaStore.getState().participants
      for (const userId of Object.keys(participants)) {
        useMediaStore.getState().setParticipantSpeaking(userId, speakingIds.has(userId))
      }
    })
  }

  private async applyLocalMediaPreferences(): Promise<void> {
    const room = this.room
    if (!room) return

    const { micEnabled, cameraEnabled } = useMediaStore.getState()

    try {
      await room.localParticipant.setMicrophoneEnabled(micEnabled)
      useMediaStore.getState().setPermissionError(null)
    } catch {
      useMediaStore.getState().setMicEnabled(false)
      useMediaStore.getState().setPermissionError('Microphone permission denied or unavailable.')
    }

    if (!cameraEnabled) return

    try {
      await room.localParticipant.setCameraEnabled(true)
      useMediaStore.getState().setPermissionError(null)
    } catch {
      useMediaStore.getState().setCameraEnabled(false)
      useMediaStore.getState().setPermissionError('Camera permission denied or unavailable.')
    }
  }

  private syncRemoteParticipants(): void {
    const room = this.room
    if (!room) return

    for (const participant of room.remoteParticipants.values()) {
      this.syncParticipant(participant)
      for (const publication of participant.trackPublications.values()) {
        if (!publication.track) continue
        this.handleTrackSubscribed(
          publication.track as RemoteTrack,
          publication as RemoteTrackPublication,
          participant,
        )
      }
    }
  }

  private syncParticipant(participant: RemoteParticipant): void {
    const microphonePublication = participant.getTrackPublication(Track.Source.Microphone)
    const cameraPublication = participant.getTrackPublication(Track.Source.Camera)

    useMediaStore.getState().upsertParticipant({
      userId: participant.identity,
      hasAudio: Boolean(microphonePublication),
      hasVideo: Boolean(cameraPublication),
      isSpeaking: participant.isSpeaking,
    })
  }

  private handleTrackSubscribed(
    track: RemoteTrack,
    publication: RemoteTrackPublication,
    participant: RemoteParticipant,
  ): void {
    if (track.kind === Track.Kind.Audio) {
      this.attachAudioTrack(track as RemoteAudioTrack, publication.trackSid, participant.identity)
      return
    }

    if (track.kind === Track.Kind.Video && publication.source === Track.Source.Camera) {
      this.videoTracks.set(publication.trackSid, {
        userId: participant.identity,
        track: track as RemoteVideoTrack,
      })
      useMediaStore.getState().addRemoteVideo({
        userId: participant.identity,
        trackSid: publication.trackSid,
      })
    }
  }

  private handleTrackUnsubscribed(
    publication: RemoteTrackPublication,
    _participant: RemoteParticipant,
    track?: RemoteTrack,
  ): void {
    const sid = publication.trackSid
    if (!sid) return

    const knownAudio = this.audioTracks.get(sid)
    if (knownAudio) {
      this.detachAudioTrack(sid, track)
      return
    }

    const knownVideo = this.videoTracks.get(sid)
    if (knownVideo) {
      this.detachVideoTrack(sid)
      return
    }

    if (publication.source === Track.Source.Camera) {
      this.videoTracks.delete(sid)
      useMediaStore.getState().removeRemoteVideo(sid)
    }
  }

  private attachAudioTrack(track: RemoteAudioTrack, trackSid: string, userId: string): void {
    if (this.audioTracks.has(trackSid)) return
    const element = track.attach()
    element.autoplay = true
    element.style.display = 'none'
    document.body.appendChild(element)
    this.audioTracks.set(trackSid, { track, element, userId })
  }

  private detachAudioTrack(trackSid: string, track?: RemoteTrack): void {
    const attachment = this.audioTracks.get(trackSid)
    if (!attachment) return

    const trackToDetach = track && track.kind === Track.Kind.Audio
      ? (track as RemoteAudioTrack)
      : attachment.track
    trackToDetach.detach(attachment.element)
    attachment.element.remove()
    this.audioTracks.delete(trackSid)
  }

  private detachVideoTrack(trackSid: string): void {
    this.videoTracks.delete(trackSid)
    useMediaStore.getState().removeRemoteVideo(trackSid)
  }

  private cleanupParticipantTracks(userId: string): void {
    for (const [trackSid, attachment] of this.audioTracks) {
      if (attachment.userId !== userId) continue
      this.detachAudioTrack(trackSid)
    }

    for (const [trackSid, attachment] of this.videoTracks) {
      if (attachment.userId !== userId) continue
      this.detachVideoTrack(trackSid)
    }
  }

  private cleanupRemoteTracks(): void {
    for (const trackSid of this.audioTracks.keys()) {
      this.detachAudioTrack(trackSid)
    }

    for (const trackSid of this.videoTracks.keys()) {
      this.detachVideoTrack(trackSid)
    }
  }
}

export const livekitClient = new LiveKitClient()
