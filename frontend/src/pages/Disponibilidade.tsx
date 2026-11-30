import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  LinearProgress,
  MenuItem,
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
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import EventAvailableIcon from '@mui/icons-material/EventAvailableOutlined';

import AvisoSnackbar from '../components/AvisoSnackbar';
import ConfirmarExclusaoDialog from '../components/ConfirmarExclusaoDialog';
import DisponibilidadeFormDialog from '../components/disponibilidade/DisponibilidadeFormDialog';
import {
  atualizarDisponibilidade,
  buscarDisponibilidade,
  cadastrarDisponibilidade,
  excluirDisponibilidade,
  listarDisponibilidades,
} from '../services/disponibilidadeService';
import { listarVeterinarios } from '../services/veterinariosService';
import { useAviso } from '../hooks/useAviso';
import {
  ordemDia,
  rotuloDia,
  type Disponibilidade as Periodo,
  type DisponibilidadePayload,
} from '../types/disponibilidade';
import type { Veterinario } from '../types/veterinario';
import { obterMensagemErro } from '../utils/erroApi';

interface EstadoFormulario {
  aberto: boolean;
  disponibilidade: Periodo | null;
  /** Muda a cada abertura para reiniciar o formulário. */
  versao: number;
}

function formatarPeriodo(periodo: Periodo): string {
  return `${periodo.hora_inicio} às ${periodo.hora_fim}`;
}

/** Ordena por dia da semana e, dentro do dia, pela hora de início. */
function compararPeriodos(a: Periodo, b: Periodo): number {
  return (
    ordemDia(a.dia_semana) - ordemDia(b.dia_semana) ||
    a.hora_inicio.localeCompare(b.hora_inicio)
  );
}

