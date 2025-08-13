import React, { useCallback, useEffect, useState } from "react";
import { theme } from "../core/theme";
import ApiConfigModal from "../components/apiModalConfig";
import { useFocusEffect } from "@react-navigation/native";

export default function SettingScreen({ navigation }) {
  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: "Setting",
      headerStyle: { backgroundColor: theme.colors.navbarPrimary },
      headerTintColor: "#fff",
      headerTitleStyle: { fontWeight: "bold" },
    });
  }, [navigation]);

  // Mulai tertutup; buka saat screen fokus
  const [visible, setVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setVisible(true);
      return () => setVisible(false);
    }, [])
  );

  const onClose = () => {
    setVisible(false);
    setTimeout(() => navigation.goBack(), 0);
  };

  return <ApiConfigModal visible={visible} onClose={onClose} />;
}
