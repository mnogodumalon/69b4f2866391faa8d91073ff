// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface WartungPruefung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug_wartung?: string; // applookup -> URL zu 'Werkzeugkatalog' Record
    datum_massnahme?: string; // Format: YYYY-MM-DD oder ISO String
    art_massnahme?: LookupValue;
    pruefer_vorname?: string;
    pruefer_nachname?: string;
    ergebnis?: LookupValue;
    naechste_pruefung_datum?: string; // Format: YYYY-MM-DD oder ISO String
    kosten?: number;
    bemerkungen_wartung?: string;
    pruefprotokoll?: string;
  };
}

export interface Mitarbeiterverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    personalnummer?: string;
    vorname?: string;
    nachname?: string;
    abteilung?: LookupValue;
    telefon?: string;
    email?: string;
  };
}

export interface Werkzeugausleihe {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeugkatalog' Record
    mitarbeiter?: string; // applookup -> URL zu 'Mitarbeiterverwaltung' Record
    ausleihdatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplante_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    verwendungszweck?: string;
    tatsaechliche_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_rueckgabe?: LookupValue;
    bemerkungen_ausleihe?: string;
    zustand_ausgabe_foto?: string;
  };
}

export interface Werkzeugkatalog {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    inventarnummer?: string;
    kategorie?: LookupValue;
    hersteller?: string;
    modell?: string;
    seriennummer?: string;
    anschaffungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    anschaffungswert?: number;
    standort?: string;
    zustand?: LookupValue;
    pruefpflichtig?: boolean;
    bemerkungen?: string;
    foto?: string;
    naechste_pruefung?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  WARTUNG_PRUEFUNG: '69b4f263b490973bdb5b480f',
  MITARBEITERVERWALTUNG: '69b4f25d4060453d434ee84f',
  WERKZEUGAUSLEIHE: '69b4f2638497a1649680f80e',
  WERKZEUGKATALOG: '69b4f26226c91cb78202586e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'wartung_&_pruefung': {
    art_massnahme: [{ key: "wartung", label: "Wartung / Inspektion" }, { key: "reparatur", label: "Reparatur" }, { key: "kalibrierung", label: "Kalibrierung" }, { key: "sichtpruefung", label: "Sichtprüfung" }, { key: "sonstiges", label: "Sonstiges" }, { key: "dguv_v3", label: "Elektrische Prüfung (DGUV V3)" }],
    ergebnis: [{ key: "bestanden", label: "Bestanden / In Ordnung" }, { key: "bedingt_bestanden", label: "Bedingt bestanden" }, { key: "nicht_bestanden", label: "Nicht bestanden / Mangel festgestellt" }, { key: "ausser_betrieb", label: "Außer Betrieb gesetzt" }],
  },
  mitarbeiterverwaltung: {
    abteilung: [{ key: "montage", label: "Montage" }, { key: "installation", label: "Installation" }, { key: "lager", label: "Lager" }, { key: "buero", label: "Büro / Verwaltung" }, { key: "meister", label: "Meister / Bauleitung" }],
  },
  werkzeugausleihe: {
    zustand_rueckgabe: [{ key: "einwandfrei", label: "Einwandfrei" }, { key: "gebrauchsspuren", label: "Gebrauchsspuren" }, { key: "beschaedigt", label: "Beschädigt" }, { key: "verloren", label: "Verloren" }],
  },
  werkzeugkatalog: {
    kategorie: [{ key: "elektrowerkzeug", label: "Elektrowerkzeug" }, { key: "messgeraet", label: "Messgerät" }, { key: "pruefgeraet", label: "Prüfgerät" }, { key: "schutzausruestung", label: "Schutzausrüstung" }, { key: "handwerkzeug", label: "Handwerkzeug" }, { key: "maschine", label: "Maschine" }, { key: "sonstiges", label: "Sonstiges" }],
    zustand: [{ key: "neuwertig", label: "Neuwertig" }, { key: "gut", label: "Gut" }, { key: "gebrauchsspuren", label: "Gebrauchsspuren" }, { key: "reparaturbeduertig", label: "Reparaturbedürftig" }, { key: "ausser_betrieb", label: "Außer Betrieb" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'wartung_&_pruefung': {
    'werkzeug_wartung': 'applookup/select',
    'datum_massnahme': 'date/date',
    'art_massnahme': 'lookup/select',
    'pruefer_vorname': 'string/text',
    'pruefer_nachname': 'string/text',
    'ergebnis': 'lookup/radio',
    'naechste_pruefung_datum': 'date/date',
    'kosten': 'number',
    'bemerkungen_wartung': 'string/textarea',
    'pruefprotokoll': 'file',
  },
  'mitarbeiterverwaltung': {
    'personalnummer': 'string/text',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'abteilung': 'lookup/select',
    'telefon': 'string/tel',
    'email': 'string/email',
  },
  'werkzeugausleihe': {
    'werkzeug': 'applookup/select',
    'mitarbeiter': 'applookup/select',
    'ausleihdatum': 'date/date',
    'geplante_rueckgabe': 'date/date',
    'verwendungszweck': 'string/text',
    'tatsaechliche_rueckgabe': 'date/date',
    'zustand_rueckgabe': 'lookup/radio',
    'bemerkungen_ausleihe': 'string/textarea',
    'zustand_ausgabe_foto': 'file',
  },
  'werkzeugkatalog': {
    'bezeichnung': 'string/text',
    'inventarnummer': 'string/text',
    'kategorie': 'lookup/select',
    'hersteller': 'string/text',
    'modell': 'string/text',
    'seriennummer': 'string/text',
    'anschaffungsdatum': 'date/date',
    'anschaffungswert': 'number',
    'standort': 'string/text',
    'zustand': 'lookup/radio',
    'pruefpflichtig': 'bool',
    'bemerkungen': 'string/textarea',
    'foto': 'file',
    'naechste_pruefung': 'date/date',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateWartungPruefung = StripLookup<WartungPruefung['fields']>;
export type CreateMitarbeiterverwaltung = StripLookup<Mitarbeiterverwaltung['fields']>;
export type CreateWerkzeugausleihe = StripLookup<Werkzeugausleihe['fields']>;
export type CreateWerkzeugkatalog = StripLookup<Werkzeugkatalog['fields']>;