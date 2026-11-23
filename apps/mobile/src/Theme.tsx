import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Appearance,
  Modal,
  Pressable,
  Text as NativeText,
  TextInput as NativeInput,
  View,
  useColorScheme,
  type TextProps,
  type TextInputProps,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const lightColors = {
  background: '#F2F1EC',
  surface: '#FCFBF7',
  soft: '#E3E8E2',
  border: '#CBD3CB',
  text: '#293831',
  muted: '#58685E',
  link: '#3E6555',
  accent: '#4D6C5E',
  onAccent: '#FFFFFF',
  ochre: '#76684F',
  blue: '#536D78',
  overlay: '#FCFBF7F5',
};
export type Colors = typeof lightColors;
const darkColors: Colors = {
  background: '#171E1B',
  surface: '#222C26',
  soft: '#303D34',
  border: '#4B5D50',
  text: '#E8EDE6',
  muted: '#B4C1B4',
  link: '#B0CDB8',
  accent: '#4D6C5E',
  onAccent: '#FFFFFF',
  ochre: '#D0BD94',
  blue: '#536D78',
  overlay: '#222C26F5',
};
type Mode = 'system' | 'light' | 'dark';
const Context = createContext({
  colors: lightColors,
  dark: false,
  mode: 'system' as Mode,
  setMode: (_: Mode) => {},
});
export const useTheme = () => useContext(Context);
export function ThemeProvider({ children }: React.PropsWithChildren) {
  const system = useColorScheme();
  const [mode, updateMode] = useState<Mode>('system');
  const changed = useRef(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let mounted = true;
    void SecureStore.getItemAsync('bioatlas-theme')
      .then((value) => {
        if (
          mounted &&
          !changed.current &&
          (value === 'light' || value === 'dark' || value === 'system')
        )
          updateMode(value);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  function setMode(value: Mode) {
    changed.current = true;
    updateMode(value);
    writes.current = writes.current
      .then(() => SecureStore.setItemAsync('bioatlas-theme', value))
      .catch(() => {});
  }
  useEffect(() => {
    Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
    return () => Appearance.setColorScheme('unspecified');
  }, [mode]);
  const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
  return (
    <Context.Provider value={{ colors: dark ? darkColors : lightColors, dark, mode, setMode }}>
      {children}
    </Context.Provider>
  );
}
export function Text({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  return <NativeText {...props} style={[{ color: colors.text }, style]} />;
}
export function TextInput({ style, ...props }: TextInputProps) {
  const { colors, dark } = useTheme();
  return (
    <NativeInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.link}
      keyboardAppearance={dark ? 'dark' : 'light'}
      {...props}
      style={[{ color: colors.text }, style]}
    />
  );
}
export function ThemePicker() {
  const { colors, mode, setMode, dark } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cambiar apariencia"
        onPress={() => setOpen(true)}
        style={{ minWidth: 64, padding: 12, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ fontWeight: '600' }}>{dark ? '☾' : '☼'} Tema</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View
          style={{ flex: 1, backgroundColor: '#00000088', justifyContent: 'center', padding: 28 }}
        >
          <View
            accessibilityViewIsModal
            style={{ backgroundColor: colors.surface, padding: 24, borderRadius: 20, gap: 12 }}
          >
            <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '700' }}>
              Apariencia
            </Text>
            {(['system', 'light', 'dark'] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ checked: mode === value }}
                onPress={() => setMode(value)}
                style={{
                  backgroundColor: mode === value ? colors.soft : colors.surface,
                  padding: 16,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text>
                  {mode === value ? '● ' : '○ '}
                  {value === 'system'
                    ? 'Usar tema del teléfono'
                    : value === 'light'
                      ? 'Claro'
                      : 'Oscuro'}
                </Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={{ padding: 16, alignItems: 'center' }}
            >
              <Text style={{ color: colors.link, fontWeight: '700' }}>Listo</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
