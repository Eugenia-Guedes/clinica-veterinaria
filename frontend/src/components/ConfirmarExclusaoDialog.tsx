import type { ReactNode } from 'react';

import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

interface ConfirmarExclusaoDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: ReactNode;
  processando: boolean;
  erro: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/**
 * Diálogo genérico de confirmação de exclusão.
 * Reutilizado pelos módulos de Veterinários e Disponibilidade.
 */
export default function ConfirmarExclusaoDialog({
  aberto,
  titulo,
  mensagem,
  processando,
  erro,
  onConfirmar,
  onCancelar,
}: ConfirmarExclusaoDialogProps) {
  return (
    <Dialog
      open={aberto}
      onClose={processando ? undefined : onCancelar}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle>{titulo}</DialogTitle>

      <DialogContent>
        <DialogContentText>{mensagem}</DialogContentText>

        {erro && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {erro}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancelar} disabled={processando}>
          Cancelar
        </Button>

        <Button
          color="error"
          variant="contained"
          onClick={onConfirmar}
          disabled={processando}
          startIcon={
            processando ? <CircularProgress size={18} color="inherit" /> : undefined
          }
        >
          Excluir
        </Button>
      </DialogActions>
    </Dialog>
  );
}
