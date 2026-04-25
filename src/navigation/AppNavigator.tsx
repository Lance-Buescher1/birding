import React from "react";
import { SafeAreaView, StyleSheet } from "react-native";
import { DashboardScreen } from "@/features/dashboard/screens/DashboardScreen";

export const AppNavigator = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <DashboardScreen />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
});
