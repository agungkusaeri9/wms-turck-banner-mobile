import React, { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { List, Switch, Text } from "react-native-paper";
import { theme } from "../core/theme";

export default function ConfigScreen({ navigation }) {
  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Config",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  const [expanded, setExpanded] = useState(true);

  // Toggle states (UI only)
  const [allOff, setAllOff] = useState(false);
  const [allOn, setAllOn] = useState(false);
  const [lamp1, setLamp1] = useState(false);
  const [lamp2, setLamp2] = useState(false);
  const [lamp3, setLamp3] = useState(false);
  const [lamp4, setLamp4] = useState(false);
  const [lamp5, setLamp5] = useState(false);

  return (
    <ScrollView style={styles.container}>
      <List.Section title="General Configuration">
        <List.Accordion
          title="Lampp"
          left={(props) => <List.Icon {...props} icon="lightbulb-outline" />}
          expanded={expanded}
          onPress={() => setExpanded(!expanded)}
        >
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Semua Lampu</Text>
            <Switch value={allOff} onValueChange={setAllOff} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Menyalakan Semua Lampu</Text>
            <Switch value={allOn} onValueChange={setAllOn} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Lampu 1</Text>
            <Switch value={lamp1} onValueChange={setLamp1} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Lampu 2</Text>
            <Switch value={lamp2} onValueChange={setLamp2} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Lampu 3</Text>
            <Switch value={lamp3} onValueChange={setLamp3} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Lampu 4</Text>
            <Switch value={lamp4} onValueChange={setLamp4} />
          </View>
          <View style={styles.listItem}>
            <Text style={styles.itemText}>Mematikan Lampu 5</Text>
            <Switch value={lamp5} onValueChange={setLamp5} />
          </View>
        </List.Accordion>
      </List.Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    marginLeft: 30, // Identasi agar nampak seperti sub menu
  },
  itemText: {
    fontSize: 14,
    color: "#333",
  },
});
