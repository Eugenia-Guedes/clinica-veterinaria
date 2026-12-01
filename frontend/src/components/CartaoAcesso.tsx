import type { ReactNode } from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import PetsIcon from '@mui/icons-material/Pets';

interface CartaoAcessoProps {
  titulo: string;
  subtitulo: string;
  children: ReactNode;
}

export default function CartaoAcesso({
  titulo,
  subtitulo,
  children,
}: CartaoAcessoProps) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        backgroundColor: 'background.default',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3}>
            <Stack
              spacing={1}
              sx={{ alignItems: 'center', textAlign: 'center' }}
            >
              <PetsIcon color="primary" sx={{ fontSize: 48 }} />

              <Typography variant="h5">{titulo}</Typography>

              <Typography variant="body2" color="text.secondary">
                {subtitulo}
              </Typography>
            </Stack>

            {children}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
