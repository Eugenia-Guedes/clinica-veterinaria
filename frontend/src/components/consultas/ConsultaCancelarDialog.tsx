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

import { formatarDataBr, type Consulta } from '../../types/consulta';

interface ConsultaCancelarDialogProps {
  consulta: Consulta | null;
  nomePet: string;
  nomeVeterinario: string;
  processando: boolean;
  erro: string | null;
  onConfirmar: () => void;
  onFechar: () => void;
}

/** Diálogo de confirmação para cancelamento de consulta (PATCH /consultas/{id}/cancelar). */
export default function ConsultaCancelarDialog({
  consulta,
  nomePet,
  nomeVeterinario,
  processando,
  erro,
  onConfirmar,
  onFechar,
}: ConsultaCancelarDialogProps) {
  return (
    <Dialog
      open={consulta !== null}
      onClose={processando ? undefined : onFechar}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle>Cancelar consulta</DialogTitle>

      <DialogContent>
        {consulta && (
          <DialogContentText>
            Deseja cancelar a consulta de <strong>{nomePet}</strong> com{' '}
            <strong>{nomeVeterinario}</strong> em{' '}
            <strong>{formatarDataBr(consulta.data)}</strong> às{' '}
            <strong>{consulta.hora}</strong>? O horário ficará livre na agenda.
          </DialogContentText>
        )}

        {erro && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {erro}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onFechar} disabled={processando}>
          Voltar
        </Button>

        <Button
          color="warning"
          variant="contained"
          onClick={onConfirmar}
          disabled={processando}
          startIcon={
            processando ? (
              <CircularProgress size={18} color="inherit" />
            ) : undefined
          }
        >
          Confirmar cancelamento
        </Button>
      </DialogActions>
    </Dialog>
  );
}
