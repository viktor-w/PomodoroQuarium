import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const color = {
  paper: '#f4f1e8', white: '#fbfaf7', ink: '#111516', deep: '#153f45',
  teal: '#164e57', water: '#287177', mint: '#d9e9e4', muted: '#527477',
  line: '#c8d7d6', sand: '#eee4ca',
};
export const serif = 'DMSerifDisplay_400Regular';
export const sans = 'DMSans_400Regular';
export const bold = 'DMSans_700Bold';
export const icon = MaterialCommunityIcons;

export function Copy({ children, dim = false }: { children: ReactNode; dim?: boolean }) {
  return <Text style={[ui.copy, dim && ui.dim]}>{children}</Text>;
}
export function Label({ children }: { children: ReactNode }) {
  return <Text style={ui.label}>{children}</Text>;
}
export function Title({ children, small = false }: { children: ReactNode; small?: boolean }) {
  return <Text accessibilityRole="header" style={small ? ui.smallTitle : ui.title}>{children}</Text>;
}
export function Button({ children, onPress, secondary = false, compact = false, disabled = false }: {
  children: ReactNode; onPress: () => void; secondary?: boolean; compact?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [ui.button, secondary && ui.secondary, compact && ui.compact, (pressed || disabled) && { opacity: 0.58 }]}>
    <Text style={[ui.buttonText, secondary && { color: color.deep }, compact && { fontSize: 13 }]}>{children}</Text>
  </Pressable>;
}
export function Chip({ children, active, onPress }: { children: ReactNode; active?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: Boolean(active) }} onPress={onPress}
    style={[ui.chip, active && ui.chipActive]}>
    <Text style={[ui.copy, { fontSize: 13, color: active ? '#fff' : color.deep }]}>{children}</Text>
  </Pressable>;
}
export function Field({ style, ...props }: TextInputProps) {
  return <TextInput placeholderTextColor={color.muted} {...props} style={[ui.field, props.multiline && ui.multiline, style]} />;
}
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[ui.card, style]}>{children}</View>;
}
export function Sheet({ children, close, full = false, scrollEnabled = true }: { children: ReactNode; close: () => void; full?: boolean; scrollEnabled?: boolean }) {
  const insets = useSafeAreaInsets();
  return <Modal transparent animationType="fade" onRequestClose={close}>
    <View style={[ui.scrim, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
      <View style={[ui.sheet, full && { flex: 1 }]}>
        <ScrollView scrollEnabled={scrollEnabled} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, gap: 15, paddingTop: 30 }}>
          {children}
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={ui.close}>
          <MaterialCommunityIcons name="close" size={24} color={color.deep} />
        </Pressable>
      </View>
    </View>
  </Modal>;
}
export const ui = StyleSheet.create({
  copy: { color: color.ink, fontFamily: sans, fontSize: 15 },
  dim: { color: color.muted },
  strong: { color: color.deep, fontFamily: bold, fontSize: 17 },
  label: { color: color.muted, fontFamily: bold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase' },
  title: { fontFamily: serif, color: color.ink, fontSize: 43, lineHeight: 48 },
  smallTitle: { fontFamily: serif, color: color.ink, fontSize: 30, lineHeight: 34 },
  card: { backgroundColor: color.white, borderRadius: 25, padding: 20, borderWidth: 1, borderColor: '#fff', gap: 12 },
  button: { minHeight: 49, borderRadius: 26, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: color.teal, borderWidth: 1, borderColor: color.teal },
  buttonText: { fontFamily: bold, fontSize: 16, color: '#fff', textAlign: 'center' },
  secondary: { backgroundColor: color.white, borderColor: color.line },
  compact: { minHeight: 38, paddingVertical: 6, paddingHorizontal: 12 },
  chip: { paddingHorizontal: 15, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.line, borderRadius: 30, backgroundColor: color.white },
  chipActive: { backgroundColor: color.teal, borderColor: color.teal },
  field: { minHeight: 48, borderRadius: 15, borderWidth: 1, borderColor: color.line, backgroundColor: '#f8f9f5', paddingHorizontal: 14, paddingVertical: 10, color: color.deep, fontFamily: sans, fontSize: 16 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,54,60,0.58)', padding: 12, justifyContent: 'center' },
  sheet: { maxHeight: '100%', backgroundColor: color.paper, borderRadius: 26, overflow: 'hidden' },
  close: { position: 'absolute', right: 12, top: 10, borderRadius: 24, backgroundColor: '#fff', width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
});
