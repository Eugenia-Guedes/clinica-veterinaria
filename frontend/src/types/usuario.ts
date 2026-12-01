export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string;
}

export interface UsuarioEntrada {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
}

export type UsuarioAtualizacao = Partial<UsuarioEntrada>;

export interface UsuarioResposta {
  mensagem: string;
  usuario: Usuario;
}

export interface LoginResposta {
  mensagem: string;
  access_token: string;
  usuario: Usuario;
}
