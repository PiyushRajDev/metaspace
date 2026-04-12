'use client'

import { MapElement } from '@metaspace/shared'
import { GameCanvas } from './GameCanvas'
import { GameHUD } from './GameHUD'
import { MiniMap } from './MiniMap'
import { ConnectionStatus } from './ConnectionStatus'
import { GameStatusBar } from './GameStatusBar'
import { MediaRuntime } from '@/features/media/components/MediaRuntime'

interface Props {
  spaceId: string
  spaceName: string
  spaceWidth: number
  spaceHeight: number
  initialElements: MapElement[]
}

export function GameShell({
  spaceId,
  spaceName,
  spaceWidth,
  spaceHeight,
  initialElements,
}: Props) {
  return (
    <div className="relative h-full overflow-hidden bg-[#A5B4C3]">
      <GameCanvas
        spaceId={spaceId}
        spaceWidth={spaceWidth}
        spaceHeight={spaceHeight}
        initialElements={initialElements}
      />
      <MediaRuntime spaceId={spaceId} />
      <GameHUD spaceName={spaceName} />
      <MiniMap />
      <GameStatusBar />
      <ConnectionStatus />
    </div>
  )
}
