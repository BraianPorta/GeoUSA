import { Injectable, inject } from '@angular/core';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import Polygon from 'ol/geom/Polygon';
import Draw from 'ol/interaction/Draw';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class DrawPolygonToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: Draw;
  private drawing = false;

  enable(): void {
    const map = this.context.map;
    const drawSource = this.context.drawSource;

    if (!map || !drawSource) {
      return;
    }

    this.interaction = new Draw({
      source: drawSource,
      type: 'Polygon',
    });

    this.interaction.on('drawstart', () => {
      this.drawing = true;
      this.context.selectDrawnPolygon(null);
    });

    this.interaction.on('drawend', (event) => {
      this.drawing = false;
      const feature = event.feature as Feature<Geometry>;
      const geometry = feature.getGeometry();

      if (!geometry) {
        return;
      }

      this.context.selectDrawnPolygon(feature);
      this.context.focusDrawnPolygon(feature);
    });

    map.addInteraction(this.interaction);
  }

  cancelDrawing(): boolean {
    if (!this.drawing || !this.interaction) {
      return false;
    }

    this.interaction.abortDrawing();
    this.drawing = false;
    return true;
  }

  disable(): void {
    const map = this.context.map;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
    this.drawing = false;
  }
}
