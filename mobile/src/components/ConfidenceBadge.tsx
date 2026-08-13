import { StyleSheet, Text, View } from "react-native";

export function ConfidenceBadge({ confidencePercent }: { confidencePercent: number }) {
  const color = confidencePercent >= 75 ? "#1a7f37" : confidencePercent >= 50 ? "#9a6700" : "#cf222e";
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{confidencePercent}% agree</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
