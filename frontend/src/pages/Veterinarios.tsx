import { useEffect, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import MedicalServicesIcon from '@mui/icons-material/MedicalServicesOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';

import AvisoSnackbar from '../components/AvisoSnackbar';
import ConfirmarExclusaoDialog from '../components/ConfirmarExclusaoDialog';
import VeterinarioDetalhesDialog from '../components/veterinarios/VeterinarioDetalhesDialog';
import VeterinarioFormDialog from '../components/veterinarios/VeterinarioFormDialog';
import {
  atualizarVeterinario,
  cadastrarVeterinario,
  excluirVeterinario,
  listarVeterinarios,
} from '../services/veterinariosService';
import { useAviso } from '../hooks/useAviso';
import type { Veterinario, VeterinarioPayload } from '../types/veterinario';
import { obterMensagemErro } from '../utils/erroApi';

interface EstadoFormulario {
  aberto: boolean;
  veterinario: Veterinario | null;
  /** Muda a cada abertura para reiniciar o formulário. */
  versao: number;
}

export default function Veterinarios() {
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const [formulario, setFormulario] = useState<EstadoFormulario>({
    aberto: false,
    veterinario: null,
    versao: 0,
  });

  const [detalhesId, setDetalhesId] = useState<number | null>(null);

  const [paraExcluir, setParaExcluir] = useState<Veterinario | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const { aviso, avisoAberto, mostrarAviso, fecharAviso } = useAviso();

  /** Muda a cada pedido de nova busca da lista na API. */
  const [versaoLista, setVersaoLista] = useState(0);

  // Busca a lista na API sempre que versaoLista muda.
  // Os estados só são alterados quando a resposta chega, nunca de forma
  // síncrona dentro do efeito.
  useEffect(() => {
    let ativo = true;

    listarVeterinarios()
      .then((lista) => {
        if (!ativo) {
          return;
        }

        // Ordem alfabética, considerando os acentos do português.
        setVeterinarios(
          [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
        );
        setErroCarregamento(null);
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setErroCarregamento(
            obterMensagemErro(erro, 'Não foi possível carregar os veterinários.'),
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    // Ignora respostas que chegarem depois de uma nova busca ou da saída da página.
    return () => {
      ativo = false;
    };
  }, [versaoLista]);

  /** Pede uma nova busca. Chamado a partir de ações do usuário. */
  function recarregar() {
    setCarregando(true);
    setVersaoLista((versao) => versao + 1);
  }

  function abrirFormulario(veterinario: Veterinario | null) {
    setFormulario((atual) => ({
      aberto: true,
      veterinario,
      versao: atual.versao + 1,
    }));
  }

  function fecharFormulario() {
    setFormulario((atual) => ({ ...atual, aberto: false }));
  }

  /** Erros são repassados ao formulário, que os exibe e preserva os dados. */
  async function salvar(dados: VeterinarioPayload) {
    const resposta = formulario.veterinario
      ? await atualizarVeterinario(formulario.veterinario.id, dados)
      : await cadastrarVeterinario(dados);

    fecharFormulario();
    mostrarAviso('success', resposta.mensagem);
    recarregar();
  }

  function abrirExclusao(veterinario: Veterinario) {
    setErroExclusao(null);
    setParaExcluir(veterinario);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) {
      return;
    }

    setExcluindo(true);
    setErroExclusao(null);

    try {
      const resposta = await excluirVeterinario(paraExcluir.id);

      // A listagem só muda depois da confirmação do backend.
      setParaExcluir(null);
      mostrarAviso('success', resposta.mensagem);
      recarregar();
    } catch (erro) {
      setErroExclusao(
        obterMensagemErro(erro, 'Não foi possível excluir o veterinário.'),
      );
    } finally {
      setExcluindo(false);
    }
  }

  function renderizarConteudo() {
    if (carregando && veterinarios.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label="Carregando veterinários" />
        </Box>
      );
    }

    if (erroCarregamento) {
      return (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={recarregar}>
              Tentar novamente
            </Button>
          }
        >
          {erroCarregamento}
        </Alert>
      );
    }

    if (veterinarios.length === 0) {
      return (
        <Stack spacing={2} sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}>
          <MedicalServicesIcon color="primary" sx={{ fontSize: 56 }} />

          <Typography variant="h6">Nenhum veterinário cadastrado</Typography>

          <Typography color="text.secondary">
            Cadastre o primeiro profissional para organizar a agenda da clínica.
          </Typography>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => abrirFormulario(null)}
          >
            Cadastrar veterinário
          </Button>
        </Stack>
      );
    }

    return (
      <TableContainer>
        <Table aria-label="Lista de veterinários">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Nome</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Especialidade</TableCell>
              <TableCell sx={{ fontWeight: 600 }} align="right">
                Ações
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {veterinarios.map((veterinario) => (
              <TableRow key={veterinario.id} hover>
                <TableCell>{veterinario.nome}</TableCell>
                <TableCell>{veterinario.especialidade}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title="Visualizar">
                    <IconButton
                      aria-label={`Visualizar ${veterinario.nome}`}
                      onClick={() => setDetalhesId(veterinario.id)}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Editar">
                    <IconButton
                      aria-label={`Editar ${veterinario.nome}`}
                      onClick={() => abrirFormulario(veterinario)}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Excluir">
                    <IconButton
                      color="error"
                      aria-label={`Excluir ${veterinario.nome}`}
                      onClick={() => abrirExclusao(veterinario)}
                    >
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
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Typography variant="h4" gutterBottom>
            Veterinários
          </Typography>

          <Typography color="text.secondary">
            Gerencie os profissionais da clínica veterinária.
          </Typography>
        </Box>

        {veterinarios.length > 0 && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => abrirFormulario(null)}
          >
            Cadastrar veterinário
          </Button>
        )}
      </Stack>

      <Card>
        <CardContent>
          {carregando && veterinarios.length > 0 && (
            <LinearProgress aria-label="Atualizando a lista" sx={{ mb: 2 }} />
          )}

          {renderizarConteudo()}
        </CardContent>
      </Card>

      <VeterinarioFormDialog
        key={formulario.versao}
        aberto={formulario.aberto}
        veterinario={formulario.veterinario}
        onFechar={fecharFormulario}
        onSalvar={salvar}
      />

      {detalhesId !== null && (
        <VeterinarioDetalhesDialog
          key={detalhesId}
          veterinarioId={detalhesId}
          onFechar={() => setDetalhesId(null)}
        />
      )}

      <ConfirmarExclusaoDialog
        aberto={paraExcluir !== null}
        titulo="Excluir veterinário"
        mensagem={
          <>
            Deseja excluir <strong>{paraExcluir?.nome}</strong>? Esta ação não
            pode ser desfeita.
          </>
        }
        processando={excluindo}
        erro={erroExclusao}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setParaExcluir(null)}
      />

      <AvisoSnackbar aviso={aviso} aberto={avisoAberto} onFechar={fecharAviso} />
    </Stack>
  );
}
