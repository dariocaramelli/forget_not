import { StyleSheet, View } from 'react-native';
import { IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';

interface Props {
  title: string;
  description?: string;
  onPress: () => void;
  onUp?: () => void;
  onDown?: () => void;
  onRemove: () => void;
}

/** A compact list row with move up / move down / remove buttons. */
export function ReorderRow({ title, description, onPress, onUp, onDown, onRemove }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <TouchableRipple onPress={onPress} style={styles.text}>
        <View>
          <Text variant="bodyLarge">{title}</Text>
          {description ? (
            <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
              {description}
            </Text>
          ) : null}
        </View>
      </TouchableRipple>
      <IconButton icon="chevron-up" size={18} style={styles.button} disabled={!onUp} onPress={onUp} />
      <IconButton icon="chevron-down" size={18} style={styles.button} disabled={!onDown} onPress={onDown} />
      <IconButton icon="close" size={18} style={styles.button} iconColor={theme.colors.error} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, paddingVertical: 10, paddingHorizontal: 4 },
  button: { margin: 0 },
});
