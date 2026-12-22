import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Home } from './Home.tsx';
import { Theme, themes } from './theme.ts';

export default function App() {
  const colours = themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [ready, failed] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colours.ground }}>
      <SafeAreaProvider>
        <Theme.Provider value={colours}>
          <StatusBar style="auto" />
          {(ready || failed) && <Home />}
        </Theme.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
