import { newId } from './id';
import { generate, generateGroup, type Placement } from './library';
import type { Answers, Id, Item, Library, Trip, TripEntry } from './types';

export const ADDED_SECTION = 'Added';

function entryFor(lib: Library, p: Placement, manual: boolean): TripEntry {
  const item = lib.items[p.itemId];
  return {
    id: newId(),
    itemId: p.itemId,
    name: item?.name ?? '',
    section: p.section,
    quantity: item?.quantity ?? 1,
    note: '',
    packed: false,
    manual,
  };
}

export function createTrip(lib: Library, name: string, answers: Answers): Trip {
  const now = Date.now();
  return {
    id: newId(),
    name,
    createdAt: now,
    updatedAt: now,
    answers,
    entries: generate(lib, answers).map((p) => entryFor(lib, p, false)),
    excludedItemIds: [],
  };
}

/**
 * Rebuilds a trip's list from the library and the (possibly new) answers. Ticks and notes are
 * kept, items added by hand stay, and items removed by hand stay removed.
 */
export function refreshTrip(trip: Trip, lib: Library, answers: Answers = trip.answers): Trip {
  const previous = new Map(trip.entries.filter((e) => e.itemId).map((e) => [e.itemId!, e]));
  const excluded = new Set(trip.excludedItemIds);
  const entries: TripEntry[] = [];
  const placed = new Set<Id>();
  for (const p of generate(lib, answers)) {
    if (excluded.has(p.itemId)) continue;
    const prev = previous.get(p.itemId);
    const item = lib.items[p.itemId];
    entries.push(
      prev
        ? { ...prev, name: item?.name ?? prev.name, quantity: item?.quantity ?? prev.quantity, section: prev.manual ? prev.section : p.section }
        : entryFor(lib, p, false),
    );
    placed.add(p.itemId);
  }
  for (const e of trip.entries) {
    if (e.manual && !(e.itemId && placed.has(e.itemId))) entries.push(e);
  }
  return { ...trip, answers, entries, updatedAt: Date.now() };
}

export function cloneTrip(trip: Trip, name: string): Trip {
  const now = Date.now();
  return {
    ...trip,
    id: newId(),
    name,
    createdAt: now,
    updatedAt: now,
    entries: trip.entries.map((e) => ({ ...e, id: newId(), packed: false })),
    excludedItemIds: [...trip.excludedItemIds],
  };
}

export function toggleEntry(trip: Trip, entryId: Id): Trip {
  return {
    ...trip,
    entries: trip.entries.map((e) => (e.id === entryId ? { ...e, packed: !e.packed } : e)),
    updatedAt: Date.now(),
  };
}

export function setEntryNote(trip: Trip, entryId: Id, note: string): Trip {
  return { ...trip, entries: trip.entries.map((e) => (e.id === entryId ? { ...e, note } : e)), updatedAt: Date.now() };
}

export function unpackAll(trip: Trip): Trip {
  return { ...trip, entries: trip.entries.map((e) => ({ ...e, packed: false })), updatedAt: Date.now() };
}

export function removeEntry(trip: Trip, entryId: Id): Trip {
  const entry = trip.entries.find((e) => e.id === entryId);
  if (!entry) return trip;
  const excludedItemIds =
    entry.itemId && !trip.excludedItemIds.includes(entry.itemId) ? [...trip.excludedItemIds, entry.itemId] : trip.excludedItemIds;
  return { ...trip, entries: trip.entries.filter((e) => e.id !== entryId), excludedItemIds, updatedAt: Date.now() };
}

function addPlacements(trip: Trip, lib: Library, placements: Placement[]): Trip {
  const present = new Set(trip.entries.map((e) => e.itemId).filter(Boolean));
  const fresh = placements.filter((p) => !present.has(p.itemId));
  const added = new Set(placements.map((p) => p.itemId));
  return {
    ...trip,
    entries: [...trip.entries, ...fresh.map((p) => entryFor(lib, p, true))],
    excludedItemIds: trip.excludedItemIds.filter((id) => !added.has(id)),
    updatedAt: Date.now(),
  };
}

export function addItemToTrip(trip: Trip, lib: Library, itemId: Id): Trip {
  return addPlacements(trip, lib, [{ itemId, section: ADDED_SECTION }]);
}

/** Adds a group's items as if the group were switched on; its items' own rules still apply. */
export function addGroupToTrip(trip: Trip, lib: Library, groupId: Id): Trip {
  return addPlacements(trip, lib, generateGroup(lib, groupId, trip.answers));
}

export function addOneOff(trip: Trip, name: string): Trip {
  const entry: TripEntry = {
    id: newId(),
    itemId: null,
    name,
    section: ADDED_SECTION,
    quantity: 1,
    note: '',
    packed: false,
    manual: true,
  };
  return { ...trip, entries: [...trip.entries, entry], updatedAt: Date.now() };
}

export interface EntryView {
  entry: TripEntry;
  item: Item | undefined;
  name: string;
  quantity: number;
  prep: string;
  toBuy: boolean;
  notes: string;
}

/** Joins an entry with its library item, so renames and flags show up on existing trips. */
export function viewEntry(entry: TripEntry, lib: Library): EntryView {
  const item = entry.itemId ? lib.items[entry.itemId] : undefined;
  return {
    entry,
    item,
    name: item?.name ?? entry.name,
    quantity: item?.quantity ?? entry.quantity,
    prep: item?.prep ?? '',
    toBuy: item?.toBuy ?? false,
    notes: [item?.notes, entry.note].filter(Boolean).join(' · '),
  };
}

export function groupBySection<T extends { entry: TripEntry }>(rows: T[]): { title: string; data: T[] }[] {
  const sections = new Map<string, T[]>();
  for (const row of rows) {
    const list = sections.get(row.entry.section) ?? [];
    list.push(row);
    sections.set(row.entry.section, list);
  }
  return [...sections].map(([title, data]) => ({ title, data }));
}

export function tripAsText(trip: Trip, lib: Library): string {
  const rows = trip.entries.map((e) => viewEntry(e, lib));
  const lines = [trip.name, ''];
  for (const s of groupBySection(rows)) {
    lines.push(s.title);
    for (const r of s.data) lines.push(`${r.entry.packed ? '☑' : '☐'} ${r.name}${r.quantity > 1 ? ` ×${r.quantity}` : ''}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}
