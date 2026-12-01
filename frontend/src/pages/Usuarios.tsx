import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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

import useAuth from '../hooks/useAuth';
import { listarUsuarios } from '../services/usuariosService';
import type { Usuario } from '../types/usuario';
import { mensagemDeErro } from '../utils/erros';

export default function Usuarios() {
  const { usuario: logado } = useAuth();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    listarUsuarios(controller.signal)
      .then((lista) => {
        setUsuarios(lista);
        setCarregando(false);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;

        setErro(mensagemDeErro(e));
        setCarregando(false);
      });

    return () => controller.abort();
  }, []);

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Box>
          <Typography variant="h4" gutterBottom>
            Usuários
          </Typography>

          <Typography color="text.secondary">
            Gerencie os usuários cadastrados no sistema.
          </Typography>
        </Box>

        <Button variant="contained" component={RouterLink} to="/perfil">
          Meu perfil
        </Button>
      </Stack>

      {erro && <Alert severity="error">{erro}</Alert>}

      <Card>
        <CardContent>
          {carregando ? (
            <Stack sx={{ py: 6, alignItems: 'center' }}>
              <CircularProgress />
            </Stack>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#F1F5F9' }}>
                    <TableCell>Nome</TableCell>
                    <TableCell>E-mail</TableCell>
                    <TableCell>Telefone</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>

                <TableBody>
                  {usuarios.map((item) => (
                    <TableRow key={item.id} hover>
                      <TableCell>{item.nome}</TableCell>
                      <TableCell>{item.email}</TableCell>
                      <TableCell>{item.telefone}</TableCell>

                      <TableCell>
                        {item.id === logado?.id && (
                          <Chip label="Você" color="primary" size="small" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}

                  {usuarios.length === 0 && !erro && (
                    <TableRow>
                      <TableCell colSpan={4}>
                        Nenhum usuário cadastrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
