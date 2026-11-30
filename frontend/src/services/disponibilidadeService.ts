import api from './api';
import type {
  Disponibilidade,
  DisponibilidadeAtualizacao,
  DisponibilidadePayload,
} from '../types/disponibilidade';

/** Resposta de cadastro e atualização. */
interface RespostaDisponibilidade {
  mensagem: string;
  disponibilidade: Disponibilidade;
}

/** Resposta de exclusão. */
interface RespostaMensagem {
  mensagem: string;
}

const RECURSO = '/disponibilidade';

/**
 * GET /disponibilidade: lista os períodos.
 * Com veterinarioId, usa o filtro da API (?veterinario_id=).
 */
export async function listarDisponibilidades(
  veterinarioId?: number,
): Promise<Disponibilidade[]> {
  const { data } = await api.get<Disponibilidade[]>(RECURSO, {
    params:
      veterinarioId === undefined ? undefined : { veterinario_id: veterinarioId },
  });
  return data;
}

/** GET /disponibilidade/{id}: consulta um período. */
export async function buscarDisponibilidade(id: number): Promise<Disponibilidade> {
  const { data } = await api.get<Disponibilidade>(`${RECURSO}/${id}`);
  return data;
}

/** POST /disponibilidade: cadastra um período. */
export async function cadastrarDisponibilidade(
  dados: DisponibilidadePayload,
): Promise<RespostaDisponibilidade> {
  const { data } = await api.post<RespostaDisponibilidade>(RECURSO, dados);
  return data;
}

/** PUT /disponibilidade/{id}: atualiza um período. */
export async function atualizarDisponibilidade(
  id: number,
  dados: DisponibilidadeAtualizacao,
): Promise<RespostaDisponibilidade> {
  const { data } = await api.put<RespostaDisponibilidade>(`${RECURSO}/${id}`, dados);
  return data;
}

/** DELETE /disponibilidade/{id}: exclui um período. */
export async function excluirDisponibilidade(id: number): Promise<RespostaMensagem> {
  const { data } = await api.delete<RespostaMensagem>(`${RECURSO}/${id}`);
  return data;
}
