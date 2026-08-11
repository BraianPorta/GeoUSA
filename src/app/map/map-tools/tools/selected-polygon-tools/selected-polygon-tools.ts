import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
} from '@angular/core';

import { ComparePolygon } from './compare-polygon/compare-polygon';
import { DeletePolygon } from './delete-polygon/delete-polygon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-selected-polygon-tools',
  imports: [ComparePolygon, DeletePolygon],
  templateUrl: './selected-polygon-tools.html',
  styleUrl: './selected-polygon-tools.css',
})
export class SelectedPolygonTools {
  @Output() readonly polygonDeleted =
    new EventEmitter<void>();

  @Output() readonly statesComparisonOpened =
    new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
    new EventEmitter<HTMLElement>();
}