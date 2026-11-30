
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
} from '@mui/material';

import ConstructionIcon from '@mui/icons-material/Construction';

interface PlaceholderPageProps {
  titulo: string;
  descricao: string;
}

export default function PlaceholderPage({
  titulo,
  descricao,
}: PlaceholderPageProps) {
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" gutterBottom>
          {titulo}
        </Typography>

        <Typography color="text.secondary">
          {descricao}
        </Typography>
      </Box>

      <Card>
        <CardContent>
          <Stack
             spacing={2}
              sx={{
               py: 8,
                alignItems: 'center',
              }}
              >
            <ConstructionIcon
              color="primary"
              sx={{ fontSize: 64 }}
            />

            <Typography variant="h5">
              Módulo em desenvolvimento
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ textAlign: 'center' }}
              >
              As funcionalidades desta página serão
              implementadas em breve.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
