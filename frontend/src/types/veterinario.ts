/**
 * Tipos do módulo de Veterinários.
 * Espelham o contrato da API Flask.
 * Por decisão da equipe, o CRMV não faz parte desta versão.
 */

/** Veterinário como retornado pela API. */
export interface Veterinario {
  id: number;
  nome: string;
  especialidade: string;
}

/** Dados enviados no cadastro (POST /veterinarios). */
export interface VeterinarioPayload {
  nome: string;
  especialidade: string;
}

/**
 * Dados enviados na atualização (PUT /veterinarios/{id}).
 * Todos os campos são opcionais: a API aceita alterar só um deles.
 */
export type VeterinarioAtualizacao = Partial<VeterinarioPayload>;

/** Limites de tamanho definidos no backend. */
export const LIMITE_NOME = 100;
export const LIMITE_ESPECIALIDADE = 60;
