import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

interface EthicsWarningModalProps {
  visible: boolean;
  onAcknowledge: () => void;
}

export const EthicsWarningModal = ({ visible, onAcknowledge }: EthicsWarningModalProps) => {
  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Ethical Birding Warning</Text>
          <Text style={styles.body}>
            Sensitive species detected. Maintain distance, minimize noise, and do not share exact
            coordinates on public social media.
          </Text>
          <Pressable style={styles.button} onPress={onAcknowledge}>
            <Text style={styles.buttonText}>I Understand</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    padding: 20,
  },
  container: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 18,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    backgroundColor: "#1d4ed8",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
