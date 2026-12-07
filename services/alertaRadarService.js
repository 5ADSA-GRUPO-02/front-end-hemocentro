
import api from './api';

// Listar alertas do hemocentro autenticado
export async function listarAlertasRadar() {
  const response = await api.get('/hemocentro/alertas-radar');
  return response.data;
}

// Emitir um novo alerta
export async function emitirAlertaRadar(dados) {
  const response = await api.post('/hemocentro/alertas-radar', dados);
  return response.data;
}

// Atualizar status de um alerta
export async function atualizarStatusAlertaRadar(alertaId, novoStatus) {
  const response = await api.patch(
    `/hemocentro/alertas-radar/${alertaId}/status`,
    null,
    {
      params: {
        novo_status: novoStatus,
      },
    }
  );

  return response.data;
}
