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

import DisponibilidadeHint from './DisponibilidadeHint';
import {
  DURACOES_CONSULTA,
  LIMITE_MOTIVO,
  STATUS_CONSULTA,
  diaSemanaDaData,
  type Consulta,
  type ConsultaAtualizacao,
  type ConsultaPayload,
  type DuracaoConsulta,
  type PetResumo,
  type StatusConsulta,
} from '../../types/consulta';
import type { Disponibilidade } from '../../types/disponibilidade';
import type { Veterinario } from '../../types/veterinario';
import { obterMensagemErro } from '../../utils/erroApi';

interface ConsultaFormDialogProps {
  aberto: boolean;
  /** null = novo agendamento; objeto = edição. */
  consulta: Consulta | null;
  pets: PetResumo[];
  veterinarios: Veterinario[];
  disponibilidades: Disponibilidade[];
  onFechar: () => void;
  onSalvar: (dados: ConsultaPayload | ConsultaAtualizacao) => Promise<void>;
}

interface ErrosCampos {
  pet?: string;
  veterinario?: string;
  data?: string;
  hora?: string;
  motivo?: string;
}

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function ConsultaFormDialog({
  aberto,
  consulta,
  pets,
  veterinarios,
  disponibilidades,
  onFechar,
  onSalvar,
}: ConsultaFormDialogProps) {
  const emEdicao = consulta !== null;

  const [petId, setPetId] = useState(
    consulta ? String(consulta.pet_id) : '',
  );
  const [veterinarioId, setVeterinarioId] = useState(
    consulta ? String(consulta.veterinario_id) : '',
  );
  const [data, setData] = useState(consulta?.data ?? '');
  const [hora, setHora] = useState(consulta?.hora ?? '');
  const [duracao, setDuracao] = useState<DuracaoConsulta>(
    consulta?.duracao_minutos ?? 30,
  );
  const [status, setStatus] = useState<StatusConsulta>(
    consulta?.status ?? 'Agendada',
  );
  const [motivo, setMotivo] = useState(consulta?.motivo ?? '');

  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) {
      return;
    }

    const motivoLimpo = motivo.trim();
    const dia = data ? diaSemanaDaData(data) : null;

    let erroData: string | undefined;
    if (!data) {
      erroData = 'Informe a data da consulta.';
    } else if (!dia) {
      erroData = 'Data inválida.';
    } else if (dia === 'domingo' && (!emEdicao || status !== 'Cancelada')) {
      erroData = 'Não são permitidas consultas aos domingos.';
    }

    let erroHora: string | undefined;
    if (!hora) {
      erroHora = 'Informe o horário da consulta.';
    } else if (!FORMATO_HORA.test(hora)) {
      erroHora = 'Use o formato HH:MM.';
    }

    const novosErros: ErrosCampos = {
      pet: petId ? undefined : 'Selecione um pet.',
      veterinario: veterinarioId ? undefined : 'Selecione um veterinário.',
      data: erroData,
      hora: erroHora,
      motivo:
        motivoLimpo.length > LIMITE_MOTIVO
          ? `O motivo deve ter no máximo ${LIMITE_MOTIVO} caracteres.`
          : undefined,
    };

    setErros(novosErros);

    if (Object.values(novosErros).some(Boolean)) {
      return;
    }

    setSalvando(true);
    setErroApi(null);

    try {
      if (emEdicao) {
        const payload: ConsultaAtualizacao = {
          pet_id: Number(petId),
          veterinario_id: Number(veterinarioId),
          data,
          hora,
          duracao_minutos: duracao,
          motivo: motivoLimpo || null,
          status,
        };
        await onSalvar(payload);
      } else {
        const payload: ConsultaPayload = {
          pet_id: Number(petId),
          veterinario_id: Number(veterinarioId),
          data,
          hora,
          duracao_minutos: duracao,
          ...(motivoLimpo ? { motivo: motivoLimpo } : {}),
        };
        await onSalvar(payload);
      }
    } catch (erro) {
      setErroApi(
        obterMensagemErro(
          erro,
          emEdicao
            ? 'Não foi possível atualizar a consulta.'
            : 'Não foi possível agendar a consulta.',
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
          {emEdicao ? 'Editar consulta' : 'Agendar nova consulta'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {erroApi && <Alert severity="error">{erroApi}</Alert>}

            <TextField
              select
              label="Pet"
              value={petId}
              onChange={(evento) => setPetId(evento.target.value)}
              required
              disabled={salvando}
              error={Boolean(erros.pet)}
              helperText={erros.pet}
            >
              {pets.length === 0 && (
                <MenuItem value="" disabled>
                  Nenhum pet cadastrado
                </MenuItem>
              )}

              {pets.map((pet) => (
                <MenuItem key={pet.id} value={String(pet.id)}>
                  {pet.nome} ({pet.especie})
                </MenuItem>
              ))}
            </TextField>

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

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                type="date"
                label="Data"
                value={data}
                onChange={(evento) => setData(evento.target.value)}
                required
                disabled={salvando}
                error={Boolean(erros.data)}
                helperText={erros.data}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <TextField
                type="time"
                label="Horário"
                value={hora}
                onChange={(evento) => setHora(evento.target.value)}
                required
                disabled={salvando}
                error={Boolean(erros.hora)}
                helperText={erros.hora}
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { step: 60 },
                }}
              />

              <TextField
                select
                label="Duração"
                value={duracao}
                onChange={(evento) =>
                  setDuracao(Number(evento.target.value) as DuracaoConsulta)
                }
                required
                disabled={salvando}
              >
                {DURACOES_CONSULTA.map((opcao) => (
                  <MenuItem key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <DisponibilidadeHint
              veterinarioId={veterinarioId ? Number(veterinarioId) : null}
              data={data}
              disponibilidades={disponibilidades}
            />

            {emEdicao && (
              <TextField
                select
                label="Status"
                value={status}
                onChange={(evento) =>
                  setStatus(evento.target.value as StatusConsulta)
                }
                required
                disabled={salvando}
              >
                {STATUS_CONSULTA.map((opcao) => (
                  <MenuItem key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Motivo (opcional)"
              value={motivo}
              onChange={(evento) => setMotivo(evento.target.value)}
              multiline
              minRows={2}
              maxRows={4}
              disabled={salvando}
              error={Boolean(erros.motivo)}
              helperText={
                erros.motivo ??
                `${motivo.length}/${LIMITE_MOTIVO} caracteres`
              }
              slotProps={{ htmlInput: { maxLength: LIMITE_MOTIVO } }}
            />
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
              salvando ? (
                <CircularProgress size={18} color="inherit" />
              ) : undefined
            }
          >
            {emEdicao ? 'Salvar alterações' : 'Agendar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
