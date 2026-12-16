import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

interface Props {
  value: number | undefined;
  onChange: (value: number) => void;
  min?: number;
  placeholder?: string;
}

export function Stepper({ value, onChange, min = 0, placeholder = '–' }: Props) {
  return (
    <View style={styles.row}>
      <IconButton icon="minus" mode="outlined" size={18} disabled={value == null || value <= min} onPress={() => onChange(Math.max(min, (value ?? min) - 1))} />
      <Text variant="titleMedium" style={styles.value}>
        {value ?? placeholder}
      </Text>
      <IconButton icon="plus" mode="outlined" size={18} onPress={() => onChange(value == null ? min : value + 1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  value: { minWidth: 32, textAlign: 'center' },
});
