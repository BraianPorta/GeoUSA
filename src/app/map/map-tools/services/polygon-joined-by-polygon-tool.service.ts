import { Injectable, inject } from '@angular/core';
import union from '@turf/union';
import type {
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
export class PolygonJoinedByPolygonToolService implements MapTool {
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
        this.joinDrawnPolygon(geometry);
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

  private joinDrawnPolygon(joiningPolygon: Polygon): void {
    const feature = this.context.findPolygonToOperate(joiningPolygon);
    const geometry = feature?.getGeometry();

    if (!feature || !this.context.isPolygonalGeometry(geometry)) {
      return;
    }

    const targetFeature = this.context.toTurfPolygonFeature(feature);
    const joiningFeature = this.context.toTurfPolygonFeature(new Feature<Geometry>(joiningPolygon));

    if (!targetFeature || !joiningFeature) {
      return;
    }

    const result = union({
      type: 'FeatureCollection',
      features: [targetFeature, joiningFeature],
    } satisfies TurfFeatureCollection<TurfPolygon | TurfMultiPolygon>);

    if (!result) {
      return;
    }

    const joinedFeatures = this.context.readGeometryFeatures(result);

    this.context.drawSource?.removeFeature(feature);
    this.context.drawSource?.addFeatures(joinedFeatures);
    this.context.selectDrawnPolygon(joinedFeatures[0] ?? null);
  }
}
