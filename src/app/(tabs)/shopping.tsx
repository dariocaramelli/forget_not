import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Checkbox, List, Snackbar } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { groupsContainingItem, saveItem } from '@/model/library';
import type { Item } from '@/model/types';
import { useStore } from '@/store/store';

export default function ShoppingScreen() {
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const [lastBought, setLastBought] = useState<Item | null>(null);

  const list = Object.values(items)
    .filter((i) => i.toBuy)
    .sort((a, b) => a.name.localeCompare(b.name));

  const setToBuy = (item: Item, toBuy: boolean) => update((d) => saveItem(d, { ...d.items[item.id], toBuy }));

  return (
    <View style={styles.screen}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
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
              description={[item.notes, where].filter(Boolean).join(' · ') || undefined}
              descriptionNumberOfLines={2}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
              left={() => (
                <Checkbox.Android
                  status="unchecked"
                  onPress={() => {
                    setToBuy(item, false);
                    setLastBought(item);
                  }}
                />
              )}
            />
          );
        }}
      />
      <Snackbar
        visible={!!lastBought}
        onDismiss={() => setLastBought(null)}
        action={{ label: 'Undo', onPress: () => lastBought && setToBuy(lastBought, true) }}>
        {lastBought ? `Got ${lastBought.name}` : ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});
