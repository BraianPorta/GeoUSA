import { Injectable, inject } from '@angular/core';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';

import { MapLayersService } from '../../services/map-layers.service';
import { MapToolContextService } from './map-tool-context.service';

@Injectable()
export class PanelOptionsToolService {
  private readonly context = inject(MapToolContextService);
  private readonly mapLayers = inject(MapLayersService);
  private importedLayerSequence = 0;

  async loadDroppedGeoJson(file: File): Promise<boolean> {
    try {
      const geoJsonFormat = this.context.geoJsonFormat;
      const drawStyle = this.context.drawStyle;

      if (!geoJsonFormat || !drawStyle) {
        return false;
      }

      const text = await file.text();
      const geoJson = JSON.parse(text);
      const features = geoJsonFormat.readFeatures(geoJson, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      }) as Feature<Geometry>[];

      if (!features.length) {
        return false;
      }

      const layerName = this.getGeoJsonLayerName(file.name);
      const layerId = `imported-${++this.importedLayerSequence}-${layerName}`;
      const source = new VectorSource<Feature<Geometry>>({
        features,
        wrapX: false,
      });
      const layer = new VectorLayer({
        source,
        style: drawStyle,
      });

      this.context.map?.addLayer(layer);
      this.context.registerImportedLayer(layerId, layer);
      this.mapLayers.registerLayer({ id: layerId, label: layerName });
      this.context.selectDrawnPolygon(null);

      const extent = this.context.getFeaturesExtent(features);

      if (extent) {
        this.context.map?.getView().fit(extent, {
          padding: [40, 40, 40, 40],
          duration: 250,
          maxZoom: 7,
        });
      }

      return true;
    } catch {
      return false;
    }
  }

  private getGeoJsonLayerName(fileName: string): string {
    const withoutExtension = fileName.replace(/\.geojson$/i, '').replace(/\.json$/i, '');
    return withoutExtension.trim() || `GeoJSON ${this.importedLayerSequence + 1}`;
  }
}
