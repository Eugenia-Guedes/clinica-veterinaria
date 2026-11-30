import api from './api';
import type {
  Veterinario,
  VeterinarioAtualizacao,
  VeterinarioPayload,
} from '../types/veterinario';

/** Resposta de cadastro e atualização. */
interface RespostaVeterinario {
  mensagem: string;
  veterinario: Veterinario;
}

/** Resposta de exclusão. */
interface RespostaMensagem {
  mensagem: string;
}

const RECURSO = '/veterinarios';

/** GET /veterinarios: lista todos os veterinários. */
export async function listarVeterinarios(): Promise<Veterinario[]> {
  const { data } = await api.get<Veterinario[]>(RECURSO);
  return data;
}

/** GET /veterinarios/{id}: consulta um veterinário. */
export async function buscarVeterinario(id: number): Promise<Veterinario> {
  const { data } = await api.get<Veterinario>(`${RECURSO}/${id}`);
  return data;
}

/** POST /veterinarios: cadastra um veterinário. */
export async function cadastrarVeterinario(
  dados: VeterinarioPayload,
): Promise<RespostaVeterinario> {
  const { data } = await api.post<RespostaVeterinario>(RECURSO, dados);
  return data;
}

/** PUT /veterinarios/{id}: atualiza nome, especialidade ou ambos. */
export async function atualizarVeterinario(
  id: number,
  dados: VeterinarioAtualizacao,
): Promise<RespostaVeterinario> {
  const { data } = await api.put<RespostaVeterinario>(`${RECURSO}/${id}`, dados);
  return data;
}

/** DELETE /veterinarios/{id}: exclui um veterinário sem vínculos. */
export async function excluirVeterinario(id: number): Promise<RespostaMensagem> {
  const { data } = await api.delete<RespostaMensagem>(`${RECURSO}/${id}`);
  return data;
}
