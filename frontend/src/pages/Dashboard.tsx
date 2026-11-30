
import {
  Box,
  Typography,
  Card,
  CardContent,
  Stack,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';

import PeopleIcon from '@mui/icons-material/People';
import PetsIcon from '@mui/icons-material/Pets';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ApiStatus from '../components/ApiStatus';

const indicadores = [
  {
    titulo: 'Usuários cadastrados',
    valor: 18,
    icone: <PeopleIcon />,
    cor: '#2563EB',
    fundo: '#DBEAFE',
  },
  {
    titulo: 'Pets cadastrados',
    valor: 24,
    icone: <PetsIcon />,
    cor: '#0F766E',
    fundo: '#CCFBF1',
  },
  {
    titulo: 'Veterinários',
    valor: 5,
    icone: <MedicalServicesIcon />,
    cor: '#7C3AED',
    fundo: '#EDE9FE',
  },
  {
    titulo: 'Consultas agendadas',
    valor: 12,
    icone: <CalendarMonthIcon />,
    cor: '#D97706',
    fundo: '#FEF3C7',
  },
];

const consultas = [
  {
    id: 1,
    horario: '09:00',
    pet: 'Thor',
    veterinario: 'Dra. Ana',
    status: 'Agendada',
  },
  {
    id: 2,
    horario: '10:30',
    pet: 'Luna',
    veterinario: 'Dr. Pedro',
    status: 'Agendada',
  },
  {
    id: 3,
    horario: '14:00',
    pet: 'Mel',
    veterinario: 'Dra. Ana',
    status: 'Agendada',
  },
];

export default function Dashboard() {
  return (
    <Stack spacing={3}>
      <ApiStatus />
      <Box>
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>

        <Typography color="text.secondary">
          Bem-vindo ao sistema de gerenciamento veterinário.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            lg: 'repeat(4, 1fr)',
          },
          gap: 3,
        }}
      >
        {indicadores.map((item) => (
          <Card key={item.titulo}>
            <CardContent>
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Avatar
                    variant="rounded"
                    sx={{
                      bgcolor: item.fundo,
                      color: item.cor,
                      width: 48,
                      height: 48,
                    }}
                  >
                    {item.icone}
                  </Avatar>

                  <Typography variant="h4">
                    {item.valor}
                  </Typography>
                </Stack>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {item.titulo}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Próximas consultas
          </Typography>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow
                  sx={{ backgroundColor: '#F1F5F9' }}
                >
                  <TableCell>Horário</TableCell>
                  <TableCell>Pet</TableCell>
                  <TableCell>Veterinário</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {consultas.map((consulta) => (
                  <TableRow key={consulta.id} hover>
                    <TableCell>
                      {consulta.horario}
                    </TableCell>

                    <TableCell>
                      {consulta.pet}
                    </TableCell>

                    <TableCell>
                      {consulta.veterinario}
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={consulta.status}
                        color="success"
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Typography
        variant="caption"
        color="text.secondary"
      >
        Dados demonstrativos — integração com a API em desenvolvimento.
      </Typography>
    </Stack>
  );
}
