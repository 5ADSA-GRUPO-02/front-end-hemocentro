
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
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../services/api";
import { useFeedback } from "../../contexts/FeedbackContext";

let router;

try {
  router = require("expo-router").router;
} catch {
  router = {
    back: () => {},
  };
}

const TIPOS_SANGUINEOS = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
];

const GRAUS_URGENCIA = [
  "Crítico", "Alto", "Moderado",
];

const DURACOES = [
  "6 horas", "12 horas", "24 horas", "48 horas", "72 horas",
];

const FORMULARIO_INICIAL = {
  tipo_sanguineo_alvo: "O-",
  grau_urgencia: "Crítico",
  raio_km: "30",
  mensagem: "",
  duracao: "24 horas",
};

export default function AlertasRadarScreen() {
  const { mostrarFeedback } = useFeedback();
  const [alertas, setAlertas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);
  const [filtroAtivo, setFiltroAtivo] = useState("Total");
  const [alertaEmEdicao, setAlertaEmEdicao] = useState(null);

  // Carregar alertas do backend
  const carregarAlertas = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await api.get("/hemocentro/alertas-radar");

      if (Array.isArray(response.data)) {
        const mapeados = response.data.map((alerta) => ({
          ...alerta,
          id: String(alerta.id),
          status_alerta: alerta.status_alerta || "Ativo",
          total_destinatarios: alerta.total_destinatarios || 0,
          total_agendamentos_gerados:
            alerta.total_agendamentos_gerados || 0,
          total_doacoes_efetivadas:
            alerta.total_doacoes_efetivadas || 0,
        }));

        setAlertas(mapeados);
      } else {
        setAlertas([]);
      }
    } catch (error) {
      console.warn(
        "Erro ao carregar alertas:",
        error?.response?.data || error?.message
      );

      mostrarFeedback({
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Não foi possível carregar os alertas do Radar.",
        textoBotao: "Entendi",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mostrarFeedback]);

  useEffect(() => {
    carregarAlertas();
  }, [carregarAlertas]);

  // Atualizar campo do formulário
  const atualizarFormulario = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };


// Abrir formulário para criar um novo alerta
const abrirModal = () => {
  setAlertaEmEdicao(null);
  setFormulario({ ...FORMULARIO_INICIAL });
  setModalVisible(true);
};

// Abrir formulário para editar um alerta existente
const abrirModalEdicao = (alerta) => {
  setAlertaEmEdicao(alerta);

  setFormulario({
    tipo_sanguineo_alvo: alerta.tipo_sanguineo_alvo,
    grau_urgencia: alerta.grau_urgencia,
    raio_km: String(alerta.raio_km),
    mensagem: alerta.mensagem || "",
    duracao: alerta.duracao,
  });

  setModalVisible(true);
};

  // Fechar formulário
const fecharModal = () => {
  if (salvando) return;

  setModalVisible(false);
  setAlertaEmEdicao(null);
  setFormulario({ ...FORMULARIO_INICIAL });
};


