import { Injectable, inject } from '@angular/core';
import difference from '@turf/difference';
import type {
  Feature as TurfFeature,
  FeatureCollection as TurfFeatureCollection,
  MultiPolygon as TurfMultiPolygon,
  Polygon as TurfPolygon,
} from 'geojson';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import Polygon from 'ol/geom/Polygon';
import Draw from 'ol/interaction/Draw';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

@Injectable()
export class PolygonCutByPolygonToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: Draw;

  enable(): void {
    const map = this.context.map;
    const operationPolygonSource = this.context.operationPolygonSource;

    if (!map || !operationPolygonSource) {
      return;
    }

    this.interaction = new Draw({
      source: operationPolygonSource,
      type: 'Polygon',
    });

    this.interaction.on('drawstart', () => {
      operationPolygonSource.clear();
    });

    this.interaction.on('drawend', (event) => {
      const geometry = event.feature.getGeometry();

      if (geometry instanceof Polygon) {
        this.cutDrawnPolygon(geometry);
      }

      queueMicrotask(() => operationPolygonSource.clear());
    });

    map.addInteraction(this.interaction);
  }

  disable(): void {
    const map = this.context.map;
    const operationPolygonSource = this.context.operationPolygonSource;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
    operationPolygonSource?.clear();
  }

  private cutDrawnPolygon(cutter: Polygon): void {
    const feature = this.context.findPolygonToOperate(cutter);
    const geometry = feature?.getGeometry();

    if (!feature || !this.context.isPolygonalGeometry(geometry)) {
      return;
    }

    const targetFeature = this.context.toTurfPolygonFeature(feature);
    const cutterFeature = this.context.toTurfPolygonFeature(new Feature<Geometry>(cutter));

    if (!targetFeature || !cutterFeature) {
      return;
    }

    const result = difference({
      type: 'FeatureCollection',
      features: [targetFeature, cutterFeature],
    } satisfies TurfFeatureCollection<TurfPolygon | TurfMultiPolygon>);

    this.context.drawSource?.removeFeature(feature);

    if (!result) {
      this.context.selectDrawnPolygon(null);
      return;
    }

    const cutFeatures = this.context.readGeometryFeatures(
      result as TurfFeature<TurfPolygon | TurfMultiPolygon>,
    );

    this.context.drawSource?.addFeatures(cutFeatures);
    this.context.selectDrawnPolygon(cutFeatures[0] ?? null);
  }
}
