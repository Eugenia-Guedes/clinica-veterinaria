import { api } from './api'

export interface UsuarioPublico {
  id: number
  nome: string
  email: string
  telefone: string
  perfil: 'admin' | 'tutor'
}

interface LoginResponse {
  access_token: string
  usuario: UsuarioPublico
}

export const autenticacaoService = {
  async login(email: string, senha: string): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/login', { email, senha })
    return response.data
  },

  logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('usuario_nome')
    localStorage.removeItem('usuario_perfil')
  },
}
