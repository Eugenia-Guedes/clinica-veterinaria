import { createContext } from 'react';
import type { Usuario } from '../types/usuario';

export interface AuthContextValor {
  usuario: Usuario | null;
  estaLogado: boolean;
  mensagemSessao: string | null;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
  atualizarUsuarioLogado: (usuario: Usuario) => void;
  limparMensagemSessao: () => void;
}

export const AuthContext = createContext<AuthContextValor | null>(null);
