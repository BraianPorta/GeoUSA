import { Injectable, inject } from '@angular/core';
import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import type ModifyInteraction from 'ol/interaction/Modify';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class EditVerticesToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: ModifyInteraction;
  private activationId = 0;

  enable(): void {
    const map = this.context.map;
    const drawSource = this.context.drawSource;

    if (!map || !drawSource) {
      return;
    }

    const activationId = ++this.activationId;
    void this.loadInteraction(map, drawSource, activationId).catch((error: unknown) => {
      if (activationId === this.activationId) {
        console.error('Could not load the vertex editing tool.', error);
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
    drawSource: NonNullable<MapToolContextService['drawSource']>,
    activationId: number,
  ): Promise<void> {
    const { default: Modify } = await import('ol/interaction/Modify');

    if (
      activationId !== this.activationId ||
      map !== this.context.map ||
      drawSource !== this.context.drawSource
    ) {
      return;
    }

    const interaction = new Modify({
      source: drawSource,
      insertVertexCondition: () => false,
    });

    interaction.on('modifystart', (event) => {
      const [feature] = event.features.getArray();
      this.context.selectDrawnPolygon((feature as Feature<Geometry> | undefined) ?? null);
    });

    interaction.on('modifyend', (event) => {
      const [feature] = event.features.getArray();
      this.context.syncPolygonFeature(feature as Feature<Geometry> | undefined);
    });

    this.interaction = interaction;
    map.addInteraction(interaction);
  }
}
