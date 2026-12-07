import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFeedback } from "../contexts/FeedbackContext";

// Tenta importar router e useLocalSearchParams com fallback seguro
let router;
let useLocalSearchParams = () => ({});
try {
  const expoRouter = require("expo-router");
  router = expoRouter.router;
  useLocalSearchParams = expoRouter.useLocalSearchParams;
} catch {
  router = {
    back: () => {},
    replace: () => {},
  };
}

export default function PreviaAlertaScreen() {
  const { mostrarFeedback } = useFeedback();
  const params = useLocalSearchParams();
  const tipo = params.tipo || "O-";
  const raio = params.raio || "10";
  const urgencia = params.urgencia || "URGENTE";
  const mensagem =
    params.mensagem || "Este hemocentro está com estoque crítico de O-.";

  const handleVoltar = () => {
    if (router && router.back) {
      router.back();
    }
  };

  const handleNotificacoes = () => {
    mostrarFeedback({
      tipo: "radar",
      titulo: "Notificações",
      mensagem: "Nenhuma nova notificação pendente.",
      textoBotao: "Entendi",
    });
  };

  const handleEnviarAlerta = () => {
    mostrarFeedback({
      tipo: "radar",
      titulo: "Alerta Disparado com Sucesso!",
      mensagem: `O radar inteligente transmitiu a notificação para 47 doadores elegíveis de ${tipo} em um raio de ${raio} km.`,
      textoBotao: "Voltar ao Início",
      onConfirm: () => {
        if (router && router.replace) {
          router.replace("/tab");
        }
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Pressable
              hitSlop={10}
              onPress={handleVoltar}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color="#1D3557"
              />
            </Pressable>

            <Text style={styles.headerTitle}>Prévia do Alerta</Text>

            <Pressable
              hitSlop={10}
              onPress={handleNotificacoes}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={22}
                color="#1D3557"
              />
            </Pressable>
          </View>

          <Text style={styles.headerSubtitle}>
            Confirme as informações antes de enviar
          </Text>
        </View>

        {/* Seção 1: Como doadores visualizarão */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Como doadores visualizarão:</Text>

          {/* Card de Simulação da Notificação Push */}
          <View style={styles.previewNotificationCard}>
            <View style={styles.notificationHeader}>
              <View style={styles.notificationTitleRow}>
                <View style={styles.alertIconBadge}>
                  <MaterialCommunityIcons
                    name="alert-outline"
                    size={16}
                    color="#A72730"
                  />
                </View>
                <Text style={styles.notificationUrgencyText}>
                  {urgencia.toUpperCase()} — {tipo}
                </Text>
              </View>

              <Text style={styles.notificationTimestamp}>Agora mesmo</Text>
            </View>

            <Text style={styles.notificationBodyText}>{mensagem}</Text>

            <View style={styles.notificationDivider} />

            <View style={styles.notificationFooterRow}>
              <View style={styles.tagItem}>
                <MaterialCommunityIcons
                  name="map-marker"
                  size={15}
                  color="#A72730"
                />
                <Text style={styles.tagText}>{raio} km</Text>
              </View>

              <View style={[styles.tagItem, styles.tagItemSpacing]}>
                <MaterialCommunityIcons
                  name="account-group"
                  size={16}
                  color="#1D3557"
                />
                <Text style={styles.tagText}>47 doadores</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Seção 2: Alcance Estimado */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Alcance Estimado</Text>

          <View style={styles.metricsGroupCard}>
            {/* Linha 1 */}
            <View style={[styles.metricRow, styles.metricRowBorder]}>
              <Text style={styles.metricLabel}>Total de destinatários</Text>
              <Text style={styles.metricValueNeutral}>47</Text>
            </View>

            {/* Linha 2 */}
            <View style={[styles.metricRow, styles.metricRowBorder]}>
              <Text style={styles.metricLabel}>Doadores elegíveis hoje</Text>
              <Text style={styles.metricValueGreen}>47</Text>
            </View>

            {/* Linha 3 */}
            <View style={styles.metricRow}>
              <Text style={styles.metricLabel}>
                Doadores altamente prioritários
              </Text>
              <Text style={styles.metricValueRed}>24</Text>
            </View>
          </View>
        </View>

        {/* Rodapé com 2 Botões Lado a Lado */}
        <View style={styles.actionsFooterRow}>
          <Pressable
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleVoltar}
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.sendButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleEnviarAlerta}
          >
            <Text style={styles.sendButtonText}>Enviar alerta</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 34 : 14,
    paddingBottom: 28,
    justifyContent: "space-between",
  },
  header: {
    marginBottom: 22,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  iconButton: {
    width: 42,
    height: 42,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 2,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1D3557",
    marginBottom: 12,
  },
  previewNotificationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
  },
  notificationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  notificationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertIconBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#FCECEF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  notificationUrgencyText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#A72730",
    letterSpacing: 0.3,
  },
  notificationTimestamp: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "500",
  },
  notificationBodyText: {
    fontSize: 14.5,
    lineHeight: 21,
    color: "#1D3557",
    fontWeight: "500",
    marginBottom: 12,
  },
  notificationDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginBottom: 12,
  },
  notificationFooterRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  tagItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  tagItemSpacing: {
    marginLeft: 18,
  },
  tagText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
    marginLeft: 5,
  },
  metricsGroupCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 52,
  },
  metricRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  metricLabel: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#1D3557",
  },
  metricValueNeutral: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
  },
  metricValueGreen: {
    fontSize: 16,
    fontWeight: "800",
    color: "#2A9D8F",
  },
  metricValueRed: {
    fontSize: 16,
    fontWeight: "800",
    color: "#A72730",
  },
  actionsFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  cancelButton: {
    flex: 1,
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  cancelButtonText: {
    fontSize: 15.5,
    fontWeight: "700",
    color: "#1D3557",
  },
  sendButton: {
    flex: 1,
    height: 52,
    backgroundColor: "#A72730",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 3,
  },
  sendButtonText: {
    fontSize: 15.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
