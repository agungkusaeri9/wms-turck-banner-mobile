import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";

export default function OnboardingScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Efficiently Warehouse Management in Your Hand
      </Text>
      <Image
        source={require("../../assets/images/icon_start.png")}
        style={styles.image}
      />
      <View style={styles.descriptionContainer}>
        <Text style={styles.description}>
          Streamline your warehouse operations with our intuitive mobile app.
        </Text>
      </View>
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: "#2196F3" }]}
          onPress={() => navigation.navigate("LoginScreen")}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    // padding: 12,
    backgroundColor: "#fff",
    paddingTop: 20,
  },
  descriptionContainer: {
    marginBottom: 16,
    fontSize: 16,
    color: "#555",
    textAlign: "center",
    width: "80%",
    fontWeight: "bold",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 17,
    textAlign: "center",
    width: "80%",
  },
  description: {
    fontSize: 14,
    color: "#555",
    marginBottom: 32,
    textAlign: "center",
    marginTop: 30,
  },
  buttonContainer: { flexDirection: "row", gap: 16 },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 20,
    marginHorizontal: 8,
    width: "80%",
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "normal", fontSize: 14 },
  image: {
    width: 200,
    height: 150,
    marginBottom: 16,
    resizeMode: "contain",
    marginVertical: 30,
  },
});
