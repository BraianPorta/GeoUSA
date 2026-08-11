import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Output,
} from '@angular/core';

import { StateSelectionStore } from '../../../../../shared/state-selection.store';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-compare-polygon',
  templateUrl: './compare-polygon.html',
  styleUrl: './compare-polygon.css',
})
export class ComparePolygon {
  @Output() readonly statesComparisonOpened =
    new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
    new EventEmitter<HTMLElement>();

  private readonly stateSelectionStore =
    inject(StateSelectionStore);

  readonly selectedCodes =
    this.stateSelectionStore.selectedCodes;

  compare(event: MouseEvent): void {
    if (this.selectedCodes().length < 2) {
      const target = event.currentTarget;

      if (target instanceof HTMLElement) {
        this.comparisonErrorRequested.emit(target);
      }

      return;
    }

    this.statesComparisonOpened.emit();
  }
}