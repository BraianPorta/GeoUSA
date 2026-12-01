import { Injectable, inject } from '@angular/core';
import Feature from 'ol/Feature';
import Geometry from 'ol/geom/Geometry';
import LineString from 'ol/geom/LineString';
import MultiPolygon from 'ol/geom/MultiPolygon';
import Polygon from 'ol/geom/Polygon';
import Draw from 'ol/interaction/Draw';

import { MapToolContextService } from './map-tool-context.service';
import type { MapTool } from './map-tools.service';

type MapCoordinate = [number, number];

type CutRings = [MapCoordinate[], MapCoordinate[]];

type CutTarget = {
  feature: Feature<Geometry>;
  polygonIndex: number | null;
  cutRings: CutRings;
};

type RingIntersection = {
  point: MapCoordinate;
  edgeIndex: number;
  lineRatio: number;
};

@Injectable()
export class PolygonCutByLineToolService implements MapTool {
  private readonly context = inject(MapToolContextService);

  private interaction?: Draw;
  private drawing = false;

  enable(): void {
    if (this.interaction) {
      return;
    }

    const map = this.context.map;
    const cutLineSource = this.context.cutLineSource;

    if (!map || !cutLineSource) {
      return;
    }

    const interaction = new Draw({
      source: cutLineSource,
      type: 'LineString',
      maxPoints: 2,
    });

    interaction.on('drawstart', () => {
      this.drawing = true;
      cutLineSource.clear();
    });

    interaction.on('drawend', ({ feature }) => {
      this.drawing = false;
      const geometry = feature.getGeometry();

      if (geometry instanceof LineString) {
        this.cutPolygon(geometry);
      }

      queueMicrotask(() => cutLineSource.clear());
    });

    this.interaction = interaction;
    map.addInteraction(interaction);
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
    if (this.interaction) {
      this.context.map?.removeInteraction(this.interaction);
      this.interaction = undefined;
    }

    this.drawing = false;
    this.context.cutLineSource?.clear();
  }

  private cutPolygon(line: LineString): void {
    const target = this.findPolygonToCut(line);
    const drawSource = this.context.drawSource;

    if (!target || !drawSource) {
      return;
    }

    const [firstRing, secondRing] = target.cutRings;
    const replacementFeatures = this.createReplacementFeatures(
      target,
      new Polygon([firstRing]),
      new Polygon([secondRing]),
    );

    drawSource.removeFeature(target.feature);
    drawSource.addFeatures(replacementFeatures);

    this.context.selectDrawnPolygon(replacementFeatures[0] ?? null);
  }

  private findPolygonToCut(line: LineString): CutTarget | null {
    const selectedFeature = this.context.selectedPolygonFeature;

    if (selectedFeature) {
      const target = this.findCutTarget(selectedFeature, line);

      if (target) {
        return target;
      }
    }

    for (const feature of this.context.drawSource?.getFeatures() ?? []) {
      if (feature === selectedFeature) {
        continue;
      }

      const target = this.findCutTarget(feature, line);

      if (target) {
        return target;
      }
    }

    return null;
  }

  private findCutTarget(
    feature: Feature<Geometry>,
    line: LineString,
  ): CutTarget | null {
    const geometry = feature.getGeometry();

    if (geometry instanceof Polygon) {
      const cutRings = this.createCutRings(geometry, line);

      return cutRings
        ? {
            feature,
            polygonIndex: null,
            cutRings,
          }
        : null;
    }

    if (!(geometry instanceof MultiPolygon)) {
      return null;
    }

    const polygons = geometry.getPolygons();

    for (let index = 0; index < polygons.length; index++) {
      const cutRings = this.createCutRings(polygons[index], line);

      if (cutRings) {
        return {
          feature,
          polygonIndex: index,
          cutRings,
        };
      }
    }

    return null;
  }

  private createCutRings(
    polygon: Polygon,
    line: LineString,
  ): CutRings | null {
    const exteriorRing = polygon.getCoordinates()[0];
    const lineCoordinates = line.getCoordinates();

    if (!exteriorRing || lineCoordinates.length !== 2) {
      return null;
    }

    const ring = this.removeClosingCoordinate(
      this.toMapCoordinates(exteriorRing),
    );

    if (ring.length < 3) {
      return null;
    }

    const lineStart = this.toMapCoordinate(lineCoordinates[0]);
    const lineEnd = this.toMapCoordinate(lineCoordinates[1]);

    if (this.samePoint(lineStart, lineEnd)) {
      return null;
    }

    const intersections = this.getIntersections(
      lineStart,
      lineEnd,
      ring,
    );

    if (intersections.length !== 2) {
      return null;
    }

    const [first, second] = intersections;

    const firstRing = this.closeRing([
      ...this.getBoundaryPath(ring, first, second),
      first.point,
    ]);

    const secondRing = this.closeRing([
      ...this.getBoundaryPath(ring, second, first),
      second.point,
    ]);

    return firstRing.length >= 4 && secondRing.length >= 4
      ? [firstRing, secondRing]
      : null;
  }

