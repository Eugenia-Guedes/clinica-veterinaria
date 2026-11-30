import { api } from '../../../services/api'
import type {
  Disponibilidade,
  DisponibilidadePayload,
  DisponibilidadeResposta,
} from '../types/disponibilidade'

export const disponibilidadeService = {
  async listar(veterinarioId?: number): Promise<Disponibilidade[]> {
    const response = await api.get<Disponibilidade[]>('/disponibilidade', {
      params: veterinarioId !== undefined ? { veterinario_id: veterinarioId } : {},
    })
    return response.data
  },

  async buscar(id: number): Promise<Disponibilidade> {
    const response = await api.get<Disponibilidade>(`/disponibilidade/${id}`)
    return response.data
  },

  async cadastrar(
    dados: DisponibilidadePayload,
  ): Promise<DisponibilidadeResposta> {
    const response = await api.post<DisponibilidadeResposta>(
      '/disponibilidade',
      dados,
    )
    return response.data
  },

  async atualizar(
    id: number,
    dados: Partial<DisponibilidadePayload>,
  ): Promise<DisponibilidadeResposta> {
    const response = await api.put<DisponibilidadeResposta>(
      `/disponibilidade/${id}`,
      dados,
    )
    return response.data
  },

  async excluir(id: number): Promise<{ mensagem: string }> {
    const response = await api.delete<{ mensagem: string }>(
      `/disponibilidade/${id}`,
    )
    return response.data
  },
}
