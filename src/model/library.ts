import { ruleMatches } from './rules';
import type { Answers, Condition, Data, Group, Id, Item, Library, Question, Rule } from './types';

export interface Placement {
  itemId: Id;
  section: string;
}

export function sectionName(path: string[]): string {
  return path.join(' › ');
}

/** Groups that are not inside another group, in display order. */
export function rootGroups(lib: Library): Group[] {
  const nested = new Set(Object.values(lib.groups).flatMap((g) => g.groupIds));
  return Object.values(lib.groups)
    .filter((g) => !nested.has(g.id))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function parentGroups(lib: Library, groupId: Id): Group[] {
  return Object.values(lib.groups).filter((g) => g.groupIds.includes(groupId));
}

export function groupsContainingItem(lib: Library, itemId: Id): Group[] {
  return Object.values(lib.groups).filter((g) => g.itemIds.includes(itemId));
}

/** Every group reachable from `groupId` through sub-groups, including itself. */
export function descendantGroupIds(lib: Library, groupId: Id): Set<Id> {
  const seen = new Set<Id>();
  const stack = [groupId];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !lib.groups[id]) continue;
    seen.add(id);
    stack.push(...lib.groups[id].groupIds);
  }
  return seen;
}

/** True when putting `childId` inside `parentId` would make a group contain itself. */
export function wouldCreateCycle(lib: Library, parentId: Id, childId: Id): boolean {
  return descendantGroupIds(lib, childId).has(parentId);
}

/** Top-level groups with their sub-groups beneath them, for showing the library as a tree. */
export function groupTree(lib: Library): { group: Group; depth: number }[] {
  const out: { group: Group; depth: number }[] = [];
  const visit = (g: Group, depth: number, stack: Set<Id>) => {
    if (stack.has(g.id)) return;
    out.push({ group: g, depth });
    const next = new Set(stack).add(g.id);
    for (const id of g.groupIds) if (lib.groups[id]) visit(lib.groups[id], depth + 1, next);
  };
  for (const g of rootGroups(lib)) visit(g, 0, new Set());
  return out;
}

/**
 * Walks groups depth-first and returns the items a trip with these answers needs. A group is
 * used when its rule and all its parents' rules match; an item when its own rule also matches.
 * An item that sits in several groups is listed once, under the first group that reaches it.
 */
export function generate(lib: Library, answers: Answers): Placement[] {
  const out: Placement[] = [];
  const seen = new Set<Id>();
  for (const g of rootGroups(lib)) collect(lib, g, answers, [], new Set(), seen, out, false);
  return out;
}

/** The items a group would add, treating the group itself as switched on. */
export function generateGroup(lib: Library, groupId: Id, answers: Answers): Placement[] {
  const out: Placement[] = [];
  const g = lib.groups[groupId];
  if (g) collect(lib, g, answers, [], new Set(), new Set(), out, true);
  return out;
}

function collect(
  lib: Library,
  g: Group,
  answers: Answers,
  path: string[],
  stack: Set<Id>,
  seen: Set<Id>,
  out: Placement[],
  skipOwnRule: boolean,
) {
  if (stack.has(g.id) || (!skipOwnRule && !ruleMatches(g.when, answers))) return;
  const here = [...path, g.name];
  for (const itemId of g.itemIds) {
    const item = lib.items[itemId];
    if (!item || seen.has(itemId) || !ruleMatches(item.when, answers)) continue;
    seen.add(itemId);
    out.push({ itemId, section: sectionName(here) });
  }
  const next = new Set(stack).add(g.id);
  for (const childId of g.groupIds) {
    const child = lib.groups[childId];
    if (child) collect(lib, child, answers, here, next, seen, out, false);
  }
}

export function blankItem(id: Id, name = ''): Item {
  return { id, name, notes: '', quantity: 1, prep: '', toBuy: false, when: [], updatedAt: Date.now() };
}

export function blankGroup(id: Id, name = ''): Group {
  return { id, name, notes: '', when: [], itemIds: [], groupIds: [], order: 0, updatedAt: Date.now() };
}

export function nextRootOrder(lib: Library): number {
  return Math.max(-1, ...Object.values(lib.groups).map((g) => g.order)) + 1;
}

export function saveItem<D extends Library>(data: D, item: Item, groupIds?: Id[]): D {
  const now = Date.now();
  let groups = data.groups;
  if (groupIds) {
    groups = { ...groups };
    for (const g of Object.values(data.groups)) {
      const has = g.itemIds.includes(item.id);
      const want = groupIds.includes(g.id);
      if (has === want) continue;
      groups[g.id] = {
        ...g,
        itemIds: want ? [...g.itemIds, item.id] : g.itemIds.filter((id) => id !== item.id),
        updatedAt: now,
      };
    }
  }
  return { ...data, groups, items: { ...data.items, [item.id]: { ...item, updatedAt: now } } };
}

export function setBought<D extends Library>(data: D, itemId: Id, bought: boolean): D {
  const item = data.items[itemId];
  if (!item) return data;
  return { ...data, items: { ...data.items, [itemId]: { ...item, bought, updatedAt: Date.now() } } };
}

/** Takes every ticked item off the To buy list. */
export function clearBought<D extends Library>(data: D): D {
  const now = Date.now();
  const items = mapRecord(data.items, (i) => (i.bought ? { ...i, toBuy: false, bought: false, updatedAt: now } : i));
  return { ...data, items };
}