  private getIntersections(
    lineStart: MapCoordinate,
    lineEnd: MapCoordinate,
    ring: MapCoordinate[],
  ): RingIntersection[] {
    const intersections: RingIntersection[] = [];

    for (let edgeIndex = 0; edgeIndex < ring.length; edgeIndex++) {
      const intersection = this.getSegmentIntersection(
        lineStart,
        lineEnd,
        ring[edgeIndex],
        ring[(edgeIndex + 1) % ring.length],
      );

      if (
        !intersection ||
        intersections.some(({ point }) =>
          this.samePoint(point, intersection.point),
        )
      ) {
        continue;
      }

      intersections.push({
        ...intersection,
        edgeIndex,
      });

      if (intersections.length > 2) {
        return intersections;
      }
    }

    return intersections.sort(
      (first, second) => first.lineRatio - second.lineRatio,
    );
  }

  private getSegmentIntersection(
    lineStart: MapCoordinate,
    lineEnd: MapCoordinate,
    edgeStart: MapCoordinate,
    edgeEnd: MapCoordinate,
  ): { point: MapCoordinate; lineRatio: number } | null {
    const lineX = lineEnd[0] - lineStart[0];
    const lineY = lineEnd[1] - lineStart[1];
    const edgeX = edgeEnd[0] - edgeStart[0];
    const edgeY = edgeEnd[1] - edgeStart[1];
    const denominator = lineX * edgeY - lineY * edgeX;

    if (Math.abs(denominator) < 1e-9) {
      return null;
    }

    const deltaX = edgeStart[0] - lineStart[0];
    const deltaY = edgeStart[1] - lineStart[1];
    const lineRatio =
      (deltaX * edgeY - deltaY * edgeX) / denominator;
    const edgeRatio =
      (deltaX * lineY - deltaY * lineX) / denominator;

    if (
      lineRatio < 0 ||
      lineRatio > 1 ||
      edgeRatio < 0 ||
      edgeRatio > 1
    ) {
      return null;
    }

    return {
      point: [
        lineStart[0] + lineRatio * lineX,
        lineStart[1] + lineRatio * lineY,
      ],
      lineRatio,
    };
  }

  private getBoundaryPath(
    ring: MapCoordinate[],
    from: RingIntersection,
    to: RingIntersection,
  ): MapCoordinate[] {
    const path: MapCoordinate[] = [from.point];
    const stopIndex = (to.edgeIndex + 1) % ring.length;

    let index = (from.edgeIndex + 1) % ring.length;

    while (index !== stopIndex) {
      path.push(ring[index]);
      index = (index + 1) % ring.length;
    }

    path.push(to.point);

    return this.removeConsecutiveDuplicates(path);
  }

  private createReplacementFeatures(
    target: CutTarget,
    firstPolygon: Polygon,
    secondPolygon: Polygon,
  ): Feature<Geometry>[] {
    if (target.polygonIndex === null) {
      return [
        new Feature<Geometry>(firstPolygon),
        new Feature<Geometry>(secondPolygon),
      ];
    }

    const geometry = target.feature.getGeometry();

    if (!(geometry instanceof MultiPolygon)) {
      return [];
    }

    const polygons = geometry
      .getPolygons()
      .filter((_, index) => index !== target.polygonIndex)
      .map((polygon) => polygon.getCoordinates());

    polygons.push(
      firstPolygon.getCoordinates(),
      secondPolygon.getCoordinates(),
    );

    return [
      new Feature<Geometry>(new MultiPolygon(polygons)),
    ];
  }

  private toMapCoordinates(
    coordinates: number[][],
  ): MapCoordinate[] {
    return coordinates.map((coordinate) =>
      this.toMapCoordinate(coordinate),
    );
  }

  private toMapCoordinate(
    coordinate: number[],
  ): MapCoordinate {
    return [coordinate[0], coordinate[1]];
  }

  private removeClosingCoordinate(
    ring: MapCoordinate[],
  ): MapCoordinate[] {
    const first = ring[0];
    const last = ring[ring.length - 1];

    return first && last && this.samePoint(first, last)
      ? ring.slice(0, -1)
      : ring;
  }

  private closeRing(
    coordinates: MapCoordinate[],
  ): MapCoordinate[] {
    const ring = this.removeConsecutiveDuplicates(coordinates);
    const first = ring[0];
    const last = ring[ring.length - 1];

    if (first && last && !this.samePoint(first, last)) {
      ring.push(first);
    }

    return ring;
  }

  private removeConsecutiveDuplicates(
    coordinates: MapCoordinate[],
  ): MapCoordinate[] {
    return coordinates.filter(
      (coordinate, index) =>
        index === 0 ||
        !this.samePoint(coordinate, coordinates[index - 1]),
    );
  }

  private samePoint(
    first: MapCoordinate,
    second: MapCoordinate,
  ): boolean {
    return (
      Math.abs(first[0] - second[0]) < 1e-6 &&
      Math.abs(first[1] - second[1]) < 1e-6
    );
  }
}