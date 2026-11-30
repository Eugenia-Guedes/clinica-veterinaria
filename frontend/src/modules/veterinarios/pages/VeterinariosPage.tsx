import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import { veterinariosService } from '../../../services/veterinarios'
import type { Veterinario } from '../../../types/veterinario'
import './VeterinariosPage.css'

export default function VeterinariosPage() {
  const [lista, setLista] = useState<Veterinario[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [modal, setModal] = useState(false)
  const [editando, setEditando] = useState<Veterinario | null>(null)
  const [nome, setNome] = useState('')
  const [especialidade, setEspecialidade] = useState('')
  const [erroFormulario, setErroFormulario] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState<number | null>(null)

  function mensagemErro(error: unknown): string {
    if (!axios.isAxiosError(error)) return 'Ocorreu um erro inesperado.'
    const status = error.response?.status
    const dados = error.response?.data as { erro?: string; mensagem?: string } | undefined

    if (status === 401) return 'Sua sessão expirou. Entre novamente.'
    if (status === 403) return 'Você não tem permissão de administrador.'
    if (status === 409) return dados?.erro || 'Existem registros vinculados a este veterinário.'
    if (status === 400) return dados?.erro || 'Verifique os dados informados.'
    if (!error.response) return 'Não foi possível conectar à API.'

    return dados?.erro || dados?.mensagem || 'Não foi possível concluir a operação.'
  }

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      setLista(await veterinariosService.listar())
    } catch (error) {
      setErro(mensagemErro(error))
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    let ativo = true

    veterinariosService.listar()
      .then((dados) => {
        if (!ativo) return
        setLista(dados)
        setErro('')
      })
      .catch((error: unknown) => {
        if (ativo) setErro(mensagemErro(error))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')
    return lista.filter((item) =>
      `${item.nome} ${item.especialidade}`.toLocaleLowerCase('pt-BR').includes(termo),
    )
  }, [lista, busca])

  function abrirCadastro() {
    setEditando(null)
    setNome('')
    setEspecialidade('')
    setErroFormulario('')
    setModal(true)
  }

  function abrirEdicao(item: Veterinario) {
    setEditando(item)
    setNome(item.nome)
    setEspecialidade(item.especialidade)
    setErroFormulario('')
    setModal(true)
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErroFormulario('')

    const dados = { nome: nome.trim(), especialidade: especialidade.trim() }

    if (!dados.nome || !dados.especialidade) {
      setErroFormulario('Preencha o nome e a especialidade.')
      return
    }

    setSalvando(true)
    try {
      if (editando) {
        await veterinariosService.atualizar(editando.id, dados)
      } else {
        await veterinariosService.cadastrar(dados)
      }
      setModal(false)
      await carregar()
    } catch (error) {
      setErroFormulario(mensagemErro(error))
    } finally {
      setSalvando(false)
    }
  }

  async function excluir(item: Veterinario) {
    if (!window.confirm(`Deseja realmente excluir ${item.nome}?`)) return

    setExcluindo(item.id)
    setErro('')
    try {
      await veterinariosService.excluir(item.id)
      await carregar()
    } catch (error) {
      setErro(mensagemErro(error))
    } finally {
      setExcluindo(null)
    }
  }

  return (
    <section className="veterinarios-page">
      <header className="vet-page-header">
        <div>
          <h1>Veterinários</h1>
          <p>Consulte e gerencie os profissionais cadastrados.</p>
        </div>
        <button className="vet-primary" onClick={abrirCadastro}>
          Novo veterinário
        </button>
      </header>

      <div className="vet-panel">
        <div className="vet-toolbar">
          <strong>{lista.length} profissional(is) cadastrado(s)</strong>
          <input
            type="search"
            placeholder="Buscar por nome ou especialidade..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            aria-label="Buscar veterinários"
          />
        </div>

        {carregando && <p className="vet-feedback">Carregando veterinários...</p>}

        {!carregando && erro && (
          <div className="vet-error" role="alert">
            <p>{erro}</p>
            <button onClick={() => void carregar()}>Tentar novamente</button>
          </div>
        )}

        {!carregando && !erro && filtrados.length === 0 && (
          <div className="vet-empty">
            <h2>{busca ? 'Nenhum resultado encontrado' : 'Nenhum veterinário cadastrado'}</h2>
            <p>{busca ? 'Tente outro termo de pesquisa.' : 'Cadastre o primeiro profissional.'}</p>
          </div>
        )}

        {!carregando && !erro && filtrados.length > 0 && (
          <div className="vet-table-wrapper">
            <table className="vet-table">
              <thead>
                <tr>
                  <th>Profissional</th>
                  <th>Especialidade</th>
                  <th>Identificação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((item) => (
                  <tr key={item.id}>
                    <td>{item.nome}</td>
                    <td>{item.especialidade}</td>
                    <td>#{item.id}</td>
                    <td>
                      <div className="vet-actions">
                        <button onClick={() => abrirEdicao(item)}>Editar</button>
                        <button
                          className="vet-danger"
                          disabled={excluindo === item.id}
                          onClick={() => void excluir(item)}
                        >
                          {excluindo === item.id ? 'Excluindo...' : 'Excluir'}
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

      {modal && (
        <div className="vet-modal-overlay" onClick={() => !salvando && setModal(false)}>
          <section
            className="vet-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vet-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="vet-modal-title">
              {editando ? 'Editar veterinário' : 'Novo veterinário'}
            </h2>

            <form onSubmit={salvar}>
              <label htmlFor="vet-nome">Nome completo</label>
              <input
                id="vet-nome"
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                maxLength={100}
                required
              />

              <label htmlFor="vet-especialidade">Especialidade</label>
              <input
                id="vet-especialidade"
                value={especialidade}
                onChange={(event) => setEspecialidade(event.target.value)}
                maxLength={60}
                required
              />

              {erroFormulario && <p className="vet-error" role="alert">{erroFormulario}</p>}

              <div className="vet-modal-actions">
                <button type="button" onClick={() => setModal(false)} disabled={salvando}>
                  Cancelar
                </button>
                <button type="submit" className="vet-primary" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
