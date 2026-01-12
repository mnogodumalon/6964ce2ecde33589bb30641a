// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    kategorie_beschreibung?: string;
    kategorie_farbe?: 'rot' | 'blau' | 'gruen' | 'gelb' | 'orange' | 'lila' | 'grau';
  };
}

export interface Aufgaben {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    aufgabe_titel?: string;
    aufgabe_beschreibung?: string;
    aufgabe_kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    aufgabe_faelligkeitsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    aufgabe_prioritaet?: 'niedrig' | 'mittel' | 'hoch' | 'sehr_hoch';
    aufgabe_erledigt?: boolean;
  };
}

export interface Schnellerfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    schnell_titel?: string;
    schnell_kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    schnell_faelligkeitsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    schnell_prioritaet?: 'niedrig' | 'mittel' | 'hoch' | 'sehr_hoch';
    schnell_notiz?: string;
  };
}

export const APP_IDS = {
  KATEGORIEN: '6964ce191fe908113bcf486e',
  AUFGABEN: '6964ce1df39668e16680f4e0',
  SCHNELLERFASSUNG: '6964ce1dec641a90abb8c50e',
} as const;

// Helper Types for creating new records
export type CreateKategorien = Kategorien['fields'];
export type CreateAufgaben = Aufgaben['fields'];
export type CreateSchnellerfassung = Schnellerfassung['fields'];