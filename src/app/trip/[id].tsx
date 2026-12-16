import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { SectionList, Share, StyleSheet, View } from 'react-native';
import {
  Button,
  Checkbox,
  Chip,
  Dialog,
  FAB,
  IconButton,
  List,
  Menu,
  Portal,
  ProgressBar,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { confirm, notify } from '@/lib/confirm';
import { shareBundle } from '@/lib/files';
import { exportTrip } from '@/model/bundle';
import { describeAnswers } from '@/model/rules';
import {
  cloneTrip,
  groupBySection,
  refreshTrip,
  removeEntry,
  setEntryNote,
  toggleEntry,
  tripAsText,
  unpackAll,
  viewEntry,
  type EntryView,
} from '@/model/trips';
import { getData, useStore } from '@/store/store';

type Filter = 'all' | 'prep' | 'buy';

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const trip = useStore((s) => s.trips[id]);
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const updateTrip = useStore((s) => s.updateTrip);

  const [filter, setFilter] = useState<Filter>('all');
  const [hidePacked, setHidePacked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ view: EntryView; note: string } | null>(null);
  const [snack, setSnack] = useState('');

  if (!trip) {
    return <EmptyState icon="alert-circle-outline" title="Trip not found" message="It may have been deleted." />;
  }

  const lib = { questions, groups, items };
  const rows = trip.entries.map((e) => viewEntry(e, lib));
  const prepCount = rows.filter((r) => r.prep).length;
  const buyCount = rows.filter((r) => r.toBuy).length;
  const packed = rows.filter((r) => r.entry.packed).length;
  const visible = rows.filter(
    (r) => (filter === 'all' || (filter === 'prep' ? !!r.prep : r.toBuy)) && !(hidePacked && r.entry.packed),
  );
  const sections = groupBySection(visible);

  const run = (action: () => void | Promise<void>) => async () => {
    setMenuOpen(false);
    try {
      await action();
    } catch (e) {
      notify('Something went wrong', e instanceof Error ? e.message : String(e));
    }
  };

  const actions = {
    answers: run(() => router.push({ pathname: '/trip/answers/[id]', params: { id } })),
    refresh: run(() => {
      updateTrip(id, (t) => refreshTrip(t, getData()));
      setSnack('List updated from your library');
    }),
    rename: run(() => setRenaming(trip.name)),
    clone: run(() => {
      const copy = cloneTrip(trip, `${trip.name} (copy)`);
      update((d) => ({ ...d, trips: { ...d.trips, [copy.id]: copy } }));
      router.replace({ pathname: '/trip/[id]', params: { id: copy.id } });
    }),
    untick: run(async () => {
      if (await confirm('Untick everything?', 'All items on this trip will be marked as not packed.', 'Untick')) updateTrip(id, unpackAll);
    }),
    shareText: run(async () => {
      await Share.share({ message: tripAsText(trip, lib) });
    }),
    shareFile: run(() => shareBundle(exportTrip(getData(), id))),
    remove: run(async () => {
      if (!(await confirm('Delete trip?', `“${trip.name}” will be deleted from this phone.`, 'Delete', true))) return;
      router.back();
      update((d) => {
        const { [id]: _removed, ...trips } = d.trips;
        return { ...d, trips };
      });
    }),
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: trip.name,
          headerRight: () => (
            <Menu
              visible={menuOpen}
              onDismiss={() => setMenuOpen(false)}
              anchor={<IconButton icon="dots-vertical" onPress={() => setMenuOpen(true)} />}>
              <Menu.Item leadingIcon="tune-variant" title="Change answers" onPress={actions.answers} />
              <Menu.Item leadingIcon="refresh" title="Update from library" onPress={actions.refresh} />
              <Menu.Item leadingIcon="pencil-outline" title="Rename" onPress={actions.rename} />
              <Menu.Item leadingIcon="content-copy" title="Clone trip" onPress={actions.clone} />
              <Menu.Item leadingIcon="checkbox-blank-outline" title="Untick everything" onPress={actions.untick} />
              <Menu.Item leadingIcon="message-text-outline" title="Share as text" onPress={actions.shareText} />
              <Menu.Item leadingIcon="file-send-outline" title="Send as file" onPress={actions.shareFile} />
              <Menu.Item leadingIcon="delete-outline" title="Delete trip" onPress={actions.remove} />
            </Menu>
          ),
        }}
      />

      <View style={styles.header}>
        <Text variant="bodyMedium" style={styles.muted} numberOfLines={2}>
          {describeAnswers(trip.answers, questions) || 'No answers'}
        </Text>
        <View style={styles.progressRow}>
          <View style={styles.grow}>
            <ProgressBar progress={rows.length ? packed / rows.length : 0} style={styles.progress} />
          </View>
          <Text variant="labelLarge">
            {packed}/{rows.length}
          </Text>
        </View>
        <SegmentedButtons
          value={filter}
          onValueChange={(v) => setFilter(v as Filter)}
          density="small"
          buttons={[
            { value: 'all', label: 'All' },
            { value: 'prep', label: 'Night before', disabled: !prepCount && filter !== 'prep' },
            { value: 'buy', label: 'To buy', disabled: !buyCount && filter !== 'buy' },
          ]}
        />
        <Chip
          compact
          selected={hidePacked}
          showSelectedOverlay
          icon={hidePacked ? 'eye-off-outline' : 'eye-outline'}
          onPress={() => setHidePacked(!hidePacked)}
          style={styles.hideChip}>
          Hide packed
        </Chip>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(r) => r.entry.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <EmptyState
            icon={rows.length ? 'check-all' : 'playlist-plus'}
            title={rows.length ? 'Nothing to show' : 'Empty list'}
            message={rows.length ? 'Everything here is packed or filtered out.' : 'Tap Add to put items on this trip.'}
          />
        }
        renderSectionHeader={({ section }) => (
          <List.Subheader style={{ color: theme.colors.primary }}>{section.title}</List.Subheader>
        )}
        renderItem={({ item: r }) => {
          const details = [r.prep && `Night before: ${r.prep}`, r.toBuy && 'To buy', r.notes].filter(Boolean).join(' · ');
          return (
            <List.Item
              title={r.name}
              titleStyle={r.entry.packed ? styles.packed : undefined}
              description={details || undefined}
              descriptionNumberOfLines={2}
              onPress={() => updateTrip(id, (t) => toggleEntry(t, r.entry.id))}
              onLongPress={() => setEditing({ view: r, note: r.entry.note })}
              left={() => (
                <Checkbox.Android status={r.entry.packed ? 'checked' : 'unchecked'} onPress={() => updateTrip(id, (t) => toggleEntry(t, r.entry.id))} />
              )}
              right={() =>
                r.quantity > 1 ? (
                  <Text variant="labelLarge" style={styles.qty}>
                    ×{r.quantity}
                  </Text>
                ) : null
              }
              style={styles.row}
            />
          );
        }}
      />

      <FAB icon="plus" label="Add" style={styles.fab} onPress={() => router.push({ pathname: '/trip/add/[id]', params: { id } })} />

      <Portal>
        <Dialog visible={renaming !== null} onDismiss={() => setRenaming(null)}>
          <Dialog.Title>Rename trip</Dialog.Title>
          <Dialog.Content>
            <TextInput mode="outlined" autoFocus value={renaming ?? ''} onChangeText={setRenaming} />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRenaming(null)}>Cancel</Button>
            <Button
              onPress={() => {
                const name = renaming?.trim();
                if (name) updateTrip(id, (t) => ({ ...t, name, updatedAt: Date.now() }));
                setRenaming(null);
              }}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={editing !== null} onDismiss={() => setEditing(null)}>
          <Dialog.Title>{editing?.view.name}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              mode="outlined"
              label="Note for this trip"
              value={editing?.note ?? ''}
              onChangeText={(note) => editing && setEditing({ ...editing, note })}
            />
            {editing?.view.item && (
              <Button
                icon="pencil-outline"
                mode="text"
                style={styles.alignStart}
                onPress={() => {
                  const itemId = editing.view.item!.id;
                  setEditing(null);
                  router.push({ pathname: '/item/[id]', params: { id: itemId } });
                }}>
                Edit item in library
              </Button>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              textColor={theme.colors.error}
              onPress={() => {
                if (editing) updateTrip(id, (t) => removeEntry(t, editing.view.entry.id));
                setEditing(null);
              }}>
              Remove from trip
            </Button>
            <Button
              onPress={() => {
                if (editing) updateTrip(id, (t) => setEntryNote(t, editing.view.entry.id, editing.note.trim()));
                setEditing(null);
              }}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={!!snack} onDismiss={() => setSnack('')} duration={2500}>
        {snack}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  muted: { opacity: 0.75 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  progress: { height: 6, borderRadius: 3 },
  hideChip: { alignSelf: 'flex-start' },
  list: { paddingBottom: 96 },
  row: { paddingVertical: 2 },
  packed: { textDecorationLine: 'line-through', opacity: 0.55 },
  qty: { alignSelf: 'center' },
  fab: { position: 'absolute', right: 16, bottom: 16 },
  dialogContent: { gap: 8 },
  alignStart: { alignSelf: 'flex-start' },
});
