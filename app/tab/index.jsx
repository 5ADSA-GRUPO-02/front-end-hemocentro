
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import api from "../../services/api";
import { obterDadosSessao } from "../../services/authStorage";
import { useFeedback } from "../../contexts/FeedbackContext";

let router;

try {
  router = require("expo-router").router;
} catch {
  router = {
    push: (route) => console.log("Navegar para:", route),
  };
}

export default function HomeHemocentroScreen() {
  const [sessao, setSessao] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState(null);
  const { mostrarFeedback } = useFeedback();

  // ---------------------------------------------------------
  // CARREGAR DADOS DO DASHBOARD
  // ---------------------------------------------------------

  const carregarDados = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErro(null);

    try {
      const sessaoArmazenada = await obterDadosSessao();

      if (sessaoArmazenada) {
        setSessao(sessaoArmazenada);
      }

      const response = await api.get("/hemocentro/dashboard");

      if (response.data) {
        setDashboard(response.data);
      } else {
        throw new Error("A API não retornou os dados do dashboard.");
      }
    } catch (error) {
      console.warn(
        "Erro ao carregar dashboard:",
        error?.response?.data || error?.message
      );

      setErro(
        error?.response?.data?.detail ||
        error?.message ||
        "Não foi possível carregar os dados do hemocentro."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // ---------------------------------------------------------
  // NAVEGAÇÃO
  // ---------------------------------------------------------

  const handleCriarAlerta = () => {
    router?.push?.("/criarAlerta");
  };

  const handleVerEstoque = () => {
    router?.push?.("/tab/estoques");
  };

  const handleVerPerfil = () => {
    router?.push?.("/tab/perfil");
  };

  // ---------------------------------------------------------
  // CLASSIFICAÇÃO VISUAL DO ESTOQUE
  // Compatível com HemocentroService
  // ---------------------------------------------------------

  const obterEstiloEstoque = (percentual, status) => {
    const statusNormalizado = (status || "").toLowerCase();

    if (
      statusNormalizado === "crítico" ||
      percentual <= 20
    ) {
      return {
        bgBadge: "#FCECEF",
        textBadge: "#A72730",
        barColor: "#A72730",
        label: "Crítico",
      };
    }

    if (
      statusNormalizado === "alerta" ||
      percentual <= 50
    ) {
      return {
        bgBadge: "#FDF3EB",
        textBadge: "#E76F51",
        barColor: "#F4A261",
        label: "Alerta",
      };
    }

    if (
      statusNormalizado === "normal" ||
      percentual <= 90
    ) {
      return {
        bgBadge: "#FEF9E7",
        textBadge: "#D4A017",
        barColor: "#E9C46A",
        label: "Normal",
      };
    }

    if (statusNormalizado === "sem capacidade definida") {
      return {
        bgBadge: "#F1F5F9",
        textBadge: "#64748B",
        barColor: "#94A3B8",
        label: "Sem capacidade",
      };
    }

    return {
      bgBadge: "#E6F7F2",
      textBadge: "#2A9D8F",
      barColor: "#2A9D8F",
      label: "Estável",
    };
  };

  // ---------------------------------------------------------
  // DADOS REAIS DA API
  // Sem valores fictícios de fallback
  // ---------------------------------------------------------

  const metricas = dashboard?.metricas || {};

  const estoqueLista = Array.isArray(dashboard?.estoque)
    ? dashboard.estoque
    : [];

  const radar = dashboard?.radar || null;

  const nomeHemocentro =
    dashboard?.nome_hemocentro ||
    sessao?.hemocentro?.nome ||
    "Hemocentro";

  const estoqueTotal = metricas.estoque_total ?? 0;
  const doacoesHoje = metricas.doacoes_hoje ?? 0;
  const agendamentosHoje = metricas.agendamentos_hoje ?? 0;
  const participacoesHoje =
    metricas.participacoes_campanhas_hoje ?? 0;
  const alertasAtivos = metricas.alertas_ativos ?? 0;

  const crescimento =
    metricas.doacoes_crescimento || "Sem movimentação";

  // ---------------------------------------------------------
  // COMPONENTE DE CARD DE MÉTRICA
  // ---------------------------------------------------------

  const MetricCard = ({
    titulo,
    valor,
    subtitulo,
    icone,
    cor = "#1D3557",
  }) => (
    <View style={styles.metricCard}>
      <View style={styles.metricCardHeader}>
        <Text style={styles.metricLabel}>{titulo}</Text>

        <MaterialCommunityIcons
          name={icone}
          size={20}
          color={cor}
        />
      </View>

      <Text style={styles.metricValue}>{valor}</Text>

      <Text
        style={[
          styles.metricSubtext,
          cor !== "#1D3557" && { color: cor },
        ]}
      >
        {subtitulo}
      </Text>
    </View>
  );

  // ---------------------------------------------------------
  // TELA DE CARREGAMENTO INICIAL
  // ---------------------------------------------------------

  if (loading && !dashboard) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F4F7FA"
        />

        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#A72730" />
          <Text style={styles.loadingText}>
            Carregando dados do hemocentro...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------
  // ERRO SEM DADOS CARREGADOS
  // ---------------------------------------------------------

  if (!dashboard && erro) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#F4F7FA"
        />

        <View style={styles.centerContent}>
          <MaterialCommunityIcons
            name="cloud-alert-outline"
            size={48}
            color="#A72730"
          />

          <Text style={styles.errorTitle}>
            Não foi possível carregar o dashboard
          </Text>

          <Text style={styles.errorDescription}>
            {erro}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => carregarDados()}
          >
            <Text style={styles.retryButtonText}>
              Tentar novamente
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ---------------------------------------------------------
  // TELA PRINCIPAL
  // ---------------------------------------------------------

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F4F7FA"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => carregarDados(true)}
            colors={["#A72730"]}
            tintColor="#A72730"
          />
        }
      >
        {/* CABEÇALHO */}

        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingTitle}>
              Bom dia!
            </Text>

            <Text style={styles.hemocentroName}>
              {nomeHemocentro}
            </Text>
          </View>

          <View style={styles.headerRightRow}>
            {loading && (
              <ActivityIndicator
                size="small"
                color="#A72730"
                style={{ marginRight: 10 }}
              />
            )}

            <Pressable
              style={({ pressed }) => [
                styles.profileButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleVerPerfil}
            >
              <Ionicons
                name="person-outline"
                size={22}
                color="#1D3557"
              />
            </Pressable>
          </View>
        </View>

        {/* AVISO DE ERRO NA ATUALIZAÇÃO */}

        {erro && dashboard && (
          <View style={styles.errorBanner}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={18}
              color="#A72730"
            />

            <Text style={styles.errorBannerText}>
              Não foi possível atualizar os dados. Exibindo a última consulta.
            </Text>
          </View>
        )}

        {/* GRID DE MÉTRICAS */}

        <View style={styles.metricsGrid}>
          <MetricCard
            titulo="Estoque total"
            valor={estoqueTotal}
            subtitulo="Bolsas"
            icone="water-outline"
          />

          <MetricCard
            titulo="Doações hoje"
            valor={doacoesHoje}
            subtitulo={crescimento}
            icone="account-group-outline"
            cor="#10B981"
          />

          <MetricCard
            titulo="Agendamentos"
            valor={agendamentosHoje}
            subtitulo="Para hoje"
            icone="calendar-month-outline"
          />

          <MetricCard
            titulo="Alertas ativos"
            valor={alertasAtivos}
            subtitulo="Necessidade"
            icone="alert-outline"
            cor="#A72730"
          />

          <MetricCard
            titulo="Participações"
            valor={participacoesHoje}
            subtitulo="Em campanhas hoje"
            icone="account-check-outline"
            cor="#2A9D8F"
          />
        </View>

        {/* STATUS DO ESTOQUE */}

        <View style={styles.stockCard}>
          <View style={styles.stockCardHeader}>
            <Text style={styles.stockTitle}>
              Status do Estoque
            </Text>

            <Pressable
              hitSlop={8}
              onPress={handleVerEstoque}
              style={styles.viewStockLink}
            >
              <Text style={styles.viewStockText}>
                Ver estoque
              </Text>

              <MaterialCommunityIcons
                name="arrow-right"
                size={16}
                color="#A72730"
              />
            </Pressable>
          </View>

          {estoqueLista.length > 0 ? (
            <View style={styles.stockList}>
              {estoqueLista.map((item, index) => {
                const percentual = Number(item.percentual) || 0;

                const estilo = obterEstiloEstoque(
                  percentual,
                  item.status_estoque
                );

                const percentualVisual = Math.max(
                  0,
                  Math.min(100, percentual)
                );

                return (
                  <View
                    key={item.id || item.tipo_sanguineo || index}
                    style={styles.stockRow}
                  >
                    <View
                      style={[
                        styles.bloodBadge,
                        { backgroundColor: estilo.bgBadge },
                      ]}
                    >
                      <Text
                        style={[
                          styles.bloodBadgeText,
                          { color: estilo.textBadge },
                        ]}
                      >
                        {item.tipo_sanguineo}
                      </Text>
                    </View>

                    <View style={styles.progressColumn}>
                      <Text style={styles.statusLabel}>
                        {item.status_estoque || estilo.label}
                      </Text>

                      <View style={styles.progressBarBackground}>
                        <View
                          style={[
                            styles.progressBarFill,
                            {
                              width: `${percentualVisual}%`,
                              backgroundColor: estilo.barColor,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <Text style={styles.percentageText}>
                      {percentual}%
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="water-off-outline"
                size={32}
                color="#94A3B8"
              />

              <Text style={styles.emptyStateText}>
                Nenhum estoque cadastrado para este hemocentro.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------
// ESTILOS
// ---------------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FA",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },

  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },

  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D3557",
    textAlign: "center",
    marginTop: 16,
  },

  errorDescription: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },

  retryButton: {
    backgroundColor: "#A72730",
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  headerRightRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  greetingTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.5,
  },

  hemocentroName: {
    fontSize: 14.5,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 2,
  },

  profileButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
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

  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  metricCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },

  metricCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  metricLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#64748B",
    flexShrink: 1,
    marginRight: 5,
  },

  metricValue: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.5,
    marginBottom: 4,
  },

  metricSubtext: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
  },

  stockCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },

  stockCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  stockTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1D3557",
  },

  viewStockLink: {
    flexDirection: "row",
    alignItems: "center",
  },

  viewStockText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#A72730",
    marginRight: 4,
  },

  stockList: {
    gap: 14,
  },

  stockRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  bloodBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  bloodBadgeText: {
    fontSize: 14,
    fontWeight: "800",
  },

  progressColumn: {
    flex: 1,
    marginRight: 12,
  },

  statusLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 6,
  },

  progressBarBackground: {
    height: 7,
    backgroundColor: "#F1F5F9",
    borderRadius: 6,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    borderRadius: 6,
  },

  percentageText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1D3557",
    width: 42,
    textAlign: "right",
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },

  emptyStateText: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 10,
  },

  radarCard: {
    backgroundColor: "#FDF2F4",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#FADCE2",
    marginBottom: 10,
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },

  radarHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  radarIconBox: {
    marginRight: 8,
  },

  radarTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#A72730",
    letterSpacing: -0.2,
    flexShrink: 1,
  },

  radarDescription: {
    fontSize: 13.5,
    lineHeight: 20,
    color: "#475569",
    marginBottom: 16,
  },

  radarButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#A72730",
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#A72730",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },

  radarButtonText: {
    color: "#FFFFFF",
    fontSize: 15.5,
    fontWeight: "700",
    marginRight: 6,
  },

  radarButtonIcon: {
    marginLeft: 4,
  },

  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },

  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FCECEF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },

  errorBannerText: {
    flex: 1,
    fontSize: 12,
    color: "#A72730",
    marginLeft: 8,
  },
});
