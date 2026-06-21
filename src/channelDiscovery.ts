import type { Signal, TunerState, WeatherOffset } from './types';
import { findBestSignalMatch, type SignalMatch } from './signal';

export interface DiscoveryState {
  currentMatch: SignalMatch;
  foundSignals: ReadonlySet<string>;
  totalSignals: number;
}

export interface ChannelDiscoveryEvents {
  onSignalFound?: (signal: Signal, foundCount: number, total: number) => void;
}

export class ChannelDiscovery {
  private signals: Signal[];
  private currentMatch: SignalMatch = { signal: null, strength: 0, vhfMatch: 0, uhfMatch: 0, antennaMatch: 0 };
  private foundSignals: Set<string> = new Set();
  private events: ChannelDiscoveryEvents;

  constructor(signals: Signal[], events: ChannelDiscoveryEvents = {}) {
    this.signals = signals;
    this.events = events;
  }

  update(tuner: TunerState, weatherOffset: WeatherOffset): void {
    const previousMatch = this.currentMatch;
    this.currentMatch = findBestSignalMatch(tuner, this.signals, weatherOffset);

    const signal = this.currentMatch.signal;
    const strength = this.currentMatch.strength;

    if (signal && strength > 0.7 && previousMatch.signal?.id !== signal.id) {
      if (!this.foundSignals.has(signal.id)) {
        this.foundSignals.add(signal.id);
        this.events.onSignalFound?.(signal, this.foundSignals.size, this.signals.length);
      }
    }
  }

  getCurrentMatch(): SignalMatch {
    return this.currentMatch;
  }

  getState(): DiscoveryState {
    return {
      currentMatch: this.currentMatch,
      foundSignals: this.foundSignals,
      totalSignals: this.signals.length
    };
  }

  hasFound(signalId: string): boolean {
    return this.foundSignals.has(signalId);
  }

  getFoundCount(): number {
    return this.foundSignals.size;
  }

  getTotalCount(): number {
    return this.signals.length;
  }

  reset(): void {
    this.foundSignals.clear();
    this.currentMatch = { signal: null, strength: 0, vhfMatch: 0, uhfMatch: 0, antennaMatch: 0 };
  }
}
