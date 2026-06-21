import type { Signal } from './types';
import type { SmoothedRenderState } from './types';
import { lerp, getSignalColor, type SignalMatch } from './signal';

export class TuningState {
  private smoothedStrength: number = 0;
  private smoothedDistortion: number = 1;
  private smoothedStatic: number = 1;
  private smoothedVhsTint: number = 0;
  private smoothedSignalColor: [number, number, number] = [0.08, 0.08, 0.1];

  update(currentMatch: SignalMatch): void {
    const targetStrength = currentMatch.strength;
    this.smoothedStrength = lerp(this.smoothedStrength, targetStrength, 0.12);

    const targetDistortion = 1 - this.smoothedStrength * 0.85;
    this.smoothedDistortion = lerp(this.smoothedDistortion, targetDistortion, 0.1);

    const targetStatic = 1 - this.smoothedStrength * 0.7;
    this.smoothedStatic = lerp(this.smoothedStatic, targetStatic, 0.15);

    const targetVhsTint = this.smoothedStrength > 0.4 ? this.smoothedStrength : 0;
    this.smoothedVhsTint = lerp(this.smoothedVhsTint, targetVhsTint, 0.08);

    const targetColor = getSignalColor(currentMatch.signal, this.smoothedStrength);
    this.smoothedSignalColor = [
      lerp(this.smoothedSignalColor[0], targetColor[0], 0.1),
      lerp(this.smoothedSignalColor[1], targetColor[1], 0.1),
      lerp(this.smoothedSignalColor[2], targetColor[2], 0.1)
    ];
  }

  getStrength(): number {
    return this.smoothedStrength;
  }

  getSignal(): Signal | null {
    return null;
  }

  getRenderState(): SmoothedRenderState {
    return {
      strength: this.smoothedStrength,
      distortion: this.smoothedDistortion,
      static: this.smoothedStatic,
      vhsTint: this.smoothedVhsTint,
      signalColor: this.smoothedSignalColor
    };
  }

  reset(): void {
    this.smoothedStrength = 0;
    this.smoothedDistortion = 1;
    this.smoothedStatic = 1;
    this.smoothedVhsTint = 0;
    this.smoothedSignalColor = [0.08, 0.08, 0.1];
  }
}
