import { CRTRenderer } from './renderer';
import { AudioManager } from './audio';
import { KnobController, type KnobParam } from './knobs';
import { WeatherSystem, type SignalMatch } from './signal';
import { ChannelDiscovery } from './channelDiscovery';
import { SignalArchive } from './signalArchive';
import { TuningState } from './tuningState';
import type { SignalsData, TunerState, WeatherOffset } from './types';

class Game {
  private renderer: CRTRenderer | null = null;
  private audioManager: AudioManager;
  private knobController: KnobController | null = null;
  private weatherSystem: WeatherSystem | null = null;

  private tuner: TunerState = { vhf: 100, uhf: 400, antenna: 180 };
  private weatherOffset: WeatherOffset = { vhfShift: 0, uhfShift: 0, antennaShift: 0 };

  private channelDiscovery: ChannelDiscovery | null = null;
  private signalArchive: SignalArchive | null = null;
  private tuningState: TuningState | null = null;

  private audioToggle: HTMLButtonElement | null = null;

  constructor() {
    this.audioManager = new AudioManager();
  }

  async init(): Promise<void> {
    try {
      const signalsData = await this.loadSignals();
      this.weatherSystem = new WeatherSystem(signalsData.weatherConfig);

      this.channelDiscovery = new ChannelDiscovery(signalsData.signals, {
        onSignalFound: (_, foundCount, total) => {
          this.signalArchive?.updateFoundCount(foundCount, total);
        }
      });

      this.signalArchive = new SignalArchive(SignalArchive.getElements());
      this.tuningState = new TuningState();
    } catch (e) {
      console.error('Failed to load signals:', e);
      return;
    }

    const canvas = document.getElementById('glCanvas') as HTMLCanvasElement;
    this.renderer = new CRTRenderer(canvas);

    this.knobController = new KnobController([
      {
        param: 'vhf',
        element: document.getElementById('vhfKnob')!,
        valueElement: document.getElementById('vhfValue')!,
        min: 0,
        max: 250,
        initialValue: 100,
        sensitivity: 0.8
      },
      {
        param: 'uhf',
        element: document.getElementById('uhfKnob')!,
        valueElement: document.getElementById('uhfValue')!,
        min: 100,
        max: 800,
        initialValue: 400,
        sensitivity: 1.2
      },
      {
        param: 'antenna',
        element: document.getElementById('antennaKnob')!,
        valueElement: document.getElementById('antennaValue')!,
        min: 0,
        max: 360,
        initialValue: 180,
        sensitivity: 1.5
      }
    ], (param: KnobParam, value: number) => {
      this.tuner[param] = value;
    });

    this.audioToggle = document.getElementById('audioToggle') as HTMLButtonElement;
    this.audioToggle.addEventListener('click', async () => {
      if (!this.audioManager['isInitialized']) {
        await this.audioManager.init();
      }
      this.audioManager.resume();
      const enabled = this.audioManager.toggle();
      this.audioToggle?.classList.toggle('active', enabled);
    });

    window.addEventListener('resize', () => {
      this.renderer?.resize();
    });

    void this.knobController;

    this.animate();
  }

  private async loadSignals(): Promise<SignalsData> {
    const response = await fetch('/signals.json');
    if (!response.ok) throw new Error('Failed to load signals');
    return response.json();
  }

  private updateAudio(currentMatch: SignalMatch, strength: number): void {
    this.audioManager.setNoiseIntensity(strength);

    if (currentMatch.signal && strength > 0.3) {
      const baseFreq = currentMatch.signal.id === 'signal_01' ? 220
        : currentMatch.signal.id === 'signal_02' ? 440
        : currentMatch.signal.id === 'signal_03' ? 660
        : 330;
      const wobble = Math.sin(performance.now() * 0.008) * 15;
      this.audioManager.setSignalTone(baseFreq + wobble, strength);
    } else {
      this.audioManager.setSignalTone(0, 0);
    }

    this.audioManager.update();
  }

  private animate(): void {
    if (this.weatherSystem && this.channelDiscovery && this.tuningState && this.signalArchive && this.renderer) {
      const weatherResult = this.weatherSystem.update();
      this.weatherOffset = weatherResult.offset;

      this.channelDiscovery.update(this.tuner, this.weatherOffset);
      const currentMatch = this.channelDiscovery.getCurrentMatch();

      this.tuningState.update(currentMatch);
      const renderState = this.tuningState.getRenderState();
      const strength = renderState.strength;

      this.renderer.render({
        signalStrength: strength,
        staticAmount: renderState.static,
        distortionAmount: renderState.distortion,
        vhsTint: renderState.vhsTint,
        signalColor: renderState.signalColor,
        rainIntensity: weatherResult.rainIntensity,
        flash: weatherResult.flash
      });

      this.updateAudio(currentMatch, strength);

      this.signalArchive.updateSignalStrength(strength);
      this.signalArchive.updateOverlay(currentMatch.signal, strength);
    }

    requestAnimationFrame(() => this.animate());
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  const game = new Game();
  await game.init();
});
