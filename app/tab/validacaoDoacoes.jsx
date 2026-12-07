
import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import api from "../../services/api";
import { useFeedback } from "../../contexts/FeedbackContext";

const CORES = {
  vermelho: "#A72730",
  azul: "#1D3557",
  fundo: "#F4F7FA",
  branco: "#FFFFFF",
  texto: "#1E293B",
  secundario: "#64748B",
  borda: "#E2E8F0",
  amarelo: "#D97706",
  verde: "#059669",
};

export default function ValidacaoDoacoesScreen() {
  const { mostrarFeedback } = useFeedback();
  const [doacoes, setDoacoes] = useState([]);
  const [statusFiltro, setStatusFiltro] = useState("Pendente");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState(null);

  const [modalVisivel, setModalVisivel] = useState(false);
  const [doacaoSelecionada, setDoacaoSelecionada] = useState(null);
  const [motivoRejeicao, setMotivoRejeicao] = useState("");

  // -------------------------------------------------
  // CARREGAR DOAÇÕES
  // -------------------------------------------------

  const carregarDoacoes = useCallback(async (atualizar = false) => {
    if (atualizar) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErro(null);

    try {
      const response = await api.get("/hemocentro/doacoes", {
        params: {
          status: statusFiltro,
        },
      });

      const dados = response.data;

      const lista = Array.isArray(dados)
        ? dados
        : Array.isArray(dados?.doacoes)
          ? dados.doacoes
          : [];

      setDoacoes(lista);
    } catch (error) {
      console.error(
        "Erro ao carregar doações:",
        error?.response?.data || error?.message
      );

      setErro(
        error?.response?.data?.detail ||
        "Não foi possível carregar as doações."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFiltro]);

  useFocusEffect(
    useCallback(() => {
      carregarDoacoes();
    }, [carregarDoacoes])
  );

  // -------------------------------------------------
  // RESUMO DOS STATUS
  // -------------------------------------------------

  const contarStatus = (status) => {
    return doacoes.filter(
      (item) =>
        (item.status || "").toLowerCase() === status.toLowerCase()
    ).length;
  };

  // -------------------------------------------------
  // FORMATAÇÃO
  // -------------------------------------------------

  const formatarData = (data) => {
    if (!data) return "Data não informada";

    const partes = String(data).split("T")[0].split("-");

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  // -------------------------------------------------
  // APROVAR DOAÇÃO
  // -------------------------------------------------

  const confirmarAprovacao = (doacao) => {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Confirmar doação",
      mensagem: `Deseja aprovar a doação de ${doacao.nome_doador || "este doador"}?`,
      textoBotao: "Aprovar",
      textoBotaoCancelar: "Cancelar",
      onConfirm: () => aprovarDoacao(doacao),
    });
  };

  const aprovarDoacao = async (doacao) => {
    if (processando) return;

    setProcessando(true);

    try {
      await api.patch(
        `/hemocentro/doacoes/${doacao.id}/aprovar`
      );

      mostrarFeedback({
        tipo: "sucesso",
        titulo: "Doação aprovada!",
        mensagem: "A doação foi confirmada com sucesso.",
        textoBotao: "Concluir",
      });

      await carregarDoacoes(true);
    } catch (error) {
      console.error(
        "Erro ao aprovar:",
        error?.response?.data || error?.message
      );

      mostrarFeedback({
        tipo: "erro",
        titulo: "Não foi possível aprovar",
        mensagem:
          error?.response?.data?.detail ||
          "Ocorreu um erro ao aprovar esta doação.",
        textoBotao: "Entendi",
      });
    } finally {
      setProcessando(false);
    }
  };

  // -------------------------------------------------
  // REJEITAR DOAÇÃO
  // -------------------------------------------------

  const abrirModalRejeicao = (doacao) => {
    setDoacaoSelecionada(doacao);
    setMotivoRejeicao("");
    setModalVisivel(true);
  };

  const rejeitarDoacao = async () => {
    if (!doacaoSelecionada || processando) return;

    if (!motivoRejeicao.trim()) {
      mostrarFeedback({
        tipo: "alerta",
        titulo: "Motivo obrigatório",
        mensagem: "Informe o motivo da rejeição.",
        textoBotao: "Entendi",
      });
      return;
    }

    setProcessando(true);

    try {
      await api.patch(
        `/hemocentro/doacoes/${doacaoSelecionada.id}/rejeitar`,
        {
          motivo: motivoRejeicao.trim(),
        }
      );

      setModalVisivel(false);
      setDoacaoSelecionada(null);
      setMotivoRejeicao("");

      mostrarFeedback({
        tipo: "sucesso",
        titulo: "Doação rejeitada",
        mensagem: "A rejeição foi registrada com sucesso.",
        textoBotao: "Concluir",
      });

      await carregarDoacoes(true);
    } catch (error) {
      console.error(
        "Erro ao rejeitar:",
        error?.response?.data || error?.message
      );

      mostrarFeedback({
        tipo: "erro",
        titulo: "Não foi possível rejeitar",
        mensagem:
          error?.response?.data?.detail ||
          "Ocorreu um erro ao rejeitar esta doação.",
        textoBotao: "Entendi",
      });
    } finally {
      setProcessando(false);
    }
  };

  // -------------------------------------------------
  // CARD DE DOAÇÃO
  // -------------------------------------------------

  const renderDoacao = (item) => {
    return (
      <View key={item.id} style={styles.doacaoCard}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons
              name="account"
              size={25}
              color={CORES.azul}
            />
          </View>

          <View style={styles.doadorInfo}>
            <Text style={styles.nomeDoador}>
              {item.nome_doador || `Doador #${item.usuario_id}`}
            </Text>

            <Text style={styles.idDoacao}>
              Doação #{item.id}
            </Text>
          </View>

          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />

            <Text style={styles.statusText}>
              {item.status || "Pendente"}
            </Text>
          </View>
        </View>

        <View style={styles.divisor} />

        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="water"
              size={18}
              color={CORES.vermelho}
            />

            <View>
              <Text style={styles.infoLabel}>Tipo sanguíneo</Text>
              <Text style={styles.infoValue}>
                {item.tipo_sanguineo || "Não informado"}
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="calendar"
              size={18}
              color={CORES.azul}
            />

            <View>
              <Text style={styles.infoLabel}>Data da doação</Text>
              <Text style={styles.infoValue}>
                {formatarData(item.data_doacao)}
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="test-tube"
              size={18}
              color={CORES.azul}
            />

            <View>
              <Text style={styles.infoLabel}>Volume coletado</Text>
              <Text style={styles.infoValue}>
                {item.quantidade_ml || 0} ml
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="account-card-outline"
              size={18}
              color={CORES.azul}
            />

            <View>
              <Text style={styles.infoLabel}>Identificação</Text>
              <Text style={styles.infoValue}>
                #{item.usuario_id}
              </Text>
            </View>
          </View>
        </View>

        {item.status?.toLowerCase() === "pendente" && (
          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.rejectButton,
                pressed && styles.buttonPressed,
              ]}
              disabled={processando}
              onPress={() => abrirModalRejeicao(item)}
            >
              <MaterialCommunityIcons
                name="close"
                size={18}
                color={CORES.vermelho}
              />

              <Text style={styles.rejectButtonText}>
                Rejeitar
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.approveButton,
                pressed && styles.buttonPressed,
              ]}
              disabled={processando}
              onPress={() => confirmarAprovacao(item)}
            >
              <MaterialCommunityIcons
                name="check"
                size={18}
                color={CORES.branco}
              />

              <Text style={styles.approveButtonText}>
                Aprovar
              </Text>
            </Pressable>
          </View>
        )}

        {item.status?.toLowerCase() === "rejeitada" &&
          item.motivo_rejeicao && (
            <View style={styles.rejectionInfo}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={17}
                color={CORES.vermelho}
              />

              <Text style={styles.rejectionText}>
                Motivo: {item.motivo_rejeicao}
              </Text>
            </View>
          )}
      </View>
    );
  };

  // -------------------------------------------------
  // TELA
  // -------------------------------------------------

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={CORES.fundo}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => carregarDoacoes(true)}
            colors={[CORES.vermelho]}
            tintColor={CORES.vermelho}
          />
        }
      >
        {/* CABEÇALHO */}

        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              Validação de Doações
            </Text>

            <Text style={styles.headerSubtitle}>
              Analise e gerencie as doações recebidas
            </Text>
          </View>

          <Pressable
            style={styles.refreshButton}
            onPress={() => carregarDoacoes(true)}
          >
            <MaterialCommunityIcons
              name="refresh"
              size={23}
              color={CORES.azul}
            />
          </Pressable>
        </View>

        {/* AVISO */}

        <View style={styles.infoBanner}>
          <MaterialCommunityIcons
            name="shield-check-outline"
            size={22}
            color={CORES.azul}
          />

          <Text style={styles.infoBannerText}>
            Confirme os dados da doação antes de aprovar. Somente gestores
            autorizados podem validar registros do seu hemocentro.
          </Text>
        </View>

        {/* FILTROS */}

        <Text style={styles.sectionTitle}>
          Doações registradas
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {[
            { label: "Pendentes", value: "Pendente" },
            { label: "Confirmadas", value: "Confirmada" },
            { label: "Rejeitadas", value: "Rejeitada" },
          ].map((filtro) => (
            <Pressable
              key={filtro.value}
              style={[
                styles.filterButton,
                statusFiltro === filtro.value &&
                  styles.filterButtonActive,
              ]}
              onPress={() => setStatusFiltro(filtro.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  statusFiltro === filtro.value &&
                    styles.filterTextActive,
                ]}
              >
                {filtro.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* LISTA */}

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>
            {statusFiltro === "Pendente"
              ? "Aguardando validação"
              : statusFiltro === "Confirmada"
                ? "Doações confirmadas"
                : "Doações rejeitadas"}
          </Text>

          <Text style={styles.quantityText}>
            {doacoes.length} registro(s)
          </Text>
        </View>

        {loading ? (
          <View style={styles.centerContent}>
            <ActivityIndicator
              size="large"
              color={CORES.vermelho}
            />

            <Text style={styles.loadingText}>
              Carregando doações...
            </Text>
          </View>
        ) : erro ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="cloud-alert-outline"
              size={42}
              color={CORES.vermelho}
            />

            <Text style={styles.emptyTitle}>
              Erro ao carregar
            </Text>

            <Text style={styles.emptyText}>
              {erro}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => carregarDoacoes()}
            >
              <Text style={styles.retryButtonText}>
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : doacoes.length > 0 ? (
          doacoes.map(renderDoacao)
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name={
                statusFiltro === "Pendente"
                  ? "clipboard-check-outline"
                  : "file-search-outline"
              }
              size={48}
              color="#94A3B8"
            />

            <Text style={styles.emptyTitle}>
              Nenhuma doação encontrada
            </Text>

            <Text style={styles.emptyText}>
              {statusFiltro === "Pendente"
                ? "Não existem doações aguardando validação."
                : `Não existem doações com status ${statusFiltro.toLowerCase()}.`}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* MODAL DE REJEIÇÃO */}

      <Modal
        visible={modalVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!processando) setModalVisivel(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalIcon}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={30}
                color={CORES.vermelho}
              />
            </View>

            <Text style={styles.modalTitle}>
              Rejeitar doação
            </Text>

            <Text style={styles.modalDescription}>
              Informe o motivo da rejeição para registrar no histórico.
            </Text>

            <TextInput
              style={styles.reasonInput}
              placeholder="Digite o motivo da rejeição..."
              placeholderTextColor="#94A3B8"
              value={motivoRejeicao}
              onChangeText={setMotivoRejeicao}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />

            <Text style={styles.characterCount}>
              {motivoRejeicao.length}/500
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelButton}
                disabled={processando}
                onPress={() => setModalVisivel(false)}
              >
                <Text style={styles.modalCancelText}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                style={styles.modalConfirmButton}
                disabled={processando}
                onPress={rejeitarDoacao}
              >
                {processando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmText}>
                    Confirmar rejeição
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// -------------------------------------------------
// ESTILOS
// -------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CORES.fundo,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: CORES.azul,
  },

  headerSubtitle: {
    fontSize: 13,
    color: CORES.secundario,
    marginTop: 5,
  },

  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: CORES.branco,
    borderWidth: 1,
    borderColor: CORES.borda,
    justifyContent: "center",
    alignItems: "center",
  },

  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1F8",
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
  },

  infoBannerText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
    color: CORES.azul,
    marginLeft: 10,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: CORES.azul,
  },

  filters: {
    gap: 9,
    paddingVertical: 14,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: CORES.branco,
    borderWidth: 1,
    borderColor: CORES.borda,
  },

  filterButtonActive: {
    backgroundColor: CORES.vermelho,
    borderColor: CORES.vermelho,
  },

  filterText: {
    fontSize: 13,
    fontWeight: "700",
    color: CORES.secundario,
  },

  filterTextActive: {
    color: CORES.branco,
  },

  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  quantityText: {
    fontSize: 12,
    fontWeight: "600",
    color: CORES.secundario,
  },

  doacaoCard: {
    backgroundColor: CORES.branco,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: CORES.borda,
    elevation: 1,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#EAF1F8",
    justifyContent: "center",
    alignItems: "center",
  },

  doadorInfo: {
    flex: 1,
    marginLeft: 11,
  },

  nomeDoador: {
    fontSize: 14,
    fontWeight: "800",
    color: CORES.azul,
  },

  idDoacao: {
    fontSize: 11,
    color: CORES.secundario,
    marginTop: 4,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF4E5",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: CORES.amarelo,
    marginRight: 5,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
    color: CORES.amarelo,
  },

  divisor: {
    height: 1,
    backgroundColor: CORES.borda,
    marginVertical: 15,
  },

  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 18,
  },

  infoItem: {
    width: "50%",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  infoLabel: {
    fontSize: 10,
    color: CORES.secundario,
  },

  infoValue: {
    fontSize: 12,
    fontWeight: "700",
    color: CORES.texto,
    marginTop: 3,
  },

  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },

  rejectButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F1C6CC",
    backgroundColor: "#FFF7F8",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },

  rejectButtonText: {
    color: CORES.vermelho,
    fontSize: 13,
    fontWeight: "800",
  },

  approveButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: CORES.vermelho,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },

  approveButtonText: {
    color: CORES.branco,
    fontSize: 13,
    fontWeight: "800",
  },

  rejectionInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFF1F2",
    padding: 11,
    borderRadius: 10,
    marginTop: 15,
    gap: 7,
  },

  rejectionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: CORES.vermelho,
  },

  centerContent: {
    paddingVertical: 45,
    alignItems: "center",
  },

  loadingText: {
    marginTop: 12,
    color: CORES.secundario,
    fontSize: 13,
  },

  emptyState: {
    backgroundColor: CORES.branco,
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    marginTop: 8,
    borderWidth: 1,
    borderColor: CORES.borda,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: CORES.azul,
    marginTop: 12,
  },

  emptyText: {
    fontSize: 12,
    lineHeight: 19,
    color: CORES.secundario,
    textAlign: "center",
    marginTop: 7,
  },

  retryButton: {
    backgroundColor: CORES.vermelho,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 16,
  },

  retryButtonText: {
    color: CORES.branco,
    fontSize: 13,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 22,
  },

  modalContainer: {
    width: "100%",
    backgroundColor: CORES.branco,
    borderRadius: 22,
    padding: 22,
  },

  modalIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: "#FCECEF",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 13,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: CORES.azul,
    textAlign: "center",
  },

  modalDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: CORES.secundario,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 17,
  },

  reasonInput: {
    minHeight: 115,
    borderWidth: 1,
    borderColor: CORES.borda,
    borderRadius: 12,
    padding: 13,
    fontSize: 13,
    color: CORES.texto,
    backgroundColor: "#FAFBFC",
  },

  characterCount: {
    textAlign: "right",
    color: CORES.secundario,
    fontSize: 10,
    marginTop: 5,
  },

  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },

  modalCancelButton: {
    flex: 1,
    height: 45,
    borderRadius: 11,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },

  modalCancelText: {
    fontSize: 12,
    fontWeight: "700",
    color: CORES.secundario,
  },

  modalConfirmButton: {
    flex: 1.5,
    height: 45,
    borderRadius: 11,
    backgroundColor: CORES.vermelho,
    alignItems: "center",
    justifyContent: "center",
  },

  modalConfirmText: {
    fontSize: 12,
    fontWeight: "800",
    color: CORES.branco,
  },

  buttonPressed: {
    opacity: 0.8,
  },
});
