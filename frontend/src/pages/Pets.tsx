import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import api from '../services/api';

interface Pet {
  id: number;
  nome: string;
  especie: string;
  raca: string | null;
  sexo: string;
  data_nascimento: string | null;
  usuario_id: number;
}

function formatarData(data: string | null): string {
  if (!data) {
    return '—';
  }
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

export default function Pets() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregarPets() {
      try {
        const resposta = await api.get<Pet[]>('/pets');
        setPets(resposta.data);
      } catch {
        setErro(
          'Não foi possível carregar os pets. Verifique se o backend está rodando.'
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarPets();
  }, []);

  function renderizarConteudo() {
    if (carregando) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }

    if (erro) {
      return <Alert severity="error">{erro}</Alert>;
    }

    if (pets.length === 0) {
      return (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          Nenhum pet cadastrado.
        </Typography>
      );
    }

    return (
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nome</TableCell>
              <TableCell>Espécie</TableCell>
              <TableCell>Raça</TableCell>
              <TableCell>Sexo</TableCell>
              <TableCell>Nascimento</TableCell>
              <TableCell>Tutor (ID)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pets.map((pet) => (
              <TableRow key={pet.id} hover>
                <TableCell>{pet.nome}</TableCell>
                <TableCell>{pet.especie}</TableCell>
                <TableCell>{pet.raca || '—'}</TableCell>
                <TableCell>{pet.sexo}</TableCell>
                <TableCell>{formatarData(pet.data_nascimento)}</TableCell>
                <TableCell>{pet.usuario_id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Pets
        </Typography>
        <Typography color="text.secondary">
          Gerencie os pacientes da clínica veterinária.
        </Typography>
      </Box>

      <Card>
        <CardContent>{renderizarConteudo()}</CardContent>
      </Card>
    </Stack>
  );
}
