import { Injectable, inject } from '@angular/core';
import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import type TransformInteraction from 'ol-ext/interaction/Transform';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class TransformPolygonToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: TransformInteraction;
  private activationId = 0;

  enable(): void {
    const map = this.context.map;
    const drawLayer = this.context.drawLayer;

    if (!map || !drawLayer) {
      return;
    }

    const activationId = ++this.activationId;
    void this.loadInteraction(map, drawLayer, activationId).catch((error: unknown) => {
      if (activationId === this.activationId) {
        console.error('Could not load the geometry transformation tool.', error);
      }
    });
  }

  disable(): void {
    this.activationId++;
    const map = this.context.map;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
  }

  private async loadInteraction(
    map: NonNullable<MapToolContextService['map']>,
    drawLayer: NonNullable<MapToolContextService['drawLayer']>,
    activationId: number,
  ): Promise<void> {
    const { default: Transform } = await import('ol-ext/interaction/Transform');

    if (
      activationId !== this.activationId ||
      map !== this.context.map ||
      drawLayer !== this.context.drawLayer
    ) {
      return;
    }

    const interaction = new Transform({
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
    const transformEvents = interaction as TransformInteraction & {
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

    this.interaction = interaction;
    map.addInteraction(interaction);

    if (this.context.selectedPolygonFeature) {
      interaction.select(this.context.selectedPolygonFeature);
    }
  }
}
