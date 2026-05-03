import 'react-native-reanimated';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      <Stack.Screen name="discover/category" />
      <Stack.Screen name="discover/items" />
      <Stack.Screen name="saved-wheels/index" />
      <Stack.Screen name="wheel/create" />
      <Stack.Screen name="wheel/[id]" />
      <Stack.Screen name="wheel/spin" />
      <Stack.Screen name="wheel/result" />
      <Stack.Screen name="ai/index" />
      <Stack.Screen name="ai/result" />
      <Stack.Screen name="ai/history" />
      <Stack.Screen name="onboarding/index" />
      <Stack.Screen name="onboarding/preferences" />
      <Stack.Screen name="settings/contact" />
    </Stack>
  );
}