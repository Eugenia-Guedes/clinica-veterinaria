import { isAxiosError } from 'axios';

const MENSAGEM_PADRAO = 'Algo deu errado. Tenta de novo.';

export function mensagemDeErro(erro: unknown): string {
  if (!isAxiosError(erro)) return MENSAGEM_PADRAO;

  // sem resposta = backend fora do ar (ou CORS/URL errada)
  if (!erro.response) {
    return 'Não deu pra falar com o servidor. Confere se o backend está rodando.';
  }

  // a API manda "erro", mas os erros de token vêm como "msg"
  const dados = erro.response.data as
    | { erro?: string; msg?: string }
    | undefined;

  return dados?.erro ?? dados?.msg ?? MENSAGEM_PADRAO;
}
