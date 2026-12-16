import { useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, IconButton, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';

import { EmptyState } from '@/components/EmptyState';
import { confirm } from '@/lib/confirm';
import { useUnsavedChanges } from '@/lib/useUnsavedChanges';
import { newId } from '@/model/id';
import { countRulesUsing, deleteQuestion, saveQuestion } from '@/model/library';
import type { Question, QuestionKind } from '@/model/types';
import { useStore } from '@/store/store';

const blankQuestion = (): Question => ({
  id: newId(),
  label: '',
  kind: 'multi',
  options: [{ id: newId(), label: '' }],
  order: 0,
  updatedAt: 0,
});

export default function QuestionScreen() {
  const { id: routeId } = useLocalSearchParams<{ id: string }>();
  const isNew = routeId === 'new';
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groups = useStore((s) => s.groups);
  const items = useStore((s) => s.items);
  const update = useStore((s) => s.update);
  const stored = isNew ? undefined : questions[routeId];

  const [draft, setDraft] = useState<Question>(() => stored ?? blankQuestion());
  const [focusId, setFocusId] = useState<string | null>(null);
  const editable = (q: Question | undefined) => JSON.stringify(q && [q.label, q.kind, q.options]);
  const dirty = isNew ? draft.label.trim() !== '' : editable(draft) !== editable(stored);
  const leave = useUnsavedChanges(dirty);

  if (!isNew && !stored) return <EmptyState icon="alert-circle-outline" title="Question not found" message="It may have been deleted." />;

  const usedBy = isNew ? 0 : countRulesUsing({ questions, groups, items }, draft.id);
  const set = (patch: Partial<Question>) => setDraft((d) => ({ ...d, ...patch }));
  const setOption = (optionId: string, label: string) => set({ options: draft.options.map((o) => (o.id === optionId ? { ...o, label } : o)) });

  const save = async () => {
    const cleaned: Question = {
      ...draft,
      label: draft.label.trim(),
      options: draft.kind === 'number' ? [] : draft.options.map((o) => ({ ...o, label: o.label.trim() })).filter((o) => o.label),
    };
    const kindChanged = stored && stored.kind !== cleaned.kind && (stored.kind === 'number') !== (cleaned.kind === 'number');
    const removedOptions = stored ? stored.options.filter((o) => !cleaned.options.some((c) => c.id === o.id)).length : 0;
    if (usedBy && (kindChanged || removedOptions)) {
      const ok = await confirm(
        'Update rules?',
        kindChanged
          ? `${usedBy} items or groups have a condition on this question. Changing its type removes those conditions.`
          : `Removed answers will also be taken out of the conditions that use them.`,
        'Save',
      );
      if (!ok) return;
    }
    update((d) => saveQuestion(d, { ...cleaned, order: d.questions[cleaned.id]?.order ?? cleaned.order }));
    leave();
  };

  const remove = async () => {
    const message = usedBy
      ? `${usedBy} items or groups have a condition on this question. Those conditions will be removed too.`
      : 'It will no longer be asked for new trips.';
    if (!(await confirm('Delete question?', message, 'Delete', true))) return;
    update((d) => deleteQuestion(d, draft.id));
    leave();
  };

  const canSave = draft.label.trim() !== '' && (draft.kind === 'number' || draft.options.some((o) => o.label.trim()));

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? 'New question' : 'Edit question',
          headerRight: () => (
            <Button mode="contained-tonal" onPress={save} disabled={!canSave}>
              Save
            </Button>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextInput mode="outlined" label="Question" placeholder="e.g. Weather" value={draft.label} onChangeText={(label) => set({ label })} autoFocus={isNew} />
        <SegmentedButtons
          value={draft.kind}
          onValueChange={(kind) => set({ kind: kind as QuestionKind })}
          buttons={[
            { value: 'single', label: 'Pick one' },
            { value: 'multi', label: 'Pick any' },
            { value: 'number', label: 'Number' },
          ]}
        />
        {draft.kind === 'number' ? (
          <Text variant="bodyMedium" style={styles.muted}>
            Answered with a number. Conditions can then say “at least” or “at most”, like nights away ≥ 1.
          </Text>
        ) : (
          <View style={styles.options}>
            <Text variant="titleMedium">Answers</Text>
            {draft.options.map((o, index) => (
              <View key={o.id} style={styles.optionRow}>
                <TextInput
                  mode="outlined"
                  dense
                  style={styles.grow}
                  placeholder={`Answer ${index + 1}`}
                  value={o.label}
                  autoFocus={o.id === focusId}
                  onChangeText={(label) => setOption(o.id, label)}
                />
                <IconButton icon="close" iconColor={theme.colors.error} onPress={() => set({ options: draft.options.filter((x) => x.id !== o.id) })} />
              </View>
            ))}
            <Button
              icon="plus"
              style={styles.alignStart}
              onPress={() => {
                const option = { id: newId(), label: '' };
                set({ options: [...draft.options, option] });
                setFocusId(option.id);
              }}>
              Add answer
            </Button>
          </View>
        )}
        {usedBy > 0 && (
          <Text variant="bodySmall" style={styles.muted}>
            Used by {usedBy} item and group conditions.
          </Text>
        )}
        {!isNew && (
          <Button icon="delete-outline" textColor={theme.colors.error} style={styles.alignStart} onPress={remove}>
            Delete question
          </Button>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 48 },
  muted: { opacity: 0.7 },
  options: { gap: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  alignStart: { alignSelf: 'flex-start' },
});
