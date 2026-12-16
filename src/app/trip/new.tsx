import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

import { AnswersForm } from '@/components/AnswersForm';
import { generate } from '@/model/library';
import { oid, qid } from '@/model/seed';
import { createTrip } from '@/model/trips';
import type { Answers, Id, Question } from '@/model/types';
import { getData, useStore } from '@/store/store';

const SEASON_BY_MONTH = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];

/** Pre-fills the season from today's date and a one-night stay, if those starter questions still exist. */
function defaultAnswers(questions: Record<Id, Question>): Answers {
  const answers: Answers = {};
  const season = oid('season', SEASON_BY_MONTH[new Date().getMonth()]);
  if (questions[qid('season')]?.options.some((o) => o.id === season)) answers[qid('season')] = [season];
  if (questions[qid('nights')]?.kind === 'number') answers[qid('nights')] = 1;
  return answers;
}

export default function NewTripScreen() {
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<Answers>(() => defaultAnswers(questions));
  const count = generate({ questions, groups, items }, answers).length;

  const create = () => {
    const fallback = `Trip ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
    const trip = createTrip(getData(), name.trim() || fallback, answers);
    update((d) => ({ ...d, trips: { ...d.trips, [trip.id]: trip } }));
    router.replace({ pathname: '/trip/[id]', params: { id: trip.id } });
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput mode="outlined" label="Trip name" placeholder="e.g. Cairngorms weekend" value={name} onChangeText={setName} />
        <AnswersForm questions={questions} answers={answers} onChange={setAnswers} />
      </ScrollView>
      <View style={styles.footer}>
        <Text variant="bodyMedium">{count} items</Text>
        <Button mode="contained" icon="check" onPress={create}>
          Make my list
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 24, paddingBottom: 32 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, gap: 12 },
});
