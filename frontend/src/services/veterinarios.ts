import { api } from './api'
import type {
  Veterinario,
  VeterinarioPayload,
  VeterinarioResposta,
  MensagemResposta,
} from '../types/veterinario'

export const veterinariosService = {
  async listar(): Promise<Veterinario[]> {
    const response = await api.get<Veterinario[]>('/veterinarios')
    return response.data
  },

  async buscar(id: number): Promise<Veterinario> {
    const response = await api.get<Veterinario>(`/veterinarios/${id}`)
    return response.data
  },

  async cadastrar(dados: VeterinarioPayload): Promise<VeterinarioResposta> {
    const response = await api.post<VeterinarioResposta>('/veterinarios', dados)
    return response.data
  },

  async atualizar(
    id: number,
    dados: Partial<VeterinarioPayload>,
  ): Promise<VeterinarioResposta> {
    const response = await api.put<VeterinarioResposta>(
      `/veterinarios/${id}`,
      dados,
    )
    return response.data
  },

  async excluir(id: number): Promise<MensagemResposta> {
    const response = await api.delete<MensagemResposta>(`/veterinarios/${id}`)
    return response.data
  },
}