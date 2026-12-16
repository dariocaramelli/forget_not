import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { FAB, List, Searchbar, SegmentedButtons, useTheme } from 'react-native-paper';

import { groupTree } from '@/model/library';
import { describeRule } from '@/model/rules';
import type { Group, Item } from '@/model/types';
import { useStore } from '@/store/store';

type Mode = 'groups' | 'items';

export default function LibraryScreen() {
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const [mode, setMode] = useState<Mode>('groups');
  const [query, setQuery] = useState('');
  const [fabOpen, setFabOpen] = useState(false);

  const lib = { questions, groups, items };
  const q = query.trim().toLowerCase();
  const memberOf = new Map<string, string[]>();
  for (const g of Object.values(groups)) for (const id of g.itemIds) memberOf.set(id, [...(memberOf.get(id) ?? []), g.name]);

  const openGroup = (g: Group) => router.push({ pathname: '/group/[id]', params: { id: g.id } });
  const openItem = (i: Item) => router.push({ pathname: '/item/[id]', params: { id: i.id } });

  const itemRow = (i: Item) => {
    const flags = [i.toBuy && 'To buy', i.prep && `Night before: ${i.prep}`].filter(Boolean);
    const where = memberOf.get(i.id)?.join(', ') ?? 'Not in any group';
    return (
      <List.Item
        title={i.quantity > 1 ? `${i.name} ×${i.quantity}` : i.name}
        description={[where, ...flags].join(' · ')}
        descriptionNumberOfLines={1}
        onPress={() => openItem(i)}
      />
    );
  };

  const showGroups = mode === 'groups' && !q;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Searchbar placeholder="Search items and groups" value={query} onChangeText={setQuery} />
        {!q && (
          <SegmentedButtons
            value={mode}
            onValueChange={(v) => setMode(v as Mode)}
            density="small"
            buttons={[
              { value: 'groups', label: 'Groups', icon: 'folder-outline' },
              { value: 'items', label: 'All items', icon: 'format-list-bulleted' },
            ]}
          />
        )}
      </View>

      {showGroups ? (
        <FlatList
          data={groupTree(lib)}
          keyExtractor={({ group, depth }) => `${group.id}-${depth}`}
          contentContainerStyle={styles.list}
          renderItem={({ item: { group, depth } }) => (
            <List.Item
              title={group.name}
              description={`${group.itemIds.length} item${group.itemIds.length === 1 ? '' : 's'} · ${describeRule(group.when, questions)}`}
              descriptionNumberOfLines={1}
              style={{ paddingLeft: 8 + depth * 24 }}
              left={(props) => <List.Icon {...props} icon={depth ? 'folder-outline' : 'folder'} color={theme.colors.primary} />}
              onPress={() => openGroup(group)}
            />
          )}
        />
      ) : (
        <FlatList
          data={[
            ...(q ? Object.values(groups).filter((g) => g.name.toLowerCase().includes(q)) : []).map((g) => ({ kind: 'group' as const, g })),
            ...Object.values(items)
              .filter((i) => !q || i.name.toLowerCase().includes(q) || i.notes.toLowerCase().includes(q))
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((i) => ({ kind: 'item' as const, i })),
          ]}
          keyExtractor={(row) => (row.kind === 'group' ? `g-${row.g.id}` : row.i.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: row }) =>
            row.kind === 'group' ? (
              <List.Item
                title={row.g.name}
                description="Group"
                left={(props) => <List.Icon {...props} icon="folder" color={theme.colors.primary} />}
                onPress={() => openGroup(row.g)}
              />
            ) : (
              itemRow(row.i)
            )
          }
        />
      )}

      <FAB.Group
        open={fabOpen}
        visible
        icon={fabOpen ? 'close' : 'plus'}
        onStateChange={({ open }) => setFabOpen(open)}
        actions={[
          { icon: 'folder-plus-outline', label: 'New group', onPress: () => router.push({ pathname: '/group/[id]', params: { id: 'new' } }) },
          { icon: 'plus', label: 'New item', onPress: () => router.push({ pathname: '/item/[id]', params: { id: 'new' } }) },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { padding: 16, gap: 12 },
  list: { paddingBottom: 96 },
});
