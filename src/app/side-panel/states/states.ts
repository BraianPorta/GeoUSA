import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Output,
} from '@angular/core';

import { StateSelectionChange, StateSummary } from '../../shared/state.model';
import { StateSelectionStore } from '../../shared/state-selection.store';
import { StateList } from './state-list/state-list';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-states',
  imports: [StateList],
  templateUrl: './states.html',
  styleUrl: './states.css',
})
export class States {
  @Output() readonly stateInformationOpened =
    new EventEmitter<StateSummary>();

  @Output() readonly statesComparisonOpened =
    new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
    new EventEmitter<HTMLElement>();

  private readonly stateSelectionStore =
    inject(StateSelectionStore);

  readonly tableStates = this.stateSelectionStore.tableStates;
  readonly selectedState = this.stateSelectionStore.selectedState;
  readonly selectedCodes = this.stateSelectionStore.selectedCodes;

  activateState(state: StateSummary): void {
    this.stateSelectionStore.activateState(state);
  }

  showDetails(state: StateSummary): void {
    this.stateInformationOpened.emit(state);
  }

  onSelectionChange(change: StateSelectionChange): void {
    this.stateSelectionStore.onSelectionChange(change);
  }

  compareSelected(event: MouseEvent): void {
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