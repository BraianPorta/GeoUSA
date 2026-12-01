import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  OnDestroy,
  Output,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import Feature from 'ol/Feature';
import OlMap from 'ol/Map';
import View from 'ol/View';
import GeoJSON from 'ol/format/GeoJSON';
import Geometry from 'ol/geom/Geometry';
import { defaults as defaultInteractions } from 'ol/interaction/defaults';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorImageLayer from 'ol/layer/VectorImage';
import { fromLonLat, transformExtent } from 'ol/proj';
import OSM from 'ol/source/OSM';
import VectorSource from 'ol/source/Vector';
import { Circle as CircleStyle, Fill, Stroke, Style } from 'ol/style';
import { defaults as defaultControls } from 'ol/control/defaults';
import LegendControl from 'ol-ext/control/Legend';
import Legend from 'ol-ext/legend/Legend';

import { StateSummary } from '../shared/state.model';
import { CommonToolId } from './map-tools/tools/commons-tools/commons-tools';
import { Tools } from './map-tools/tools/tools';
import { MapDataService } from './services/map-data.service';
import { MapLayersService } from './services/map-layers.service';
import { MapToolContextService } from './map-tools/services/map-tool-context.service';
import { MapToolsService } from './map-tools/services/map-tools.service';
import { PanelOptionsToolService } from './map-tools/services/insert-geojson-tool.service';
import { NumberFormatService } from '../shared/number-format.service';
import { StateSelectionStore } from '../shared/state-selection.store';

type LegendItem = {
  label: string;
  color: string;
  min: number;
  max: number;
};
type TooltipState = {
  visible: boolean;
  x: number;
  y: number;
  state: StateSummary | null;
};

const US_CENTER = fromLonLat([-98.5, 39.5]);
const US_VIEW_EXTENT = transformExtent(
  [-179, 10, -60, 73],
  'EPSG:4326',
  'EPSG:3857',
);
const INITIAL_ZOOM = 4.15;
const SELECTED_STATE_COLOR = '#ff4f93';

const HIDDEN_TOOLTIP: TooltipState = {
  visible: false,
  x: 0,
  y: 0,
  state: null,
};

const CLICK_BLOCKING_TOOLS = new Set<CommonToolId>([
  'draw-polygon',
  'polygon-cut-by-line',
  'polygon-cut-by-polygon',
  'polygon-joined-by-polygon',
  'holed-joined-by-polygon',
]);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-map',
  imports: [Tools],
  templateUrl: './map.html',
  styleUrl: './map.css',
})
export class AppMap implements AfterViewInit, OnDestroy {
  @Output() statesComparisonOpened = new EventEmitter<void>();

  @Output() readonly comparisonErrorRequested =
  new EventEmitter<HTMLElement>();
  @Output() readonly toolSelected = new EventEmitter<void>();

  @ViewChild('mapContainer', { static: true })
  private readonly mapContainer!: ElementRef<HTMLDivElement>;

  private readonly stateSelectionStore = inject(StateSelectionStore);
  private readonly mapData = inject(MapDataService);
  private readonly mapLayers = inject(MapLayersService);
  private readonly mapTools = inject(MapToolsService);
  private readonly toolContext = inject(MapToolContextService);
  private readonly panelOptionsTool = inject(PanelOptionsToolService);
  private readonly numberFormat = inject(NumberFormatService);

  readonly selectedState = this.stateSelectionStore.selectedState;
  readonly states = this.stateSelectionStore.states;
  readonly selectedCodes = this.stateSelectionStore.selectedCodes;
  readonly activeTool = signal<CommonToolId | null>(null);
  readonly dragGeoJsonActive = signal(false);
  readonly geoJsonDropAvailable = signal(false);
  readonly polygonToolsVisible = signal(false);
  readonly tooltip = signal<TooltipState>(HIDDEN_TOOLTIP);

  readonly legendItems: LegendItem[] = [
    { label: '< 200,000 cases', color: '#19d957', min: 0, max: 200_000 },
    { label: '200,000 - 400,000 cases', color: '#ffd329', min: 200_000, max: 400_000 },
    { label: '> 400,000 cases', color: '#ff1f1f', min: 400_000, max: Number.POSITIVE_INFINITY },
  ];

