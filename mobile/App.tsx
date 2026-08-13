import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import { SearchScreen } from "./src/screens/SearchScreen";
import { ForecastScreen } from "./src/screens/ForecastScreen";
import type { GeocodeResult } from "./src/types";

export default function App() {
  const [selectedLocation, setSelectedLocation] = useState<GeocodeResult | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      {selectedLocation ? (
        <ForecastScreen location={selectedLocation} onBack={() => setSelectedLocation(null)} />
      ) : (
        <SearchScreen onSelectLocation={setSelectedLocation} />
      )}
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
});
