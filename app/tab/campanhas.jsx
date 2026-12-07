import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../services/api";
import { useFeedback } from "../../contexts/FeedbackContext";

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

export default function CampanhasHemocentroScreen() {
  const { mostrarFeedback } = useFeedback();
const [campanhas, setCampanhas] = useState([]);
const [filtroAtivo, setFiltroAtivo] = useState("Total");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const campanhasAtivas = campanhas.filter(
  (c) => String(c.status).toLowerCase() === "ativa"
);

const campanhasFinalizadas = campanhas.filter(
  (c) => String(c.status).toLowerCase() === "finalizada"
);

const campanhasFiltradas =
  filtroAtivo === "Ativas"
    ? campanhasAtivas
    : filtroAtivo === "Finalizadas"
    ? campanhasFinalizadas
    : campanhas;
  

  // Formata datas ISO (YYYY-MM-DD) para formato brasileiro dia/mês
  const formatarPeriodo = (inicio, fim) => {
    try {
      if (!inicio || !fim) return "Período não informado";
      const formatarData = (dStr) => {
        const partes = dStr.split("-");
        if (partes.length === 3) {
          return `${partes[2]}/${partes[1]}`;
        }
        return dStr;
      };
      return `${formatarData(inicio)} a ${formatarData(fim)}`;
    } catch {
      return `${inicio} a ${fim}`;
    }
  };

  const carregarCampanhas = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await api.get("/hemocentro/campanhas");
    if (Array.isArray(response.data)) {
      const mapeadas = response.data.map((c) => ({
  id: String(c.id),
  titulo: c.nome_campanha,
  periodo: formatarPeriodo(c.data_inicio, c.data_fim),
  status: c.status || "Ativa",
  arrecadado: Number(c.total_arrecadado) || 0,
  meta: Number(c.meta_doacoes) || 0,
  descricao: c.descricao,
  foco: c.tipos_sanguineos_foco,
  dadosOriginais: c,
}));

      setCampanhas(mapeadas);
    } else {
      setCampanhas([]);
    }
  
    } catch (error) {
  console.warn("Aviso ao carregar campanhas do backend:", error?.message);

  mostrarFeedback({
    tipo: "erro",
    titulo: "Erro",
    mensagem: "Não foi possível carregar as campanhas. Tente novamente.",
    textoBotao: "Entendi",
  });

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mostrarFeedback]);

  useEffect(() => {
    carregarCampanhas();
  }, [carregarCampanhas]);

  const handleNovaCampanha = () => {
    if (router && router.push) {
      router.push("/criarCampanha");
    }
  };
  const handleEditarCampanha = (campanha) => {
  router.push({
    pathname: "/criarCampanha",
    params: {
      campanhaId: campanha.id,
      campanha: JSON.stringify(campanha.dadosOriginais),
    },
  });
};

  const handleVoltar = () => {
    if (router && router.back) {
      router.back();
    }
  };

  const handleAlternarStatus = (campanha) => {
    const novoStatus = campanha.status === "Ativa" ? "Finalizada" : "Ativa";
    const acaoTexto = campanha.status === "Ativa" ? "encerrar" : "reativar";

    mostrarFeedback({
      tipo: "alerta",
      titulo: "Gerenciar Campanha",
      mensagem: `Deseja ${acaoTexto} a campanha "${campanha.titulo}"?`,
      textoBotao: "Confirmar",
      textoBotaoCancelar: "Cancelar",
      onConfirm: async () => {
        try {
          await api.patch(
            `/hemocentro/campanhas/${campanha.id}/status?novo_status=${novoStatus}`
          );
          setCampanhas((anteriores) =>
            anteriores.map((c) =>
              c.id === campanha.id ? { ...c, status: novoStatus } : c
            )
          );
        } catch (err) {
          mostrarFeedback({
            tipo: "erro",
            titulo: "Erro",
            mensagem: "Não foi possível atualizar o status da campanha.",
            textoBotao: "Entendi",
          });
        }
      },
    });
  };

