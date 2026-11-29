import Phaser from 'phaser'

import { GameConfig } from './GameConfig'

export type SeededPipeSpawnData = {
  index: number
  spawnX: number
  gapCenterY: number
  gapSize: number
}

type SeededPipeGeneratorOptions = {
  seed: string
  sceneHeight: number
  // UBBW (0111): the server's layout for this run. Pipes beyond it fall back to the seeded random layout.
  layout?: [number, number][] | null
}

export class SeededPipeGenerator {
  private readonly seed: string
  private readonly sceneHeight: number
  private readonly layout: [number, number][] | null

  constructor({ seed, sceneHeight, layout }: SeededPipeGeneratorOptions) {
    this.seed = seed
    this.sceneHeight = sceneHeight
    this.layout = layout ?? null
  }

  getPipeSpawnData(index: number): SeededPipeSpawnData {
    const fixed = this.layout?.[index]
    if (fixed) {
      // the same sum as getSafeGapCenterY, with the server's position (0–1000) in place of the random pick
      const [f, gapSize] = fixed
      const { min, max } = this.gapRange(gapSize)
      return {
        index,
        spawnX: GameConfig.Pipe.StartX + index * GameConfig.Pipe.Spacing,
        gapCenterY: Math.round(min + (f / 1000) * (max - min)),
        gapSize,
      }
    }

    const rng = new Phaser.Math.RandomDataGenerator([
      `${this.seed}-pipe-${index}`,
    ])

    const gapSize = this.getGapSize(rng)

    return {
      index,
      spawnX: GameConfig.Pipe.StartX + index * GameConfig.Pipe.Spacing,
      gapCenterY: this.getSafeGapCenterY(rng, gapSize),
      gapSize,
    }
  }

  private getGapSize(rng: Phaser.Math.RandomDataGenerator): number {
    const targetGapSize = Phaser.Math.Clamp(
      Math.round(this.sceneHeight * 0.25),
      GameConfig.Pipe.MinGapSize,
      GameConfig.Pipe.MaxGapSize,
    )
    const minGapSize = Math.max(
      GameConfig.Pipe.MinGapSize,
      targetGapSize - GameConfig.Pipe.GapVariation,
    )
    const maxGapSize = Math.min(
      GameConfig.Pipe.MaxGapSize,
      targetGapSize + GameConfig.Pipe.GapVariation,
    )

    return rng.between(minGapSize, maxGapSize)
  }

  private gapRange(gapSize: number) {
    const halfGap = gapSize / 2
    const tall = this.sceneHeight / GameConfig.Canvas.Height
    return {
      min: Math.round(Math.max(GameConfig.Pipe.MinGapCenterY * tall, halfGap + GameConfig.Pipe.CapHeight)),
      max: Math.round(Math.min(GameConfig.Pipe.MaxGapCenterY * tall, this.sceneHeight - halfGap - GameConfig.Pipe.CapHeight)),
    }
  }

  private getSafeGapCenterY(
    rng: Phaser.Math.RandomDataGenerator,
    gapSize: number,
  ): number {
    const halfGap = gapSize / 2

    // UBBW: the canvas grows taller on phones (PhaserGame), so the gap range keeps its place relative to the
    // ground instead of bunching in the top of the screen.
    const tall = this.sceneHeight / GameConfig.Canvas.Height
    const minCenterY = Math.max(
      GameConfig.Pipe.MinGapCenterY * tall,
      halfGap + GameConfig.Pipe.CapHeight,
    )

    const maxCenterY = Math.min(
      GameConfig.Pipe.MaxGapCenterY * tall,
      this.sceneHeight - halfGap - GameConfig.Pipe.CapHeight,
    )

    return rng.between(Math.round(minCenterY), Math.round(maxCenterY))
  }
}
