import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { AuthContext } from './authContext';
import type { AuthContextValor } from './authContext';
import { login } from '../services/usuariosService';
import {
  definirAoExpirar,
  lerToken,
  lerUsuario,
  limparSessao,
  salvarSessao,
  salvarUsuario,
} from '../services/sessao';
import type { Usuario } from '../types/usuario';

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  // o token fica no localStorage, assim o login sobrevive ao F5
  const [usuario, setUsuario] = useState<Usuario | null>(() =>
    lerToken() ? lerUsuario() : null,
  );
  const [mensagemSessao, setMensagemSessao] = useState<string | null>(null);

  useEffect(() => {
    definirAoExpirar(() => {
      limparSessao();
      setUsuario(null);
      setMensagemSessao('Sua sessão expirou. Entra de novo pra continuar.');
    });

    return () => definirAoExpirar(null);
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await login(email, senha);

    salvarSessao(resposta.access_token, resposta.usuario);
    setUsuario(resposta.usuario);
    setMensagemSessao(null);
  }, []);

  const sair = useCallback(() => {
    limparSessao();
    setUsuario(null);
  }, []);

  const atualizarUsuarioLogado = useCallback((atualizado: Usuario) => {
    salvarUsuario(atualizado);
    setUsuario(atualizado);
  }, []);

  const limparMensagemSessao = useCallback(() => {
    setMensagemSessao(null);
  }, []);

  const valor = useMemo<AuthContextValor>(
    () => ({
      usuario,
      estaLogado: usuario !== null,
      mensagemSessao,
      entrar,
      sair,
      atualizarUsuarioLogado,
      limparMensagemSessao,
    }),
    [
      usuario,
      mensagemSessao,
      entrar,
      sair,
      atualizarUsuarioLogado,
      limparMensagemSessao,
    ],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
