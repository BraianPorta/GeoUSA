import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

import {
  CommonToolId,
  CommonsTools,
} from './commons-tools/commons-tools';
import { SelectedPolygonTools } from './selected-polygon-tools/selected-polygon-tools';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-tools',
  imports: [CommonsTools, SelectedPolygonTools],
  templateUrl: './tools.html',
  styleUrl: './tools.css',
})
export class Tools {
  @Input() activeTool: CommonToolId | null = null;
  @Input() polygonToolsVisible = false;

  @Output() readonly activeToolChange =
    new EventEmitter<CommonToolId | null>();

  @Output() readonly polygonDeleted =
    new EventEmitter<void>();

  @Output() readonly statesComparisonOpened =
    new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
    new EventEmitter<HTMLElement>();

  get selectedPolygonToolsVisible(): boolean {
    return (
      this.polygonToolsVisible &&
      (
        this.activeTool === 'draw-polygon' ||
        this.activeTool === 'transform-polygon' ||
        this.activeTool === null
      )
    );
  }
}