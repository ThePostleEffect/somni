import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initializeAudioSession } from '../src/audio/nativeAudioEngine';
import { FirstRunTutorial } from '../src/components/FirstRunTutorial';
import { FloatingPlaybackCapsule } from '../src/components/FloatingPlaybackCapsule';
import { OpeningSequence } from '../src/components/OpeningSequence';
import { somniWebGestureCss, somniWebGestureStyleId } from '../src/components/webGestureGuards';
import { SomniThemeProvider, useSomniTheme } from '../src/theme/ThemeProvider';

export default function RootLayout() {
  useEffect(() => { void initializeAudioSession(); }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById(somniWebGestureStyleId)) return;

    const style = document.createElement('style');
    style.id = somniWebGestureStyleId;
    style.textContent = somniWebGestureCss;
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, []);
  return <SafeAreaProvider><SomniThemeProvider><ThemedStack /></SomniThemeProvider></SafeAreaProvider>;
}

function ThemedStack() {
  const theme = useSomniTheme();
  const [openingComplete, setOpeningComplete] = useState(false);
  const handleOpeningComplete = useCallback(() => setOpeningComplete(true), []);
  return <View style={{ flex: 1 }}><StatusBar style={theme.statusBar} /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: 'fade' }}><Stack.Screen name="(tabs)" /><Stack.Screen name="player" options={{ presentation: 'modal' }} /><Stack.Screen name="breathing" options={{ presentation: 'modal' }} /></Stack>{openingComplete ? <FirstRunTutorial /> : null}<FloatingPlaybackCapsule />{openingComplete ? null : <OpeningSequence onComplete={handleOpeningComplete} />}</View>;
}
