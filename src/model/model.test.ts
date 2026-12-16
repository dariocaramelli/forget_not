import { describe, expect, it } from 'vitest';

import { exportGroup, exportTrip, mergeBundle, parseBundle } from './bundle';
import {
  clearBought,
  deleteGroup,
  deleteQuestion,
  generate,
  rootGroups,
  saveGroup,
  saveItem,
  saveQuestion,
  setBought,
  wouldCreateCycle,
} from './library';
import { ruleMatches } from './rules';
import { gid, iid, oid, qid, seedData } from './seed';
import { addGroupToTrip, addItemToTrip, cloneTrip, createTrip, refreshTrip, removeEntry, toggleEntry } from './trips';
import type { Answers, Data } from './types';

const summerCampingWithTrad: Answers = {
  [qid('season')]: [oid('season', 'summer')],
  [qid('nights')]: 2,
  [qid('sleeping')]: [oid('sleeping', 'tent')],
  [qid('cooking')]: [oid('cooking', 'stove')],
  [qid('activities')]: [oid('activities', 'trad')],
};

const names = (data: Data, answers: Answers) => generate(data, answers).map((p) => data.items[p.itemId].name);

describe('seed data', () => {
  it('only references things that exist', () => {
    const data = seedData();
    for (const g of Object.values(data.groups)) {
      for (const id of g.itemIds) expect(data.items[id], `${g.name} → ${id}`).toBeDefined();
      for (const id of g.groupIds) expect(data.groups[id], `${g.name} → ${id}`).toBeDefined();
    }
    const rules = [...Object.values(data.items), ...Object.values(data.groups)].flatMap((x) => x.when);
    for (const c of rules) {
      const q = data.questions[c.questionId];
      expect(q, c.questionId).toBeDefined();
      if (c.type === 'options') for (const o of c.optionIds) expect(q.options.map((x) => x.id)).toContain(o);
    }
  });

  it('puts every item in at least one group', () => {
    const data = seedData();
    const grouped = new Set(Object.values(data.groups).flatMap((g) => g.itemIds));
    expect(Object.keys(data.items).filter((id) => !grouped.has(id))).toEqual([]);
  });
});

describe('generate', () => {
  it('builds the summer camping list with trad gear', () => {
    const data = seedData();
    const list = names(data, summerCampingWithTrad);
    expect(list).toEqual(expect.arrayContaining(['Summer tent', 'Light sleeping bag', 'Burner', 'Set of cams', 'Harness', 'Head torch']));
    expect(list).not.toContain('Winter tent');
    expect(list).not.toContain('Down sleeping bag');
    expect(list).not.toContain('Quickdraws');
    expect(list).not.toContain('Big wood');
    expect(list).not.toContain('Head net');
  });

  it('lists an item that is in two groups once, under the first group', () => {
    const data = seedData();
    const lamp = generate(data, summerCampingWithTrad).filter((p) => p.itemId === iid('camping-lamp'));
    expect(lamp).toEqual([{ itemId: iid('camping-lamp'), section: 'Shelter & sleeping' }]);
  });

  it('names nested sections after the path', () => {
    const data = seedData();
    const cams = generate(data, summerCampingWithTrad).find((p) => p.itemId === iid('cams'));
    expect(cams?.section).toBe('Climbing › Trad rack');
  });

  it('skips a sub-group when its parent is off', () => {
    const data = seedData();
    const list = names(data, { [qid('sleeping')]: [oid('sleeping', 'none')], [qid('season')]: [oid('season', 'summer')] });
    expect(list).not.toContain('Summer tent');
  });

  it('survives a group that contains itself', () => {
    const data = seedData();
    data.groups[gid('tent')].groupIds.push(gid('shelter'));
    expect(() => generate(data, summerCampingWithTrad)).not.toThrow();
  });
});

describe('rules', () => {
  it('ignores a condition with nothing selected', () => {
    expect(ruleMatches([{ type: 'options', questionId: 'q', optionIds: [] }], {})).toBe(true);
  });

  it('checks number ranges', () => {
    const rule = [{ type: 'range' as const, questionId: 'n', min: 1, max: 3 }];
    expect(ruleMatches(rule, { n: 0 })).toBe(false);
    expect(ruleMatches(rule, { n: 2 })).toBe(true);
    expect(ruleMatches(rule, {})).toBe(false);
  });
});

