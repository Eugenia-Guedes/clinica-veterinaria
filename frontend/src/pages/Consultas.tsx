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
import CalendarMonthIcon from '@mui/icons-material/CalendarMonthOutlined';
import ClearIcon from '@mui/icons-material/Clear';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import EventBusyIcon from '@mui/icons-material/EventBusyOutlined';
import EventRepeatIcon from '@mui/icons-material/EventRepeatOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';

import AvisoSnackbar from '../components/AvisoSnackbar';
import ConfirmarExclusaoDialog from '../components/ConfirmarExclusaoDialog';
import ConsultaCancelarDialog from '../components/consultas/ConsultaCancelarDialog';
import ConsultaDetalhesDialog from '../components/consultas/ConsultaDetalhesDialog';
import ConsultaFormDialog from '../components/consultas/ConsultaFormDialog';
import ConsultaRemarcarDialog from '../components/consultas/ConsultaRemarcarDialog';
import { useAviso } from '../hooks/useAviso';
import {
  atualizarConsulta,
  buscarConsulta,
  cadastrarConsulta,
  cancelarConsulta,
  excluirConsulta,
  listarConsultas,
  listarPetsParaConsulta,
  remarcarConsulta,
} from '../services/consultasService';
import { listarDisponibilidades } from '../services/disponibilidadeService';
import { listarVeterinarios } from '../services/veterinariosService';
import {
  STATUS_CONSULTA,
  corStatusConsulta,
  formatarDataBr,
  type Consulta,
  type ConsultaAtualizacao,
  type ConsultaPayload,
  type ConsultaRemarcarPayload,
  type FiltrosConsulta,
  type PetResumo,
  type StatusConsulta,
} from '../types/consulta';
import type { Disponibilidade } from '../types/disponibilidade';
import type { Veterinario } from '../types/veterinario';
import { obterMensagemErro } from '../utils/erroApi';

interface EstadoFormulario {
  aberto: boolean;
  consulta: Consulta | null;
  versao: number;
}

interface EstadoRemarcar {
  consulta: Consulta | null;
  versao: number;
}

