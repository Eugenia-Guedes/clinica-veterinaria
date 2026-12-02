
import { useEffect, useState } from 'react';

import {
  Alert,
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
  CircularProgress,
} from '@mui/material';

import PeopleIcon from '@mui/icons-material/People';
import PetsIcon from '@mui/icons-material/Pets';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

import ApiStatus from '../components/ApiStatus';

import { listarUsuarios } from '../services/usuariosService';
import { listarVeterinarios } from '../services/veterinariosService';
import {
  listarConsultas,
  listarPetsParaConsulta,
} from '../services/consultasService';

import type { Usuario } from '../types/usuario';
import type { Veterinario } from '../types/veterinario';
import type { Consulta, PetResumo } from '../types/consulta';

import {
  formatarDataBr,
  corStatusConsulta,
} from '../types/consulta';

import { mensagemDeErro } from '../utils/erros';

export default function Dashboard() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [pets, setPets] = useState<PetResumo[]>([]);
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([]);
  const [consultas, setConsultas] = useState<Consulta[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    const controller = new AbortController();

    async function carregarDashboard() {
      try {
        const [
          listaUsuarios,
          listaPets,
          listaVeterinarios,
          listaConsultas,
        ] = await Promise.all([
          listarUsuarios(controller.signal),
          listarPetsParaConsulta(),
          listarVeterinarios(),
          listarConsultas(),
        ]);

        if (controller.signal.aborted) return;

        setUsuarios(listaUsuarios);
        setPets(listaPets);
        setVeterinarios(listaVeterinarios);
        setConsultas(listaConsultas);
        setAgora(new Date());
      } catch (error) {
        if (controller.signal.aborted) return;

        setErro(mensagemDeErro(error));
      } finally {
        if (!controller.signal.aborted) {
          setCarregando(false);
        }
      }
    }

    void carregarDashboard();

    return () => controller.abort();
  }, []);

  const consultasAtivas = consultas.filter(
    (consulta) =>
      consulta.status === 'Agendada' ||
      consulta.status === 'Remarcada',
  );


  const proximasConsultas = consultasAtivas
    .filter(
      (consulta) =>
        new Date(`${consulta.data}T${consulta.hora}`) >= agora,
    )
    .sort((a, b) =>
      `${a.data}T${a.hora}`.localeCompare(`${b.data}T${b.hora}`),
    )
    .slice(0, 5);

  const indicadores = [
    {
      titulo: 'Usuários cadastrados',
      valor: usuarios.length,
      icone: <PeopleIcon />,
      cor: '#2563EB',
      fundo: '#DBEAFE',
    },
    {
      titulo: 'Pets cadastrados',
      valor: pets.length,
      icone: <PetsIcon />,
      cor: '#0F766E',
      fundo: '#CCFBF1',
    },
    {
      titulo: 'Veterinários',
      valor: veterinarios.length,
      icone: <MedicalServicesIcon />,
      cor: '#7C3AED',
      fundo: '#EDE9FE',
    },
    {
      titulo: 'Consultas agendadas',
      valor: consultasAtivas.length,
      icone: <CalendarMonthIcon />,
      cor: '#D97706',
      fundo: '#FEF3C7',
    },
  ];

  function nomePet(id: number): string {
    return pets.find((pet) => pet.id === id)?.nome ?? `Pet #${id}`;
  }

  function nomeVeterinario(id: number): string {
    return (
      veterinarios.find((vet) => vet.id === id)?.nome ??
      `Veterinário #${id}`
    );
  }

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

      {carregando ? (
        <Stack sx={{ py: 6, alignItems: 'center' }}>
          <CircularProgress />
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            Carregando dados do dashboard...
          </Typography>
        </Stack>
      ) : erro ? (
        <Alert severity="error">
          Não foi possível carregar os dados do dashboard. {erro}
        </Alert>
      ) : (
        <>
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
                    <TableRow sx={{ backgroundColor: '#F1F5F9' }}>
                      <TableCell>Data</TableCell>
                      <TableCell>Horário</TableCell>
                      <TableCell>Pet</TableCell>
                      <TableCell>Veterinário</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {proximasConsultas.map((consulta) => (
                      <TableRow key={consulta.id} hover>
                        <TableCell>
                          {formatarDataBr(consulta.data)}
                        </TableCell>

                        <TableCell>
                          {consulta.hora}
                        </TableCell>

                        <TableCell>
                          {nomePet(consulta.pet_id)}
                        </TableCell>

                        <TableCell>
                          {nomeVeterinario(consulta.veterinario_id)}
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={consulta.status}
                            color={corStatusConsulta(consulta.status)}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))}

                    {proximasConsultas.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center">
                          <Typography
                            color="text.secondary"
                            sx={{ py: 3 }}
                          >
                            Nenhuma próxima consulta agendada.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>

          <Typography variant="caption" color="text.secondary">
            Dados obtidos diretamente do sistema.
          </Typography>
        </>
      )}
    </Stack>
  );
}
