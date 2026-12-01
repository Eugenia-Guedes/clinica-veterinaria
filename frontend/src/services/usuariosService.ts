import api from './api';
import type {
  LoginResposta,
  Usuario,
  UsuarioAtualizacao,
  UsuarioEntrada,
  UsuarioResposta,
} from '../types/usuario';

export async function login(
  email: string,
  senha: string,
): Promise<LoginResposta> {
  const { data } = await api.post<LoginResposta>('/login', { email, senha });
  return data;
}

export async function cadastrar(
  dados: UsuarioEntrada,
): Promise<UsuarioResposta> {
  const { data } = await api.post<UsuarioResposta>('/usuarios', dados);
  return data;
}

export async function listarUsuarios(signal?: AbortSignal): Promise<Usuario[]> {
  const { data } = await api.get<Usuario[]>('/usuarios', { signal });
  return data;
}

export async function atualizarUsuario(
  id: number,
  dados: UsuarioAtualizacao,
): Promise<UsuarioResposta> {
  const { data } = await api.put<UsuarioResposta>(`/usuarios/${id}`, dados);
  return data;
}

export async function excluirUsuario(id: number): Promise<void> {
  await api.delete(`/usuarios/${id}`);
}
