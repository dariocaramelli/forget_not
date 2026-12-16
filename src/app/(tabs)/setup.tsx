import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { Divider, IconButton, List, Text, useTheme } from 'react-native-paper';

import { confirm, notify } from '@/lib/confirm';
import { pickBundle, shareBundle } from '@/lib/files';
import { describeBundle, exportBackup, exportLibrary, mergeBundle, type Bundle } from '@/model/bundle';
import { moveQuestion } from '@/model/library';
import { sortedQuestions } from '@/model/rules';
import { seedData } from '@/model/seed';
import { getData, useStore } from '@/store/store';

const KIND_LABEL = { number: 'Number', single: 'Pick one', multi: 'Pick any' } as const;

export default function SetupScreen() {
  const theme = useTheme();
  const questions = useStore((s) => s.questions);
  const groupCount = useStore((s) => Object.keys(s.groups).length);
  const itemCount = useStore((s) => Object.keys(s.items).length);
  const tripCount = useStore((s) => Object.keys(s.trips).length);
  const update = useStore((s) => s.update);
  const list = sortedQuestions(questions);

  const attempt = async (title: string, action: () => Promise<void>) => {
    try {
      await action();
    } catch (e) {
      notify(title, e instanceof Error ? e.message : String(e));
    }
  };

  const share = (bundle: Bundle) => attempt('Could not share', () => shareBundle(bundle));

  const importFile = () =>
    attempt('Could not import', async () => {
      const bundle = await pickBundle();
      if (!bundle) return;
      const what = describeBundle(bundle);
      const ok = await confirm(
        `Import “${bundle.title || 'list'}”?`,
        `This file has ${what}. New things are added; where you both have the same thing, the most recently edited version is kept.`,
        'Import',
      );
      if (!ok) return;
      const { data, summary } = mergeBundle(getData(), bundle);
      update(() => data);
      notify('Imported', `${summary.added} added, ${summary.updated} updated, ${summary.unchanged} already up to date.`);
    });

  const reset = async () => {
    const ok = await confirm(
      'Start over?',
      'This replaces all your questions, groups, items and trips with the starter lists. Send yourself a backup first if you might want them back.',
      'Start over',
      true,
    );
    if (ok) update(() => seedData());
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <List.Section>
        <List.Subheader>Start-up questions</List.Subheader>
        {list.map((q, index) => (
          <List.Item
            key={q.id}
            title={q.label}
            description={q.kind === 'number' ? KIND_LABEL.number : `${KIND_LABEL[q.kind]}: ${q.options.map((o) => o.label).join(', ')}`}
            descriptionNumberOfLines={1}
            onPress={() => router.push({ pathname: '/question/[id]', params: { id: q.id } })}
            right={() => (
              <>
                <IconButton icon="chevron-up" size={18} style={styles.arrow} disabled={index === 0} onPress={() => update((d) => moveQuestion(d, q.id, -1))} />
                <IconButton icon="chevron-down" size={18} style={styles.arrow} disabled={index === list.length - 1} onPress={() => update((d) => moveQuestion(d, q.id, 1))} />
              </>
            )}
          />
        ))}
        <List.Item
          title="Add a question"
          titleStyle={{ color: theme.colors.primary }}
          left={(props) => <List.Icon {...props} icon="plus" color={theme.colors.primary} />}
          onPress={() => router.push({ pathname: '/question/[id]', params: { id: 'new' } })}
        />
      </List.Section>

      <Divider />
      <List.Section>
        <List.Subheader>Share and back up</List.Subheader>
        <List.Item
          title="Send all lists"
          description="Questions, groups and items, as a file for WhatsApp or email"
          left={(props) => <List.Icon {...props} icon="file-send-outline" />}
          onPress={() => share(exportLibrary(getData()))}
        />
        <List.Item
          title="Import a file"
          description="Add lists or a trip someone sent you"
          left={(props) => <List.Icon {...props} icon="file-download-outline" />}
          onPress={importFile}
        />
        <List.Item
          title="Back up everything"
          description="Lists and trips, to save somewhere safe"
          left={(props) => <List.Icon {...props} icon="content-save-outline" />}
          onPress={() => share(exportBackup(getData()))}
        />
      </List.Section>

      <Divider />
      <List.Section>
        <List.Subheader>Start over</List.Subheader>
        <List.Item
          title="Reset to the starter lists"
          titleStyle={{ color: theme.colors.error }}
          left={(props) => <List.Icon {...props} icon="restore" color={theme.colors.error} />}
          onPress={reset}
        />
      </List.Section>

      <Text variant="bodySmall" style={styles.footer}>
        {groupCount} groups · {itemCount} items · {tripCount} trips. Everything is stored on this phone.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  arrow: { margin: 0 },
  footer: { textAlign: 'center', opacity: 0.6, marginTop: 16 },
});
