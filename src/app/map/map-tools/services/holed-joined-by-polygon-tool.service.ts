import { Injectable, inject } from '@angular/core';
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
export class HoledJoinedByPolygonToolService implements MapTool {
  private readonly context = inject(MapToolContextService);
  private interaction?: Draw;
  private drawing = false;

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
      this.drawing = true;
      operationPolygonSource.clear();
    });

    this.interaction.on('drawend', (event) => {
      this.drawing = false;
      const geometry = event.feature.getGeometry();

      if (geometry instanceof Polygon) {
        void this.createHoledJoinedPolygon(geometry).catch((error: unknown) => {
          console.error('Could not create the joined polygon with a hole.', error);
        });
      }

      queueMicrotask(() => operationPolygonSource.clear());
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
    const operationPolygonSource = this.context.operationPolygonSource;

    if (map && this.interaction) {
      map.removeInteraction(this.interaction);
    }

    this.interaction = undefined;
    this.drawing = false;
    operationPolygonSource?.clear();
  }

  private async createHoledJoinedPolygon(joiningPolygon: Polygon): Promise<void> {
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

    const { default: difference } = await import('@turf/difference');
    const targetWithoutJoiningPolygon = difference({
      type: 'FeatureCollection',
      features: [targetFeature, joiningFeature],
    } satisfies TurfFeatureCollection<TurfPolygon | TurfMultiPolygon>);
    const joiningPolygonWithoutTarget = difference({
      type: 'FeatureCollection',
      features: [joiningFeature, targetFeature],
    } satisfies TurfFeatureCollection<TurfPolygon | TurfMultiPolygon>);
    const pieces = [targetWithoutJoiningPolygon, joiningPolygonWithoutTarget].filter(
      (piece): piece is TurfFeature<TurfPolygon | TurfMultiPolygon> => !!piece,
    );

    if (!pieces.length) {
      this.context.drawSource?.removeFeature(feature);
      this.context.selectDrawnPolygon(null);
      return;
    }

    const result =
      pieces.length === 1
        ? pieces[0]
        : await this.unionPieces(pieces);

    if (!result) {
      return;
    }

    const holedJoinedFeatures = this.context.readGeometryFeatures(result);

    this.context.drawSource?.removeFeature(feature);
    this.context.drawSource?.addFeatures(holedJoinedFeatures);
    this.context.selectDrawnPolygon(holedJoinedFeatures[0] ?? null);
  }

  private async unionPieces(
    pieces: TurfFeature<TurfPolygon | TurfMultiPolygon>[],
  ): Promise<TurfFeature<TurfPolygon | TurfMultiPolygon> | null> {
    const { default: union } = await import('@turf/union');
    return union({
      type: 'FeatureCollection',
      features: pieces,
    } satisfies TurfFeatureCollection<TurfPolygon | TurfMultiPolygon>);
  }
}
