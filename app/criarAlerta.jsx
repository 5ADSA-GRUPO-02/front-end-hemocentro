import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFeedback } from "../contexts/FeedbackContext";

// Tenta importar router com fallback seguro
let router;
try {
  router = require("expo-router").router;
} catch {
  router = {
    back: () => {},
    push: () => {},
  };
}

export default function CriarAlertaScreen() {
  const { mostrarFeedback } = useFeedback();
  const [tipoSelecionado, setTipoSelecionado] = useState("O-");
  const [urgencia, setUrgencia] = useState("Crítico");
  const [raio, setRaio] = useState(10);
  const [mensagem, setMensagem] = useState(
    "Precisamos urgentemente de doadores O- para reposição do estoque."
  );
  const [duracao, setDuracao] = useState("Até atingir estoque mínimo");

  const tiposSanguineos = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const grausUrgencia = ["Crítico", "Alto", "Moderado"];
  const opcoesDuracao = ["6h", "12h", "24h", "Até atingir estoque mínimo"];

  const handleVoltar = () => {
    if (router && router.back) {
      router.back();
    }
  };

  const handleNotificacoes = () => {
    mostrarFeedback({
      tipo: "radar",
      titulo: "Alertas",
      mensagem: "Central de notificações do radar de proximidade.",
      textoBotao: "Entendi",
    });
  };

  const handleContinuar = () => {
    if (router && router.push) {
      router.push({
        pathname: "/previaAlerta",
        params: {
          tipo: tipoSelecionado,
          raio: String(raio),
          urgencia: urgencia,
          mensagem: mensagem,
          duracao: duracao,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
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

              <Text style={styles.headerTitle}>Criar Alerta</Text>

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
              Novo disparo para radar de proximidade
            </Text>
          </View>

          {/* Seção 1: Tipo Sanguíneo Alvo */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Tipo Sanguíneo Alvo</Text>
            <View style={styles.bloodTypesGrid}>
              {tiposSanguineos.map((tipo) => {
                const isSelected = tipoSelecionado === tipo;
                return (
                  <Pressable
                    key={tipo}
                    style={[
                      styles.bloodPill,
                      isSelected && styles.bloodPillActive,
                    ]}
                    onPress={() => {
                      setTipoSelecionado(tipo);
                      setMensagem(
                        `Precisamos urgentemente de doadores ${tipo} para reposição do estoque.`
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.bloodPillText,
                        isSelected && styles.bloodPillTextActive,
                      ]}
                    >
                      {tipo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Seção 2: Grau de Urgência */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Grau de Urgência</Text>
            <View style={styles.urgencyRow}>
              {grausUrgencia.map((item) => {
                const isSelected = urgencia === item;
                return (
                  <Pressable
                    key={item}
                    style={[
                      styles.urgencyButton,
                      isSelected && styles.urgencyButtonActive,
                    ]}
                    onPress={() => setUrgencia(item)}
                  >
                    <Text
                      style={[
                        styles.urgencyButtonText,
                        isSelected && styles.urgencyButtonTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Seção 3: Raio de Atuação */}
          <View style={styles.sectionContainer}>
            <View style={styles.sliderHeaderRow}>
              <Text style={styles.sectionTitle}>Raio de Atuação</Text>
              <Text style={styles.radiusValueText}>{raio} km</Text>
            </View>

            {/* Barra do Raio com botões de ajuste */}
            <View style={styles.sliderBarContainer}>
              <View style={styles.sliderTrack}>
                <View
                  style={[
                    styles.sliderProgress,
                    { width: `${((raio - 1) / 19) * 100}%` },
                  ]}
                />
              </View>

              <View style={styles.sliderControlsRow}>
                <Pressable
                  hitSlop={8}
                  style={styles.radiusStepButton}
                  onPress={() => setRaio((prev) => Math.max(1, prev - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={16} color="#1D3557" />
                </Pressable>

                <View style={styles.sliderLabelsRow}>
                  <Text style={styles.sliderLabelText}>1 km</Text>
                  <Text style={styles.sliderLabelText}>20 km</Text>
                </View>

                <Pressable
                  hitSlop={8}
                  style={styles.radiusStepButton}
                  onPress={() => setRaio((prev) => Math.min(20, prev + 1))}
                >
                  <MaterialCommunityIcons name="plus" size={16} color="#1D3557" />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Seção 4: Mensagem de Disparo */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Mensagem de Disparo</Text>
            <View style={styles.textAreaContainer}>
              <TextInput
                style={styles.textAreaInput}
                multiline={true}
                numberOfLines={3}
                value={mensagem}
                onChangeText={setMensagem}
                placeholder="Digite a mensagem que será enviada aos doadores..."
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          {/* Seção 5: Duração do Alerta */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Duração do Alerta</Text>
            <View style={styles.durationRow}>
              {opcoesDuracao.map((opcao) => {
                const isSelected = duracao === opcao;
                return (
                  <Pressable
                    key={opcao}
                    style={[
                      styles.durationPill,
                      isSelected && styles.durationPillActive,
                    ]}
                    onPress={() => setDuracao(opcao)}
                  >
                    <Text
                      style={[
                        styles.durationPillText,
                        isSelected && styles.durationPillTextActive,
                      ]}
                    >
                      {opcao}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Botão de Ação Inferior: Continuar ➔ */}
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonPrimary,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleContinuar}
            >
              <Text style={styles.buttonPrimaryText}>Continuar</Text>
              <MaterialCommunityIcons
                name="arrow-right"
                size={20}
                color="#FFFFFF"
                style={styles.arrowIcon}
              />
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 34 : 14,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 20,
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
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#1D3557",
    marginBottom: 10,
  },
  bloodTypesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  bloodPill: {
    width: 54,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  bloodPillActive: {
    backgroundColor: "#1D3557",
    borderColor: "#1D3557",
    shadowColor: "#1D3557",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  bloodPillText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#1D3557",
  },
  bloodPillTextActive: {
    color: "#FFFFFF",
  },
  urgencyRow: {
    flexDirection: "row",
    gap: 10,
  },
  urgencyButton: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  urgencyButtonActive: {
    backgroundColor: "#A72730",
    borderColor: "#A72730",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  urgencyButtonText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#1D3557",
  },
  urgencyButtonTextActive: {
    color: "#FFFFFF",
  },
  sliderHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  radiusValueText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#1D3557",
  },
  sliderBarContainer: {
    marginTop: 6,
  },
  sliderTrack: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 8,
  },
  sliderProgress: {
    height: "100%",
    backgroundColor: "#1D3557",
    borderRadius: 6,
  },
  sliderControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sliderLabelsRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  sliderLabelText: {
    fontSize: 12.5,
    color: "#94A3B8",
    fontWeight: "500",
  },
  radiusStepButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },
  textAreaContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    minHeight: 88,
  },
  textAreaInput: {
    fontSize: 14.5,
    lineHeight: 21,
    color: "#1D3557",
    textAlignVertical: "top",
  },
  durationRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  durationPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  durationPillActive: {
    backgroundColor: "#1D3557",
    borderColor: "#1D3557",
    shadowColor: "#1D3557",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 2,
  },
  durationPillText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#1D3557",
  },
  durationPillTextActive: {
    color: "#FFFFFF",
  },
  footer: {
    marginTop: 18,
    marginBottom: 10,
  },
  buttonPrimary: {
    width: "100%",
    height: 54,
    backgroundColor: "#A72730",
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonPrimaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginRight: 6,
  },
  arrowIcon: {
    marginTop: 1,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
});
