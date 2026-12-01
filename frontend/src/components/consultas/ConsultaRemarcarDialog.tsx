import { useState, type FormEvent } from 'react';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import DisponibilidadeHint from './DisponibilidadeHint';
import {
  diaSemanaDaData,
  formatarDataBr,
  type Consulta,
  type ConsultaRemarcarPayload,
} from '../../types/consulta';
import type { Disponibilidade } from '../../types/disponibilidade';
import { obterMensagemErro } from '../../utils/erroApi';

interface ConsultaRemarcarDialogProps {
  consulta: Consulta | null;
  nomePet: string;
  nomeVeterinario: string;
  disponibilidades: Disponibilidade[];
  onFechar: () => void;
  onConfirmar: (id: number, dados: ConsultaRemarcarPayload) => Promise<void>;
}

interface ErrosCampos {
  data?: string;
  hora?: string;
}

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function ConsultaRemarcarDialog({
  consulta,
  nomePet,
  nomeVeterinario,
  disponibilidades,
  onFechar,
  onConfirmar,
}: ConsultaRemarcarDialogProps) {
  const [data, setData] = useState(consulta?.data ?? '');
  const [hora, setHora] = useState(consulta?.hora ?? '');
  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  if (!consulta) {
    return null;
  }

  const consultaAtual = consulta;

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) {
      return;
    }

    const dia = data ? diaSemanaDaData(data) : null;
    const novosErros: ErrosCampos = {};

    if (!data && !hora) {
      novosErros.data = 'Informe ao menos a nova data ou novo horário.';
    } else {
      if (data) {
        if (!dia) {
          novosErros.data = 'Data inválida.';
        } else if (dia === 'domingo') {
          novosErros.data = 'Não são permitidas consultas aos domingos.';
        }
      }

      if (hora && !FORMATO_HORA.test(hora)) {
        novosErros.hora = 'Use o formato HH:MM.';
      }
    }

    setErros(novosErros);

    if (Object.values(novosErros).some(Boolean)) {
      return;
    }

    setSalvando(true);
    setErroApi(null);

    try {
      const payload: ConsultaRemarcarPayload = {};
      if (data) {
        payload.data = data;
      }
      if (hora) {
        payload.hora = hora;
      }
      await onConfirmar(consultaAtual.id, payload);
    } catch (erro) {
      setErroApi(
        obterMensagemErro(erro, 'Não foi possível remarcar a consulta.'),
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open
      onClose={salvando ? undefined : onFechar}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Remarcar consulta</DialogTitle>

        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {erroApi && <Alert severity="error">{erroApi}</Alert>}

            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: 'background.default',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Typography variant="subtitle2" gutterBottom>
                Consulta #{consultaAtual.id} — {nomePet}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Veterinário: {nomeVeterinario}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Agendamento atual: {formatarDataBr(consultaAtual.data)} das{' '}
                {consultaAtual.hora} às {consultaAtual.hora_fim} (
                {consultaAtual.duracao_minutos} min preservados)
              </Typography>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                type="date"
                label="Nova data"
                value={data}
                onChange={(evento) => setData(evento.target.value)}
                disabled={salvando}
                error={Boolean(erros.data)}
                helperText={erros.data}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <TextField
                type="time"
                label="Novo horário"
                value={hora}
                onChange={(evento) => setHora(evento.target.value)}
                disabled={salvando}
                error={Boolean(erros.hora)}
                helperText={erros.hora}
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { step: 60 },
                }}
              />
            </Stack>

            <DisponibilidadeHint
              veterinarioId={consultaAtual.veterinario_id}
              data={data}
              disponibilidades={disponibilidades}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onFechar} disabled={salvando}>
            Voltar
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={salvando}
            startIcon={
              salvando ? (
                <CircularProgress size={18} color="inherit" />
              ) : undefined
            }
          >
            Confirmar remarcação
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
