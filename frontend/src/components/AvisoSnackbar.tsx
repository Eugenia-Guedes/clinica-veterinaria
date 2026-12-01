import { Alert, Snackbar } from '@mui/material';

import type { Aviso } from '../hooks/useAviso';

interface AvisoSnackbarProps {
  aviso: Aviso;
  aberto: boolean;
  onFechar: () => void;
}

/** Exibe a mensagem de retorno no canto inferior direito da tela. */
export default function AvisoSnackbar({ aviso, aberto, onFechar }: AvisoSnackbarProps) {
  return (
    <Snackbar
      open={aberto}
      autoHideDuration={5000}
      onClose={onFechar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert
        severity={aviso.tipo}
        variant="filled"
        onClose={onFechar}
        sx={{ width: '100%' }}
      >
        {aviso.texto}
      </Alert>
    </Snackbar>
  );
}
