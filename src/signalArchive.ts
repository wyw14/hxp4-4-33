import type { Signal } from './types';
import type { ArchiveUIElements } from './types';

export class SignalArchive {
  private elements: ArchiveUIElements;
  private overlayActive: boolean = false;
  private binaryStream: string = '';
  private binaryTimer: number = 0;

  constructor(elements: ArchiveUIElements) {
    this.elements = elements;
  }

  updateSignalStrength(strength: number): void {
    const fillPercent = Math.min(100, strength * 100);
    this.elements.signalFill.style.width = `${fillPercent.toFixed(1)}%`;
  }

  updateOverlay(signal: Signal | null, strength: number): void {
    const shouldShow = strength > 0.7;

    if (shouldShow !== this.overlayActive) {
      this.overlayActive = shouldShow;
      this.elements.signalOverlay.classList.toggle('active', shouldShow);

      if (shouldShow && signal) {
        this.elements.signalName.textContent = signal.name;
        this.elements.signalDescription.textContent = signal.description;
        this.binaryStream = signal.fragmentPath;
      }
    }

    this.updateBinaryStream();
  }

  updateFoundCount(found: number, total: number): void {
    this.elements.foundCount.textContent = `Signals found: ${found} / ${total}`;
  }

  private updateBinaryStream(): void {
    this.binaryTimer += 1;
    if (this.binaryTimer > 3 && this.overlayActive) {
      this.binaryTimer = 0;
      const len = this.binaryStream.length;
      const extra = Math.floor(Math.random() * 12) + 4;
      let display = this.binaryStream;
      for (let i = 0; i < extra; i++) {
        display += Math.random() > 0.5 ? '1' : '0';
      }
      this.elements.binaryStream.textContent = display.substring(0, Math.min(len + extra, 80));
    }
  }

  reset(): void {
    this.overlayActive = false;
    this.binaryStream = '';
    this.binaryTimer = 0;
    this.elements.signalOverlay.classList.remove('active');
    this.elements.signalFill.style.width = '0%';
  }

  isOverlayActive(): boolean {
    return this.overlayActive;
  }

  static getElements(): ArchiveUIElements {
    const get = (id: string): HTMLElement => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Element not found: ${id}`);
      return el;
    };

    return {
      signalFill: get('signalFill'),
      signalOverlay: get('signalOverlay'),
      signalName: get('signalOverlay').querySelector('.signal-name') as HTMLElement,
      signalDescription: get('signalOverlay').querySelector('.signal-description') as HTMLElement,
      binaryStream: get('signalOverlay').querySelector('.binary-stream') as HTMLElement,
      foundCount: get('foundCount')
    };
  }
}