const handleVerResultados = (campanha) => {
  const meta = Number(campanha.meta) || 0;
  const arrecadado = Number(campanha.arrecadado) || 0;

  const percentual =
    meta > 0
      ? Math.round((arrecadado / meta) * 100)
      : 0;

  mostrarFeedback({
    tipo: "sucesso",
    titulo: `Resultados: ${campanha.titulo}`,
    mensagem:
      `• Status: ${campanha.status}\n` +
      `• Período: ${campanha.periodo}\n` +
      `• Arrecadado: ${arrecadado} bolsas\n` +
      `• Meta: ${meta} bolsas\n` +
      `• Progresso: ${percentual}%\n` +
      (campanha.foco ? `• Foco: ${campanha.foco}\n` : "") +
      (campanha.descricao ? `\nDescrição: ${campanha.descricao}` : ""),
    textoBotao: "Fechar",
  });
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F4F7FA" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => carregarCampanhas(true)}
            colors={["#A72730"]}
            tintColor="#A72730"
          />
        }
      >
        {/* Header / Topo */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Pressable
              hitSlop={10}
              onPress={handleVoltar}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={26}
                color="#1D3557"
              />
            </Pressable>

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={styles.headerTitle}>Campanhas</Text>
              {loading && !refreshing && (
                <ActivityIndicator size="small" color="#A72730" style={{ marginLeft: 8 }} />
              )}
            </View>
          </View>

          <Text style={styles.headerSubtitle}>
            Gerencie as campanhas ativas e passadas da sua unidade
          </Text>
        </View>

        
{/* Indicadores de campanhas */}
<View style={styles.statsContainer}>

  <Pressable
    onPress={() => setFiltroAtivo("Ativas")}
    style={[
      styles.statsCard,
      filtroAtivo === "Ativas" && styles.statsCardSelected,
    ]}
  >
    <View style={styles.statsHeader}>
      <MaterialCommunityIcons
        name="chart-line"
        size={17}
        color="#2A9D8F"
      />
      <Text style={styles.statsLabel}>Ativas</Text>
    </View>

    <Text style={styles.statsValue}>
      {campanhasAtivas.length}
    </Text>

    <Text style={styles.statsDescription}>
      Em andamento
    </Text>
  </Pressable>

  <Pressable
    onPress={() => setFiltroAtivo("Finalizadas")}
    style={[
      styles.statsCard,
      filtroAtivo === "Finalizadas" && styles.statsCardSelected,
    ]}
  >
    <View style={styles.statsHeader}>
      <MaterialCommunityIcons
        name="check-circle-outline"
        size={17}
        color="#64748B"
      />
      <Text style={styles.statsLabel}>Finalizadas</Text>
    </View>

    <Text style={styles.statsValue}>
      {campanhasFinalizadas.length}
    </Text>

    <Text style={styles.statsDescription}>
      Concluídas
    </Text>
  </Pressable>

  <Pressable
    onPress={() => setFiltroAtivo("Total")}
    style={[
      styles.statsCard,
      filtroAtivo === "Total" && styles.statsCardSelected,
    ]}
  >
    <View style={styles.statsHeader}>
      <MaterialCommunityIcons
        name="layers-outline"
        size={17}
        color="#A72730"
      />
      <Text style={styles.statsLabel}>Total</Text>
    </View>

    <Text style={styles.statsValue}>
      {campanhasFiltradas.length}
    </Text>

    <Text style={styles.statsDescription}>
      Cadastradas
    </Text>
  </Pressable>

</View>

        {/* Botão de Destaque: + Nova Campanha */}
        <Pressable
          style={({ pressed }) => [
            styles.newCampaignButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleNovaCampanha}
        >
          <MaterialCommunityIcons
            name="plus"
            size={20}
            color="#A72730"
            style={styles.plusIcon}
          />
          <Text style={styles.newCampaignText}>Nova Campanha</Text>
        </Pressable>




        
{/* Lista de campanhas */}
<View style={styles.campaignList}>
  <Text style={styles.sectionTitle}>
    Campanhas cadastradas
  </Text>

  {loading && campanhasFiltradas.length === 0 ? (
    <View style={styles.emptyContainer}>
      <ActivityIndicator size="large" color="#A72730" />
      <Text style={styles.emptyText}>
        Carregando campanhas...
      </Text>
    </View>
  ) : campanhasFiltradas.length === 0 ? (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="bullhorn-outline"
        size={42}
        color="#94A3B8"
      />

      <Text style={styles.emptyTitle}>
        Nenhuma campanha cadastrada
      </Text>

      <Text style={styles.emptyText}>
        As campanhas criadas pela sua unidade aparecerão aqui.
      </Text>
    </View>
  ) : (
    campanhasFiltradas.map((campanha) => {
      const isAtiva = campanha.status === "Ativa";

      const meta = Number(campanha.meta) || 0;
      const arrecadado = Number(campanha.arrecadado) || 0;

      const percentual =
        meta > 0
          ? Math.round((arrecadado / meta) * 100)
          : 0;

      const larguraBarra = `${Math.min(
        100,
        Math.max(0, percentual)
      )}%`;

      return (
        <View key={campanha.id} style={styles.campaignCard}>
          {/* Cabeçalho */}
          <View style={styles.cardHeaderRow}>
            <Text
              style={styles.campaignTitle}
              numberOfLines={2}
            >
              {campanha.titulo}
            </Text>

            <View
              style={[
                styles.statusBadge,
                isAtiva
                  ? styles.badgeAtiva
                  : styles.badgeFinalizada,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  isAtiva
                    ? styles.textAtiva
                    : styles.textFinalizada,
                ]}
              >
                {campanha.status}
              </Text>
            </View>
          </View>

          {/* Período */}
          <View style={styles.periodRow}>
            <MaterialCommunityIcons
              name="calendar-range-outline"
              size={15}
              color="#94A3B8"
            />

            <Text style={styles.campaignPeriod}>
              {campanha.periodo}
            </Text>
          </View>

          {/* Progresso */}
          <View style={styles.progressContainer}>
            <View style={styles.progressTextRow}>
              <Text style={styles.progressLabel}>
                Meta de doações
              </Text>

              <Text style={styles.progressNumbers}>
                {arrecadado} / {meta} bolsas
              </Text>
            </View>

            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: larguraBarra },
                ]}
              />
            </View>

            <View style={styles.progressFooter}>
              <Text style={styles.progressPercent}>
                {percentual}% alcançado
              </Text>

              {percentual >= 100 && (
                <Text style={styles.goalReached}>
                  Meta atingida
                </Text>
              )}
            </View>
          </View>

          {/* Separador */}
          <View style={styles.cardDivider} />

          {/* Ações */}
          <View style={styles.cardActionsRow}>
            <Pressable
  style={({ pressed }) => [
    styles.actionButtonEdit,
    pressed && styles.buttonPressed,
  ]}
  onPress={() => handleEditarCampanha(campanha)}
>
  <MaterialCommunityIcons
    name="pencil-outline"
    size={16}
    color="#1D3557"
  />

  <Text style={styles.actionButtonEditText}>
    Editar
  </Text>
</Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionButtonResults,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => handleVerResultados(campanha)}
            >
              <MaterialCommunityIcons
                name="chart-box-outline"
                size={16}
                color="#A72730"
              />

              <Text style={styles.actionButtonResultsText}>
                Resultados
              </Text>
            </Pressable>
          </View>
        </View>
      );
    })
  )}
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
    paddingTop: 14,
    paddingBottom: 28,
  },

  // Cabeçalho
  header: {
    marginBottom: 20,
  },

  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },

  backButton: {
    width: 40,
    height: 40,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    marginRight: 14,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1D3557",
    letterSpacing: -0.4,
  },

  headerSubtitle: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "500",
    marginLeft: 2,
  },

  // Botão Nova Campanha
  newCampaignButton: {
    width: "100%",
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#A72730",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  plusIcon: {
    marginRight: 8,
  },

  newCampaignText: {
    color: "#A72730",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  // Lista de campanhas
  campaignList: {
    gap: 12,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1D3557",
    marginBottom: 3,
  },

  // Card da campanha
  campaignCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E8ECF1",
  },

  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },

  campaignTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#1D3557",
  },

  // Status
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },

  badgeAtiva: {
    backgroundColor: "#E6F7F2",
  },

  badgeFinalizada: {
    backgroundColor: "#F1F5F9",
  },

  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  textAtiva: {
    color: "#2A9D8F",
  },

  textFinalizada: {
    color: "#64748B",
  },

  // Período
  periodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 14,
  },

  campaignPeriod: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },

  // Progresso da campanha
  progressContainer: {
    marginBottom: 12,
  },

  progressTextRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },

  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },

  progressNumbers: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1D3557",
  },

  progressBarBackground: {
    height: 6,
    backgroundColor: "#F1F5F9",
    borderRadius: 6,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    backgroundColor: "#2A9D8F",
    borderRadius: 6,
  },

  progressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },

  progressPercent: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "600",
  },

  goalReached: {
    fontSize: 10,
    color: "#2A9D8F",
    fontWeight: "700",
  },

  // Separador
  cardDivider: {
    height: 1,
    backgroundColor: "#EDF0F4",
    marginBottom: 12,
  },

  // Botões de ação
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
actionButtonEdit: {
  flex: 1,
  height: 39,
  backgroundColor: "#F8FAFC",
  borderRadius: 9,
  justifyContent: "center",
  alignItems: "center",
  flexDirection: "row",
  gap: 4,
  borderWidth: 1,
  borderColor: "#E8ECF1",
},

  actionButtonEditText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },

  actionButtonResults: {
    flex: 1,
    height: 39,
    backgroundColor: "#FCEEEF",
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    borderWidth: 1,
    borderColor: "#F3D5D8",
  },

  actionButtonResultsText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#A72730",
  },

  // Estado vazio / carregamento
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8ECF1",
    marginTop: 4,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1D3557",
    marginTop: 12,
  },

  emptyText: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 7,
    lineHeight: 18,
  },

  // Efeitos de interação
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },

statsContainer: {
  flexDirection: "row",
  gap: 10,
  marginBottom: 22,
},

statsCard: {
  flex: 1,
  minWidth: 0,
  backgroundColor: "#FFFFFF",
  borderRadius: 13,
  padding: 11,
  borderWidth: 1,
  borderColor: "#E8ECF1",
},

statsCardSelected: {
  backgroundColor: "#FCEEEF",
  borderColor: "#A72730",
},

statsHeader: {
  flexDirection: "row",
  alignItems: "center",
  gap: 5,
},

statsLabel: {
  fontSize: 11,
  fontWeight: "600",
  color: "#64748B",
},

statsValue: {
  fontSize: 23,
  fontWeight: "800",
  color: "#1D3557",
  marginTop: 9,
},

statsDescription: {
  fontSize: 10,
  color: "#94A3B8",
  marginTop: 2,
},

});
