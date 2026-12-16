import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Divider, IconButton, List, Menu, Text, TextInput, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { PickerDialog } from '@/components/PickerDialog';
import { ReorderRow } from '@/components/ReorderRow';
import { RuleEditor } from '@/components/RuleEditor';
import { confirm, notify } from '@/lib/confirm';
import { shareBundle } from '@/lib/files';
import { useUnsavedChanges } from '@/lib/useUnsavedChanges';
import { exportGroup } from '@/model/bundle';
import { newId } from '@/model/id';
import { blankGroup, blankItem, deleteGroup, descendantGroupIds, moveInList, moveRootGroup, parentGroups, rootGroups, saveGroup, saveItem } from '@/model/library';
import type { Group, Id } from '@/model/types';
import { getData, useStore } from '@/store/store';

export default function GroupScreen() {
  const { id: routeId, parentId } = useLocalSearchParams<{ id: string; parentId?: string }>();
  const isNew = routeId === 'new';
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const stored = isNew ? undefined : groups[routeId];

  const [draft, setDraft] = useState<Group>(() => stored ?? blankGroup(newId()));
  const [picking, setPicking] = useState<'items' | 'groups' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const editable = (g: Group | undefined) => JSON.stringify(g && [g.name, g.notes, g.when, g.itemIds, g.groupIds]);
  const dirty = isNew ? draft.name.trim() !== '' || draft.itemIds.length > 0 : editable(draft) !== editable(stored);
  const leave = useUnsavedChanges(dirty);

  if (!isNew && !stored) return <EmptyState icon="alert-circle-outline" title="Group not found" message="It may have been deleted." />;

  const lib = { questions, groups, items };
  const set = (patch: Partial<Group>) => setDraft((d) => ({ ...d, ...patch }));
  const parents = isNew ? (parentId && groups[parentId] ? [groups[parentId]] : []) : parentGroups(lib, draft.id);
  const isRoot = !isNew && rootGroups(lib).some((g) => g.id === draft.id);

  const save = () => {
    update((d) => saveGroup(d, { ...draft, name: draft.name.trim(), order: d.groups[draft.id]?.order ?? draft.order }, isNew ? parentId : undefined));
    leave();
  };

  const remove = async () => {
    setMenuOpen(false);
    const ok = await confirm('Delete group?', `“${draft.name}” will be deleted. Its items and sub-groups stay in your library.`, 'Delete', true);
    if (!ok) return;
    update((d) => deleteGroup(d, draft.id));
    leave();
  };

  const share = async () => {
    setMenuOpen(false);
    try {
      await shareBundle(exportGroup(getData(), draft.id));
    } catch (e) {
      notify('Could not share', e instanceof Error ? e.message : String(e));
    }
  };

  const move = (direction: -1 | 1) => {
    setMenuOpen(false);
    update((d) => moveRootGroup(d, draft.id, direction));
  };

  const ancestorsAndSelf = new Set<Id>([draft.id, ...parents.map((p) => p.id)]);
  for (const g of Object.values(groups)) if (descendantGroupIds(lib, g.id).has(draft.id)) ancestorsAndSelf.add(g.id);
  const wouldLoop = (candidate: Id) => [...descendantGroupIds(lib, candidate)].some((id) => ancestorsAndSelf.has(id));
  const groupOptions = Object.values(groups)
    .filter((g) => g.id !== draft.id && !wouldLoop(g.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((g) => ({ id: g.id, label: g.name }));

  const keepOrder = (current: Id[], picked: Id[]) => [...current.filter((x) => picked.includes(x)), ...picked.filter((x) => !current.includes(x))];

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? 'New group' : draft.name || 'Group',
          headerRight: () => (
            <View style={styles.headerActions}>
              {!isNew && (
                <Menu visible={menuOpen} onDismiss={() => setMenuOpen(false)} anchor={<IconButton icon="dots-vertical" onPress={() => setMenuOpen(true)} />}>
                  <Menu.Item leadingIcon="file-send-outline" title="Send as file" onPress={share} disabled={dirty} />
                  {isRoot && <Menu.Item leadingIcon="arrow-up" title="Move up the list" onPress={() => move(-1)} />}
                  {isRoot && <Menu.Item leadingIcon="arrow-down" title="Move down the list" onPress={() => move(1)} />}
                  <Menu.Item leadingIcon="delete-outline" title="Delete group" onPress={remove} />
                </Menu>
              )}
              <Button mode="contained-tonal" onPress={save} disabled={!draft.name.trim()}>
                Save
              </Button>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput mode="outlined" label="Name" value={draft.name} onChangeText={(name) => set({ name })} autoFocus={isNew} />
        <TextInput mode="outlined" label="Notes" value={draft.notes} onChangeText={(notes) => set({ notes })} multiline />
        {parents.length > 0 && (
          <Text variant="bodySmall" style={styles.muted}>
            Inside: {parents.map((p) => p.name).join(', ')}
          </Text>
        )}

        <Text variant="titleMedium" style={styles.heading}>
          Include when
        </Text>
        <RuleEditor questions={questions} value={draft.when} onChange={(when) => set({ when })} />
        {parents.length > 0 && (
          <Text variant="bodySmall" style={styles.muted}>
            The group it sits in must be included too.
          </Text>
        )}

        <Divider style={styles.divider} />
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium">Items ({draft.itemIds.length})</Text>
          <Button icon="playlist-edit" onPress={() => setPicking('items')}>
            Choose
          </Button>
        </View>
        {draft.itemIds.map((itemId, index) => {
          const item = items[itemId];
          if (!item) return null;
          return (
            <ReorderRow
              key={itemId}
              title={item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name}
              description={item.notes}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: itemId } })}
              onUp={index > 0 ? () => set({ itemIds: moveInList(draft.itemIds, index, -1) }) : undefined}
              onDown={index < draft.itemIds.length - 1 ? () => set({ itemIds: moveInList(draft.itemIds, index, 1) }) : undefined}
              onRemove={() => set({ itemIds: draft.itemIds.filter((x) => x !== itemId) })}
            />
          );
        })}

        <Divider style={styles.divider} />
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium">Sub-groups ({draft.groupIds.length})</Text>
          <View style={styles.rowActions}>
            {!isNew && (
              <Button icon="plus" onPress={() => router.push({ pathname: '/group/[id]', params: { id: 'new', parentId: draft.id } })}>
                New
              </Button>
            )}
            <Button icon="playlist-edit" onPress={() => setPicking('groups')}>
              Choose
            </Button>
          </View>
        </View>
        {draft.groupIds.map((childId) => {
          const child = groups[childId];
          if (!child) return null;
          return (
            <List.Item
              key={childId}
              title={child.name}
              description={`${child.itemIds.length} items`}
              left={(props) => <List.Icon {...props} icon="folder-outline" color={theme.colors.primary} />}
              onPress={() => router.push({ pathname: '/group/[id]', params: { id: childId } })}
              right={() => (
                <IconButton icon="close" size={18} iconColor={theme.colors.error} onPress={() => set({ groupIds: draft.groupIds.filter((x) => x !== childId) })} />
              )}
            />
          );
        })}
      </ScrollView>

      <PickerDialog
        visible={picking === 'items'}
        title="Items in this group"
        options={Object.values(items)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((i) => ({ id: i.id, label: i.name }))}
        selected={draft.itemIds}
        onDismiss={() => setPicking(null)}
        onDone={(picked) => {
          set({ itemIds: keepOrder(draft.itemIds, picked) });
          setPicking(null);
        }}
        onCreate={(name) => {
          const item = blankItem(newId(), name);
          update((d) => saveItem(d, item));
          return item.id;
        }}
      />
      <PickerDialog
        visible={picking === 'groups'}
        title="Sub-groups"
        options={groupOptions}
        selected={draft.groupIds}
        onDismiss={() => setPicking(null)}
        onDone={(picked) => {
          set({ groupIds: keepOrder(draft.groupIds, picked) });
          setPicking(null);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  heading: { marginTop: 8 },
  muted: { opacity: 0.7 },
  divider: { marginVertical: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowActions: { flexDirection: 'row', alignItems: 'center' },
});
