import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getForecast } from "../api/client";
import { ConfidenceBadge } from "../components/ConfidenceBadge";
import { SourceComparisonModal } from "../components/SourceComparisonModal";
import { conditionEmoji, conditionLabel } from "../conditionDisplay";
import type { ForecastResponse, GeocodeResult } from "../types";
import { SOURCE_LABELS } from "../types";

export function ForecastScreen({ location, onBack }: { location: GeocodeResult; onBack: () => void }) {
  const [data, setData] = useState<ForecastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedHour, setSelectedHour] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getForecast(location.lat, location.lon)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lon]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backLink}>← Search</Text>
        </TouchableOpacity>
        <Text style={styles.locationName}>
          {location.name}, {location.country}
        </Text>
      </View>

      {loading && <ActivityIndicator style={styles.spinner} size="large" />}
      {error && <Text style={styles.error}>{error}</Text>}

      {data && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <SourcesSummary sourcesUsed={data.aggregated.sourcesUsed} sourceErrors={data.aggregated.sourceErrors} />

          <Text style={styles.sectionTitle}>Next hours</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hourlyScroll}>
            {data.aggregated.hourly.slice(0, 24).map((point) => (
              <TouchableOpacity key={point.time} style={styles.hourCard} onPress={() => setSelectedHour(point.time)}>
                <Text style={styles.hourTime}>
                  {new Date(point.time).toLocaleTimeString(undefined, { hour: "2-digit" })}
                </Text>
                <Text style={styles.hourEmoji}>{conditionEmoji(point.condition)}</Text>
                <Text style={styles.hourTemp}>{point.temperatureC ?? "—"}°</Text>
                <ConfidenceBadge confidencePercent={point.confidencePercent} />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>7-day outlook</Text>
          {data.aggregated.daily.slice(0, 7).map((day) => (
            <View key={day.date} style={styles.dayRow}>
              <Text style={styles.dayDate}>
                {new Date(day.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </Text>
              <Text style={styles.dayEmoji}>{conditionEmoji(day.condition)}</Text>
              <Text style={styles.dayCondition}>{conditionLabel(day.condition)}</Text>
              <Text style={styles.dayTemp}>
                {day.temperatureMinC ?? "—"}° / {day.temperatureMaxC ?? "—"}°
              </Text>
              <ConfidenceBadge confidencePercent={day.confidencePercent} />
            </View>
          ))}
        </ScrollView>
      )}

      <SourceComparisonModal
        visible={selectedHour != null}
        onClose={() => setSelectedHour(null)}
        time={selectedHour}
        sources={data?.sources ?? []}
      />
    </View>
  );
}

function SourcesSummary({
  sourcesUsed,
  sourceErrors,
}: {
  sourcesUsed: ForecastResponse["aggregated"]["sourcesUsed"];
  sourceErrors: ForecastResponse["aggregated"]["sourceErrors"];
}) {
  const errorEntries = Object.entries(sourceErrors);
  return (
    <View style={styles.summaryBox}>
      <Text style={styles.summaryText}>
        Best forecast blended from {sourcesUsed.length} of {sourcesUsed.length + errorEntries.length} sources:{" "}
        {sourcesUsed.map((s) => SOURCE_LABELS[s]).join(", ") || "none"}
      </Text>
      {errorEntries.length > 0 && (
        <Text style={styles.summarySubtext}>
          Unavailable: {errorEntries.map(([source]) => SOURCE_LABELS[source as keyof typeof SOURCE_LABELS]).join(", ")}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    backgroundColor: "#fff",
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  backLink: {
    color: "#0969da",
    fontSize: 15,
    marginBottom: 8,
  },
  locationName: {
    fontSize: 24,
    fontWeight: "700",
  },
  spinner: {
    marginTop: 40,
  },
  error: {
    color: "#cf222e",
    marginHorizontal: 20,
    marginTop: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  summaryBox: {
    backgroundColor: "#f6f8fa",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 13,
    color: "#333",
  },
  summarySubtext: {
    fontSize: 12,
    color: "#cf222e",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
  },
  hourlyScroll: {
    flexGrow: 0,
  },
  hourCard: {
    width: 84,
    alignItems: "center",
    padding: 10,
    marginRight: 8,
    borderRadius: 12,
    backgroundColor: "#f6f8fa",
    gap: 4,
  },
  hourTime: {
    fontSize: 13,
    color: "#555",
  },
  hourEmoji: {
    fontSize: 22,
  },
  hourTemp: {
    fontSize: 16,
    fontWeight: "700",
  },
  dayRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ddd",
    gap: 10,
  },
  dayDate: {
    width: 90,
    fontSize: 14,
    fontWeight: "600",
  },
  dayEmoji: {
    fontSize: 18,
  },
  dayCondition: {
    flex: 1,
    fontSize: 13,
    color: "#555",
  },
  dayTemp: {
    fontSize: 14,
    fontWeight: "600",
    marginRight: 6,
  },
});
