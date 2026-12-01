import { useState } from 'react';
import type { FormEvent } from 'react';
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
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import useAuth from '../hooks/useAuth';
import { atualizarUsuario, excluirUsuario } from '../services/usuariosService';
import type { UsuarioAtualizacao } from '../types/usuario';
import { mensagemDeErro } from '../utils/erros';
import { validarUsuario } from '../utils/validacao';

export default function Perfil() {
  const { usuario, atualizarUsuarioLogado, sair } = useAuth();

  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [email, setEmail] = useState(usuario?.email ?? '');
  const [telefone, setTelefone] = useState(usuario?.telefone ?? '');
  const [novaSenha, setNovaSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  // essa rota só abre logado, mas o TypeScript não sabe disso
  if (!usuario) {
    return null;
  }

  const aoSalvar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro(null);
    setSucesso(null);

    const problema = validarUsuario(
      {
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.trim(),
        senha: novaSenha,
      },
      false,
    );

    if (problema) {
      setErro(problema);
      return;
    }

    // manda só o que mudou, a API aceita atualização parcial
    const dados: UsuarioAtualizacao = {};

    if (nome.trim() !== usuario.nome) dados.nome = nome.trim();
    if (email.trim() !== usuario.email) dados.email = email.trim();
    if (telefone.trim() !== usuario.telefone) dados.telefone = telefone.trim();
    if (novaSenha) dados.senha = novaSenha;

    if (Object.keys(dados).length === 0) {
      setErro('Você não alterou nenhum dado.');
      return;
    }

    setSalvando(true);

    try {
      const resposta = await atualizarUsuario(usuario.id, dados);

      atualizarUsuarioLogado(resposta.usuario);
      setNome(resposta.usuario.nome);
      setEmail(resposta.usuario.email);
      setTelefone(resposta.usuario.telefone);
      setNovaSenha('');
      setSucesso('Dados atualizados com sucesso!');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  const aoExcluir = async () => {
    setExcluindo(true);

    try {
      await excluirUsuario(usuario.id);

      // sem conta não tem sessão: sair() já manda pro login
      sair();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setConfirmando(false);
      setExcluindo(false);
    }
  };

  return (
    <Stack spacing={3} sx={{ maxWidth: 640 }}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Meu perfil
        </Typography>

        <Typography color="text.secondary">
          Veja e atualize os dados da sua conta.
        </Typography>
      </Box>

      <Card>
        <CardContent>
          <form onSubmit={aoSalvar} noValidate>
            <Stack spacing={2}>
              {erro && <Alert severity="error">{erro}</Alert>}
              {sucesso && <Alert severity="success">{sucesso}</Alert>}

              <TextField
                label="Nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />

              <TextField
                label="E-mail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <TextField
                label="Telefone"
                type="tel"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
              />

              <TextField
                label="Nova senha"
                type="password"
                autoComplete="new-password"
                helperText="Deixe em branco pra manter a senha atual"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
              />

              <Box>
                <Button type="submit" variant="contained" disabled={salvando}>
                  {salvando ? (
                    <CircularProgress size={22} color="inherit" />
                  ) : (
                    'Salvar alterações'
                  )}
                </Button>
              </Box>
            </Stack>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Excluir conta</Typography>

            <Typography color="text.secondary">
              Essa ação não tem volta. Seus pets e as consultas deles também
              serão excluídos.
            </Typography>

            <Box>
              <Button
                variant="outlined"
                color="error"
                onClick={() => setConfirmando(true)}
              >
                Excluir minha conta
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={confirmando} onClose={() => setConfirmando(false)}>
        <DialogTitle>Excluir a conta?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Sua conta, seus pets e as consultas deles serão apagados de vez.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setConfirmando(false)} disabled={excluindo}>
            Cancelar
          </Button>

          <Button color="error" onClick={aoExcluir} disabled={excluindo}>
            {excluindo ? <CircularProgress size={20} color="inherit" /> : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
