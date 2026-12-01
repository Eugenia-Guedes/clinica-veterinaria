import { useEffect, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';

import { buscarConsulta } from '../../services/consultasService';
import {
  corStatusConsulta,
  formatarDataBr,
  type Consulta,
} from '../../types/consulta';
import { obterMensagemErro } from '../../utils/erroApi';

interface ConsultaDetalhesDialogProps {
  consultaId: number;
  nomePet: string;
  nomeVeterinario: string;
  onFechar: () => void;
}

/** Consulta uma consulta na API (GET /consultas/{id}) e exibe os detalhes. */
export default function ConsultaDetalhesDialog({
  consultaId,
  nomePet,
  nomeVeterinario,
  onFechar,
}: ConsultaDetalhesDialogProps) {
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    buscarConsulta(consultaId)
      .then((dados) => {
        if (ativo) {
          setConsulta(dados);
        }
      })
      .catch((falha: unknown) => {
        if (ativo) {
          setErro(
            obterMensagemErro(falha, 'Não foi possível consultar o agendamento.'),
          );
        }
      });

    return () => {
      ativo = false;
    };
  }, [consultaId]);

  const carregando = !consulta && !erro;

  return (
    <Dialog open onClose={onFechar} maxWidth="xs" fullWidth>
      <DialogTitle>Detalhes da consulta</DialogTitle>

      <DialogContent>
        {carregando && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress aria-label="Carregando detalhes da consulta" />
          </Box>
        )}

        {erro && <Alert severity="error">{erro}</Alert>}

        {consulta && (
          <Stack spacing={2}>
            <Stack
              direction="row"
              sx={{ justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Código
                </Typography>
                <Typography>#{consulta.id}</Typography>
              </Box>

              <Chip
                label={consulta.status}
                color={corStatusConsulta(consulta.status)}
                size="small"
                variant="outlined"
              />
            </Stack>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Pet
              </Typography>
              <Typography>{nomePet}</Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Veterinário
              </Typography>
              <Typography>{nomeVeterinario}</Typography>
            </Box>

            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Data
                </Typography>
                <Typography>{formatarDataBr(consulta.data)}</Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Horário
                </Typography>
                <Typography>
                  {consulta.hora} às {consulta.hora_fim} ({consulta.duracao_minutos}{' '}
                  min)
                </Typography>
              </Box>
            </Stack>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Motivo
              </Typography>
              <Typography color={consulta.motivo ? 'text.primary' : 'text.secondary'}>
                {consulta.motivo || 'Não informado'}
              </Typography>
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onFechar}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}