describe('library edits', () => {
  it('detects cycles', () => {
    const data = seedData();
    expect(wouldCreateCycle(data, gid('trad'), gid('climbing'))).toBe(true);
    expect(wouldCreateCycle(data, gid('climbing'), gid('water'))).toBe(false);
  });

  it('deleting a question removes the conditions that use it', () => {
    const data = deleteQuestion(seedData(), qid('season'));
    expect(data.items[iid('summer-tent')].when).toEqual([]);
    expect(data.items[iid('summer-tent')].updatedAt).toBeGreaterThan(0);
  });

  it('removing an option trims it from conditions', () => {
    const data = seedData();
    const q = data.questions[qid('season')];
    const next = saveQuestion(data, { ...q, options: q.options.filter((o) => o.id !== oid('season', 'spring')) });
    expect(next.items[iid('summer-tent')].when).toEqual([
      { type: 'options', questionId: qid('season'), optionIds: [oid('season', 'summer')] },
    ]);
    expect(next.items[iid('rope')].updatedAt).toBe(0);
  });

  it('moves an item between groups', () => {
    const data = saveItem(seedData(), seedData().items[iid('tarp')], [gid('water')]);
    expect(data.groups[gid('tent')].itemIds).not.toContain(iid('tarp'));
    expect(data.groups[gid('water')].itemIds).toContain(iid('tarp'));
  });

  it('deleting a group keeps its sub-groups as top-level groups', () => {
    const data = deleteGroup(seedData(), gid('climbing'));
    expect(rootGroups(data).map((g) => g.id)).toEqual(expect.arrayContaining([gid('trad'), gid('sport')]));
    expect(data.items[iid('harness')]).toBeDefined();
  });

  it('adds a new sub-group to its parent', () => {
    const data = saveGroup(seedData(), { ...seedData().groups[gid('sport')], id: 'new', name: 'Bouldering' }, gid('climbing'));
    expect(data.groups[gid('climbing')].groupIds).toContain('new');
  });

  it('keeps ticked To buy items until they are cleared', () => {
    const toBuy = (d: Data) => Object.values(d.items).filter((i) => i.toBuy).map((i) => i.id);
    const ticked = setBought(seedData(), iid('sand-pegs'), true);
    expect(toBuy(ticked)).toContain(iid('sand-pegs'));
    const cleared = clearBought(ticked);
    expect(toBuy(cleared)).not.toContain(iid('sand-pegs'));
    expect(toBuy(cleared)).toContain(iid('salt'));
    expect(cleared.items[iid('sand-pegs')].bought).toBe(false);
  });
});

describe('trips', () => {
  it('keeps ticks, hand-added and hand-removed items across a refresh', () => {
    const data = seedData();
    let trip = createTrip(data, 'Cairngorms', summerCampingWithTrad);
    const tent = trip.entries.find((e) => e.itemId === iid('summer-tent'))!;
    const tarp = trip.entries.find((e) => e.itemId === iid('tarp'))!;
    trip = toggleEntry(trip, tent.id);
    trip = removeEntry(trip, tarp.id);
    trip = addItemToTrip(trip, data, iid('binoculars'));

    const winter = { ...summerCampingWithTrad, [qid('season')]: [oid('season', 'winter')] };
    const refreshed = refreshTrip(trip, data, winter);
    const ids = refreshed.entries.map((e) => e.itemId);
    expect(ids).toContain(iid('winter-tent'));
    expect(ids).not.toContain(iid('summer-tent'));
    expect(ids).not.toContain(iid('tarp'));
    expect(ids).toContain(iid('binoculars'));

    const back = refreshTrip(refreshed, data, summerCampingWithTrad);
    expect(back.entries.find((e) => e.itemId === iid('summer-tent'))?.packed).toBe(false);
    const stillPacked = refreshTrip(trip, data);
    expect(stillPacked.entries.find((e) => e.itemId === iid('summer-tent'))?.packed).toBe(true);
  });

  it('adds a group as if it were switched on, honouring item rules', () => {
    const data = seedData();
    const trip = addGroupToTrip(createTrip(data, 'Day out', {}), data, gid('tent'));
    const ids = trip.entries.map((e) => e.itemId);
    expect(ids).toContain(iid('tarp'));
    expect(ids).not.toContain(iid('summer-tent'));
  });

  it('clones with fresh ids and nothing ticked', () => {
    const data = seedData();
    let trip = createTrip(data, 'A', summerCampingWithTrad);
    trip = toggleEntry(trip, trip.entries[0].id);
    const copy = cloneTrip(trip, 'B');
    expect(copy.id).not.toBe(trip.id);
    expect(copy.entries.every((e) => !e.packed)).toBe(true);
    expect(copy.entries.length).toBe(trip.entries.length);
  });
});

describe('sharing files', () => {
  it('round-trips a group into an empty phone', () => {
    const data = seedData();
    const file = JSON.stringify(exportGroup(data, gid('climbing')));
    const { data: other, summary } = mergeBundle({ questions: {}, groups: {}, items: {}, trips: {} }, parseBundle(file));
    expect(Object.keys(other.groups).sort()).toEqual([gid('climbing'), gid('sport'), gid('trad')].sort());
    expect(other.questions[qid('activities')]).toBeDefined();
    expect(summary.added).toBeGreaterThan(10);
    expect(names(other, summerCampingWithTrad)).toContain('Set of cams');
  });

  it('keeps the newer copy when both phones have edited a record', () => {
    const mine = seedData();
    mine.items[iid('rope')] = { ...mine.items[iid('rope')], name: 'Rope (60 m)', updatedAt: 200 };
    const theirs = seedData();
    theirs.items[iid('rope')] = { ...theirs.items[iid('rope')], name: 'Rope (50 m)', updatedAt: 100 };
    theirs.items[iid('cams')] = { ...theirs.items[iid('cams')], name: 'Cams 0.3–3', updatedAt: 100 };
    const { data } = mergeBundle(mine, parseBundle(JSON.stringify(exportGroup(theirs, gid('climbing')))));
    expect(data.items[iid('rope')].name).toBe('Rope (60 m)');
    expect(data.items[iid('cams')].name).toBe('Cams 0.3–3');
  });

  it('exports a trip with its items', () => {
    const data = seedData();
    const trip = createTrip(data, 'Cairngorms', summerCampingWithTrad);
    data.trips[trip.id] = trip;
    const b = parseBundle(JSON.stringify(exportTrip(data, trip.id)));
    expect(b.trips).toHaveLength(1);
    expect(b.items.length).toBe(trip.entries.length);
  });

  it('rejects files that are not ours', () => {
    expect(() => parseBundle('{"hello": 1}')).toThrow(/not a Forget Not list/);
    expect(() => parseBundle('nope')).toThrow(/not valid JSON/);
  });
});