  private readonly statesSource = new VectorSource<Feature<Geometry>>({
    wrapX: false,
  });
  private readonly drawSource = new VectorSource<Feature<Geometry>>({
    wrapX: false,
  });
  private readonly cutLineSource = new VectorSource<Feature<Geometry>>({
    wrapX: false,
  });
  private readonly operationPolygonSource = new VectorSource<Feature<Geometry>>({
    wrapX: false,
  });
  private readonly selectedStatesSource = new VectorSource<Feature<Geometry>>({
    wrapX: false,
  });
  private readonly geoJsonFormat = new GeoJSON();
  private readonly stateStyleCache = new Map<string, Style>();
  private readonly stateFeaturesByCode = new Map<string, Feature<Geometry>>();
  private readonly stateStroke = new Stroke({
    color: '#ffffff',
    width: 1,
  });
  private readonly selectedStateStyle = new Style({
    fill: new Fill({ color: SELECTED_STATE_COLOR }),
    stroke: this.stateStroke,
  });
  private readonly missingDataStyle = new Style({
    fill: new Fill({ color: '#d8dde6' }),
    stroke: this.stateStroke,
  });
  private readonly drawStyle = new Style({
    fill: new Fill({ color: 'rgba(74, 140, 255, 0.18)' }),
    stroke: new Stroke({ color: '#2f7cff', width: 2 }),
    image: new CircleStyle({
      radius: 6,
      fill: new Fill({ color: '#2f7cff' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 }),
    }),
  });
  private readonly selectedDrawStyle = new Style({
    fill: new Fill({ color: 'rgba(107, 192, 255, 0.24)' }),
    stroke: new Stroke({ color: '#6bc0ff', width: 3 }),
    image: new CircleStyle({
      radius: 7,
      fill: new Fill({ color: '#6bc0ff' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 }),
    }),
  });
  private readonly cutLineStyle = new Style({
    stroke: new Stroke({
      color: '#ff3b5f',
      width: 3,
      lineDash: [10, 6],
    }),
  });
  private readonly operationPolygonStyle = new Style({
    fill: new Fill({ color: 'rgba(0, 194, 255, 0.28)' }),
    stroke: new Stroke({ color: '#00bfff', width: 2 }),
  });

  private map?: OlMap;
  private statesLayer?: VectorImageLayer<VectorSource<Feature<Geometry>>>;
  private selectedStatesLayer?: VectorLayer<VectorSource<Feature<Geometry>>>;
  private drawLayer?: VectorLayer<VectorSource<Feature<Geometry>>>;
  private hideTooltipHandler?: () => void;

  constructor() {
    effect(() => {
      this.updateSelectedStates(this.selectedCodes());
    });
    effect(() => {
      this.mapLayers.layerVisibility();
      this.applyLayerVisibility();
    });
  }

  async ngAfterViewInit(): Promise<void> {
    this.createMap();
    await this.loadData();
  }

  ngOnDestroy(): void {
    if (this.hideTooltipHandler) {
      this.mapContainer.nativeElement.removeEventListener('pointerleave', this.hideTooltipHandler);
    }
    this.mapTools.disableAll();
    this.map?.setTarget(undefined);
  }

  formatNumber(value: number): string {
    return this.numberFormat.format(value);
  }

  setActiveTool(tool: CommonToolId | null): void {
    const previousTool = this.activeTool();
    this.activeTool.set(tool);
    this.dragGeoJsonActive.set(false);
    this.geoJsonDropAvailable.set(tool === 'insert-geojson' && previousTool !== 'insert-geojson');
    this.mapTools.activate(tool, previousTool);

    if (tool && CLICK_BLOCKING_TOOLS.has(tool)) {
      this.tooltip.set(HIDDEN_TOOLTIP);
      this.mapContainer.nativeElement.style.cursor = '';
    }

    if (tool !== null) {
      this.toolSelected.emit();
    }
  }

  @HostListener('document:keydown', ['$event'])
  cancelDrawingOnEscape(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.mapTools.cancelActiveDrawing()) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  onMapDragOver(event: DragEvent): void {
    if (this.activeTool() !== 'insert-geojson' || !this.geoJsonDropAvailable()) {
      return;
    }

    event.preventDefault();
    this.dragGeoJsonActive.set(true);
  }

  onMapDragLeave(event: DragEvent): void {
    if (event.currentTarget === event.target) {
      this.dragGeoJsonActive.set(false);
    }
  }

