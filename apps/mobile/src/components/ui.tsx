import { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { SafeAreaView } from "react-native-safe-area-context";

export const colors = {
  background: "#f4f6f2",
  surface: "#ffffff",
  ink: "#18332d",
  muted: "#65746f",
  border: "#dce4df",
  accent: "#176b54",
  accentLight: "#e5f1eb",
  danger: "#a53a35",
};

export function Page({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Heading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Field<T extends FieldValues>({
  label,
  error,
  multiline,
  control,
  name,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  control: Control<T>;
  name: Path<T>;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            {...props}
            accessibilityLabel={label}
            multiline={multiline}
            onBlur={onBlur}
            onChangeText={onChange}
            textAlignVertical={multiline ? "top" : "center"}
            value={typeof value === "string" ? value : ""}
            style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
          />
        )}
      />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function ActionButton({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      {disabled ? (
        <ActivityIndicator color={secondary ? colors.accent : colors.surface} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Notice({ children, error = false }: PropsWithChildren<{ error?: boolean }>) {
  return (
    <View style={[styles.notice, error && styles.errorNotice]}>
      <Text style={[styles.noticeText, error && styles.error]}>{children}</Text>
    </View>
  );
}

export const uiStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  row: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  small: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  link: { color: colors.accent, fontSize: 15, fontWeight: "700" },
});

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.background, flex: 1 },
  page: { gap: 20, padding: 22, paddingBottom: 44 },
  heading: { gap: 7, marginBottom: 4 },
  eyebrow: { color: colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1.4, textTransform: "uppercase" },
  title: { color: colors.ink, fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  field: { gap: 7 },
  label: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  multiline: { minHeight: 170, paddingTop: 14 },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  button: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 13,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 18,
  },
  secondaryButton: { backgroundColor: colors.accentLight },
  buttonDisabled: { opacity: 0.65 },
  buttonPressed: { opacity: 0.82 },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: "800" },
  secondaryButtonText: { color: colors.accent },
  notice: { backgroundColor: colors.accentLight, borderRadius: 12, padding: 13 },
  errorNotice: { backgroundColor: "#f8e9e7" },
  noticeText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
});
