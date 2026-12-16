import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

import type { Id, Option } from '@/model/types';

interface Props {
  options: Option[];
  selected: Id[];
  onChange: (selected: Id[]) => void;
  /** Only one option can be on; tapping it again turns it off. */
  single?: boolean;
}

export function ChipChoice({ options, selected, onChange, single }: Props) {
  const toggle = (id: Id) => {
    const on = selected.includes(id);
    if (single) onChange(on ? [] : [id]);
    else onChange(on ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  return (
    <View style={styles.wrap}>
      {options.map((o) => (
        <Chip key={o.id} selected={selected.includes(o.id)} showSelectedOverlay onPress={() => toggle(o.id)} style={styles.chip}>
          {o.label || '(unnamed)'}
        </Chip>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { marginVertical: 2 },
});
