import { Injectable, inject } from '@angular/core';

import type { CommonToolId } from '../tools/commons-tools/commons-tools';
import { DrawPolygonToolService } from './draw-polygon-tool.service';
import { EditVerticesToolService } from './edit-vertices-tool.service';
import { MapToolContextService } from './map-tool-context.service';
import { HoledJoinedByPolygonToolService } from './holed-joined-by-polygon-tool.service';
import { PolygonCutByPolygonToolService } from './polygon-cut-by-polygon-tool.service';
import { PolygonCutByLineToolService } from './polygon-cut-by-line-tool.service';
import { PolygonJoinedByPolygonToolService } from './polygon-joined-by-polygon-tool.service';
import { TransformPolygonToolService } from './transform-polygon-tool.service';

export type MapTool = {
  enable(): void;
  disable(): void;
  cancelDrawing?(): boolean;
};

@Injectable()
export class MapToolsService {
  private readonly context = inject(MapToolContextService);
  private readonly drawPolygon = inject(DrawPolygonToolService);
  private readonly editVertices = inject(EditVerticesToolService);
  private readonly transformPolygon = inject(TransformPolygonToolService);
  private readonly polygonCutByLine = inject(PolygonCutByLineToolService);
  private readonly polygonCutByPolygon = inject(PolygonCutByPolygonToolService);
  private readonly polygonJoinedByPolygon = inject(PolygonJoinedByPolygonToolService);
  private readonly holedJoinedByPolygon = inject(HoledJoinedByPolygonToolService);
  private activeTool: MapTool | null = null;

  activate(tool: CommonToolId | null, previousTool: CommonToolId | null): void {
    this.disableAll();

    if (previousTool === 'draw-polygon' && tool === null) {
      this.context.selectDrawnPolygon(null);
    }

    this.activeTool = this.getTool(tool);
    this.activeTool?.enable();
  }

  cancelActiveDrawing(): boolean {
    return this.activeTool?.cancelDrawing?.() ?? false;
  }

  disableAll(): void {
    this.activeTool = null;

    for (const tool of this.tools) {
      tool.disable();
    }
  }

  private get tools(): MapTool[] {
    return [
      this.drawPolygon,
      this.editVertices,
      this.transformPolygon,
      this.polygonCutByLine,
      this.polygonCutByPolygon,
      this.polygonJoinedByPolygon,
      this.holedJoinedByPolygon,
    ];
  }

  private getTool(tool: CommonToolId | null): MapTool | null {
    switch (tool) {
      case 'draw-polygon':
        return this.drawPolygon;
      case 'edit-polygon-vertices':
        return this.editVertices;
      case 'transform-polygon':
        return this.transformPolygon;
      case 'polygon-cut-by-line':
        return this.polygonCutByLine;
      case 'polygon-cut-by-polygon':
        return this.polygonCutByPolygon;
      case 'polygon-joined-by-polygon':
        return this.polygonJoinedByPolygon;
      case 'holed-joined-by-polygon':
        return this.holedJoinedByPolygon;
      default:
        return null;
    }
  }
}
