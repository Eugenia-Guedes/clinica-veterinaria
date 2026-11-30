import { useState, type FormEvent } from 'react';

import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';

import {
  DIAS_SEMANA,
  type DiaSemana,
  type Disponibilidade,
  type DisponibilidadePayload,
} from '../../types/disponibilidade';
import type { Veterinario } from '../../types/veterinario';
import { obterMensagemErro } from '../../utils/erroApi';

interface DisponibilidadeFormDialogProps {
  aberto: boolean;
  /** null = cadastro; um período = edição. */
  disponibilidade: Disponibilidade | null;
  veterinarios: Veterinario[];
  /** Veterinário pré-selecionado no cadastro (por exemplo, o do filtro). */
  veterinarioInicialId: number | null;
  onFechar: () => void;
  /** Envia os dados à API. Deve lançar erro quando a API recusar. */
  onSalvar: (dados: DisponibilidadePayload) => Promise<void>;
}

interface ErrosCampos {
  veterinario?: string;
  dia?: string;
  horaInicio?: string;
  horaFim?: string;
}

/** Horas de 00 a 23 e minutos de 00 a 59, sempre com dois dígitos. */
const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function validarHora(valor: string, descricao: string): string | undefined {
  if (!valor) {
    return `Informe a hora de ${descricao}.`;
  }

  if (!FORMATO_HORA.test(valor)) {
    return 'Use o formato HH:MM.';
  }

  return undefined;
}

export default function DisponibilidadeFormDialog({
  aberto,
  disponibilidade,
  veterinarios,
  veterinarioInicialId,
  onFechar,
  onSalvar,
}: DisponibilidadeFormDialogProps) {
  const emEdicao = disponibilidade !== null;

  // O Select trabalha com texto; a conversão para número ocorre no envio.
  const [veterinarioId, setVeterinarioId] = useState(
    String(disponibilidade?.veterinario_id ?? veterinarioInicialId ?? ''),
  );
  const [dia, setDia] = useState<DiaSemana | ''>(disponibilidade?.dia_semana ?? '');
  const [horaInicio, setHoraInicio] = useState(disponibilidade?.hora_inicio ?? '');
  const [horaFim, setHoraFim] = useState(disponibilidade?.hora_fim ?? '');

  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) {
      return;
    }

    const novosErros: ErrosCampos = {
      veterinario: veterinarioId ? undefined : 'Selecione um veterinário.',
      dia: dia ? undefined : 'Selecione o dia da semana.',
      horaInicio: validarHora(horaInicio, 'início'),
      horaFim: validarHora(horaFim, 'término'),
    };

    // Mesma regra do backend: o início precisa ser anterior ao término.
    // A comparação de texto funciona porque o formato é sempre HH:MM.
    if (!novosErros.horaInicio && !novosErros.horaFim && horaInicio >= horaFim) {
      novosErros.horaFim = 'A hora de término deve ser posterior à hora de início.';
    }

    setErros(novosErros);

    const possuiErros = Object.values(novosErros).some(Boolean);

    if (possuiErros || !dia) {
      return;
    }

    setSalvando(true);
    setErroApi(null);

    try {
      await onSalvar({
        veterinario_id: Number(veterinarioId),
        dia_semana: dia,
        hora_inicio: horaInicio,
        hora_fim: horaFim,
      });
    } catch (erro) {
      // Inclui a recusa por sobreposição (409); os dados são preservados.
      setErroApi(
        obterMensagemErro(
          erro,
          emEdicao
            ? 'Não foi possível atualizar a disponibilidade.'
            : 'Não foi possível cadastrar a disponibilidade.',
        ),
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open={aberto}
      onClose={salvando ? undefined : onFechar}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>
          {emEdicao ? 'Editar período de atendimento' : 'Cadastrar período de atendimento'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {erroApi && <Alert severity="error">{erroApi}</Alert>}

            <TextField
              select
              label="Veterinário"
              value={veterinarioId}
              onChange={(evento) => setVeterinarioId(evento.target.value)}
              required
              disabled={salvando}
              error={Boolean(erros.veterinario)}
              helperText={erros.veterinario}
            >
              {veterinarios.length === 0 && (
                <MenuItem value="" disabled>
                  Nenhum veterinário cadastrado
                </MenuItem>
              )}

              {veterinarios.map((veterinario) => (
                <MenuItem key={veterinario.id} value={String(veterinario.id)}>
                  {veterinario.nome} ({veterinario.especialidade})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Dia da semana"
              value={dia}
              onChange={(evento) => setDia(evento.target.value as DiaSemana)}
              required
              disabled={salvando}
              error={Boolean(erros.dia)}
              helperText={
                erros.dia ?? 'Domingo é dia de folga.'
              }
            >
              {DIAS_SEMANA.map((opcao) => (
                <MenuItem key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                type="time"
                label="Hora de início"
                value={horaInicio}
                onChange={(evento) => setHoraInicio(evento.target.value)}
                required
                disabled={salvando}
                error={Boolean(erros.horaInicio)}
                helperText={erros.horaInicio}
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { step: 60 },
                }}
              />

              <TextField
                type="time"
                label="Hora de término"
                value={horaFim}
                onChange={(evento) => setHoraFim(evento.target.value)}
                required
                disabled={salvando}
                error={Boolean(erros.horaFim)}
                helperText={erros.horaFim}
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { step: 60 },
                }}
              />
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={salvando}
            startIcon={
              salvando ? <CircularProgress size={18} color="inherit" /> : undefined
            }
          >
            {emEdicao ? 'Salvar alterações' : 'Cadastrar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