export function deleteItem<D extends Library>(data: D, itemId: Id): D {
  const now = Date.now();
  const groups = mapRecord(data.groups, (g) =>
    g.itemIds.includes(itemId) ? { ...g, itemIds: g.itemIds.filter((id) => id !== itemId), updatedAt: now } : g,
  );
  const { [itemId]: _removed, ...items } = data.items;
  return { ...data, groups, items };
}

/** Saves a group. A new group goes at the end of the top-level list, or inside `parentId`. */
export function saveGroup<D extends Library>(data: D, group: Group, parentId?: Id): D {
  const now = Date.now();
  const isNew = !data.groups[group.id];
  const saved = { ...group, order: isNew ? nextRootOrder(data) : group.order, updatedAt: now };
  const groups = { ...data.groups, [group.id]: saved };
  if (parentId && groups[parentId] && !groups[parentId].groupIds.includes(group.id)) {
    groups[parentId] = { ...groups[parentId], groupIds: [...groups[parentId].groupIds, group.id], updatedAt: now };
  }
  return { ...data, groups };
}

/** Deletes a group. Its items and sub-groups stay in the library. */
export function deleteGroup<D extends Library>(data: D, groupId: Id): D {
  const now = Date.now();
  const { [groupId]: removed, ...rest } = data.groups;
  if (!removed) return data;
  const groups = mapRecord(rest, (g) =>
    g.groupIds.includes(groupId) ? { ...g, groupIds: g.groupIds.filter((id) => id !== groupId), updatedAt: now } : g,
  );
  let order = nextRootOrder({ ...data, groups });
  const orphans = new Set(removed.groupIds);
  for (const g of Object.values(groups)) for (const id of g.groupIds) orphans.delete(id);
  for (const id of orphans) if (groups[id]) groups[id] = { ...groups[id], order: order++, updatedAt: now };
  return { ...data, groups };
}

/** Swaps a top-level group with its neighbour above (-1) or below (+1). */
export function moveRootGroup<D extends Library>(data: D, groupId: Id, direction: -1 | 1): D {
  const roots = rootGroups(data);
  const i = roots.findIndex((g) => g.id === groupId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= roots.length) return data;
  const reordered = [...roots];
  [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
  const now = Date.now();
  const groups = { ...data.groups };
  reordered.forEach((g, order) => {
    if (g.order !== order) groups[g.id] = { ...g, order, updatedAt: now };
  });
  return { ...data, groups };
}

export function moveInList<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const j = index + direction;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}

/**
 * Saves a question. Conditions that point at options which no longer exist are trimmed, and
 * if the question changed between choices and a number, conditions on it are removed.
 */
export function saveQuestion<D extends Library>(data: D, question: Question): D {
  const now = Date.now();
  const before = data.questions[question.id];
  const isNew = !before;
  const order = isNew ? Math.max(-1, ...Object.values(data.questions).map((q) => q.order)) + 1 : question.order;
  const saved = { ...question, order, updatedAt: now };
  const optionIds = new Set(saved.options.map((o) => o.id));
  const fix = (c: Condition): Condition | null => {
    if (c.questionId !== question.id) return c;
    const wantType = saved.kind === 'number' ? 'range' : 'options';
    if (c.type !== wantType) return null;
    if (c.type !== 'options') return c;
    const kept = c.optionIds.filter((id) => optionIds.has(id));
    return kept.length === c.optionIds.length ? c : { ...c, optionIds: kept };
  };
  return { ...data, ...rewriteRules(data, fix, now), questions: { ...data.questions, [question.id]: saved } };
}

export function deleteQuestion<D extends Library>(data: D, questionId: Id): D {
  const now = Date.now();
  const { [questionId]: _removed, ...questions } = data.questions;
  const fix = (c: Condition) => (c.questionId === questionId ? null : c);
  return { ...data, ...rewriteRules(data, fix, now), questions };
}

export function moveQuestion<D extends Library>(data: D, questionId: Id, direction: -1 | 1): D {
  const list = Object.values(data.questions).sort((a, b) => a.order - b.order);
  const i = list.findIndex((q) => q.id === questionId);
  const reordered = moveInList(list, i, direction);
  if (reordered === list) return data;
  const now = Date.now();
  const questions = { ...data.questions };
  reordered.forEach((q, order) => {
    if (q.order !== order) questions[q.id] = { ...q, order, updatedAt: now };
  });
  return { ...data, questions };
}

/** How many items and groups have a condition on this question. */
export function countRulesUsing(lib: Library, questionId: Id): number {
  const uses = (r: Rule) => r.some((c) => c.questionId === questionId);
  return Object.values(lib.items).filter((i) => uses(i.when)).length + Object.values(lib.groups).filter((g) => uses(g.when)).length;
}

function rewriteRules(lib: Library, fix: (c: Condition) => Condition | null, now: number) {
  const rewrite = <T extends { when: Rule; updatedAt: number }>(x: T): T => {
    const when = x.when.map(fix).filter((c): c is Condition => c !== null);
    const changed = when.length !== x.when.length || when.some((c, i) => c !== x.when[i]);
    return changed ? { ...x, when, updatedAt: now } : x;
  };
  return { items: mapRecord(lib.items, rewrite), groups: mapRecord(lib.groups, rewrite) };
}

export function mapRecord<T>(record: Record<Id, T>, fn: (value: T) => T): Record<Id, T> {
  const out: Record<Id, T> = {};
  for (const [k, v] of Object.entries(record)) out[k] = fn(v);
  return out;
}

export function emptyData(): Data {
  return { questions: {}, groups: {}, items: {}, trips: {} };
}