const handleEmitirAlerta = async () => {
  const raio = Number(formulario.raio_km);

  if (!formulario.mensagem.trim()) {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Atenção",
      mensagem: "Informe a mensagem do alerta.",
      textoBotao: "Entendi",
    });
    return;
  }

  if (!Number.isInteger(raio) || raio <= 0) {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Atenção",
      mensagem: "Informe um raio de alcance válido em quilômetros.",
      textoBotao: "Entendi",
    });
    return;
  }

  const dados = {
    tipo_sanguineo_alvo: formulario.tipo_sanguineo_alvo,
    grau_urgencia: formulario.grau_urgencia,
    raio_km: raio,
    mensagem: formulario.mensagem.trim(),
    duracao: formulario.duracao,
  };

  setSalvando(true);

  try {
    if (alertaEmEdicao) {
      // Atualizar alerta existente
      await api.put(
        `/hemocentro/alertas-radar/${alertaEmEdicao.id}`,
        dados
      );
    } else {
      // Criar novo alerta
      await api.post("/hemocentro/alertas-radar", dados);
    }

    setModalVisible(false);
    setFormulario({ ...FORMULARIO_INICIAL });

    const estavaEditando = !!alertaEmEdicao;

    setAlertaEmEdicao(null);

    mostrarFeedback({
      tipo: "sucesso",
      titulo: "Sucesso",
      mensagem: estavaEditando
        ? "Alerta atualizado com sucesso!"
        : "Alerta emitido com sucesso!",
      textoBotao: "Concluir",
    });

    await carregarAlertas();

  } catch (error) {
    console.warn(
      "Erro ao salvar alerta:",
      error?.response?.data || error?.message
    );

    const detalhe = error?.response?.data?.detail;

    const mensagemErro = Array.isArray(detalhe)
      ? detalhe.map((item) => item.msg).join("\n")
      : detalhe || "Não foi possível salvar o alerta. Tente novamente.";

    mostrarFeedback({
      tipo: "erro",
      titulo: alertaEmEdicao
        ? "Erro ao atualizar alerta"
        : "Erro ao emitir alerta",
      mensagem: String(mensagemErro),
      textoBotao: "Entendi",
    });

  } finally {
    setSalvando(false);
  }
};


  // Encerrar alerta
  const handleEncerrarAlerta = (alerta) => {
    mostrarFeedback({
      tipo: "alerta",
      titulo: "Encerrar alerta",
      mensagem: `Deseja realmente encerrar o alerta para ${alerta.tipo_sanguineo_alvo}?`,
      textoBotao: "Encerrar",
      textoBotaoCancelar: "Cancelar",
      onConfirm: async () => {
        try {
          await api.patch(
            `/hemocentro/alertas-radar/${alerta.id}/status`,
            null,
            {
              params: {
                novo_status: "Encerrado",
              },
            }
          );

          setAlertas((anteriores) =>
            anteriores.map((item) =>
              item.id === alerta.id
                ? { ...item, status_alerta: "Encerrado" }
                : item
            )
          );

          mostrarFeedback({
            tipo: "sucesso",
            titulo: "Sucesso",
            mensagem: "Alerta encerrado com sucesso.",
            textoBotao: "Concluir",
          });
        } catch (error) {
          console.warn(
            "Erro ao encerrar alerta:",
            error?.response?.data || error?.message
          );

          mostrarFeedback({
            tipo: "erro",
            titulo: "Erro",
            mensagem: "Não foi possível encerrar o alerta.",
            textoBotao: "Entendi",
          });
        }
      },
    });
  };

  const handleVoltar = () => {
    if (router?.back) {
      router.back();
    }
  };

  // Formatar data
  const formatarData = (data) => {
    if (!data) return "Data não informada";

    try {
      return new Date(data).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Data não informada";
    }
  };

  const obterCorUrgencia = (grau) => {
    const valor = String(grau || "").toLowerCase();

    if (valor.includes("crítico") || valor.includes("critico")) {
      return {
        fundo: "#FDECEC",
        texto: "#C62828",
      };
    }

    if (valor.includes("alto")) {
      return {
        fundo: "#FFF3E0",
        texto: "#E67E22",
      };
    }

    return {
      fundo: "#E8F1FB",
      texto: "#1D65A6",
    };
  };

  const alertasAtivos = alertas.filter(
    (a) => String(a.status_alerta).toLowerCase() === "ativo"
  );

  const alertasEncerrados = alertas.filter(
    (a) => String(a.status_alerta).toLowerCase() !== "ativo"
  );

  const alertasFiltrados =
  filtroAtivo === "Ativos"
    ? alertasAtivos
    : filtroAtivo === "Encerrados"
    ? alertasEncerrados
    : alertas;

  // Card de alerta

  // Card de alerta
  const renderizarAlerta = (alerta) => {
    const isAtivo =
      String(alerta.status_alerta).toLowerCase() === "ativo";

    const corUrgencia = obterCorUrgencia(alerta.grau_urgencia);

    return (
      <View key={alerta.id} style={styles.alertCard}>
        {/* Cabeçalho */}
        <View style={styles.cardHeaderRow}>
          <View style={styles.bloodTypeContainer}>
            <MaterialCommunityIcons
              name="water"
              size={20}
              color="#A72730"
            />
            <Text style={styles.bloodType}>
              {alerta.tipo_sanguineo_alvo}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isAtivo ? styles.badgeAtivo : styles.badgeEncerrado,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                isAtivo ? styles.textAtivo : styles.textEncerrado,
              ]}
            >
              {isAtivo ? "Ativo" : "Encerrado"}
            </Text>
          </View>
        </View>

        {/* Urgência */}
        <View style={styles.urgencyRow}>
          <View
            style={[
              styles.urgencyBadge,
              { backgroundColor: corUrgencia.fundo },
            ]}
          >
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={14}
              color={corUrgencia.texto}
            />
            <Text
              style={[
                styles.urgencyText,
                { color: corUrgencia.texto },
              ]}
            >
              {alerta.grau_urgencia || "Não informada"}
            </Text>
          </View>
        </View>

        {/* Mensagem */}
        <Text style={styles.messageText}>
          {alerta.mensagem}
        </Text>

        {/* Informações do alerta */}
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="map-marker-radius-outline"
              size={17}
              color="#64748B"
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Alcance</Text>
              <Text style={styles.infoValue}>
                {alerta.raio_km} km
              </Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={17}
              color="#64748B"
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Duração</Text>
              <Text style={styles.infoValue}>
                {alerta.duracao || "Não informada"}
              </Text>
            </View>
          </View>
        </View>

        {/* Resultados */}
        <View style={styles.cardDivider} />

        <Text style={styles.metricsTitle}>
          Resultados do alerta
        </Text>

        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <MaterialCommunityIcons
              name="account-group-outline"
              size={19}
              color="#64748B"
            />
            <Text style={styles.metricNumber}>
              {alerta.total_destinatarios}
            </Text>
            <Text style={styles.metricLabel}>
              Destinatários
            </Text>
          </View>

          <View style={styles.metricItem}>
            <MaterialCommunityIcons
              name="calendar-check-outline"
              size={19}
              color="#64748B"
            />
            <Text style={styles.metricNumber}>
              {alerta.total_agendamentos_gerados}
            </Text>
            <Text style={styles.metricLabel}>
              Agendamentos
            </Text>
          </View>

          <View style={styles.metricItem}>
            <MaterialCommunityIcons
              name="water-check-outline"
              size={19}
              color="#2A9D8F"
            />
            <Text style={styles.metricNumber}>
              {alerta.total_doacoes_efetivadas}
            </Text>
            <Text style={styles.metricLabel}>
              Doações
            </Text>
          </View>
        </View>

        {/* Data de emissão */}
        <View style={styles.creationDateContainer}>
          <MaterialCommunityIcons
            name="calendar-outline"
            size={14}
            color="#94A3B8"
          />
          <Text style={styles.creationDate}>
            Emitido em {formatarData(alerta.criado_em)}
          </Text>
        </View>

        
{/* Ações do alerta */}
{isAtivo && (
  <View style={styles.alertActions}>

    {/* Editar */}
    <Pressable
      style={({ pressed }) => [
        styles.editAlertButton,
        pressed && styles.buttonPressed,
      ]}
      onPress={() => abrirModalEdicao(alerta)}
    >
      <MaterialCommunityIcons
        name="pencil-outline"
        size={17}
        color="#A72730"
      />

      <Text style={styles.editAlertText}>
        Editar alerta
      </Text>
    </Pressable>

    {/* Encerrar */}
    <Pressable
      style={({ pressed }) => [
        styles.closeAlertButton,
        pressed && styles.buttonPressed,
      ]}
      onPress={() => handleEncerrarAlerta(alerta)}
    >
      <MaterialCommunityIcons
        name="close-circle-outline"
        size={17}
        color="#64748B"
      />

      <Text style={styles.closeAlertText}>
        Encerrar alerta
      </Text>
    </Pressable>

  </View>
)}
      </View>
    );
  }



  // Componente para seleção de opções
  const renderizarOpcoes = (opcoes, selecionado, aoSelecionar) => (
    <View style={styles.optionsContainer}>
      {opcoes.map((opcao) => (
        <Pressable
          key={opcao}
          onPress={() => aoSelecionar(opcao)}
          style={[
            styles.optionButton,
            selecionado === opcao && styles.optionSelected,
          ]}
        >
          <Text
            style={[
              styles.optionText,
              selecionado === opcao && styles.optionSelectedText,
            ]}
          >
            {opcao}
          </Text>
        </Pressable>
      ))}
    </View>
  );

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
            onRefresh={() => carregarAlertas(true)}
            colors={["#A72730"]}
            tintColor="#A72730"
          />
        }
      >
        {/* Cabeçalho */}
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

            <View style={styles.titleRow}>
              <Text style={styles.headerTitle}>
                Radar Inteligente
              </Text>

              {loading && !refreshing && (
                <ActivityIndicator
                  size="small"
                  color="#A72730"
                  style={{ marginLeft: 8 }}
                />
              )}
            </View>
          </View>

          <Text style={styles.headerSubtitle}>
            Gerencie os alertas de necessidade de sangue da sua unidade
          </Text>
        </View>

        {/* Resumo */}
