import * as PIXI from 'pixi.js'

export interface GameLayers {
  cameraRoot: PIXI.Container
  worldFloorLayer: PIXI.Container
  worldWallLayer: PIXI.Container
  worldObjectBackLayer: PIXI.Container
  playerLayer: PIXI.Container
  worldObjectFrontLayer: PIXI.Container
  fxLayer: PIXI.Container
  uiOverlayLayer: PIXI.Container
}

export function createLayerGraph(stage: PIXI.Container): GameLayers {
  const cameraRoot = new PIXI.Container()
  const worldFloorLayer = new PIXI.Container()
  const worldWallLayer = new PIXI.Container()
  const worldObjectBackLayer = new PIXI.Container()
  const playerLayer = new PIXI.Container()
  const worldObjectFrontLayer = new PIXI.Container()
  const fxLayer = new PIXI.Container()
  const uiOverlayLayer = new PIXI.Container()

  cameraRoot.addChild(worldFloorLayer)
  cameraRoot.addChild(worldWallLayer)
  cameraRoot.addChild(worldObjectBackLayer)
  cameraRoot.addChild(playerLayer)
  cameraRoot.addChild(worldObjectFrontLayer)
  cameraRoot.addChild(fxLayer)

  stage.addChild(cameraRoot)
  stage.addChild(uiOverlayLayer)

  return {
    cameraRoot,
    worldFloorLayer,
    worldWallLayer,
    worldObjectBackLayer,
    playerLayer,
    worldObjectFrontLayer,
    fxLayer,
    uiOverlayLayer,
  }
}

