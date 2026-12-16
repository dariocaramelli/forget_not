import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { sortedQuestions } from '@/model/rules';
import type { Answers, Id, Question } from '@/model/types';

import { ChipChoice } from './ChipChoice';
import { Stepper } from './Stepper';

interface Props {
  questions: Record<Id, Question>;
  answers: Answers;
  onChange: (answers: Answers) => void;
}

export function AnswersForm({ questions, answers, onChange }: Props) {
  const set = (id: Id, value: Answers[Id] | undefined) => {
    const next = { ...answers };
    if (value == null || (Array.isArray(value) && value.length === 0)) delete next[id];
    else next[id] = value;
    onChange(next);
  };

  return (
    <View style={styles.form}>
      {sortedQuestions(questions).map((q) => {
        const a = answers[q.id];
        return (
          <View key={q.id} style={styles.question}>
            <Text variant="titleSmall">{q.label}</Text>
            {q.kind === 'number' ? (
              <Stepper value={typeof a === 'number' ? a : undefined} onChange={(v) => set(q.id, v)} />
            ) : (
              <ChipChoice options={q.options} selected={Array.isArray(a) ? a : []} single={q.kind === 'single'} onChange={(v) => set(q.id, v)} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 20 },
  question: { gap: 8 },
});
