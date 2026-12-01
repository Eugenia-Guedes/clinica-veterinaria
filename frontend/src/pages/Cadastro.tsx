import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, Navigate } from 'react-router-dom';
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
import { cadastrar } from '../services/usuariosService';
import { mensagemDeErro } from '../utils/erros';
import { validarUsuario } from '../utils/validacao';

export default function Cadastro() {
  const { estaLogado, entrar } = useAuth();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  if (estaLogado) {
    return <Navigate to="/" replace />;
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);

    const dados = {
      nome: nome.trim(),
      email: email.trim(),
      telefone: telefone.trim(),
      senha,
    };

    const problema = validarUsuario(dados, true);

    if (problema) {
      setErro(problema);
      return;
    }

    if (senha !== confirmacao) {
      setErro('As senhas não são iguais.');
      return;
    }

    setCarregando(true);

    try {
      await cadastrar(dados);

      // conta criada: já entra direto, sem pedir login de novo
      try {
        await entrar(dados.email, dados.senha);
      } catch {
        setErro('Conta criada! Mas não deu pra entrar sozinho, faz o login.');
        setCarregando(false);
      }
    } catch (e) {
      setErro(mensagemDeErro(e));
      setCarregando(false);
    }
  }

  return (
    <CartaoAcesso
      titulo="Criar conta"
      subtitulo="Preencha os dados pra se cadastrar"
    >
      <form onSubmit={aoEnviar} noValidate>
        <Stack spacing={2}>
          {erro && <Alert severity="error">{erro}</Alert>}

          <TextField
            label="Nome"
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />

          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            label="Telefone"
            type="tel"
            autoComplete="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />

          <TextField
            label="Senha"
            type="password"
            autoComplete="new-password"
            helperText="Mínimo de 8 caracteres"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />

          <TextField
            label="Confirmar senha"
            type="password"
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
          />

          <Button type="submit" variant="contained" disabled={carregando}>
            {carregando ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              'Cadastrar'
            )}
          </Button>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center' }}
          >
            Já tem conta?{' '}
            <MuiLink component={RouterLink} to="/login">
              Entrar
            </MuiLink>
          </Typography>
        </Stack>
      </form>
    </CartaoAcesso>
  );
}
