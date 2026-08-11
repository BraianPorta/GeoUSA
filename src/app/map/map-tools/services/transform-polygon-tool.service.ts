import { Injectable, inject } from '@angular/core';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import Transform from 'ol-ext/interaction/Transform';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class TransformPolygonToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: Transform;

  enable(): void {
    const map = this.context.map;
    const drawLayer = this.context.drawLayer;

    if (!map || !drawLayer) {
      return;
    }

    this.interaction = new Transform({
      layers: [drawLayer],
      hitTolerance: 8,
      translateFeature: true,
      translate: true,
      translateBBox: true,
      stretch: true,
      scale: true,
      rotate: false,
      selection: true,
      buffer: 4,
    });
    const transformEvents = this.interaction as Transform & {
      on(type: string, listener: (event: unknown) => unknown): unknown;
    };

    transformEvents.on('select', (event) => {
      const feature = (event as { feature?: Feature<Geometry> | null }).feature ?? null;
      this.context.selectDrawnPolygon(feature);
    });

    for (const eventName of ['translateend', 'scaleend', 'rotateend']) {
      transformEvents.on(eventName, (event) => {
        const feature =
          (event as { feature?: Feature<Geometry> | null }).feature ??
          this.context.selectedPolygonFeature;
        this.context.syncPolygonFeature(feature);
      });
    }

    map.addInteraction(this.interaction);

    if (this.context.selectedPolygonFeature) {
      this.interaction.select(this.context.selectedPolygonFeature);
    }
  }

  disable(): void {
    const map = this.context.map;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
  }
}
