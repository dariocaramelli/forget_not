import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { List, Searchbar, SegmentedButtons, Snackbar } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { generateGroup, groupTree } from '@/model/library';
import { addGroupToTrip, addItemToTrip, addOneOff } from '@/model/trips';
import { getData, useStore } from '@/store/store';

type Mode = 'items' | 'groups';

export default function AddToTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useStore((s) => s.trips[id]);
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const updateTrip = useStore((s) => s.updateTrip);
  const [mode, setMode] = useState<Mode>('items');
  const [query, setQuery] = useState('');
  const [snack, setSnack] = useState('');

  if (!trip) return <EmptyState icon="alert-circle-outline" title="Trip not found" message="It may have been deleted." />;

  const lib = { questions, groups, items };
  const onTrip = new Set(trip.entries.map((e) => e.itemId));
  const q = query.trim().toLowerCase();
  const matches = (name: string) => !q || name.toLowerCase().includes(q);

  const itemRows = Object.values(items)
    .filter((i) => matches(i.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const exact = itemRows.some((i) => i.name.toLowerCase() === q);
  const groupRows = groupTree(lib).filter(({ group }) => matches(group.name));

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Searchbar placeholder="Search your library" value={query} onChangeText={setQuery} autoFocus />
        <SegmentedButtons
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          density="small"
          buttons={[
            { value: 'items', label: 'Items', icon: 'format-list-bulleted' },
            { value: 'groups', label: 'Groups', icon: 'folder-outline' },
          ]}
        />
      </View>
      {!exact && (
        <List.Item
          title={q ? `New item “${query.trim()}”` : 'New item'}
          description="Saved to your library and added to this trip"
          left={(props) => <List.Icon {...props} icon="plus-box-outline" />}
          onPress={() => router.push({ pathname: '/item/[id]', params: { id: 'new', tripId: id, name: query.trim() } })}
        />
      )}
      {q.length > 0 && !exact && (
        <List.Item
          title={`Add “${query.trim()}” just for this trip`}
          description="Not saved to your library"
          left={(props) => <List.Icon {...props} icon="plus" />}
          onPress={() => {
            updateTrip(id, (t) => addOneOff(t, query.trim()));
            setSnack(`Added ${query.trim()}`);
            setQuery('');
          }}
        />
      )}
      {mode === 'items' ? (
        <FlatList
          data={itemRows}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const added = onTrip.has(item.id);
            return (
              <List.Item
                title={item.name}
                description={added ? 'On this trip' : undefined}
                disabled={added}
                left={(props) => <List.Icon {...props} icon={added ? 'check' : 'plus-circle-outline'} />}
                onPress={() => {
                  updateTrip(id, (t) => addItemToTrip(t, getData(), item.id));
                  setSnack(`Added ${item.name}`);
                }}
              />
            );
          }}
        />
      ) : (
        <FlatList
          data={groupRows}
          keyExtractor={({ group }) => group.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: { group, depth } }) => {
            const missing = generateGroup(lib, group.id, trip.answers).filter((p) => !onTrip.has(p.itemId)).length;
            return (
              <List.Item
                title={group.name}
                description={missing ? `Adds ${missing} item${missing === 1 ? '' : 's'}` : 'Everything already on this trip'}
                disabled={!missing}
                style={{ paddingLeft: 8 + depth * 20 }}
                left={(props) => <List.Icon {...props} icon={missing ? 'folder-plus-outline' : 'folder-check-outline'} />}
                onPress={() => {
                  updateTrip(id, (t) => addGroupToTrip(t, getData(), group.id));
                  setSnack(`Added ${group.name}`);
                }}
              />
            );
          }}
        />
      )}
      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={1500}>
        {snack}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { padding: 16, gap: 12 },
});
