import { Injectable, type WritableSignal, inject } from '@angular/core';
import booleanIntersects from '@turf/boolean-intersects';
import type {
  Feature as TurfFeature,
  MultiPolygon as TurfMultiPolygon,
  Polygon as TurfPolygon,
} from 'geojson';
import Feature from 'ol/Feature';
import OlMap from 'ol/Map';
import GeoJSON from 'ol/format/GeoJSON';
import Geometry from 'ol/geom/Geometry';
import Polygon from 'ol/geom/Polygon';
import { createEmpty, extend, getCenter, intersects as extentsIntersect, isEmpty } from 'ol/extent';
import VectorLayer from 'ol/layer/Vector';
import { getArea } from 'ol/sphere';
import VectorSource from 'ol/source/Vector';
import { Style } from 'ol/style';

import { StateSummary } from '../../../shared/state.model';
import { type MapLayerVisibility } from '../../services/map-layers.service';
import { MapSelectionService } from '../../services/map-selection.service';
import { StateSelectionStore } from '../../../shared/state-selection.store';

type ToolContextConfig = {
  map: OlMap;
  geoJsonFormat: GeoJSON;
  statesSource: VectorSource<Feature<Geometry>>;
  drawSource: VectorSource<Feature<Geometry>>;
  cutLineSource: VectorSource<Feature<Geometry>>;
  operationPolygonSource: VectorSource<Feature<Geometry>>;
  drawLayer: VectorLayer<VectorSource<Feature<Geometry>>>;
  drawStyle: Style;
  polygonToolsVisible: WritableSignal<boolean>;
};

@Injectable()
export class MapToolContextService {
  private readonly stateSelectionStore = inject(StateSelectionStore);
  private readonly mapSelection = inject(MapSelectionService);
  private config?: ToolContextConfig;
  private readonly importedLayers = new globalThis.Map<
    string,
    VectorLayer<VectorSource<Feature<Geometry>>>
  >();

  selectedPolygonFeature: Feature<Geometry> | null = null;

  configure(config: ToolContextConfig): void {
    this.config = config;
  }

  get map(): OlMap | undefined {
    return this.config?.map;
  }

  get geoJsonFormat(): GeoJSON | undefined {
    return this.config?.geoJsonFormat;
  }

  get statesSource(): VectorSource<Feature<Geometry>> | undefined {
    return this.config?.statesSource;
  }

  get drawSource(): VectorSource<Feature<Geometry>> | undefined {
    return this.config?.drawSource;
  }

  get cutLineSource(): VectorSource<Feature<Geometry>> | undefined {
    return this.config?.cutLineSource;
  }

  get operationPolygonSource(): VectorSource<Feature<Geometry>> | undefined {
    return this.config?.operationPolygonSource;
  }

  get drawLayer(): VectorLayer<VectorSource<Feature<Geometry>>> | undefined {
    return this.config?.drawLayer;
  }

  get drawStyle(): Style | undefined {
    return this.config?.drawStyle;
  }

  selectDrawnPolygon(feature: Feature<Geometry> | null): void {
    this.selectedPolygonFeature = feature;
    this.config?.polygonToolsVisible.set(!!feature);

    const geometry = feature?.getGeometry();
    this.mapSelection.setSelectedGeometryArea(this.getPolygonArea(geometry));

    if (geometry) {
      this.markStatesTouchedByPolygon(geometry);
    } else {
      this.replaceSelectedCodes([]);
    }

    this.drawSource?.changed();
  }

  deselectDrawnPolygon(): void {
    if (!this.selectedPolygonFeature) {
      return;
    }

    this.selectedPolygonFeature = null;
    this.config?.polygonToolsVisible.set(false);
    this.mapSelection.setSelectedGeometryArea(null);
    this.drawSource?.changed();
  }

  focusDrawnPolygon(feature: Feature<Geometry>): void {
    const geometry = feature.getGeometry();
    const map = this.map;

    if (!geometry || !map) {
      return;
    }

    const view = map.getView();
    const currentCenter = view.getCenter();
    const geometryCenter = getCenter(geometry.getExtent());
    const resolution = view.getResolution();
    const nextCenter = view.getConstrainedCenter(geometryCenter, resolution) ?? geometryCenter;
    const tolerance = (resolution ?? 1) * 4;

    if (currentCenter && this.centersAreClose(currentCenter, nextCenter, tolerance)) {
      return;
    }

    view.animate({
      center: nextCenter,
      duration: 360,
    });
  }

  syncPolygonFeature(feature: Feature<Geometry> | null | undefined): void {
    const geometry = feature?.getGeometry();

    if (!feature || !geometry) {
      return;
    }

    this.selectedPolygonFeature = feature;
    this.mapSelection.setSelectedGeometryArea(this.getPolygonArea(geometry));
    this.markStatesTouchedByPolygon(geometry);
    this.drawSource?.changed();
  }

  clearSelectedPolygon(): void {
    if (this.selectedPolygonFeature) {
      this.drawSource?.removeFeature(this.selectedPolygonFeature);
    }

    this.selectDrawnPolygon(null);
  }

