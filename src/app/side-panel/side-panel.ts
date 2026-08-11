import {
  ChangeDetectionStrategy,
  Component,
  computed,
  EventEmitter,
  Output,
  signal,
} from '@angular/core';

import { StateSummary } from '../shared/state.model';
import { Area } from './area/area';
import { Layers } from './layers/layers';
import { States } from './states/states';

type PanelView = 'states' | 'area' | 'layers';

type PanelTab = {
  view: PanelView;
  label: string;
  icon: string;
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-side-panel',
  imports: [States, Area, Layers],
  templateUrl: './side-panel.html',
  styleUrl: './side-panel.css',
})
export class SidePanel {
  @Output() readonly stateInformationOpened =
    new EventEmitter<StateSummary>();

  @Output() readonly statesComparisonOpened =
    new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
    new EventEmitter<HTMLElement>();

  readonly panelView = signal<PanelView>('states');

  readonly panelTabs: PanelTab[] = [
    {
      view: 'states',
      label: 'States',
      icon: 'fi-rr-list',
    },
    {
      view: 'area',
      label: 'Area',
      icon: 'fi-rr-ruler-combined',
    },
    {
      view: 'layers',
      label: 'Layers',
      icon: 'fi-rr-layers',
    },
  ];

  readonly panelViewIndex = computed(() =>
    this.getPanelViewIndex(this.panelView()),
  );

  readonly panelTrackTransform = computed(
    () => `translateX(-${this.panelViewIndex() * 100}%)`,
  );

  setPanelView(view: PanelView): void {
    this.panelView.set(view);
  }

  openStateInformation(state: StateSummary): void {
    this.stateInformationOpened.emit(state);
  }

  openStatesComparison(): void {
    this.statesComparisonOpened.emit();
  }

  private getPanelViewIndex(view: PanelView): number {
    return Math.max(
      0,
      this.panelTabs.findIndex((tab) => tab.view === view),
    );
  }
}