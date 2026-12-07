
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FeedbackProvider } from "../contexts/FeedbackContext";

export default function RootLayoutHemocentro() {
  return (
    <SafeAreaProvider>
      <FeedbackProvider>
        <StatusBar style="dark" backgroundColor="#F4F7FA" />

        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#F4F7FA" },
            animation: "slide_from_right",
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="cadastro" />
          <Stack.Screen name="tab" />
          <Stack.Screen name="criarAlerta" />
          <Stack.Screen name="previaAlerta" />
          <Stack.Screen name="criarCampanha" />
        </Stack>
      </FeedbackProvider>
    </SafeAreaProvider>
  );
}
