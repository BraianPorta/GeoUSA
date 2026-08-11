import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { DrawPolygon } from './draw-polygon/draw-polygon';
import { EditVertices } from './edit-vertices/edit-vertices';
import { HoledJoinedByPolygon } from './holed-joined-by-polygon/holed-joined-by-polygon';
import { InsertGeojson } from './insert-geojson/insert-geojson';
import { PolygonCutByLine } from './polygon-cut-by-line/polygon-cut-by-line';
import { PolygonCutByPolygon } from './polygon-cut-by-polygon/polygon-cut-by-polygon';
import { PolygonJoinedByPolygon } from './polygon-joined-by-polygon/polygon-joined-by-polygon';
import { TransformPolygon } from './transform-polygon/transform-polygon';

export type CommonToolId =
  | 'draw-polygon'
  | 'edit-polygon-vertices'
  | 'transform-polygon'
  | 'polygon-cut-by-line'
  | 'polygon-cut-by-polygon'
  | 'polygon-joined-by-polygon'
  | 'holed-joined-by-polygon'
  | 'insert-geojson';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-commons-tools',
  imports: [
    DrawPolygon,
    EditVertices,
    TransformPolygon,
    PolygonCutByLine,
    PolygonCutByPolygon,
    PolygonJoinedByPolygon,
    HoledJoinedByPolygon,
    InsertGeojson,
  ],
  templateUrl: './commons-tools.html',
  styleUrl: './commons-tools.css',
})
export class CommonsTools {
  @Input() activeTool: CommonToolId | null = null;
  @Output() toolChange = new EventEmitter<CommonToolId | null>();

  setTool(tool: CommonToolId, active: boolean): void {
    this.toolChange.emit(active ? tool : null);
  }
}
