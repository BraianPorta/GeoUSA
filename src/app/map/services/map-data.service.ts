import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

import Feature from 'ol/Feature';
import GeoJSON from 'ol/format/GeoJSON';
import Geometry from 'ol/geom/Geometry';

import { StateSummary } from '../../shared/state.model';

type StateProperties = {
  ste_name?: string | string[];
  ste_stusps_code?: string;
};

type GeoJsonFeature = {
  type: 'Feature';
  properties?: StateProperties;
  geometry: unknown;
};

export type GeoJsonFeatureCollection = {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
};

type PopulationRow = {
  name: string;
  population: string | number;
};

type CovidRow = {
  state: string;
  positive?: number;
  positiveIncrease?: number;
  hospitalized?: number;
  hospitalizedCurrently?: number;
  hospitalizedCumulative?: number;
  totalTestResults?: number;
};

export type InitialMapData = {
  stateFeatures: Feature<Geometry>[];
  stateSummaries: StateSummary[];
  lineFeatures: Feature<Geometry>[];
};

const STATE_GEOJSON_PATH = 'data/us-states.geojson';
const LINESTRING_GEOJSON_PATH = 'data/linestring.geojson';
const POPULATION_PATH = 'data/us-states-population.json';
const COVID_TRACKING_URL = 'https://api.covidtracking.com/v1/states/current.json';

@Injectable({ providedIn: 'root' })
export class MapDataService {
  private readonly document = inject(DOCUMENT);
  private readonly geoJsonFormat = new GeoJSON();

  async loadInitialData(): Promise<InitialMapData> {
    const [statesGeoJson, populationRows, covidRows] = await Promise.all([
      this.fetchJson<GeoJsonFeatureCollection>(this.assetUrl(STATE_GEOJSON_PATH)),
      this.fetchJson<PopulationRow[]>(this.assetUrl(POPULATION_PATH)),
      this.fetchOptionalJson<CovidRow[]>(COVID_TRACKING_URL),
    ]);
    const linesGeoJson =
      await this.fetchOptionalJson<GeoJsonFeatureCollection>(
        this.assetUrl(LINESTRING_GEOJSON_PATH),
      );
    const populationByName = this.createPopulationIndex(populationRows);
    const covidByCode = new globalThis.Map(
      (covidRows ?? []).map((row) => [row.state.toUpperCase(), row]),
    );
    const stateFeatures = this.geoJsonFormat.readFeatures(statesGeoJson, {
      featureProjection: 'EPSG:3857',
    }) as Feature<Geometry>[];
    const stateSummaries = stateFeatures
      .map((feature) => {
        const summary = this.createStateSummary(feature, populationByName, covidByCode);
        feature.set('stateSummary', summary);
        return summary;
      })
      .sort((first, second) => first.name.localeCompare(second.name));
    const lineFeatures = linesGeoJson
      ? (this.geoJsonFormat.readFeatures(linesGeoJson, {
          featureProjection: 'EPSG:3857',
        }) as Feature<Geometry>[])
      : [];

    return {
      stateFeatures,
      stateSummaries,
      lineFeatures,
    };
  }

  private async fetchJson<T>(url: string): Promise<T> {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Could not load ${url} (${response.status}).`);
    }

    return (await response.json()) as T;
  }

  private async fetchOptionalJson<T>(url: string): Promise<T | null> {
    let response: Response;

    try {
      response = await fetch(url);
    } catch {
      return null;
    }

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Could not load ${url} (${response.status}).`);
    }

    return (await response.json()) as T;
  }

  private assetUrl(path: string): string {
    return new URL(path, this.document.baseURI).toString();
  }

  private createPopulationIndex(rows: PopulationRow[]): globalThis.Map<string, number> {
    return new globalThis.Map(
      rows.map((row) => [this.normalizeName(row.name), this.parsePopulation(row.population)]),
    );
  }

  private createStateSummary(
    feature: Feature<Geometry>,
    populationByName: globalThis.Map<string, number>,
    covidByCode: globalThis.Map<string, CovidRow>,
  ): StateSummary {
    const name = this.getStateName(feature);
    const code = String(feature.get('ste_stusps_code') ?? '').toUpperCase();
    const population = populationByName.get(this.normalizeName(name)) ?? 0;
    const covid = covidByCode.get(code);

    return {
      name,
      code,
      cases: covid?.positive ?? 0,
      newCases: covid?.positiveIncrease ?? 0,
      hasCovidData: !!covid && typeof covid.positive === 'number',
      hospitalized: covid?.hospitalizedCumulative ?? covid?.hospitalized ?? 0,
      hospitalizedCurrently: covid?.hospitalizedCurrently ?? 0,
      totalTests: covid?.totalTestResults ?? 0,
      population,
    };
  }

  private getStateName(feature: Feature<Geometry>): string {
    const rawName = feature.get('ste_name') as string | string[] | undefined;

    if (Array.isArray(rawName)) {
      return rawName[0] ?? 'Sin nombre';
    }

    return rawName ?? 'Sin nombre';
  }

  private parsePopulation(value: string | number): number {
    if (typeof value === 'number') {
      return value;
    }

    return Number(value.replaceAll('.', '').replace(',', '.')) || 0;
  }

  private normalizeName(name: string): string {
    return name.trim().toLowerCase();
  }
}
