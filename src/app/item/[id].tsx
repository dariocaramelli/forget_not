import { useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, List, Switch, Text, TextInput, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { PickerDialog } from '@/components/PickerDialog';
import { RuleEditor } from '@/components/RuleEditor';
import { Stepper } from '@/components/Stepper';
import { confirm } from '@/lib/confirm';
import { useUnsavedChanges } from '@/lib/useUnsavedChanges';
import { newId } from '@/model/id';
import { blankItem, deleteItem, groupsContainingItem, saveItem } from '@/model/library';
import { addItemToTrip } from '@/model/trips';
import type { Id, Item } from '@/model/types';
import { getData, useStore } from '@/store/store';

export default function ItemScreen() {
  const { id: routeId, groupId, tripId, name: initialName } = useLocalSearchParams<{ id: string; groupId?: string; tripId?: string; name?: string }>();
  const isNew = routeId === 'new';
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const updateTrip = useStore((s) => s.updateTrip);
  const stored = isNew ? undefined : items[routeId];

  const [draft, setDraft] = useState<Item>(() => stored ?? blankItem(newId(), initialName));
  const [memberOf, setMemberOf] = useState<Id[]>(() =>
    stored ? groupsContainingItem({ questions, groups, items }, stored.id).map((g) => g.id) : groupId ? [groupId] : [],
  );
  const [picking, setPicking] = useState(false);

  const storedMemberOf = stored ? groupsContainingItem({ questions, groups, items }, stored.id).map((g) => g.id) : [];
  const editable = (i: Item | undefined) => JSON.stringify(i && [i.name, i.notes, i.quantity, i.prep, i.toBuy, i.when]);
  const dirty = isNew
    ? draft.name.trim() !== ''
    : editable(draft) !== editable(stored) || [...memberOf].sort().join() !== [...storedMemberOf].sort().join();
  const leave = useUnsavedChanges(dirty);

  if (!isNew && !stored) return <EmptyState icon="alert-circle-outline" title="Item not found" message="It may have been deleted." />;

  const set = (patch: Partial<Item>) => setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    update((d) => saveItem(d, { ...draft, name: draft.name.trim(), prep: draft.prep.trim() }, memberOf));
    if (tripId) updateTrip(tripId, (t) => addItemToTrip(t, getData(), draft.id));
    leave();
  };

  const remove = async () => {
    const ok = await confirm('Delete item?', `“${draft.name}” will be removed from your library and all its groups. Past trips keep their copy.`, 'Delete', true);
    if (!ok) return;
    update((d) => deleteItem(d, draft.id));
    leave();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? 'New item' : 'Edit item',
          headerRight: () => (
            <Button mode="contained-tonal" onPress={save} disabled={!draft.name.trim()}>
              Save
            </Button>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput mode="outlined" label="Name" value={draft.name} onChangeText={(name) => set({ name })} autoFocus={isNew} />
        <View style={styles.inline}>
          <Text variant="bodyLarge">Quantity</Text>
          <Stepper value={draft.quantity} min={1} onChange={(quantity) => set({ quantity })} />
        </View>
        <TextInput mode="outlined" label="Notes" value={draft.notes} onChangeText={(notes) => set({ notes })} multiline />
        <TextInput
          mode="outlined"
          label="Night-before job"
          placeholder="e.g. charge, fill, defrost"
          value={draft.prep}
          onChangeText={(prep) => set({ prep })}
          right={<TextInput.Icon icon="weather-night" />}
        />
        <List.Item
          title="Need to buy or sort out"
          description="Shows up on the To buy tab"
          onPress={() => set({ toBuy: !draft.toBuy, bought: false })}
          right={() => <Switch value={draft.toBuy} onValueChange={(toBuy) => set({ toBuy, bought: false })} />}
          style={styles.switchRow}
        />

        <Divider style={styles.divider} />
        <View style={styles.inline}>
          <Text variant="titleMedium">Groups</Text>
          <Button icon="playlist-edit" onPress={() => setPicking(true)}>
            Choose
          </Button>
        </View>
        <View style={styles.chips}>
          {memberOf.length === 0 && (
            <Text variant="bodyMedium" style={styles.muted}>
              Not in any group yet, so it won’t be added to trips automatically.
            </Text>
          )}
          {memberOf.map((gId) =>
            groups[gId] ? (
              <Chip key={gId} icon="folder-outline" onClose={() => setMemberOf(memberOf.filter((x) => x !== gId))}>
                {groups[gId].name}
              </Chip>
            ) : null,
          )}
        </View>

        <Divider style={styles.divider} />
        <Text variant="titleMedium">Include when</Text>
        <RuleEditor questions={questions} value={draft.when} onChange={(when) => set({ when })} />
        <Text variant="bodySmall" style={styles.muted}>
          Its group must be included too. Use this for things like the summer tent inside the Tent group.
        </Text>

        {!isNew && (
          <Button icon="delete-outline" textColor={theme.colors.error} onPress={remove} style={styles.delete}>
            Delete item
          </Button>
        )}
      </ScrollView>

      <PickerDialog
        visible={picking}
        title="Groups"
        options={Object.values(groups)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((g) => ({ id: g.id, label: g.name }))}
        selected={memberOf}
        onDismiss={() => setPicking(false)}
        onDone={(picked) => {
          setMemberOf(picked);
          setPicking(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  inline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  muted: { opacity: 0.7 },
  divider: { marginVertical: 8 },
  switchRow: { paddingHorizontal: 0 },
  delete: { marginTop: 24, alignSelf: 'flex-start' },
});
