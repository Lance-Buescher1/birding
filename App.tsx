import React, { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { AppNavigator } from "@/navigation/AppNavigator";
import { registerChaseAlertTask } from "@/background/chaseAlertTask";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function App() {
  useEffect(() => {
    const setup = async () => {
      await Notifications.requestPermissionsAsync();
      await registerChaseAlertTask();
    };

    setup().catch(() => {
      // Keep app usable even if background registration fails.
    });
  }, []);

  return <AppNavigator />;
}
