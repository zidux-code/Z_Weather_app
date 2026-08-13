import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { searchLocations } from "../api/client";
import type { GeocodeResult } from "../types";

export function SearchScreen({ onSelectLocation }: { onSelectLocation: (location: GeocodeResult) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(text: string) {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const found = await searchLocations(text);
      setResults(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Find a location</Text>
      <TextInput
        style={styles.input}
        placeholder="Search a city, e.g. Oslo"
        value={query}
        onChangeText={runSearch}
        autoFocus
        returnKeyType="search"
      />
      {loading && <ActivityIndicator style={styles.spinner} />}
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={results}
        keyExtractor={(item, idx) => `${item.name}-${item.lat}-${item.lon}-${idx}`}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.resultRow} onPress={() => onSelectLocation(item)}>
            <Text style={styles.resultName}>{item.name}</Text>
            <Text style={styles.resultCountry}>{item.country}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  spinner: {
    marginTop: 12,
  },
  error: {
    color: "#cf222e",
    marginTop: 12,
  },
  resultRow: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  resultName: {
    fontSize: 16,
    fontWeight: "600",
  },
  resultCountry: {
    fontSize: 14,
    color: "#666",
  },
});
