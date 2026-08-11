import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  inject,
  signal,
} from '@angular/core';

import { StateSummary } from '../state.model';
import { StateSelectionStore } from '../state-selection.store';
import { NumberFormatService } from '../number-format.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-states-comparison',
  templateUrl: './states-comparison.html',
  styleUrl: './states-comparison.css',
})
export class StatesComparison implements OnChanges, OnDestroy {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  private readonly stateSelectionStore = inject(StateSelectionStore);
  private readonly numberFormat = inject(NumberFormatService);
  private closeTimer?: ReturnType<typeof setTimeout>;

  readonly comparisonStates = this.stateSelectionStore.comparisonStates;
  readonly visible = signal(false);
  readonly closing = signal(false);

  ngOnChanges(): void {
    if (!this.open) {
      return;
    }

    this.clearCloseTimer();
    this.visible.set(true);
    this.closing.set(false);
  }

  ngOnDestroy(): void {
    this.clearCloseTimer();
  }

  closeComparison(): void {
    if (this.closing() || !this.visible()) {
      return;
    }

    this.closing.set(true);
    this.closeTimer = setTimeout(() => {
      this.visible.set(false);
      this.closing.set(false);
      this.closeTimer = undefined;
      this.closed.emit();
    }, 180);
  }

  formatNumber(value: number): string {
    return this.numberFormat.format(value);
  }

  formatPercentOfPopulation(value: number, population: number): string {
    return this.getPercentOfPopulation(value, population).toFixed(2);
  }

  getCasePercentClass(state: StateSummary): string {
    return this.getPercentOfPopulation(state.cases, state.population) >= 10
      ? 'percent-danger'
      : 'percent-ok';
  }

  getHospitalizationPercentClass(state: StateSummary): string {
    return this.getPercentOfPopulation(state.hospitalized, state.population) >= 0.45
      ? 'percent-danger'
      : 'percent-ok';
  }

  private clearCloseTimer(): void {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }

  private getPercentOfPopulation(value: number, population: number): number {
    return population ? (value / population) * 100 : 0;
  }
}