<View style={styles.summaryContainer}>
  <Pressable
    onPress={() => setFiltroAtivo("Ativos")}
    style={({ pressed }) => [
      styles.summaryCard,
      filtroAtivo === "Ativos" && styles.summaryCardActive,
      pressed && styles.buttonPressed,
    ]}
  >
    <Text
      style={[
        styles.summaryNumber,
        filtroAtivo === "Ativos" && styles.summaryNumberActive,
      ]}
    >
      {alertasAtivos.length}
    </Text>

    <Text
      style={[
        styles.summaryLabel,
        filtroAtivo === "Ativos" && styles.summaryLabelActive,
      ]}
    >
      Ativos
    </Text>
  </Pressable>

  <Pressable
    onPress={() => setFiltroAtivo("Encerrados")}
    style={({ pressed }) => [
      styles.summaryCard,
      filtroAtivo === "Encerrados" && styles.summaryCardActive,
      pressed && styles.buttonPressed,
    ]}
  >
    <Text
      style={[
        styles.summaryNumber,
        filtroAtivo === "Encerrados" && styles.summaryNumberActive,
      ]}
    >
      {alertasEncerrados.length}
    </Text>

    <Text
      style={[
        styles.summaryLabel,
        filtroAtivo === "Encerrados" && styles.summaryLabelActive,
      ]}
    >
      Encerrados
    </Text>
  </Pressable>

  <Pressable
    onPress={() => setFiltroAtivo("Total")}
    style={({ pressed }) => [
      styles.summaryCard,
      filtroAtivo === "Total" && styles.summaryCardActive,
      pressed && styles.buttonPressed,
    ]}
  >
    <Text
      style={[
        styles.summaryNumber,
        filtroAtivo === "Total" && styles.summaryNumberActive,
      ]}
    >
      {alertas.length}
    </Text>

    <Text
      style={[
        styles.summaryLabel,
        filtroAtivo === "Total" && styles.summaryLabelActive,
      ]}
    >
      Total
    </Text>
  </Pressable>
