import type { WartungPruefung, Werkzeugausleihe } from './app';

export type EnrichedWartungPruefung = WartungPruefung & {
  werkzeug_wartungName: string;
};

export type EnrichedWerkzeugausleihe = Werkzeugausleihe & {
  werkzeugName: string;
  mitarbeiterName: string;
};
