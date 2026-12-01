import { useEffect, useState } from 'react';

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
  Typography,
} from '@mui/material';

import { buscarVeterinario } from '../../services/veterinariosService';
import type { Veterinario } from '../../types/veterinario';
import { obterMensagemErro } from '../../utils/erroApi';

interface VeterinarioDetalhesDialogProps {
  veterinarioId: number;
  onFechar: () => void;
}

/** Consulta um veterinário na API (GET /veterinarios/{id}) e exibe os dados. */
export default function VeterinarioDetalhesDialog({
  veterinarioId,
  onFechar,
}: VeterinarioDetalhesDialogProps) {
  const [veterinario, setVeterinario] = useState<Veterinario | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    // Ignora a resposta se o diálogo for fechado antes dela chegar.
    let ativo = true;

    buscarVeterinario(veterinarioId)
      .then((dados) => {
        if (ativo) {
          setVeterinario(dados);
        }
      })
      .catch((falha: unknown) => {
        if (ativo) {
          setErro(
            obterMensagemErro(falha, 'Não foi possível consultar o veterinário.'),
          );
        }
      });

    return () => {
      ativo = false;
    };
  }, [veterinarioId]);

  const carregando = !veterinario && !erro;

  return (
    <Dialog open onClose={onFechar} maxWidth="xs" fullWidth>
      <DialogTitle>Detalhes do veterinário</DialogTitle>

      <DialogContent>
        {carregando && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress aria-label="Carregando detalhes" />
          </Box>
        )}

        {erro && <Alert severity="error">{erro}</Alert>}

        {veterinario && (
          <Stack spacing={2}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Código
              </Typography>
              <Typography>{veterinario.id}</Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Nome
              </Typography>
              <Typography>{veterinario.nome}</Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary">
                Especialidade
              </Typography>
              <Typography>{veterinario.especialidade}</Typography>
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
