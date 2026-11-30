import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import './App.css'
import { veterinariosService } from './services/veterinarios'
import { autenticacaoService } from './services/autenticacao'
import type { Veterinario } from './types/veterinario'
import DisponibilidadePage from './modules/disponibilidade/pages/DisponibilidadePage'

type Section = 'dashboard' | 'veterinarios' | 'disponibilidade'
type FormularioVeterinario = { nome: string; especialidade: string }

function mensagemErro(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return 'Ocorreu um erro inesperado. Tente novamente.'
  }

  const status = error.response?.status
  const dados = error.response?.data as { erro?: string; mensagem?: string } | undefined

  if (status === 401) return 'Sua sessão expirou. Entre novamente.'
  if (status === 403) return 'Seu usuário não tem permissão de administrador para realizar esta operação.'
  if (status === 409) return dados?.erro || dados?.mensagem || 'Não foi possível concluir a operação porque existem registros vinculados.'
  if (status === 400) return dados?.erro || dados?.mensagem || 'Verifique os dados informados.'
  if (!error.response) return 'Não foi possível conectar à API. Verifique se o servidor está ativo.'

  return dados?.erro || dados?.mensagem || 'Não foi possível concluir a operação.'
}

function App() {
  const [section, setSection] = useState<Section>('dashboard')
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [veterinarioEditando, setVeterinarioEditando] = useState<Veterinario | null>(null)
  const [formulario, setFormulario] = useState<FormularioVeterinario>({
    nome: '',
    especialidade: '',
  })
  const [erroFormulario, setErroFormulario] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindoId, setExcluindoId] = useState<number | null>(null)

  const nomeUsuario = localStorage.getItem('usuario_nome') || 'Usuário'

  async function carregarVeterinarios() {
    setCarregando(true)
    setErro('')

    try {
      const dados = await veterinariosService.listar()
      setVeterinarios(dados)
    } catch (error) {
      setErro(mensagemErro(error))
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (section !== 'veterinarios') return

    let ativo = true

    async function carregar() {
      try {
        const dados = await veterinariosService.listar()
        if (ativo) {
          setVeterinarios(dados)
          setErro('')
        }
      } catch (error) {
        if (ativo) setErro(mensagemErro(error))
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    void carregar()
    return () => { ativo = false }
  }, [section])

  const veterinariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return veterinarios.filter((veterinario) =>
      `${veterinario.nome} ${veterinario.especialidade}`
        .toLocaleLowerCase('pt-BR')
        .includes(termo),
    )
  }, [veterinarios, busca])

  const navigation = [
    { id: 'dashboard', label: 'Visão geral', icon: '▦' },
    { id: 'veterinarios', label: 'Veterinários', icon: '✚' },
    { id: 'disponibilidade', label: 'Disponibilidade', icon: '◷' },
  ] as const

  function abrirCadastro() {
    setVeterinarioEditando(null)
    setFormulario({ nome: '', especialidade: '' })
    setErroFormulario('')
    setModalAberto(true)
  }

  function abrirEdicao(veterinario: Veterinario) {
    setVeterinarioEditando(veterinario)
    setFormulario({
      nome: veterinario.nome,
      especialidade: veterinario.especialidade,
    })
    setErroFormulario('')
    setModalAberto(true)
  }

  async function salvarVeterinario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErroFormulario('')

    const dados = {
      nome: formulario.nome.trim(),
      especialidade: formulario.especialidade.trim(),
    }

    if (!dados.nome || !dados.especialidade) {
      setErroFormulario('Preencha o nome e a especialidade.')
      return
    }

    setSalvando(true)

    try {
      if (veterinarioEditando) {
        await veterinariosService.atualizar(veterinarioEditando.id, dados)
      } else {
        await veterinariosService.cadastrar(dados)
      }

      setModalAberto(false)
      await carregarVeterinarios()
    } catch (error) {
      setErroFormulario(mensagemErro(error))
    } finally {
      setSalvando(false)
    }
  }

  async function excluirVeterinario(veterinario: Veterinario) {
    const confirmar = window.confirm(
      `Deseja realmente excluir o cadastro de ${veterinario.nome}?`,
    )

    if (!confirmar) return

    setExcluindoId(veterinario.id)
    setErro('')

    try {
      await veterinariosService.excluir(veterinario.id)
      await carregarVeterinarios()
    } catch (error) {
      setErro(mensagemErro(error))
    } finally {
      setExcluindoId(null)
    }
  }

  function sair() {
    autenticacaoService.logout()
    window.location.reload()
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">✚</div>
          <div className="brand-copy">
            <strong>Gestão</strong>
            <span>ÁREA ADMINISTRATIVA</span>
          </div>
        </div>

        <div className="nav-caption">MENU PRINCIPAL</div>
        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${section === item.id ? 'active' : ''}`}
              onClick={() => setSection(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {nomeUsuario.charAt(0).toUpperCase()}
          </div>
          <div className="profile-info">
            <strong>{nomeUsuario}</strong>
            <span>Usuário autenticado</span>
          </div>
          <button className="logout-button" onClick={sair} title="Sair">
            ↪
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Painel administrativo /</span>
            <strong>{navigation.find((item) => item.id === section)?.label}</strong>
          </div>
          <div className="topbar-status">
            <span className="status-dot" />
            Área restrita • Administrador
          </div>
        </header>

        <section className="page-content">
          <div className="welcome">
            <div>
              <span className="eyebrow">GESTÃO DA CLÍNICA</span>
              <h1>
                {section === 'dashboard' && 'Visão geral'}
                {section === 'veterinarios' && 'Veterinários'}
                {section === 'disponibilidade' && 'Disponibilidade'}
              </h1>
              <p>
                {section === 'dashboard' && 'Gerencie a equipe e os horários de atendimento.'}
                {section === 'veterinarios' && 'Consulte e gerencie os profissionais da clínica.'}
                {section === 'disponibilidade' && 'Organize os horários de atendimento dos profissionais.'}
              </p>
            </div>
          </div>

          {section === 'dashboard' && (
            <div className="dashboard-grid">
              <button
                type="button"
                className="dashboard-card"
                onClick={() => setSection('veterinarios')}
              >
                <span className="dashboard-card-icon">✚</span>
                <span className="dashboard-card-content">
                  <strong>Veterinários</strong>
                  <span>Cadastre, consulte e gerencie os profissionais.</span>
                  <small>Acessar módulo <span aria-hidden="true">→</span></small>
                </span>
              </button>

              <button
                type="button"
                className="dashboard-card"
                onClick={() => setSection('disponibilidade')}
              >
                <span className="dashboard-card-icon">◷</span>
                <span className="dashboard-card-content">
                  <strong>Disponibilidade</strong>
                  <span>Organize os dias e horários de atendimento.</span>
                  <small>Acessar módulo <span aria-hidden="true">→</span></small>
                </span>
              </button>
            </div>
          )}

          {section === 'veterinarios' && (
            <div className="module-panel">
              <div className="module-toolbar">
                <div>
                  <h2>Equipe veterinária</h2>
                  <span>{veterinarios.length} profissional(is) cadastrado(s)</span>
                </div>
                <button className="primary-button" onClick={abrirCadastro}>
                  + Novo veterinário
                </button>
              </div>

              <input
                className="search-input"
                type="search"
                placeholder="Buscar por nome ou especialidade..."
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
              />

              {carregando && <p className="feedback">Carregando veterinários...</p>}

              {!carregando && erro && (
                <div className="error-message">
                  <p>{erro}</p>
                  <button className="secondary-button" onClick={() => void carregarVeterinarios()}>
                    Tentar novamente
                  </button>
                </div>
              )}

              {!carregando && !erro && veterinariosFiltrados.length === 0 && (
                <div className="empty-state">
                  <span>✚</span>
                  <h2>{busca ? 'Nenhum resultado encontrado' : 'Nenhum veterinário cadastrado'}</h2>
                  <p>
                    {busca
                      ? 'Tente buscar por outro nome ou especialidade.'
                      : 'Cadastre o primeiro profissional para começar.'}
                  </p>
                </div>
              )}

              {!carregando && !erro && veterinariosFiltrados.length > 0 && (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>PROFISSIONAL</th>
                        <th>ESPECIALIDADE</th>
                        <th>IDENTIFICAÇÃO</th>
                        <th>AÇÕES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {veterinariosFiltrados.map((veterinario) => (
                        <tr key={veterinario.id}>
                          <td>
                            <div className="vet-name">
                              <span className="vet-avatar">
                                {veterinario.nome.charAt(0).toUpperCase()}
                              </span>
                              <strong>{veterinario.nome}</strong>
                            </div>
                          </td>
                          <td>{veterinario.especialidade}</td>
                          <td>#{veterinario.id}</td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="action-button"
                                onClick={() => abrirEdicao(veterinario)}
                              >
                                Editar
                              </button>
                              <button
                                className="action-button danger"
                                disabled={excluindoId === veterinario.id}
                                onClick={() => void excluirVeterinario(veterinario)}
                              >
                                {excluindoId === veterinario.id ? 'Excluindo...' : 'Excluir'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {section === 'disponibilidade' && <DisponibilidadePage />}
        </section>
      </main>

      {modalAberto && (
        <div className="modal-overlay" onClick={() => setModalAberto(false)}>
          <section
            className="vet-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vet-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">EQUIPE VETERINÁRIA</span>
                <h2 id="vet-modal-title">
                  {veterinarioEditando ? 'Editar profissional' : 'Novo veterinário'}
                </h2>
              </div>
              <button
                className="modal-close"
                type="button"
                onClick={() => setModalAberto(false)}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={salvarVeterinario}>
              <label htmlFor="vet-nome">Nome completo</label>
              <input
                id="vet-nome"
                value={formulario.nome}
                onChange={(event) =>
                  setFormulario((atual) => ({ ...atual, nome: event.target.value }))
                }
                maxLength={100}
                placeholder="Nome do profissional"
                required
              />

              <label htmlFor="vet-especialidade">Especialidade</label>
              <input
                id="vet-especialidade"
                value={formulario.especialidade}
                onChange={(event) =>
                  setFormulario((atual) => ({ ...atual, especialidade: event.target.value }))
                }
                maxLength={60}
                placeholder="Ex.: Clínica médica"
                required
              />

              {erroFormulario && (
                <div className="error-message form-error" role="alert">
                  {erroFormulario}
                </div>
              )}

              <div className="modal-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setModalAberto(false)}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button className="primary-button" type="submit" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar profissional'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
