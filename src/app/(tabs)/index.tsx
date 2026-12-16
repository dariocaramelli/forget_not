import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { FAB, List, ProgressBar, Text } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { describeAnswers } from '@/model/rules';
import { useStore } from '@/store/store';

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function TripsScreen() {
  const trips = useStore((s) => s.trips);
  const questions = useStore((s) => s.questions);
  const list = Object.values(trips).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <View style={styles.screen}>
      <FlatList
        data={list}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="bag-personal-outline"
            title="No trips yet"
            message="Tap New trip, answer a few questions, and Forget Not builds your packing list."
          />
        }
        renderItem={({ item: trip }) => {
          const packed = trip.entries.filter((e) => e.packed).length;
          const total = trip.entries.length;
          return (
            <View>
              <List.Item
                title={trip.name}
                description={`${dateFormat.format(trip.createdAt)} · ${describeAnswers(trip.answers, questions) || 'No answers'}`}
                descriptionNumberOfLines={2}
                right={() => (
                  <Text variant="labelLarge" style={styles.count}>
                    {packed}/{total}
                  </Text>
                )}
                onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
              />
              <ProgressBar progress={total ? packed / total : 0} style={styles.progress} />
            </View>
          );
        }}
      />
      <FAB icon="plus" label="New trip" style={styles.fab} onPress={() => router.push('/trip/new')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  count: { alignSelf: 'center' },
  progress: { marginHorizontal: 16, marginBottom: 8, height: 3, borderRadius: 2 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
