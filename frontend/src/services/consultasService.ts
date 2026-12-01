import api from './api';
import type {
  Consulta,
  ConsultaAtualizacao,
  ConsultaPayload,
  ConsultaRemarcarPayload,
  FiltrosConsulta,
  PetResumo,
} from '../types/consulta';

/** Resposta de agendamento, atualização, remarcação e cancelamento. */
export interface RespostaConsulta {
  mensagem: string;
  consulta: Consulta;
}

/** Resposta de exclusão. */
export interface RespostaMensagem {
  mensagem: string;
}

const RECURSO = '/consultas';

/** GET /consultas: lista consultas com filtros opcionais. */
export async function listarConsultas(
  filtros?: FiltrosConsulta,
): Promise<Consulta[]> {
  const params: Record<string, string | number> = {};

  if (filtros?.pet_id !== undefined) {
    params.pet_id = filtros.pet_id;
  }
  if (filtros?.veterinario_id !== undefined) {
    params.veterinario_id = filtros.veterinario_id;
  }
  if (filtros?.data) {
    params.data = filtros.data;
  }
  if (filtros?.status) {
    params.status = filtros.status;
  }

  const { data } = await api.get<Consulta[]>(RECURSO, {
    params: Object.keys(params).length > 0 ? params : undefined,
  });
  return data;
}

/** GET /consultas/{id}: busca detalhes de uma consulta. */
export async function buscarConsulta(id: number): Promise<Consulta> {
  const { data } = await api.get<Consulta>(`${RECURSO}/${id}`);
  return data;
}

/** POST /consultas: agenda uma nova consulta. */
export async function cadastrarConsulta(
  dados: ConsultaPayload,
): Promise<RespostaConsulta> {
  const { data } = await api.post<RespostaConsulta>(RECURSO, dados);
  return data;
}

/** PUT /consultas/{id}: atualiza os dados de uma consulta. */
export async function atualizarConsulta(
  id: number,
  dados: ConsultaAtualizacao,
): Promise<RespostaConsulta> {
  const { data } = await api.put<RespostaConsulta>(`${RECURSO}/${id}`, dados);
  return data;
}

/** PATCH /consultas/{id}/remarcar: remarca data e/ou hora preservando a duração. */
export async function remarcarConsulta(
  id: number,
  dados: ConsultaRemarcarPayload,
): Promise<RespostaConsulta> {
  const { data } = await api.patch<RespostaConsulta>(
    `${RECURSO}/${id}/remarcar`,
    dados,
  );
  return data;
}

/** PATCH /consultas/{id}/cancelar: cancela a consulta e libera o horário. */
export async function cancelarConsulta(id: number): Promise<RespostaConsulta> {
  const { data } = await api.patch<RespostaConsulta>(
    `${RECURSO}/${id}/cancelar`,
  );
  return data;
}

/** DELETE /consultas/{id}: exclui permanentemente uma consulta. */
export async function excluirConsulta(id: number): Promise<RespostaMensagem> {
  const { data } = await api.delete<RespostaMensagem>(`${RECURSO}/${id}`);
  return data;
}

/** GET /pets: lista os pets cadastrados para seleção e exibição nas consultas. */
export async function listarPetsParaConsulta(): Promise<PetResumo[]> {
  const { data } = await api.get<PetResumo[]>('/pets');
  return data;
}
