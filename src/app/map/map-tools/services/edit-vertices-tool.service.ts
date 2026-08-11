import { Injectable, inject } from '@angular/core';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import Modify from 'ol/interaction/Modify';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class EditVerticesToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: Modify;

  enable(): void {
    const map = this.context.map;
    const drawSource = this.context.drawSource;

    if (!map || !drawSource) {
      return;
    }

    this.interaction = new Modify({
      source: drawSource,
      insertVertexCondition: () => false,
    });

    this.interaction.on('modifystart', (event) => {
      const [feature] = event.features.getArray();
      this.context.selectDrawnPolygon((feature as Feature<Geometry> | undefined) ?? null);
    });

    this.interaction.on('modifyend', (event) => {
      const [feature] = event.features.getArray();
      this.context.syncPolygonFeature(feature as Feature<Geometry> | undefined);
    });

    map.addInteraction(this.interaction);
  }

  disable(): void {
    const map = this.context.map;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
  }
}
