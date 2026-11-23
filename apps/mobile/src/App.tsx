import { useTheme, Text } from './Theme';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import ExplorerScreen from './features/explore/ExplorerScreen';
import CommunityScreen from './features/community/CommunityScreen';
import { SessionProvider } from './Session';
import ConnectionGate from './ConnectionGate';
import { ThemeProvider, ThemePicker } from './Theme';
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });
export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
function AppContent() {
  const { colors, dark } = useTheme();

  const [tab, setTab] = useState<'explore' | 'community'>('explore');
  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <QueryClientProvider client={client}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ConnectionGate>
          <SessionProvider>
            <View style={{ flex: 1 }}>
              {tab === 'explore' ? <ExplorerScreen /> : <CommunityScreen />}
            </View>
            <SafeAreaView
              edges={['bottom', 'left', 'right']}
              style={{
                flexDirection: 'row',
                backgroundColor: colors.surface,
                padding: 12,
                gap: 12,
              }}
            >
              {(['explore', 'community'] as const).map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: tab === value }}
                  onPress={() => setTab(value)}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: tab === value ? colors.accent : colors.soft,
                  }}
                >
                  <Text
                    style={{
                      fontWeight: '700',
                      color: tab === value ? colors.onAccent : colors.link,
                    }}
                  >
                    {value === 'explore' ? 'Explorar' : 'Comunidad'}
                  </Text>
                </Pressable>
              ))}
              <ThemePicker />
            </SafeAreaView>
          </SessionProvider>
        </ConnectionGate>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
