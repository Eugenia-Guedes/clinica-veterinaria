import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, Navigate, useLocation } from 'react-router-dom';
import {
  Alert,
  Button,
  CircularProgress,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import CartaoAcesso from '../components/CartaoAcesso';
import useAuth from '../hooks/useAuth';
import { mensagemDeErro } from '../utils/erros';

export default function Login() {
  const { estaLogado, entrar, mensagemSessao, limparMensagemSessao } =
    useAuth();
  const local = useLocation();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const destino = (local.state as { de?: string } | null)?.de ?? '/';

  // já logou (ou já estava logado): vai direto pra página de destino
  if (estaLogado) {
    return <Navigate to={destino} replace />;
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    limparMensagemSessao();

    if (!email.trim() || !senha) {
      setErro('Preenche o e-mail e a senha.');
      return;
    }

    setCarregando(true);

    try {
      await entrar(email.trim(), senha);
    } catch (e) {
      setErro(mensagemDeErro(e));
      setCarregando(false);
    }
  }

  return (
    <CartaoAcesso
      titulo="Clínica Veterinária"
      subtitulo="Entre com a sua conta pra continuar"
    >
      <form onSubmit={aoEnviar} noValidate>
        <Stack spacing={2}>
          {mensagemSessao && <Alert severity="warning">{mensagemSessao}</Alert>}
          {erro && <Alert severity="error">{erro}</Alert>}

          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            label="Senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />

          <Button type="submit" variant="contained" disabled={carregando}>
            {carregando ? <CircularProgress size={22} color="inherit" /> : 'Entrar'}
          </Button>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center' }}
          >
            Ainda não tem conta?{' '}
            <MuiLink component={RouterLink} to="/cadastro">
              Cadastre-se
            </MuiLink>
          </Typography>
        </Stack>
      </form>
    </CartaoAcesso>
  );
}
