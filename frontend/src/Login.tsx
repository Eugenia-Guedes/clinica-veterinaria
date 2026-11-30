import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { autenticacaoService } from './services/autenticacao'
import './Login.css'

interface LoginProps {
  onAuthenticated: (nome: string) => void
}

export default function Login({ onAuthenticated }: LoginProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')

    if (!email.trim() || !senha) {
      setErro('Informe seu e-mail e sua senha.')
      return
    }

    setCarregando(true)

    try {
      const resultado = await autenticacaoService.login(email.trim(), senha)

      if (resultado.usuario.perfil !== 'admin') {
        setErro('Acesso restrito a administradores.')
        return
      }

      localStorage.setItem('access_token', resultado.access_token)
      localStorage.setItem('usuario_nome', resultado.usuario.nome)
      localStorage.setItem('usuario_perfil', resultado.usuario.perfil)

      onAuthenticated(resultado.usuario.nome)
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const mensagem = error.response?.data?.erro

        setErro(
          typeof mensagem === 'string'
            ? mensagem
            : error.response?.status === 401
              ? 'E-mail ou senha inv?lidos.'
              : 'N?o foi poss?vel conectar ? API.',
        )
      } else {
        setErro('Ocorreu um erro inesperado ao realizar o login.')
      }
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon" aria-hidden="true">✚</div>
          <div className="login-brand-copy">
            <strong>Gestão Veterinária</strong>
            <small>ACESSO ADMINISTRATIVO</small>
          </div>
        </div>

        <div className="login-heading">
          <span className="eyebrow">ACESSO À PLATAFORMA</span>
          <h1>Bem-vindo de volta</h1>
          <p>Entre com suas credenciais para acessar o sistema.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="seu@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="senha">Senha</label>
          <div className="password-field">
            <input
              id="senha"
              type={mostrarSenha ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setMostrarSenha((atual) => !atual)}
            >
              {mostrarSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {erro && <div className="login-error" role="alert">{erro}</div>}

          <button className="login-submit" type="submit" disabled={carregando}>
            {carregando ? 'Autenticando...' : 'Entrar na plataforma'}
          </button>
        </form>

        <p className="login-footer">Sistema de gestão da clínica veterinária</p>
      </section>
    </main>
  )
}
