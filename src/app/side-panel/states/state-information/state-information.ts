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

import { NumberFormatService } from '../../../shared/number-format.service';
import { StateSummary } from '../../../shared/state.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-state-information',
  imports: [],
  templateUrl: './state-information.html',
  styleUrl: './state-information.css',
})
export class StateInformation implements OnChanges, OnDestroy {
  @Input() state: StateSummary | null = null;
  @Output() closed = new EventEmitter<void>();

  private readonly numberFormat = inject(NumberFormatService);
  private closeTimer?: ReturnType<typeof setTimeout>;

  readonly visibleState = signal<StateSummary | null>(null);
  readonly closing = signal(false);

  ngOnChanges(): void {
    if (!this.state) {
      return;
    }

    this.clearCloseTimer();
    this.visibleState.set(this.state);
    this.closing.set(false);
  }

  ngOnDestroy(): void {
    this.clearCloseTimer();
  }

  closeDetails(): void {
    if (this.closing() || !this.visibleState()) {
      return;
    }

    this.closing.set(true);
    this.closeTimer = setTimeout(() => {
      this.visibleState.set(null);
      this.closing.set(false);
      this.closeTimer = undefined;
      this.closed.emit();
    }, 180);
  }

  formatNumber(value: number): string {
    return this.numberFormat.format(value);
  }

  private clearCloseTimer(): void {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }
}
