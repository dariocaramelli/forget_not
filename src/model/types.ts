export type Id = string;

export type QuestionKind = 'single' | 'multi' | 'number';

export interface Option {
  id: Id;
  label: string;
}

/** A start-up question asked when creating a trip. Number questions have no options. */
export interface Question {
  id: Id;
  label: string;
  kind: QuestionKind;
  options: Option[];
  order: number;
  updatedAt: number;
}

/**
 * One test against a trip's answers. An `options` condition matches when any selected
 * answer is in `optionIds`; a `range` condition matches when the number is within bounds.
 * A condition with nothing selected (no options, no bounds) is ignored.
 */
export type Condition =
  | { type: 'options'; questionId: Id; optionIds: Id[] }
  | { type: 'range'; questionId: Id; min?: number; max?: number };

/** All conditions must match. An empty list means "always". */
export type Rule = Condition[];

export interface Item {
  id: Id;
  name: string;
  notes: string;
  quantity: number;
  /** Job to do the night before, e.g. "charge" or "fill". Empty when there is none. */
  prep: string;
  toBuy: boolean;
  /** Ticked on the To buy list; it stays listed until the ticked items are cleared. */
  bought?: boolean;
  when: Rule;
  updatedAt: number;
}

/** A named set of items and sub-groups. A group without a parent is a top-level group. */
export interface Group {
  id: Id;
  name: string;
  notes: string;
  when: Rule;
  itemIds: Id[];
  groupIds: Id[];
  order: number;
  updatedAt: number;
}

export type Answer = Id[] | number;
export type Answers = Record<Id, Answer>;

export interface TripEntry {
  id: Id;
  /** Library item this entry came from; null for a one-off entry typed into the trip. */
  itemId: Id | null;
  /** Copy of the item name, shown if the library item is later deleted. */
  name: string;
  section: string;
  quantity: number;
  note: string;
  packed: boolean;
  /** Added by hand rather than by the trip's answers, so it survives a refresh. */
  manual: boolean;
}

export interface Trip {
  id: Id;
  name: string;
  createdAt: number;
  updatedAt: number;
  answers: Answers;
  entries: TripEntry[];
  /** Items removed from this trip by hand, so a refresh does not bring them back. */
  excludedItemIds: Id[];
}

export interface Library {
  questions: Record<Id, Question>;
  groups: Record<Id, Group>;
  items: Record<Id, Item>;
}

export interface Data extends Library {
  trips: Record<Id, Trip>;
}