</View>

        {/* Novo alerta */}
        <Pressable
          style={({ pressed }) => [
            styles.newAlertButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={abrirModal}
        >
          <MaterialCommunityIcons
            name="plus"
            size={21}
            color="#A72730"
            style={{ marginRight: 8 }}
          />

          <Text style={styles.newAlertText}>
            Emitir novo alerta
          </Text>
        </Pressable>

        {/* Lista */}
        <View style={styles.alertList}>
          <Text style={styles.sectionTitle}>
            Alertas emitidos
          </Text>

          {loading && alertas.length === 0 ? (
  <View style={styles.emptyContainer}>
    <ActivityIndicator size="large" color="#A72730" />
    <Text style={styles.emptyText}>
      Carregando alertas...
    </Text>
  </View>
) : alertas.length === 0 ? (
  <View style={styles.emptyContainer}>
    <MaterialCommunityIcons
      name="radar"
      size={48}
      color="#94A3B8"
    />

    <Text style={styles.emptyTitle}>
      Nenhum alerta emitido
    </Text>

    <Text style={styles.emptyText}>
      Os alertas criados pelo seu hemocentro aparecerão aqui.
    </Text>
  </View>
) : alertasFiltrados.length === 0 ? (
  <View style={styles.emptyContainer}>
    <MaterialCommunityIcons
      name="filter-outline"
      size={42}
      color="#94A3B8"
    />

    <Text style={styles.emptyTitle}>
      Nenhum alerta encontrado
    </Text>

    <Text style={styles.emptyText}>
      Não existem alertas com o filtro "{filtroAtivo}".
    </Text>
  </View>
) : (
  alertasFiltrados.map(renderizarAlerta)
)}
        </View>
      </ScrollView>

      {/* Modal de emissão de alerta */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={fecharModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
               <Text style={styles.modalTitle}>
  {alertaEmEdicao ? "Editar alerta" : "Novo alerta"}
</Text>

<Text style={styles.modalSubtitle}>
  {alertaEmEdicao
    ? "Atualize as informações do alerta"
    : "Configure o alerta do Radar Inteligente"}
</Text>
              </View>

              <Pressable
                onPress={fecharModal}
                disabled={salvando}
                style={styles.modalCloseButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#1D3557"
                />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Tipo sanguíneo */}
              <Text style={styles.fieldLabel}>
                Tipo sanguíneo alvo
              </Text>

              {renderizarOpcoes(
                TIPOS_SANGUINEOS,
                formulario.tipo_sanguineo_alvo,
                (valor) =>
                  atualizarFormulario("tipo_sanguineo_alvo", valor)
              )}

              {/* Urgência */}
              <Text style={styles.fieldLabel}>
                Grau de urgência
              </Text>

              {renderizarOpcoes(
                GRAUS_URGENCIA,
                formulario.grau_urgencia,
                (valor) =>
                  atualizarFormulario("grau_urgencia", valor)
              )}

              {/* Raio */}
              <Text style={styles.fieldLabel}>
                Raio de alcance (km)
              </Text>

              <TextInput
                style={styles.textInput}
                value={formulario.raio_km}
                onChangeText={(valor) =>
                  atualizarFormulario(
                    "raio_km",
                    valor.replace(/[^0-9]/g, "")
                  )
                }
                placeholder="Ex.: 30"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
              />

              {/* Duração */}
              <Text style={styles.fieldLabel}>
                Duração do alerta
              </Text>

              {renderizarOpcoes(
                DURACOES,
                formulario.duracao,
                (valor) => atualizarFormulario("duracao", valor)
              )}

              {/* Mensagem */}
              <Text style={styles.fieldLabel}>
                Mensagem do alerta
              </Text>

              <TextInput
                style={[styles.textInput, styles.messageInput]}
                value={formulario.mensagem}
                onChangeText={(valor) =>
                  atualizarFormulario("mensagem", valor)
                }
                placeholder="Ex.: Precisamos de doadores O- com urgência!"
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                maxLength={500}
              />

              <Text style={styles.characterCount}>
                {formulario.mensagem.length}/500
              </Text>

              {/* Botões */}
              <Pressable
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && styles.buttonPressed,
                  salvando && { opacity: 0.7 },
                ]}
                onPress={handleEmitirAlerta}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <MaterialCommunityIcons
  name={alertaEmEdicao ? "content-save-outline" : "send"}
  size={19}
  color="#FFFFFF"
/>

<Text style={styles.submitButtonText}>
  {alertaEmEdicao ? "Salvar alterações" : "Emitir alerta"}
</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={fecharModal}
                disabled={salvando}
              >
                <Text style={styles.cancelButtonText}>
                  Cancelar
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    paddingBottom: 30,
  },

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
    marginRight: 14,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },

  headerTitle: {
    fontSize: 23,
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

summaryContainer: {
  flexDirection: "row",
  gap: 9,
  marginBottom: 18,
},

summaryCard: {
  flex: 1,
  backgroundColor: "#FFFFFF",
  borderRadius: 12,
  paddingVertical: 11,
  alignItems: "center",
  borderWidth: 1,
  borderColor: "#E8ECF1",
},

summaryCardActive: {
  backgroundColor: "#FCEEEF",
  borderColor: "#A72730",
},

summaryNumber: {
  fontSize: 21,
  fontWeight: "700",
  color: "#1D3557",
},

summaryNumberActive: {
  color: "#A72730",
},

summaryLabel: {
  fontSize: 11,
  fontWeight: "600",
  color: "#64748B",
  marginTop: 2,
},

summaryLabelActive: {
  color: "#A72730",
  fontWeight: "700",
},

  newAlertButton: {
    width: "100%",
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#A72730",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },

  newAlertText: {
    color: "#A72730",
    fontSize: 16,
    fontWeight: "700",
  },

  alertList: {
    gap: 12,
  },

  sectionTitle: {
   fontSize: 17,
  fontWeight: "700",
  color: "#1D3557",
  marginBottom: 2,
  },

  alertCard: {
   backgroundColor: "#FFFFFF",
  borderRadius: 14,
  padding: 15,
  borderWidth: 1,
  borderColor: "#E8ECF1",
  marginBottom: 0,
  },

cardHeaderRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
},

bloodTypeContainer: {
  flexDirection: "row",
  alignItems: "center",
  gap: 6,
},

bloodType: {
  fontSize: 20,
  fontWeight: "800",
  color: "#1D3557",
},

statusBadge: {
  paddingHorizontal: 9,
  paddingVertical: 4,
  borderRadius: 7,
},

badgeAtivo: {
  backgroundColor: "#E6F7F2",
},

badgeEncerrado: {
  backgroundColor: "#F1F5F9",
},

statusBadgeText: {
  fontSize: 11,
  fontWeight: "700",
},

textAtivo: {
  color: "#2A9D8F",
},

textEncerrado: {
  color: "#64748B",
},

urgencyRow: {
  flexDirection: "row",
  marginTop: 10,
  marginBottom: 9,
},

urgencyBadge: {
  flexDirection: "row",
  alignItems: "center",
  gap: 5,
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 6,
},

urgencyText: {
  fontSize: 11,
  fontWeight: "700",
},

messageText: {
  fontSize: 13,
  lineHeight: 19,
  color: "#475569",
  marginBottom: 13,
},

infoGrid: {
  flexDirection: "row",
  gap: 9,
},

infoItem: {
  flex: 1,
  flexDirection: "row",
  alignItems: "center",
  gap: 7,
  backgroundColor: "#F8FAFC",
  borderRadius: 9,
  paddingVertical: 9,
  paddingHorizontal: 9,
},

infoTextContainer: {
  flex: 1,
},

infoLabel: {
  fontSize: 10,
  color: "#94A3B8",
  fontWeight: "500",
},

infoValue: {
  fontSize: 12,
  color: "#1D3557",
  fontWeight: "700",
  marginTop: 2,
},

cardDivider: {
  height: 1,
  backgroundColor: "#EDF0F4",
  marginVertical: 13,
},

metricsTitle: {
  fontSize: 12,
  color: "#64748B",
  fontWeight: "700",
  marginBottom: 12,
},

metricsRow: {
  flexDirection: "row",
  justifyContent: "space-between",
},

metricItem: {
  flex: 1,
  alignItems: "center",
  gap: 3,
},

metricNumber: {
  fontSize: 18,
  fontWeight: "800",
  color: "#1D3557",
},

metricLabel: {
  fontSize: 10,
  color: "#64748B",
  fontWeight: "500",
  textAlign: "center",
},

  creationDate: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 16,
  },


  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 5,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D3557",
    marginTop: 12,
  },

  emptyText: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 7,
    lineHeight: 19,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },

  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 25,
    maxHeight: "92%",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#1D3557",
  },

  modalSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },

  modalCloseButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#F4F7FA",
    justifyContent: "center",
    alignItems: "center",
  },

  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1D3557",
    marginBottom: 10,
    marginTop: 15,
  },

  optionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  optionButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F4F7FA",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  optionSelected: {
    backgroundColor: "#FCEEEF",
    borderColor: "#A72730",
  },

  optionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },

  optionSelectedText: {
    color: "#A72730",
    fontWeight: "800",
  },

  textInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#1D3557",
  },

  messageInput: {
    height: 105,
    paddingTop: 12,
  },

  characterCount: {
    textAlign: "right",
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 5,
  },

  submitButton: {
    height: 52,
    backgroundColor: "#A72730",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 9,
    marginTop: 22,
  },

  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },

  cancelButton: {
    height: 46,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },

  cancelButtonText: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "700",
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  creationDateContainer: {
  flexDirection: "row",
  alignItems: "center",
  gap: 5,
  marginTop: 13,
},

creationDate: {
  fontSize: 10,
  color: "#94A3B8",
},

closeAlertButton: {
  flex: 1,
  height: 42,
  backgroundColor: "#F8FAFC",
  borderRadius: 9,
  borderWidth: 1,
  borderColor: "#E8ECF1",
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  gap: 6,
},

closeAlertText: {
  fontSize: 12,
  fontWeight: "700",
  color: "#64748B",
},
alertActions: {
  flexDirection: "row",
  gap: 9,
  marginTop: 12,
},

editAlertButton: {
  flex: 1,
  height: 42,
  backgroundColor: "#FCEEEF",
  borderRadius: 9,
  borderWidth: 1,
  borderColor: "#E8C4C7",
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  gap: 6,
},

editAlertText: {
  fontSize: 12,
  fontWeight: "700",
  color: "#A72730",
},
});
