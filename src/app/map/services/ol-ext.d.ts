declare module 'ol-ext/legend/Legend' {
  import Style from 'ol/style/Style';

  export interface LegendItemOptions {
    title?: string;
    typeGeom?: string;
    style?: Style | Style[];
  }

  export default class Legend {
    constructor(options?: { title?: string; margin?: number; size?: [number, number] });
    addItem(item: LegendItemOptions): void;
  }
}

declare module 'ol-ext/control/Legend' {
  import Control from 'ol/control/Control';
  import Legend from 'ol-ext/legend/Legend';

  export default class LegendControl extends Control {
    constructor(options?: {
      title?: string;
      legend?: Legend;
      collapsed?: boolean;
      collapsible?: boolean;
    });
  }
}

declare module 'ol-ext/interaction/Transform' {
  import Feature from 'ol/Feature';
  import Geometry from 'ol/geom/Geometry';
  import Interaction from 'ol/interaction/Interaction';

  export default class Transform extends Interaction {
    constructor(options?: {
      layers?: unknown[];
      filter?: (feature: Feature<Geometry>, layer: unknown) => boolean;
      hitTolerance?: number;
      translateFeature?: boolean;
      translate?: boolean;
      translateBBox?: boolean;
      stretch?: boolean;
      scale?: boolean;
      rotate?: boolean;
      selection?: boolean;
      buffer?: number;
    });

    select(feature: Feature<Geometry> | null, add?: boolean): void;
  }
}
