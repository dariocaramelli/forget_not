import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, IconButton, Menu, Text, TextInput } from 'react-native-paper';

import { sortedQuestions } from '@/model/rules';
import type { Condition, Id, Question, Rule } from '@/model/types';

import { ChipChoice } from './ChipChoice';

interface Props {
  questions: Record<Id, Question>;
  value: Rule;
  onChange: (rule: Rule) => void;
}

const parseBound = (text: string): number | undefined => {
  const n = parseInt(text, 10);
  return Number.isFinite(n) ? n : undefined;
};

export function RuleEditor({ questions, value, onChange }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const used = new Set(value.map((c) => c.questionId));
  const available = sortedQuestions(questions).filter((q) => !used.has(q.id));

  const replace = (index: number, c: Condition) => onChange(value.map((x, i) => (i === index ? c : x)));
  const add = (q: Question) => {
    setMenuOpen(false);
    const c: Condition = q.kind === 'number' ? { type: 'range', questionId: q.id, min: 1 } : { type: 'options', questionId: q.id, optionIds: [] };
    onChange([...value, c]);
  };

  return (
    <View style={styles.wrap}>
      {value.length === 0 && (
        <Text variant="bodyMedium" style={styles.muted}>
          Always included. Add a condition to include it only for some trips.
        </Text>
      )}
      {value.map((c, index) => {
        const q = questions[c.questionId];
        if (!q) return null;
        return (
          <Card key={c.questionId} mode="outlined">
            <Card.Title
              title={q.label}
              titleVariant="titleSmall"
              subtitle={c.type === 'options' ? 'Any of' : 'Between'}
              right={(props) => <IconButton {...props} icon="close" onPress={() => onChange(value.filter((_, i) => i !== index))} />}
            />
            <Card.Content>
              {c.type === 'options' ? (
                <ChipChoice options={q.options} selected={c.optionIds} onChange={(optionIds) => replace(index, { ...c, optionIds })} />
              ) : (
                <View style={styles.range}>
                  <TextInput
                    mode="outlined"
                    dense
                    label="At least"
                    keyboardType="number-pad"
                    style={styles.bound}
                    value={c.min?.toString() ?? ''}
                    onChangeText={(t) => replace(index, { ...c, min: parseBound(t) })}
                  />
                  <TextInput
                    mode="outlined"
                    dense
                    label="At most"
                    keyboardType="number-pad"
                    style={styles.bound}
                    value={c.max?.toString() ?? ''}
                    onChangeText={(t) => replace(index, { ...c, max: parseBound(t) })}
                  />
                </View>
              )}
            </Card.Content>
          </Card>
        );
      })}
      {available.length > 0 && (
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={
            <Button icon="plus" mode="text" onPress={() => setMenuOpen(true)} style={styles.add}>
              Add condition
            </Button>
          }>
          {available.map((q) => (
            <Menu.Item key={q.id} title={q.label} onPress={() => add(q)} />
          ))}
        </Menu>
      )}
      {value.length > 1 && (
        <Text variant="bodySmall" style={styles.muted}>
          All conditions must match.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  muted: { opacity: 0.7 },
  range: { flexDirection: 'row', gap: 12 },
  bound: { flex: 1 },
  add: { alignSelf: 'flex-start' },
});
