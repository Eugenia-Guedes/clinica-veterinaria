/**
 * Tipos do módulo de Consultas e Agendamentos.
 * Espelham o contrato da API Flask (docs/consultas.yaml).
 */

import type { DiaSemana } from './disponibilidade';

export type StatusConsulta =
  | 'Agendada'
  | 'Remarcada'
  | 'Cancelada'
  | 'Realizada';

export type DuracaoConsulta = 30 | 45 | 60;

export const STATUS_CONSULTA: ReadonlyArray<{
  valor: StatusConsulta;
  rotulo: string;
  cor: 'info' | 'warning' | 'error' | 'success';
}> = [
  { valor: 'Agendada', rotulo: 'Agendada', cor: 'info' },
  { valor: 'Remarcada', rotulo: 'Remarcada', cor: 'warning' },
  { valor: 'Realizada', rotulo: 'Realizada', cor: 'success' },
  { valor: 'Cancelada', rotulo: 'Cancelada', cor: 'error' },
];

export const DURACOES_CONSULTA: ReadonlyArray<{
  valor: DuracaoConsulta;
  rotulo: string;
}> = [
  { valor: 30, rotulo: '30 minutos' },
  { valor: 45, rotulo: '45 minutos' },
  { valor: 60, rotulo: '60 minutos' },
];

export const LIMITE_MOTIVO = 255;

/** Consulta como retornada pela API. */
export interface Consulta {
  id: number;
  pet_id: number;
  veterinario_id: number;
  /** Formato AAAA-MM-DD. */
  data: string;
  /** Formato HH:MM. */
  hora: string;
  duracao_minutos: DuracaoConsulta;
  /** Calculado pela API no formato HH:MM. */
  hora_fim: string;
  motivo: string | null;
  status: StatusConsulta;
}

/** Dados enviados no agendamento (POST /consultas). */
export interface ConsultaPayload {
  pet_id: number;
  veterinario_id: number;
  data: string;
  hora: string;
  duracao_minutos?: DuracaoConsulta;
  motivo?: string | null;
}

/** Dados enviados na atualização completa ou parcial (PUT /consultas/{id}). */
export interface ConsultaAtualizacao {
  pet_id?: number;
  veterinario_id?: number;
  data?: string;
  hora?: string;
  duracao_minutos?: DuracaoConsulta;
  motivo?: string | null;
  status?: StatusConsulta;
}

/** Dados enviados na remarcação (PATCH /consultas/{id}/remarcar). */
export interface ConsultaRemarcarPayload {
  data?: string;
  hora?: string;
}

/** Filtros opcionais da listagem (GET /consultas). */
export interface FiltrosConsulta {
  pet_id?: number;
  veterinario_id?: number;
  data?: string;
  status?: StatusConsulta;
}

/** Resumo de Pet retornado por GET /pets para seleção e exibição em consultas. */
export interface PetResumo {
  id: number;
  nome: string;
  especie: string;
  raca: string | null;
  sexo: string;
  data_nascimento: string | null;
  usuario_id: number;
}

const DIAS_POR_INDICE_JS: ReadonlyArray<DiaSemana | 'domingo'> = [
  'domingo',
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
];

/** Formata 'AAAA-MM-DD' para 'DD/MM/AAAA' sem conversão de fuso horário. */
export function formatarDataBr(dataIso: string): string {
  const partes = dataIso.split('-');
  if (partes.length !== 3) {
    return dataIso;
  }
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

/** Retorna o dia da semana ('domingo' ou DiaSemana) de uma data 'AAAA-MM-DD'. */
export function diaSemanaDaData(dataIso: string): DiaSemana | 'domingo' | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso);
  if (!match) {
    return null;
  }

  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const dataObj = new Date(ano, mes - 1, dia);

  if (
    dataObj.getFullYear() !== ano ||
    dataObj.getMonth() !== mes - 1 ||
    dataObj.getDate() !== dia
  ) {
    return null;
  }

  return DIAS_POR_INDICE_JS[dataObj.getDay()] ?? null;
}

/** Retorna a cor semântica do Chip de status. */
export function corStatusConsulta(
  status: StatusConsulta,
): 'info' | 'warning' | 'error' | 'success' {
  return STATUS_CONSULTA.find((item) => item.valor === status)?.cor ?? 'info';
}
