export type DiaSemana =
  | 'segunda'
  | 'terca'
  | 'quarta'
  | 'quinta'
  | 'sexta'
  | 'sabado'

export interface Disponibilidade {
  id: number
  veterinario_id: number
  dia_semana: DiaSemana
  hora_inicio: string
  hora_fim: string
}

export interface DisponibilidadePayload {
  veterinario_id: number
  dia_semana: DiaSemana
  hora_inicio: string
  hora_fim: string
}

export interface DisponibilidadeResposta {
  mensagem: string
  disponibilidade: Disponibilidade
}
