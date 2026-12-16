import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { AnswersForm } from '@/components/AnswersForm';
import { EmptyState } from '@/components/EmptyState';
import { refreshTrip } from '@/model/trips';
import type { Answers } from '@/model/types';
import { getData, useStore } from '@/store/store';

export default function TripAnswersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useStore((s) => s.trips[id]);
  const questions = useStore((s) => s.questions);
  const updateTrip = useStore((s) => s.updateTrip);
  const [answers, setAnswers] = useState<Answers>(() => trip?.answers ?? {});

  if (!trip) return <EmptyState icon="alert-circle-outline" title="Trip not found" message="It may have been deleted." />;

  const save = () => {
    updateTrip(id, (t) => refreshTrip(t, getData(), answers));
    router.back();
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={styles.muted}>
          The list is rebuilt from your answers. Ticks, notes and items you added or removed by hand are kept.
        </Text>
        <AnswersForm questions={questions} answers={answers} onChange={setAnswers} />
      </ScrollView>
      <View style={styles.footer}>
        <Button mode="contained" icon="refresh" onPress={save}>
          Update list
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 24, paddingBottom: 32 },
  muted: { opacity: 0.75 },
  footer: { padding: 16, alignItems: 'flex-end' },
});
