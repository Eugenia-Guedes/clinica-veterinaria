interface CamposUsuario {
  nome: string;
  email: string;
  telefone: string;
  senha?: string;
}

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// mesmos limites do back: nome 100, e-mail 120, telefone 20, senha mínimo 8
export function validarUsuario(
  campos: CamposUsuario,
  senhaObrigatoria: boolean,
): string | null {
  const { nome, email, telefone, senha = '' } = campos;

  if (!nome) return 'Preenche o nome.';
  if (nome.length > 100) return 'O nome pode ter no máximo 100 caracteres.';

  if (!email) return 'Preenche o e-mail.';
  if (!FORMATO_EMAIL.test(email)) return 'Esse e-mail não parece válido.';
  if (email.length > 120) return 'O e-mail pode ter no máximo 120 caracteres.';

  if (!telefone) return 'Preenche o telefone.';
  if (telefone.length > 20) return 'O telefone pode ter no máximo 20 caracteres.';

  if ((senhaObrigatoria || senha) && senha.length < 8) {
    return 'A senha precisa ter pelo menos 8 caracteres.';
  }

  return null;
}
