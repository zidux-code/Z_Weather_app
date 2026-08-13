import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { SourceForecast, SourceId } from "../types";
import { SOURCE_LABELS } from "../types";
import { hourlyBySource } from "../sourceLookup";
import { conditionEmoji, conditionLabel } from "../conditionDisplay";

export function SourceComparisonModal({
  visible,
  onClose,
  time,
  sources,
}: {
  visible: boolean;
  onClose: () => void;
  time: string | null;
  sources: SourceForecast[];
}) {
  if (!time) return null;
  const rows = hourlyBySource(sources, time);
  const label = new Date(time).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Source comparison — {label}</Text>
          {rows.map(({ source, point, error }) => (
            <View key={source} style={styles.row}>
              <Text style={styles.sourceName}>{SOURCE_LABELS[source as SourceId]}</Text>
              {error ? (
                <Text style={styles.errorText}>Unavailable: {error}</Text>
              ) : point ? (
                <Text style={styles.value}>
                  {conditionEmoji(point.condition)} {point.temperatureC ?? "—"}°C · {conditionLabel(point.condition)}
                  {point.precipitationMm != null ? ` · ${point.precipitationMm}mm` : ""}
                  {point.windSpeedMs != null ? ` · ${point.windSpeedMs}m/s` : ""}
                </Text>
              ) : (
                <Text style={styles.errorText}>No data for this hour</Text>
              )}
            </View>
          ))}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "white",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  row: {
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ddd",
  },
  sourceName: {
    fontWeight: "600",
    fontSize: 14,
  },
  value: {
    fontSize: 14,
    color: "#333",
    marginTop: 2,
  },
  errorText: {
    fontSize: 13,
    color: "#cf222e",
    marginTop: 2,
  },
  closeButton: {
    marginTop: 8,
    backgroundColor: "#0969da",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  closeButtonText: {
    color: "white",
    fontWeight: "700",
  },
});
