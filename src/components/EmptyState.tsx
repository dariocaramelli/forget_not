import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

export function EmptyState({ icon, title, message }: { icon: string; title: string; message: string }) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      <Icon source={icon} size={48} color={theme.colors.outline} />
      <Text variant="titleMedium">{title}</Text>
      <Text variant="bodyMedium" style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8, padding: 32, marginTop: 48 },
  message: { textAlign: 'center', opacity: 0.7 },
});