export default function Consultas() {
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [pets, setPets] = useState<PetResumo[]>([]);
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([]);
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([]);

  const [filtroPet, setFiltroPet] = useState('');
  const [filtroVeterinario, setFiltroVeterinario] = useState('');
  const [filtroData, setFiltroData] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<StatusConsulta | ''>('');

  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [carregouUmaVez, setCarregouUmaVez] = useState(false);

  const [formulario, setFormulario] = useState<EstadoFormulario>({
    aberto: false,
    consulta: null,
    versao: 0,
  });

  const [remarcar, setRemarcar] = useState<EstadoRemarcar>({
    consulta: null,
    versao: 0,
  });

  const [detalhesId, setDetalhesId] = useState<number | null>(null);
  const [consultandoId, setConsultandoId] = useState<number | null>(null);

  const [paraCancelar, setParaCancelar] = useState<Consulta | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null);

  const [paraExcluir, setParaExcluir] = useState<Consulta | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);

  const { aviso, avisoAberto, mostrarAviso, fecharAviso } = useAviso();
  const [versaoLista, setVersaoLista] = useState(0);

  useEffect(() => {
    let ativo = true;

    const filtros: FiltrosConsulta = {};
    if (filtroPet) {
      filtros.pet_id = Number(filtroPet);
    }
    if (filtroVeterinario) {
      filtros.veterinario_id = Number(filtroVeterinario);
    }
    if (filtroData) {
      filtros.data = filtroData;
    }
    if (filtroStatus) {
      filtros.status = filtroStatus;
    }

    Promise.all([
      listarConsultas(filtros),
      listarPetsParaConsulta(),
      listarVeterinarios(),
      listarDisponibilidades(),
    ])
      .then(([listaConsultas, listaPets, listaVeterinarios, listaDisponibilidades]) => {
        if (!ativo) {
          return;
        }

        setConsultas(listaConsultas);
        setPets(listaPets);
        setVeterinarios(listaVeterinarios);
        setDisponibilidades(listaDisponibilidades);
        setErroCarregamento(null);
        setCarregouUmaVez(true);
      })
      .catch((erro: unknown) => {
        if (ativo) {
          setErroCarregamento(
            obterMensagemErro(erro, 'Não foi possível carregar as consultas.'),
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [filtroPet, filtroVeterinario, filtroData, filtroStatus, versaoLista]);

  const possuiFiltros = Boolean(
    filtroPet || filtroVeterinario || filtroData || filtroStatus,
  );

  function recarregar() {
    setCarregando(true);
    setVersaoLista((versao) => versao + 1);
  }

  function limparFiltros() {
    setCarregando(true);
    setFiltroPet('');
    setFiltroVeterinario('');
    setFiltroData('');
    setFiltroStatus('');
  }

  function nomePet(id: number): string {
    return pets.find((pet) => pet.id === id)?.nome ?? `Pet #${id}`;
  }

  function nomeVeterinario(id: number): string {
    return (
      veterinarios.find((vet) => vet.id === id)?.nome ?? `Veterinário #${id}`
    );
  }

  function abrirCadastro() {
    setFormulario((atual) => ({
      aberto: true,
      consulta: null,
      versao: atual.versao + 1,
    }));
  }

  async function abrirEdicao(consulta: Consulta) {
    if (consultandoId !== null) {
      return;
    }

    setConsultandoId(consulta.id);

    try {
      const atual = await buscarConsulta(consulta.id);
      setFormulario((estado) => ({
        aberto: true,
        consulta: atual,
        versao: estado.versao + 1,
      }));
    } catch (erro) {
      mostrarAviso(
        'error',
        obterMensagemErro(erro, 'Não foi possível consultar o agendamento.'),
      );
      recarregar();
    } finally {
      setConsultandoId(null);
    }
  }

  function fecharFormulario() {
    setFormulario((atual) => ({ ...atual, aberto: false }));
  }

  async function salvarConsulta(dados: ConsultaPayload | ConsultaAtualizacao) {
    const resposta = formulario.consulta
      ? await atualizarConsulta(
          formulario.consulta.id,
          dados as ConsultaAtualizacao,
        )
      : await cadastrarConsulta(dados as ConsultaPayload);

    fecharFormulario();
    mostrarAviso('success', resposta.mensagem);
    recarregar();
  }

  function abrirRemarcacao(consulta: Consulta) {
    setRemarcar((atual) => ({
      consulta,
      versao: atual.versao + 1,
    }));
  }

  function fecharRemarcacao() {
    setRemarcar((atual) => ({ ...atual, consulta: null }));
  }

  async function confirmarRemarcacao(
    id: number,
    dados: ConsultaRemarcarPayload,
  ) {
    const resposta = await remarcarConsulta(id, dados);
    fecharRemarcacao();
    mostrarAviso('success', resposta.mensagem);
    recarregar();
  }

  function abrirCancelamento(consulta: Consulta) {
    setErroCancelamento(null);
    setParaCancelar(consulta);
  }

  async function confirmarCancelamento() {
    if (!paraCancelar) {
      return;
    }

    setCancelando(true);
    setErroCancelamento(null);

    try {
      const resposta = await cancelarConsulta(paraCancelar.id);
      setParaCancelar(null);
      mostrarAviso('success', resposta.mensagem);
      recarregar();
    } catch (erro) {
      setErroCancelamento(
        obterMensagemErro(erro, 'Não foi possível cancelar a consulta.'),
      );
    } finally {
      setCancelando(false);
    }
  }

  function abrirExclusao(consulta: Consulta) {
    setErroExclusao(null);
    setParaExcluir(consulta);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) {
      return;
    }

    setExcluindo(true);
    setErroExclusao(null);

    try {
      const resposta = await excluirConsulta(paraExcluir.id);
      setParaExcluir(null);
      mostrarAviso('success', resposta.mensagem);
      recarregar();
    } catch (erro) {
      setErroExclusao(
        obterMensagemErro(erro, 'Não foi possível excluir a consulta.'),
      );
    } finally {
      setExcluindo(false);
    }
  }

  const podeAgendar = pets.length > 0 && veterinarios.length > 0;
  const consultaDetalhes =
    detalhesId !== null
      ? consultas.find((item) => item.id === detalhesId) ?? null
      : null;

  function renderizarConteudo() {
    if (carregando && !carregouUmaVez) {
      return (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress aria-label="Carregando consultas" />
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

    if (!podeAgendar && consultas.length === 0 && !possuiFiltros) {
      return (
        <Card>
          <CardContent>
            <Stack
              spacing={2}
              sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}
            >
              <CalendarMonthIcon color="primary" sx={{ fontSize: 56 }} />

              <Typography variant="h6">
                Pré-requisitos para agendamento
              </Typography>

              <Typography color="text.secondary">
                {pets.length === 0 && veterinarios.length === 0
                  ? 'Cadastre ao menos um pet e um veterinário antes de agendar consultas.'
                  : pets.length === 0
                    ? 'Cadastre ao menos um pet antes de agendar consultas.'
                    : 'Cadastre ao menos um veterinário (e sua disponibilidade) antes de agendar consultas.'}
              </Typography>

              <Stack direction="row" spacing={2}>
                {pets.length === 0 && (
                  <Button
                    component={RouterLink}
                    to="/pets"
                    variant="contained"
                  >
                    Ir para Pets
                  </Button>
                )}
                {veterinarios.length === 0 && (
                  <Button
                    component={RouterLink}
                    to="/veterinarios"
                    variant="contained"
                  >
                    Ir para Veterinários
                  </Button>
                )}
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      );
    }

    if (consultas.length === 0) {
      return (
        <Card>
          <CardContent>
            <Stack
              spacing={2}
              sx={{ py: 8, alignItems: 'center', textAlign: 'center' }}
            >
              <CalendarMonthIcon color="primary" sx={{ fontSize: 56 }} />

              <Typography variant="h6">
                {possuiFiltros
                  ? 'Nenhuma consulta encontrada'
                  : 'Nenhuma consulta agendada'}
              </Typography>

              <Typography color="text.secondary">
                {possuiFiltros
                  ? 'Tente ajustar ou limpar os filtros aplicados.'
                  : 'Agende a primeira consulta da clínica.'}
              </Typography>

              {possuiFiltros ? (
                <Button
                  variant="outlined"
                  startIcon={<ClearIcon />}
                  onClick={limparFiltros}
                >
                  Limpar filtros
                </Button>
              ) : (
                podeAgendar && (
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={abrirCadastro}
                  >
                    Agendar consulta
                  </Button>
                )
              )}
            </Stack>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <TableContainer>
          <Table aria-label="Lista de consultas">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#F1F5F9' }}>
                <TableCell sx={{ fontWeight: 600 }}>Data</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Horário</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Pet</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Veterinário</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Motivo</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }} align="right">
                  Ações
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {consultas.map((consulta) => {
                const estaCancelada = consulta.status === 'Cancelada';
                return (
                  <TableRow key={consulta.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {formatarDataBr(consulta.data)}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {consulta.hora} – {consulta.hora_fim}{' '}
                      <Typography
                        component="span"
                        variant="caption"
                        color="text.secondary"
                      >
                        ({consulta.duracao_minutos} min)
                      </Typography>
                    </TableCell>

                    <TableCell>{nomePet(consulta.pet_id)}</TableCell>

                    <TableCell>
                      {nomeVeterinario(consulta.veterinario_id)}
                    </TableCell>

                    <TableCell sx={{ maxWidth: 240 }}>
                      {consulta.motivo ? (
                        <Typography variant="body2" noWrap title={consulta.motivo}>
                          {consulta.motivo}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={consulta.status}
                        color={corStatusConsulta(consulta.status)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>

                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Detalhes">
                        <IconButton
                          aria-label={`Ver detalhes da consulta #${consulta.id}`}
                          onClick={() => setDetalhesId(consulta.id)}
                        >
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>

                      <Tooltip
                        title={
                          estaCancelada
                            ? 'Consultas canceladas não podem ser remarcadas'
                            : 'Remarcar'
                        }
                      >
                        <span>
                          <IconButton
                            aria-label={`Remarcar consulta #${consulta.id}`}
                            onClick={() => abrirRemarcacao(consulta)}
                            disabled={estaCancelada}
                          >
                            <EventRepeatIcon />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Editar">
                        <IconButton
                          aria-label={`Editar consulta #${consulta.id}`}
                          onClick={() => void abrirEdicao(consulta)}
                          disabled={consultandoId !== null}
                        >
                          {consultandoId === consulta.id ? (
                            <CircularProgress
                              size={24}
                              aria-label="Consultando agendamento"
                            />
                          ) : (
                            <EditIcon />
                          )}
                        </IconButton>
                      </Tooltip>

                      <Tooltip
                        title={
                          estaCancelada ? 'Consulta já cancelada' : 'Cancelar'
                        }
                      >
                        <span>
                          <IconButton
                            color="warning"
                            aria-label={`Cancelar consulta #${consulta.id}`}
                            onClick={() => abrirCancelamento(consulta)}
                            disabled={estaCancelada}
                          >
                            <EventBusyIcon />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title="Excluir">
                        <IconButton
                          color="error"
                          aria-label={`Excluir consulta #${consulta.id}`}
                          onClick={() => abrirExclusao(consulta)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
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
            Consultas
          </Typography>

          <Typography color="text.secondary">
            Gerencie agendamentos, remarcações e cancelamentos de consultas.
          </Typography>
        </Box>

        {podeAgendar && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={abrirCadastro}
          >
            Agendar consulta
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
              label="Pet"
              value={filtroPet}
              onChange={(evento) => {
                setCarregando(true);
                setFiltroPet(evento.target.value);
              }}
            >
              <MenuItem value="">Todos os pets</MenuItem>
              {pets.map((pet) => (
                <MenuItem key={pet.id} value={String(pet.id)}>
                  {pet.nome}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Veterinário"
              value={filtroVeterinario}
              onChange={(evento) => {
                setCarregando(true);
                setFiltroVeterinario(evento.target.value);
              }}
            >
              <MenuItem value="">Todos os veterinários</MenuItem>
              {veterinarios.map((veterinario) => (
                <MenuItem key={veterinario.id} value={String(veterinario.id)}>
                  {veterinario.nome}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              type="date"
              label="Data"
              value={filtroData}
              onChange={(evento) => {
                setCarregando(true);
                setFiltroData(evento.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              select
              label="Status"
              value={filtroStatus}
              onChange={(evento) => {
                setCarregando(true);
                setFiltroStatus(evento.target.value as StatusConsulta | '');
              }}
            >
              <MenuItem value="">Todos os status</MenuItem>
              {STATUS_CONSULTA.map((item) => (
                <MenuItem key={item.valor} value={item.valor}>
                  {item.rotulo}
                </MenuItem>
              ))}
            </TextField>

            {possuiFiltros && (
              <Button
                variant="outlined"
                startIcon={<ClearIcon />}
                onClick={limparFiltros}
                sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
              >
                Limpar
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>

      {carregando && carregouUmaVez && (
        <LinearProgress aria-label="Atualizando a lista de consultas" />
      )}

      {renderizarConteudo()}

      <ConsultaFormDialog
        key={`form-${formulario.versao}`}
        aberto={formulario.aberto}
        consulta={formulario.consulta}
        pets={pets}
        veterinarios={veterinarios}
        disponibilidades={disponibilidades}
        onFechar={fecharFormulario}
        onSalvar={salvarConsulta}
      />

      {remarcar.consulta && (
        <ConsultaRemarcarDialog
          key={`remarcar-${remarcar.versao}`}
          consulta={remarcar.consulta}
          nomePet={nomePet(remarcar.consulta.pet_id)}
          nomeVeterinario={nomeVeterinario(remarcar.consulta.veterinario_id)}
          disponibilidades={disponibilidades}
          onFechar={fecharRemarcacao}
          onConfirmar={confirmarRemarcacao}
        />
      )}

      {detalhesId !== null && (
        <ConsultaDetalhesDialog
          consultaId={detalhesId}
          nomePet={
            consultaDetalhes
              ? nomePet(consultaDetalhes.pet_id)
              : `Pet #${detalhesId}`
          }
          nomeVeterinario={
            consultaDetalhes
              ? nomeVeterinario(consultaDetalhes.veterinario_id)
              : '—'
          }
          onFechar={() => setDetalhesId(null)}
        />
      )}

      <ConsultaCancelarDialog
        consulta={paraCancelar}
        nomePet={paraCancelar ? nomePet(paraCancelar.pet_id) : ''}
        nomeVeterinario={
          paraCancelar ? nomeVeterinario(paraCancelar.veterinario_id) : ''
        }
        processando={cancelando}
        erro={erroCancelamento}
        onConfirmar={() => void confirmarCancelamento()}
        onFechar={() => setParaCancelar(null)}
      />

      <ConfirmarExclusaoDialog
        aberto={paraExcluir !== null}
        titulo="Excluir consulta"
        mensagem={
          paraExcluir && (
            <>
              Deseja excluir permanentemente a consulta de{' '}
              <strong>{nomePet(paraExcluir.pet_id)}</strong> em{' '}
              <strong>
                {formatarDataBr(paraExcluir.data)} às {paraExcluir.hora}
              </strong>
              ? Esta ação não pode ser desfeita.
            </>
          )
        }
        processando={excluindo}
        erro={erroExclusao}
        onConfirmar={() => void confirmarExclusao()}
        onCancelar={() => setParaExcluir(null)}
      />

      <AvisoSnackbar
        aviso={aviso}
        aberto={avisoAberto}
        onFechar={fecharAviso}
      />
    </Stack>
  );
}
