import { descendantGroupIds, nextRootOrder } from './library';
import type { Condition, Data, Group, Id, Item, Question, Rule, Trip, TripEntry } from './types';

export const BUNDLE_FORMAT = 'forget-not';
export const BUNDLE_VERSION = 1;

export type BundleKind = 'library' | 'group' | 'trip' | 'backup';

/** The JSON file that is shared between phones. */
export interface Bundle {
  format: typeof BUNDLE_FORMAT;
  version: number;
  kind: BundleKind;
  title: string;
  exportedAt: number;
  questions: Question[];
  groups: Group[];
  items: Item[];
  trips: Trip[];
}

function bundle(kind: BundleKind, title: string, parts: Partial<Pick<Bundle, 'questions' | 'groups' | 'items' | 'trips'>>): Bundle {
  return {
    format: BUNDLE_FORMAT,
    version: BUNDLE_VERSION,
    kind,
    title,
    exportedAt: Date.now(),
    questions: parts.questions ?? [],
    groups: parts.groups ?? [],
    items: parts.items ?? [],
    trips: parts.trips ?? [],
  };
}

function referencedQuestions(data: Data, rules: Rule[], trips: Trip[] = []): Question[] {
  const ids = new Set<Id>();
  for (const r of rules) for (const c of r) ids.add(c.questionId);
  for (const t of trips) for (const id of Object.keys(t.answers)) ids.add(id);
  return [...ids].map((id) => data.questions[id]).filter(Boolean);
}

export function exportLibrary(data: Data): Bundle {
  return bundle('library', 'All lists', {
    questions: Object.values(data.questions),
    groups: Object.values(data.groups),
    items: Object.values(data.items),
  });
}

export function exportBackup(data: Data): Bundle {
  return { ...exportLibrary(data), kind: 'backup', title: 'Full backup', trips: Object.values(data.trips) };
}

/** A group with everything inside it, plus the questions its rules use. */
export function exportGroup(data: Data, groupId: Id): Bundle {
  const groups = [...descendantGroupIds(data, groupId)].map((id) => data.groups[id]);
  const items = [...new Set(groups.flatMap((g) => g.itemIds))].map((id) => data.items[id]).filter(Boolean);
  const rules = [...groups.map((g) => g.when), ...items.map((i) => i.when)];
  return bundle('group', data.groups[groupId]?.name ?? 'Group', {
    questions: referencedQuestions(data, rules),
    groups,
    items,
  });
}

