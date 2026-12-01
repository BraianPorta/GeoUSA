import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from '@angular/core';

import { Credits } from './credits/credits';
import { AppMap } from './map/map';
import { DrawPolygonToolService } from './map/map-tools/services/draw-polygon-tool.service';
import { EditVerticesToolService } from './map/map-tools/services/edit-vertices-tool.service';
import { HoledJoinedByPolygonToolService } from './map/map-tools/services/holed-joined-by-polygon-tool.service';
import { PanelOptionsToolService } from './map/map-tools/services/insert-geojson-tool.service';
import { MapToolContextService } from './map/map-tools/services/map-tool-context.service';
import { MapToolsService } from './map/map-tools/services/map-tools.service';
import { PolygonCutByLineToolService } from './map/map-tools/services/polygon-cut-by-line-tool.service';
import { PolygonCutByPolygonToolService } from './map/map-tools/services/polygon-cut-by-polygon-tool.service';
import { PolygonJoinedByPolygonToolService } from './map/map-tools/services/polygon-joined-by-polygon-tool.service';
import { TransformPolygonToolService } from './map/map-tools/services/transform-polygon-tool.service';
import {
  ComparisonError,
  ComparisonErrorPosition,
} from './shared/comparison-error/comparison-error';
import { StatesComparison } from './shared/states-comparison/states-comparison';
import { SidePanel } from './side-panel/side-panel';
import { StateInformation } from './side-panel/states/state-information/state-information';
import { StateSelectionStore } from './shared/state-selection.store';
import { StateSummary } from './shared/state.model';
import { TopComponent } from './top-component/top-component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [
    AppMap,
    ComparisonError,
    Credits,
    SidePanel,
    StateInformation,
    StatesComparison,
    TopComponent,
  ],
  providers: [
    StateSelectionStore,
    MapToolContextService,
    MapToolsService,
    DrawPolygonToolService,
    EditVerticesToolService,
    TransformPolygonToolService,
    PolygonCutByLineToolService,
    PolygonCutByPolygonToolService,
    PolygonJoinedByPolygonToolService,
    HoledJoinedByPolygonToolService,
    PanelOptionsToolService,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly sidePanelOpen = signal(false);
  readonly stateInformation = signal<StateSummary | null>(null);
  readonly statesComparisonOpen = signal(false);

  readonly comparisonErrorPosition =
    signal<ComparisonErrorPosition | null>(null);

  toggleSidePanel(): void {
    this.sidePanelOpen.update((open) => !open);
  }

  closeSidePanelOnMobile(): void {
    if (window.matchMedia('(max-width: 880px)').matches) {
      this.sidePanelOpen.set(false);
    }
  }

  openStateInformation(state: StateSummary): void {
    this.closeComparisonError();
    this.stateInformation.set(state);
  }

  closeStateInformation(): void {
    this.stateInformation.set(null);
  }

  openStatesComparison(): void {
    this.closeComparisonError();
    this.statesComparisonOpen.set(true);
  }

  closeStatesComparison(): void {
    this.statesComparisonOpen.set(false);
  }

  showComparisonErrorNear(target: HTMLElement): void {
    const rect = target.getBoundingClientRect();
    const margin = 16;
    const gap = 10;
    const errorWidth = Math.min(
      260,
      window.innerWidth - margin * 2,
    );
    const above = rect.top >= 90;

    const desiredLeft =
      rect.left + rect.width / 2 - errorWidth / 2;

    const left = Math.min(
      Math.max(desiredLeft, margin),
      window.innerWidth - errorWidth - margin,
    );

    this.comparisonErrorPosition.set({
      left,
      top: above ? rect.top - gap : rect.bottom + gap,
      above,
    });
  }

  closeComparisonError(): void {
    this.comparisonErrorPosition.set(null);
  }
}