export interface Veterinario {
  id: number
  nome: string
  especialidade: string
}

export interface VeterinarioPayload {
  nome: string
  especialidade: string
}

export interface VeterinarioResposta {
  mensagem: string
  veterinario: Veterinario
}

export interface MensagemResposta {
  mensagem: string
}