/** A trip with the library items on its list, so the other phone can show and reuse them. */
export function exportTrip(data: Data, tripId: Id): Bundle {
  const trip = data.trips[tripId];
  const items = trip.entries.map((e) => (e.itemId ? data.items[e.itemId] : undefined)).filter((i): i is Item => !!i);
  return bundle('trip', trip.name, {
    questions: referencedQuestions(data, items.map((i) => i.when), [trip]),
    items,
    trips: [trip],
  });
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const ids = (v: unknown): Id[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

function hasId(v: unknown): v is { id: string } {
  return !!v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string';
}

function readRule(v: unknown): Rule {
  if (!Array.isArray(v)) return [];
  return v.flatMap((raw): Condition[] => {
    const c = obj(raw);
    const questionId = str(c.questionId);
    if (!questionId) return [];
    if (c.type === 'options') return [{ type: 'options', questionId, optionIds: ids(c.optionIds) }];
    if (c.type === 'range') {
      return [{ type: 'range', questionId, min: typeof c.min === 'number' ? c.min : undefined, max: typeof c.max === 'number' ? c.max : undefined }];
    }
    return [];
  });
}

function readQuestion(raw: { id: string }): Question {
  const q = obj(raw);
  const kind = q.kind === 'multi' || q.kind === 'number' ? q.kind : 'single';
  const options = Array.isArray(q.options) ? q.options.filter(hasId).map((o) => ({ id: o.id, label: str(obj(o).label) })) : [];
  return { id: raw.id, label: str(q.label, 'Question'), kind, options, order: num(q.order), updatedAt: num(q.updatedAt) };
}

function readItem(raw: { id: string }): Item {
  const i = obj(raw);
  return {
    id: raw.id,
    name: str(i.name, 'Item'),
    notes: str(i.notes),
    quantity: Math.max(1, num(i.quantity, 1)),
    prep: str(i.prep),
    toBuy: i.toBuy === true,
    bought: i.bought === true,
    when: readRule(i.when),
    updatedAt: num(i.updatedAt),
  };
}

function readGroup(raw: { id: string }): Group {
  const g = obj(raw);
  return {
    id: raw.id,
    name: str(g.name, 'Group'),
    notes: str(g.notes),
    when: readRule(g.when),
    itemIds: ids(g.itemIds),
    groupIds: ids(g.groupIds),
    order: num(g.order),
    updatedAt: num(g.updatedAt),
  };
}

function readEntry(raw: { id: string }): TripEntry {
  const e = obj(raw);
  return {
    id: raw.id,
    itemId: typeof e.itemId === 'string' ? e.itemId : null,
    name: str(e.name),
    section: str(e.section, 'Added'),
    quantity: Math.max(1, num(e.quantity, 1)),
    note: str(e.note),
    packed: e.packed === true,
    manual: e.manual === true,
  };
}

function readTrip(raw: { id: string }): Trip {
  const t = obj(raw);
  const answers: Trip['answers'] = {};
  for (const [k, v] of Object.entries(obj(t.answers))) {
    if (typeof v === 'number') answers[k] = v;
    else if (Array.isArray(v)) answers[k] = ids(v);
  }
  return {
    id: raw.id,
    name: str(t.name, 'Trip'),
    createdAt: num(t.createdAt),
    updatedAt: num(t.updatedAt),
    answers,
    entries: Array.isArray(t.entries) ? t.entries.filter(hasId).map(readEntry) : [],
    excludedItemIds: ids(t.excludedItemIds),
  };
}

/** Parses a shared file. Throws an Error with a readable message if it is not one of ours. */
export function parseBundle(text: string): Bundle {
  let raw: Record<string, unknown>;
  try {
    raw = obj(JSON.parse(text));
  } catch {
    throw new Error('This file is not a Forget Not list (it is not valid JSON).');
  }
  if (raw.format !== BUNDLE_FORMAT) throw new Error('This file is not a Forget Not list.');
  if (num(raw.version) > BUNDLE_VERSION) throw new Error('This file was made by a newer version of the app. Update the app and try again.');
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(hasId) : []);
  const kind = (['library', 'group', 'trip', 'backup'] as const).find((k) => k === raw.kind) ?? 'library';
  return {
    format: BUNDLE_FORMAT,
    version: num(raw.version, BUNDLE_VERSION),
    kind,
    title: str(raw.title),
    exportedAt: num(raw.exportedAt),
    questions: list(raw.questions).map(readQuestion),
    groups: list(raw.groups).map(readGroup),
    items: list(raw.items).map(readItem),
    trips: list(raw.trips).map(readTrip),
  };
}

export interface MergeSummary {
  added: number;
  updated: number;
  unchanged: number;
}

/**
 * Merges a shared file into this phone's data. Records are matched by id; when both sides
 * have one, the most recently edited copy wins. New top-level groups go to the end.
 */
export function mergeBundle(data: Data, b: Bundle): { data: Data; summary: MergeSummary } {
  const summary: MergeSummary = { added: 0, updated: 0, unchanged: 0 };
  const take = <T extends { id: Id; updatedAt: number }>(local: Record<Id, T>, incoming: T[]): Record<Id, T> => {
    const out = { ...local };
    for (const x of incoming) {
      const mine = out[x.id];
      if (!mine) {
        out[x.id] = x;
        summary.added++;
      } else if (x.updatedAt > mine.updatedAt) {
        out[x.id] = x;
        summary.updated++;
      } else {
        summary.unchanged++;
      }
    }
    return out;
  };
  const newGroupIds = b.groups.filter((g) => !data.groups[g.id]).map((g) => g.id);
  const merged: Data = {
    questions: take(data.questions, b.questions),
    groups: take(data.groups, b.groups),
    items: take(data.items, b.items),
    trips: take(data.trips, b.trips),
  };
  let order = nextRootOrder(data);
  for (const id of newGroupIds) merged.groups[id] = { ...merged.groups[id], order: order++ };
  for (const g of Object.values(merged.groups)) {
    const itemIds = g.itemIds.filter((id) => merged.items[id]);
    const groupIds = g.groupIds.filter((id) => merged.groups[id] && id !== g.id);
    if (itemIds.length !== g.itemIds.length || groupIds.length !== g.groupIds.length) {
      merged.groups[g.id] = { ...g, itemIds, groupIds };
    }
  }
  return { data: merged, summary };
}

export function describeBundle(b: Bundle): string {
  const parts = [
    b.trips.length && `${b.trips.length} trip${b.trips.length === 1 ? '' : 's'}`,
    b.groups.length && `${b.groups.length} group${b.groups.length === 1 ? '' : 's'}`,
    b.items.length && `${b.items.length} item${b.items.length === 1 ? '' : 's'}`,
    b.questions.length && `${b.questions.length} question${b.questions.length === 1 ? '' : 's'}`,
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : 'nothing';
}
