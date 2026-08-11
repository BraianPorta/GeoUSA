import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { MapSelectionService } from '../../map/services/map-selection.service';
import { NumberFormatService } from '../../shared/number-format.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-area',
  imports: [],
  templateUrl: './area.html',
  styleUrl: './area.css',
})
export class Area {
  private readonly mapSelection = inject(MapSelectionService);
  private readonly numberFormat = inject(NumberFormatService);

  readonly selectedGeometryAreaSqM = this.mapSelection.selectedGeometryAreaSqM;

  formatNumber(value: number): string {
    return this.numberFormat.format(Math.round(value));
  }
}
