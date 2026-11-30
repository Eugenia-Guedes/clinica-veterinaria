/**
 * Tipos do módulo de Disponibilidade.
 * Espelham o contrato da API Flask.
 */

/**
 * Dias aceitos pela API, sem acento.
 * Domingo é sempre dia de folga e, por isso, não faz parte do tipo.
 */
export type DiaSemana =
  | 'segunda'
  | 'terca'
  | 'quarta'
  | 'quinta'
  | 'sexta'
  | 'sabado';

/** Dias na ordem da semana, com o texto exibido ao usuário. */
export const DIAS_SEMANA: ReadonlyArray<{ valor: DiaSemana; rotulo: string }> = [
  { valor: 'segunda', rotulo: 'Segunda-feira' },
  { valor: 'terca', rotulo: 'Terça-feira' },
  { valor: 'quarta', rotulo: 'Quarta-feira' },
  { valor: 'quinta', rotulo: 'Quinta-feira' },
  { valor: 'sexta', rotulo: 'Sexta-feira' },
  { valor: 'sabado', rotulo: 'Sábado' },
];

/** Converte o valor técnico ("terca") no texto de interface ("Terça-feira"). */
export function rotuloDia(valor: string): string {
  return DIAS_SEMANA.find((dia) => dia.valor === valor)?.rotulo ?? valor;
}

/** Posição do dia na semana, usada para ordenar os períodos. */
export function ordemDia(valor: string): number {
  const indice = DIAS_SEMANA.findIndex((dia) => dia.valor === valor);
  return indice === -1 ? DIAS_SEMANA.length : indice;
}

/** Disponibilidade como retornada pela API. */
export interface Disponibilidade {
  id: number;
  veterinario_id: number;
  dia_semana: DiaSemana;
  /** Formato HH:MM. */
  hora_inicio: string;
  /** Formato HH:MM. */
  hora_fim: string;
}

/** Dados enviados no cadastro (POST /disponibilidade). */
export interface DisponibilidadePayload {
  veterinario_id: number;
  dia_semana: DiaSemana;
  hora_inicio: string;
  hora_fim: string;
}

/** Dados enviados na atualização (PUT /disponibilidade/{id}). */
export type DisponibilidadeAtualizacao = Partial<DisponibilidadePayload>;
