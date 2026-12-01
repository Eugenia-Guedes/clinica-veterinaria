import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  MenuItem,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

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

interface PetResposta {
  mensagem: string;
  pet: Pet;
}

interface FormularioPet {
  nome: string;
  especie: string;
  raca: string;
  sexo: string;
  data_nascimento: string;
  usuario_id: string;
}

const formularioVazio: FormularioPet = {
  nome: '',
  especie: '',
  raca: '',
  sexo: '',
  data_nascimento: '',
  usuario_id: '',
};

function formatarData(data: string | null): string {
  if (!data) {
    return '—';
  }
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function obterMensagemErro(error: unknown): string {
  if (axios.isAxiosError<{ erro?: string }>(error) && error.response?.data?.erro) {
    return error.response.data.erro;
  }
  return 'Não foi possível conectar ao servidor. Tente novamente.';
}

export default function Pets() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [formularioAberto, setFormularioAberto] = useState(false);
  const [formulario, setFormulario] = useState<FormularioPet>(formularioVazio);
  const [petEmEdicao, setPetEmEdicao] = useState<Pet | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);

  const [petParaExcluir, setPetParaExcluir] = useState<Pet | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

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

  function abrirCadastro() {
    setPetEmEdicao(null);
    setFormulario(formularioVazio);
    setErroFormulario(null);
    setFormularioAberto(true);
  }

  function abrirEdicao(pet: Pet) {
    setPetEmEdicao(pet);
    setFormulario({
      nome: pet.nome,
      especie: pet.especie,
      raca: pet.raca ?? '',
      sexo: pet.sexo,
      data_nascimento: pet.data_nascimento ?? '',
      usuario_id: String(pet.usuario_id),
    });
    setErroFormulario(null);
    setFormularioAberto(true);
  }

  function fecharFormulario() {
    if (salvando) {
      return;
    }
    setFormularioAberto(false);
  }

  function alterarCampo(campo: keyof FormularioPet, valor: string) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
  }

  async function salvarPet() {
    setSalvando(true);
    setErroFormulario(null);

    const dados = {
      nome: formulario.nome.trim(),
      especie: formulario.especie.trim(),
      raca: formulario.raca.trim() || null,
      sexo: formulario.sexo,
      data_nascimento: formulario.data_nascimento || null,
      usuario_id: formulario.usuario_id ? Number(formulario.usuario_id) : null,
    };

    try {
      if (petEmEdicao) {
        const resposta = await api.put<PetResposta>(`/pets/${petEmEdicao.id}`, dados);
        const petAtualizado = resposta.data.pet;
        setPets((lista) =>
          lista.map((pet) => (pet.id === petAtualizado.id ? petAtualizado : pet))
        );
        setMensagemSucesso(resposta.data.mensagem);
      } else {
        const resposta = await api.post<PetResposta>('/pets', dados);
        setPets((lista) => [...lista, resposta.data.pet]);
        setMensagemSucesso(resposta.data.mensagem);
      }
      setFormularioAberto(false);
    } catch (error) {
      setErroFormulario(obterMensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  function abrirExclusao(pet: Pet) {
    setPetParaExcluir(pet);
    setErroExclusao(null);
  }

  function fecharExclusao() {
    if (excluindo) {
      return;
    }
    setPetParaExcluir(null);
  }

  async function confirmarExclusao() {
    if (!petParaExcluir) {
      return;
    }

    setExcluindo(true);
    setErroExclusao(null);

    try {
      const resposta = await api.delete<{ mensagem: string }>(
        `/pets/${petParaExcluir.id}`
      );
      const idExcluido = petParaExcluir.id;
      setPets((lista) => lista.filter((pet) => pet.id !== idExcluido));
      setMensagemSucesso(resposta.data.mensagem);
      setPetParaExcluir(null);
    } catch (error) {
      setErroExclusao(obterMensagemErro(error));
    } finally {
      setExcluindo(false);
    }
  }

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
              <TableCell align="right">Ações</TableCell>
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
                <TableCell align="right">
                  <Tooltip title="Editar">
                    <IconButton color="primary" onClick={() => abrirEdicao(pet)}>
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Excluir">
                    <IconButton color="error" onClick={() => abrirExclusao(pet)}>
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Box>
          <Typography variant="h4" gutterBottom>
            Pets
          </Typography>
          <Typography color="text.secondary">
            Gerencie os pacientes da clínica veterinária.
          </Typography>
        </Box>

        <Button variant="contained" startIcon={<AddIcon />} onClick={abrirCadastro}>
          Novo pet
        </Button>
      </Stack>

      <Card>
        <CardContent>{renderizarConteudo()}</CardContent>
      </Card>

      <Dialog open={formularioAberto} onClose={fecharFormulario} fullWidth maxWidth="sm">
        <DialogTitle>{petEmEdicao ? 'Editar pet' : 'Novo pet'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {erroFormulario && <Alert severity="error">{erroFormulario}</Alert>}

            <TextField
              label="Nome"
              required
              value={formulario.nome}
              onChange={(e) => alterarCampo('nome', e.target.value)}
            />
            <TextField
              label="Espécie"
              required
              value={formulario.especie}
              onChange={(e) => alterarCampo('especie', e.target.value)}
            />
            <TextField
              label="Raça"
              value={formulario.raca}
              onChange={(e) => alterarCampo('raca', e.target.value)}
            />
            <TextField
              select
              label="Sexo"
              required
              value={formulario.sexo}
              onChange={(e) => alterarCampo('sexo', e.target.value)}
            >
              <MenuItem value="Macho">Macho</MenuItem>
              <MenuItem value="Fêmea">Fêmea</MenuItem>
            </TextField>
            <TextField
              label="Data de nascimento"
              type="date"
              value={formulario.data_nascimento}
              onChange={(e) => alterarCampo('data_nascimento', e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="ID do tutor"
              type="number"
              required
              value={formulario.usuario_id}
              onChange={(e) => alterarCampo('usuario_id', e.target.value)}
              helperText="ID do usuário dono do pet"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={fecharFormulario} disabled={salvando}>
            Cancelar
          </Button>
          <Button variant="contained" onClick={salvarPet} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(petParaExcluir)} onClose={fecharExclusao} maxWidth="xs" fullWidth>
        <DialogTitle>Excluir pet</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
            <DialogContentText>
              Tem certeza que deseja excluir <strong>{petParaExcluir?.nome}</strong>?
            </DialogContentText>
            <Alert severity="warning">
              As consultas deste pet também serão excluídas. Esta ação não pode ser
              desfeita.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={fecharExclusao} disabled={excluindo}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmarExclusao}
            disabled={excluindo}
          >
            {excluindo ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(mensagemSucesso)}
        autoHideDuration={4000}
        onClose={() => setMensagemSucesso(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setMensagemSucesso(null)}>
          {mensagemSucesso}
        </Alert>
      </Snackbar>
    </Stack>
  );
}