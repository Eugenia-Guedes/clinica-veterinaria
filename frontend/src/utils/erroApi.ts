import { isAxiosError } from 'axios';

/** Formato das respostas de erro da API Flask: { "erro": "mensagem" }. */
interface RespostaErroApi {
  erro?: string;
}

/**
 * Converte qualquer erro de uma chamada à API em uma mensagem
 * pronta para exibir ao usuário.
 *
 * Ordem de prioridade:
 * 1. Sem resposta do servidor (API desligada, rede, tempo esgotado).
 * 2. Mensagem enviada pelo backend no campo "erro".
 * 3. Mensagem padrão informada por quem chamou.
 */
export function obterMensagemErro(
  erro: unknown,
  mensagemPadrao: string,
): string {
  if (isAxiosError<RespostaErroApi>(erro)) {
    if (!erro.response) {
      return 'Não foi possível conectar ao servidor. Verifique se a API está em execução.';
    }

    const mensagem = erro.response.data?.erro;

    if (typeof mensagem === 'string' && mensagem.trim()) {
      return mensagem;
    }
  }

  return mensagemPadrao;
}
