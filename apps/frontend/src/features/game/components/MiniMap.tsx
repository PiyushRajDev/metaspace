'use client'

import { useEffect, useRef } from 'react'
import { useGameStore } from '../store/gameStore'

const MAP_W = 120
const MAP_H = 90

const ELEMENT_COLORS: Record<string, string> = {
  wall:   '#334155',
  desk:   '#92400e',
  chair:  '#7c3aed',
  plant:  '#16a34a',
  door:   '#b45309',
  window: '#38bdf8',
}

export function MiniMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const players = useGameStore((s) => s.players)
  const elements = useGameStore((s) => s.elements)
  const space = useGameStore((s) => s.space)
  const localUserId = useGameStore((s) => s.localUserId)
  const showMiniMap = useGameStore((s) => s.showMiniMap)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !space) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const scaleX = MAP_W / space.width
    const scaleY = MAP_H / space.height

    ctx.clearRect(0, 0, MAP_W, MAP_H)

    // Background
    ctx.fillStyle = '#cfd8e3'
    ctx.fillRect(0, 0, MAP_W, MAP_H)

    // Elements
    for (const el of elements) {
      ctx.fillStyle = ELEMENT_COLORS[el.type] ?? '#64748b'
      ctx.fillRect(
        el.x * scaleX,
        el.y * scaleY,
        el.width * scaleX,
        el.height * scaleY,
      )
    }

    // Players
    for (const player of players) {
      ctx.fillStyle = player.userId === localUserId ? '#7c3aed' : '#0284c7'
      const dotR = Math.max(2, Math.min(scaleX, scaleY) * 0.6)
      ctx.beginPath()
      ctx.arc(
        player.x * scaleX + scaleX / 2,
        player.y * scaleY + scaleY / 2,
        dotR,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }

    // Border
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 1
    ctx.strokeRect(0, 0, MAP_W, MAP_H)
  }, [players, elements, space, localUserId])

  if (!space || !showMiniMap) return null

  return (
    <div className="absolute bottom-4 right-4 overflow-hidden rounded-lg border border-slate-300/70 shadow-lg shadow-slate-900/20 dark:border-slate-600/80">
      <canvas
        ref={canvasRef}
        width={MAP_W}
        height={MAP_H}
        style={{ display: 'block' }}
      />
    </div>
  )
}