  async onMapDrop(event: DragEvent): Promise<void> {
    if (this.activeTool() !== 'insert-geojson' || !this.geoJsonDropAvailable()) {
      return;
    }

    event.preventDefault();
    this.dragGeoJsonActive.set(false);

    const file = event.dataTransfer?.files?.[0];

    if (!file) {
      return;
    }

    const loaded = await this.panelOptionsTool.loadDroppedGeoJson(file);

    if (loaded) {
      this.setActiveTool(null);
    }
  }

  private createMap(): void {
    const statesLayer = new VectorImageLayer({
      source: this.statesSource,
      style: (feature) => this.getStateStyle(feature as Feature<Geometry>),
      imageRatio: 1.25,
    });

    const drawLayer = new VectorLayer({
      source: this.drawSource,
      style: (feature) => this.getDrawnPolygonStyle(feature as Feature<Geometry>),
    });
    const selectedStatesLayer = new VectorLayer({
      source: this.selectedStatesSource,
      style: this.selectedStateStyle,
    });
    this.statesLayer = statesLayer;
    this.selectedStatesLayer = selectedStatesLayer;
    this.drawLayer = drawLayer;

    const cutLineLayer = new VectorLayer({
      source: this.cutLineSource,
      style: this.cutLineStyle,
    });

    const operationPolygonLayer = new VectorLayer({
      source: this.operationPolygonSource,
      style: this.operationPolygonStyle,
    });

    this.map = new OlMap({
      target: this.mapContainer.nativeElement,
      controls: defaultControls({ zoom: false }),
      interactions: defaultInteractions({ doubleClickZoom: false }),
      layers: [
        new TileLayer({
          source: new OSM({
            wrapX: true,
          }),
        }),
        statesLayer,
        selectedStatesLayer,
        drawLayer,
        cutLineLayer,
        operationPolygonLayer,
      ],
      view: new View({
        center: US_CENTER,
        zoom: INITIAL_ZOOM,
        minZoom: INITIAL_ZOOM,
        maxZoom: 8,
        extent: US_VIEW_EXTENT,
        showFullExtent: true,
      }),
    });
    this.toolContext.configure({
      map: this.map,
      geoJsonFormat: this.geoJsonFormat,
      statesSource: this.statesSource,
      drawSource: this.drawSource,
      cutLineSource: this.cutLineSource,
      operationPolygonSource: this.operationPolygonSource,
      drawLayer,
      drawStyle: this.drawStyle,
      polygonToolsVisible: this.polygonToolsVisible,
    });
    this.applyLayerVisibility();

    this.map.on('pointermove', (event) => {
      const activeTool = this.activeTool();

      if (activeTool && CLICK_BLOCKING_TOOLS.has(activeTool)) {
        return;
      }

      const target = this.map?.getTargetElement();
      if (!target) {
        return;
      }

      if (event.dragging) {
        target.style.cursor = '';
        this.tooltip.set(HIDDEN_TOOLTIP);
        return;
      }

      const feature = this.map?.forEachFeatureAtPixel(event.pixel, (candidate) => candidate, {
        layerFilter: (layer) => layer === drawLayer || layer === statesLayer,
      });
      const isFeature = feature instanceof Feature;
      const cursor = isFeature ? 'pointer' : '';

      if (target.style.cursor !== cursor) {
        target.style.cursor = cursor;
      }

      if (isFeature && feature.get('stateSummary')) {
        const state = (feature as Feature<Geometry>).get('stateSummary') as
          StateSummary | undefined;
        this.tooltip.set({
          visible: !!state,
          x: event.pixel[0] + 14,
          y: event.pixel[1] + 14,
          state: state ?? null,
        });
      } else {
        this.tooltip.set(HIDDEN_TOOLTIP);
      }
    });

    this.map.on('click', (event) => {
      const activeTool = this.activeTool();

      if (activeTool && CLICK_BLOCKING_TOOLS.has(activeTool)) {
        return;
      }

      const drawnPolygon = this.map?.forEachFeatureAtPixel(event.pixel, (candidate) => candidate, {
        layerFilter: (layer) => layer === drawLayer,
      });

      if (drawnPolygon instanceof Feature) {
        const feature = drawnPolygon as Feature<Geometry>;
        this.toolContext.selectDrawnPolygon(feature);

        if (activeTool === null) {
          this.toolContext.focusDrawnPolygon(feature);
        }

        return;
      }

      const feature = this.map?.forEachFeatureAtPixel(event.pixel, (candidate) => candidate, {
        layerFilter: (layer) => layer === statesLayer,
      });

      if (feature instanceof Feature) {
        this.selectState(feature as Feature<Geometry>);
        return;
      }

      this.toolContext.deselectDrawnPolygon();
    });

    this.hideTooltipHandler = () => {
      this.tooltip.set(HIDDEN_TOOLTIP);
    };
    this.mapContainer.nativeElement.addEventListener('pointerleave', this.hideTooltipHandler);
    this.addLegend();
  }

