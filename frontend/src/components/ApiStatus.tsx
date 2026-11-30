
import { useEffect, useState } from 'react';
import { Alert, CircularProgress, Stack } from '@mui/material';

import api from '../services/api';

export default function ApiStatus() {
  const [status, setStatus] = useState<
    'loading' | 'success' | 'error'
  >('loading');

  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/', { signal: controller.signal })
      .then((response) => {
        setMensagem(response.data.mensagem);
        setStatus('success');
      })
      .catch(() => {
        if (controller.signal.aborted) return;

        setMensagem(
          'Não foi possível conectar ao backend Flask.'
        );
        setStatus('error');
      });

    return () => controller.abort();
  }, []);

  if (status === 'loading') {
    return (
      <Alert severity="info">
        <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center' }}
            >
          <CircularProgress size={20} />
          <span>Verificando conexão com a API...</span>
        </Stack>
      </Alert>
    );
  }

  return (
    <Alert severity={status}>
      {mensagem}
    </Alert>
  );
}