export default function Disponibilidade() {
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([]);
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  /** Texto vazio = todos os veterinários. */
  const [filtroVeterinario, setFiltroVeterinario] = useState('');

  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const [formulario, setFormulario] = useState<EstadoFormulario>({
    aberto: false,
    disponibilidade: null,
    versao: 0,
  });

  const [paraExcluir, setParaExcluir] = useState<Periodo | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const { aviso, avisoAberto, mostrarAviso, fecharAviso } = useAviso();

  /** Período sendo consultado na API antes de abrir a edição. */
  const [consultandoId, setConsultandoId] = useState<number | null>(null);

  /** Muda a cada pedido de nova busca na API. */
  const [versaoLista, setVersaoLista] = useState(0);

  // Busca veterinários e períodos sempre que o filtro ou versaoLista mudam.
  // Os estados só são alterados quando as respostas chegam, nunca de forma
  // síncrona dentro do efeito.
  useEffect(() => {
    let ativo = true;

    // As duas requisições são independentes e podem ocorrer em paralelo.
    Promise.all([
      listarVeterinarios(),
      listarDisponibilidades(filtroVeterinario ? Number(filtroVeterinario) : undefined),
    ])
      .then(([listaVeterinarios, listaPeriodos]) => {
        if (!ativo) {
          return;
        }

        setVeterinarios(listaVeterinarios);
        setPeriodos(listaPeriodos);
        setErroCarregamento(null);
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setErroCarregamento(
            obterMensagemErro(erro, 'Não foi possível carregar as disponibilidades.'),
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
  }, [filtroVeterinario, versaoLista]);

  /** Pede uma nova busca. Chamado a partir de ações do usuário. */
  function recarregar() {
    setCarregando(true);
    setVersaoLista((versao) => versao + 1);
  }

  function alterarFiltro(valor: string) {
    setCarregando(true);
    setFiltroVeterinario(valor);
  }

  function nomeVeterinario(id: number): string {
    return veterinarios.find((veterinario) => veterinario.id === id)?.nome ?? `Veterinário ${id}`;
  }

  function abrirCadastro() {
    setFormulario((atual) => ({
      aberto: true,
      disponibilidade: null,
      versao: atual.versao + 1,
    }));
  }

  /** Consulta o período na API antes de editar, para usar os dados atuais. */
  async function abrirEdicao(periodo: Periodo) {
    // Evita requisições repetidas por cliques seguidos.
    if (consultandoId !== null) {
      return;
    }

    setConsultandoId(periodo.id);

    try {
      const atual = await buscarDisponibilidade(periodo.id);

      setFormulario((estado) => ({
        aberto: true,
        disponibilidade: atual,
        versao: estado.versao + 1,
      }));
    } catch (erro) {
      mostrarAviso(
        'error',
        obterMensagemErro(erro, 'Não foi possível consultar a disponibilidade.'),
      );
      recarregar();
    } finally {
      setConsultandoId(null);
    }
  }

  function fecharFormulario() {
    setFormulario((atual) => ({ ...atual, aberto: false }));
  }

  /** Erros são repassados ao formulário, que os exibe e preserva os dados. */
  async function salvar(dados: DisponibilidadePayload) {
    const resposta = formulario.disponibilidade
      ? await atualizarDisponibilidade(formulario.disponibilidade.id, dados)
      : await cadastrarDisponibilidade(dados);

    fecharFormulario();
    mostrarAviso('success', resposta.mensagem);
    recarregar();
  }

  function abrirExclusao(periodo: Periodo) {
    setErroExclusao(null);
    setParaExcluir(periodo);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) {
      return;
    }

    setExcluindo(true);
    setErroExclusao(null);

    try {
      const resposta = await excluirDisponibilidade(paraExcluir.id);

      // A listagem só muda depois da confirmação do backend.
      setParaExcluir(null);
      mostrarAviso('success', resposta.mensagem);
      recarregar();
    } catch (erro) {
      setErroExclusao(
        obterMensagemErro(erro, 'Não foi possível excluir a disponibilidade.'),
      );
    } finally {
      setExcluindo(false);
    }
  }

  // Agrupa os períodos por profissional, em ordem alfabética.
  const grupos = veterinarios
    .map((veterinario) => ({
      veterinario,
      periodos: periodos
        .filter((periodo) => periodo.veterinario_id === veterinario.id)
        .sort(compararPeriodos),
    }))
    .filter((grupo) => grupo.periodos.length > 0)
    .sort((a, b) => a.veterinario.nome.localeCompare(b.veterinario.nome, 'pt-BR'));

  function renderizarConteudo() {
    if (carregando && veterinarios.length === 0) {
      return (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress aria-label="Carregando disponibilidades" />
            </Box>
          </CardContent>
        </Card>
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
        <Card>
          <CardContent>
            <Stack spacing={2} sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}>
              <EventAvailableIcon color="primary" sx={{ fontSize: 56 }} />

              <Typography variant="h6">Nenhum veterinário cadastrado</Typography>

              <Typography color="text.secondary">
                Cadastre um veterinário antes de definir os períodos de atendimento.
              </Typography>

              <Button component={RouterLink} to="/veterinarios" variant="contained">
                Ir para Veterinários
              </Button>
            </Stack>
          </CardContent>
        </Card>
      );
    }

    if (grupos.length === 0) {
      return (
        <Card>
          <CardContent>
            <Stack spacing={2} sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}>
              <EventAvailableIcon color="primary" sx={{ fontSize: 56 }} />

              <Typography variant="h6">Nenhum período cadastrado</Typography>

              <Typography color="text.secondary">
                {filtroVeterinario
                  ? 'Este veterinário ainda não possui períodos de atendimento.'
                  : 'Cadastre os dias e horários de atendimento dos veterinários.'}
              </Typography>

              <Button variant="contained" startIcon={<AddIcon />} onClick={abrirCadastro}>
                Cadastrar período
              </Button>
            </Stack>
          </CardContent>
        </Card>
      );
    }

    return grupos.map(({ veterinario, periodos: periodosDoVeterinario }) => (
      <Card key={veterinario.id}>
        <CardContent>
          <Typography variant="h6">{veterinario.nome}</Typography>
          <Typography color="text.secondary" sx={{ mb: 1 }}>
            {veterinario.especialidade}
          </Typography>

          <TableContainer>
            <Table size="small" aria-label={`Períodos de atendimento de ${veterinario.nome}`}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Dia da semana</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Horário</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">
                    Ações
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {periodosDoVeterinario.map((periodo) => (
                  <TableRow key={periodo.id} hover>
                    <TableCell>{rotuloDia(periodo.dia_semana)}</TableCell>
                    <TableCell>{formatarPeriodo(periodo)}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Editar">
                        <IconButton
                          aria-label={`Editar período de ${rotuloDia(periodo.dia_semana)}, ${formatarPeriodo(periodo)}`}
                          onClick={() => void abrirEdicao(periodo)}
                          disabled={consultandoId !== null}
                        >
                          {consultandoId === periodo.id ? (
                            <CircularProgress size={24} aria-label="Consultando período" />
                          ) : (
                            <EditIcon />
                          )}
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Excluir">
                        <IconButton
                          color="error"
                          aria-label={`Excluir período de ${rotuloDia(periodo.dia_semana)}, ${formatarPeriodo(periodo)}`}
                          onClick={() => abrirExclusao(periodo)}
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
        </CardContent>
      </Card>
    ));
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
            Disponibilidade
          </Typography>

          <Typography color="text.secondary">
            Organize os dias e horários de atendimento de cada veterinário.
          </Typography>
        </Box>

        {veterinarios.length > 0 && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={abrirCadastro}>
            Cadastrar período
          </Button>
        )}
      </Stack>

      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ alignItems: { md: 'center' } }}
          >
            <TextField
              select
              label="Filtrar por veterinário"
              value={filtroVeterinario}
              onChange={(evento) => alterarFiltro(evento.target.value)}
              sx={{ maxWidth: { md: 320 } }}
            >
              <MenuItem value="">Todos os veterinários</MenuItem>

              {veterinarios.map((veterinario) => (
                <MenuItem key={veterinario.id} value={String(veterinario.id)}>
                  {veterinario.nome}
                </MenuItem>
              ))}
            </TextField>

            <Alert severity="info" sx={{ flex: 1 }}>
              Os atendimentos ocorrem de segunda-feira a sábado.
            </Alert>
          </Stack>
        </CardContent>
      </Card>

      {carregando && veterinarios.length > 0 && (
        <LinearProgress aria-label="Atualizando a lista" />
      )}

      {renderizarConteudo()}

      <DisponibilidadeFormDialog
        key={formulario.versao}
        aberto={formulario.aberto}
        disponibilidade={formulario.disponibilidade}
        veterinarios={veterinarios}
        veterinarioInicialId={filtroVeterinario ? Number(filtroVeterinario) : null}
        onFechar={fecharFormulario}
        onSalvar={salvar}
      />

      <ConfirmarExclusaoDialog
        aberto={paraExcluir !== null}
        titulo="Excluir período de atendimento"
        mensagem={
          paraExcluir && (
            <>
              Deseja excluir o período de{' '}
              <strong>
                {rotuloDia(paraExcluir.dia_semana)}, {formatarPeriodo(paraExcluir)}
              </strong>{' '}
              de {nomeVeterinario(paraExcluir.veterinario_id)}? Esta ação não pode ser
              desfeita.
            </>
          )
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