  private async loadData(): Promise<void> {
    try {
      const { stateFeatures, stateSummaries } = await this.mapData.loadInitialData();

      this.statesSource.clear();
      this.statesSource.addFeatures(stateFeatures);
      this.stateFeaturesByCode.clear();

      for (const feature of stateFeatures) {
        const summary = feature.get('stateSummary') as StateSummary | undefined;

        if (summary) {
          this.stateFeaturesByCode.set(summary.code, feature);
        }
      }

      this.updateSelectedStates(this.selectedCodes());

      const view = this.map?.getView();

      if (view) {
        view.setCenter(US_CENTER);
        view.setZoom(INITIAL_ZOOM);
      }

      this.stateSelectionStore.setStates(stateSummaries);
    } catch {
      return;
    }
  }

  private selectState(feature: Feature<Geometry>): void {
    const summary = feature.get('stateSummary') as StateSummary | undefined;

    if (summary) {
      this.stateSelectionStore.toggleState(summary);
    }
  }

  private getStateStyle(feature: Feature<Geometry>): Style {
    const summary = feature.get('stateSummary') as StateSummary | undefined;

    if (!summary?.hasCovidData) {
      return this.missingDataStyle;
    }

    const color = this.getColorForCases(summary.cases);

    const cachedStyle = this.stateStyleCache.get(color);

    if (cachedStyle) {
      return cachedStyle;
    }

    const style = new Style({
      fill: new Fill({ color }),
      stroke: this.stateStroke,
    });

    this.stateStyleCache.set(color, style);

    return style;
  }

  private updateSelectedStates(codes: readonly string[]): void {
    const selectedFeatures: Feature<Geometry>[] = [];

    for (const code of codes) {
      const stateFeature = this.stateFeaturesByCode.get(code);
      const geometry = stateFeature?.getGeometry();
      const summary = stateFeature?.get('stateSummary') as StateSummary | undefined;

      if (!stateFeature || !geometry || !summary?.hasCovidData) {
        continue;
      }

      const selectedFeature = new Feature<Geometry>(geometry);
      selectedFeature.set('stateSummary', summary);
      selectedFeatures.push(selectedFeature);
    }

    this.selectedStatesSource.clear(true);
    this.selectedStatesSource.addFeatures(selectedFeatures);
  }

  private getDrawnPolygonStyle(feature: Feature<Geometry>): Style {
    return feature === this.toolContext.selectedPolygonFeature
      ? this.selectedDrawStyle
      : this.drawStyle;
  }

  private getColorForCases(cases: number): string {
    return (
      this.legendItems.find((item) => cases >= item.min && cases < item.max)?.color ??
      this.legendItems[this.legendItems.length - 1].color
    );
  }

  private applyLayerVisibility(): void {
    const visibility = this.mapLayers.layerVisibility();

    this.statesLayer?.setVisible(visibility['states']);
    this.selectedStatesLayer?.setVisible(visibility['states']);
    this.drawLayer?.setVisible(visibility['draw']);
    this.toolContext.applyImportedLayerVisibility(visibility);
  }

  private addLegend(): void {
    const legend = new Legend({
      title: 'Positive cases',
      margin: 6,
      size: [34, 18],
    });

    for (const item of this.legendItems) {
      legend.addItem({
        title: item.label,
        typeGeom: 'Polygon',
        style: new Style({
          fill: new Fill({ color: item.color }),
          stroke: this.stateStroke,
        }),
      });
    }

    legend.addItem({
      title: 'No data',
      typeGeom: 'Polygon',
      style: this.missingDataStyle,
    });

    this.map?.addControl(
      new LegendControl({
        title: 'Legend',
        legend,
        collapsed: false,
        collapsible: true,
      }),
    );
  }
}
