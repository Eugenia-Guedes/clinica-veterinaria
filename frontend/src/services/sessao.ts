import api from './api';
import type { Usuario } from '../types/usuario';

const CHAVE_TOKEN = 'clinica_token';
const CHAVE_USUARIO = 'clinica_usuario';

export function lerToken(): string | null {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function lerUsuario(): Usuario | null {
  try {
    const texto = localStorage.getItem(CHAVE_USUARIO);
    return texto ? (JSON.parse(texto) as Usuario) : null;
  } catch {
    return null;
  }
}

export function salvarUsuario(usuario: Usuario) {
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export function salvarSessao(token: string, usuario: Usuario) {
  localStorage.setItem(CHAVE_TOKEN, token);
  salvarUsuario(usuario);
}

export function limparSessao() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
}

let aoExpirar: (() => void) | null = null;

export function definirAoExpirar(funcao: (() => void) | null) {
  aoExpirar = funcao;
}

// registrado aqui, fora do React, pra já valer na primeira chamada das páginas
api.interceptors.request.use((config) => {
  const token = lerToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (resposta) => resposta,
  (erro) => {
    const status = erro.response?.status;
    const url: string = erro.config?.url ?? '';
    const ehLogin = url.includes('/login');

    // token vencido dá 401 e token zoado dá 422: nos dois volta pro login
    const tokenRuim = status === 401 || status === 422;

    // conta sumiu (banco recriado, por exemplo): a sessão guardada não vale mais
    const contaSumiu =
      status === 404 &&
      url.includes('/usuarios') &&
      erro.response?.data?.erro === 'Usuário não encontrado';

    if (!ehLogin && lerToken() && (tokenRuim || contaSumiu)) {
      aoExpirar?.();
    }

    return Promise.reject(erro);
  },
);