  registerImportedLayer(
    layerId: string,
    layer: VectorLayer<VectorSource<Feature<Geometry>>>,
  ): void {
    this.importedLayers.set(layerId, layer);
  }

  applyImportedLayerVisibility(visibility: MapLayerVisibility): void {
    for (const [layerId, layer] of this.importedLayers) {
      layer.setVisible(visibility[layerId] ?? true);
    }
  }

  toTurfPolygonFeature(
    feature: Feature<Geometry>,
  ): TurfFeature<TurfPolygon | TurfMultiPolygon> | null {
    const geoJsonFormat = this.geoJsonFormat;

    if (!geoJsonFormat) {
      return null;
    }

    const geoJsonFeature = geoJsonFormat.writeFeatureObject(feature, {
      dataProjection: 'EPSG:3857',
      featureProjection: 'EPSG:3857',
    }) as TurfFeature<TurfPolygon | TurfMultiPolygon>;

    if (
      geoJsonFeature.geometry?.type !== 'Polygon' &&
      geoJsonFeature.geometry?.type !== 'MultiPolygon'
    ) {
      return null;
    }

    return geoJsonFeature;
  }

  readGeometryFeatures(feature: TurfFeature<TurfPolygon | TurfMultiPolygon>): Feature<Geometry>[] {
    return (
      (this.geoJsonFormat?.readFeatures(feature, {
        dataProjection: 'EPSG:3857',
        featureProjection: 'EPSG:3857',
      }) as Feature<Geometry>[] | undefined) ?? []
    );
  }

  findPolygonToOperate(cutter: Polygon): Feature<Geometry> | null {
    const cutterExtent = cutter.getExtent();
    const cutterFeature = this.toTurfPolygonFeature(new Feature<Geometry>(cutter));

    if (!cutterFeature) {
      return null;
    }

    const selectedFeature = this.selectedPolygonFeature;
    const selectedGeometry = selectedFeature?.getGeometry();

    if (
      selectedFeature &&
      selectedGeometry &&
      extentsIntersect(cutterExtent, selectedGeometry.getExtent())
    ) {
      const selectedTurfFeature = this.toTurfPolygonFeature(selectedFeature);

      if (selectedTurfFeature && booleanIntersects(selectedTurfFeature, cutterFeature)) {
        return selectedFeature;
      }
    }

    return (
      this.drawSource?.getFeatures().find((feature) => {
        const geometry = feature.getGeometry();

        if (
          !this.isPolygonalGeometry(geometry) ||
          !geometry ||
          !extentsIntersect(cutterExtent, geometry.getExtent())
        ) {
          return false;
        }

        const turfFeature = this.toTurfPolygonFeature(feature);
        return !!turfFeature && booleanIntersects(turfFeature, cutterFeature);
      }) ?? null
    );
  }

  getFeaturesExtent(features: Feature<Geometry>[]): ReturnType<typeof createEmpty> | null {
    const extent = createEmpty();

    for (const feature of features) {
      const geometry = feature.getGeometry();

      if (geometry) {
        extend(extent, geometry.getExtent());
      }
    }

    return isEmpty(extent) ? null : extent;
  }

  isPolygonalGeometry(geometry: Geometry | undefined): geometry is Geometry {
    const geometryType = geometry?.getType();
    return geometryType === 'Polygon' || geometryType === 'MultiPolygon';
  }

  private getPolygonArea(geometry: Geometry | undefined): number | null {
    return this.isPolygonalGeometry(geometry) ? getArea(geometry) : null;
  }

  private centersAreClose(first: number[], second: number[], tolerance: number): boolean {
    return (
      Math.abs(first[0] - second[0]) <= tolerance && Math.abs(first[1] - second[1]) <= tolerance
    );
  }

  private markStatesTouchedByPolygon(polygon: Geometry): void {
    this.replaceSelectedCodes(this.getCodesTouchedByPolygon(polygon));
  }

  private getCodesTouchedByPolygon(polygon: Geometry): string[] {
    const statesSource = this.statesSource;
    const geoJsonFormat = this.geoJsonFormat;

    if (!statesSource || !geoJsonFormat) {
      return [];
    }

    const polygonExtent = polygon.getExtent();
    const polygonGeoJson = geoJsonFormat.writeGeometryObject(polygon, {
      dataProjection: 'EPSG:3857',
      featureProjection: 'EPSG:3857',
    });

    return statesSource
      .getFeatures()
      .filter((feature) => {
        const geometry = feature.getGeometry();

        if (!geometry || !extentsIntersect(polygonExtent, geometry.getExtent())) {
          return false;
        }

        const stateGeoJson = geoJsonFormat.writeGeometryObject(geometry, {
          dataProjection: 'EPSG:3857',
          featureProjection: 'EPSG:3857',
        });

        return booleanIntersects(polygonGeoJson, stateGeoJson);
      })
      .map((feature) => {
        const summary = feature.get('stateSummary') as StateSummary | undefined;
        return summary?.code;
      })
      .filter((code): code is string => !!code);
  }

  private replaceSelectedCodes(codes: string[]): void {
    this.stateSelectionStore.replaceSelectedCodes(codes);
  }
}
