import { useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { Button, Checkbox, Dialog, List, Portal, Searchbar } from 'react-native-paper';

import type { Id } from '@/model/types';

export interface PickerOption {
  id: Id;
  label: string;
  description?: string;
}

interface Props {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selected: Id[];
  onDismiss: () => void;
  onDone: (selected: Id[]) => void;
  /** Offers "Create …" for the search text; returns the new option's id. */
  onCreate?: (label: string) => Id;
}

/** A searchable multi-select list in a dialog. */
export function PickerDialog({ visible, title, options, selected, onDismiss, onDone, onCreate }: Props) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Id[]>(selected);
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPicked(selected);
      setQuery('');
    }
  }

  const q = query.trim().toLowerCase();
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  const exact = options.some((o) => o.label.toLowerCase() === q);
  const toggle = (id: Id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Searchbar placeholder="Search" value={query} onChangeText={setQuery} />
        </Dialog.Content>
        <Dialog.ScrollArea style={styles.scroll}>
          <FlatList
            data={shown}
            keyExtractor={(o) => o.id}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              onCreate && q && !exact ? (
                <List.Item
                  title={`Create “${query.trim()}”`}
                  left={(props) => <List.Icon {...props} icon="plus" />}
                  onPress={() => {
                    const id = onCreate(query.trim());
                    setPicked((p) => [...p, id]);
                    setQuery('');
                  }}
                />
              ) : undefined
            }
            renderItem={({ item }) => (
              <Checkbox.Item
                label={item.label}
                status={picked.includes(item.id) ? 'checked' : 'unchecked'}
                onPress={() => toggle(item.id)}
                mode="android"
                position="leading"
                labelStyle={styles.label}
              />
            )}
          />
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancel</Button>
          <Button onPress={() => onDone(picked)}>Done</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '85%' },
  scroll: { paddingHorizontal: 0, flexShrink: 1 },
  label: { textAlign: 'left' },
});
