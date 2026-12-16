import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Checkbox, FAB, List, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { confirm } from '@/lib/confirm';
import { clearBought, groupsContainingItem, setBought } from '@/model/library';
import { useStore } from '@/store/store';

export default function ShoppingScreen() {
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);

  const list = Object.values(items)
    .filter((i) => i.toBuy)
    .sort((a, b) => a.name.localeCompare(b.name));
  const ticked = list.filter((i) => i.bought).length;

  const clear = async () => {
    const ok = await confirm(
      `Clear ${ticked} ticked item${ticked === 1 ? '' : 's'}?`,
      'They come off the To buy list. To add one back, open it and switch on “Need to buy or sort out”.',
      'Clear',
    );
    if (ok) update((d) => clearBought(d));
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={ticked ? styles.listWithButton : undefined}
        ListEmptyComponent={
          <EmptyState icon="cart-check" title="Nothing to buy" message="Turn on “Need to buy or sort out” on an item and it shows up here." />
        }
        renderItem={({ item }) => {
          const where = groupsContainingItem({ questions, groups, items }, item.id)
            .map((g) => g.name)
            .join(', ');
          return (
            <List.Item
              title={item.name}
              titleStyle={item.bought ? [styles.got, { color: theme.colors.onSurfaceVariant }] : undefined}
              description={[item.notes, where].filter(Boolean).join(' · ') || undefined}
              descriptionNumberOfLines={2}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
              left={() => (
                <Checkbox.Android
                  status={item.bought ? 'checked' : 'unchecked'}
                  onPress={() => update((d) => setBought(d, item.id, !item.bought))}
                />
              )}
            />
          );
        }}
      />
      {ticked > 0 && <FAB icon="broom" label={`Clear ticked (${ticked})`} style={styles.fab} onPress={clear} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listWithButton: { paddingBottom: 96 },
  got: { textDecorationLine: 'line-through' },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
