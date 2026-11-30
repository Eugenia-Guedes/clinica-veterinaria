import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { veterinariosService } from '../../../services/veterinarios'
import type { Veterinario } from '../../../types/veterinario'
import { disponibilidadeService } from '../services/disponibilidade'
import type {
  DiaSemana,
  Disponibilidade,
  DisponibilidadePayload,
} from '../types/disponibilidade'
import './DisponibilidadePage.css'

const dias: { valor: DiaSemana; rotulo: string }[] = [
  { valor: 'segunda', rotulo: 'Segunda-feira' },
  { valor: 'terca', rotulo: 'Terça-feira' },
  { valor: 'quarta', rotulo: 'Quarta-feira' },
  { valor: 'quinta', rotulo: 'Quinta-feira' },
  { valor: 'sexta', rotulo: 'Sexta-feira' },
  { valor: 'sabado', rotulo: 'Sábado' },
]

const formularioInicial = {
  veterinario_id: '',
  dia_semana: 'segunda' as DiaSemana,
  hora_inicio: '08:00',
  hora_fim: '12:00',
}

function mensagemErro(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return 'Ocorreu um erro inesperado.'
  }

  const status = error.response?.status
  const dados = error.response?.data as
    | { erro?: string; mensagem?: string }
    | undefined

  if (status === 401) return 'Sua sessão expirou. Entre novamente.'
  if (status === 403) return 'Você não tem permissão de administrador para esta operação.'
  if (status === 409) {
    return dados?.erro || 'A operação conflita com horários ou consultas existentes.'
  }
  if (status === 400) return dados?.erro || 'Verifique os dados informados.'
  if (status === 404) return dados?.erro || 'Registro não encontrado.'
  if (!error.response) return 'Não foi possível conectar à API.'

  return dados?.erro || dados?.mensagem || 'Não foi possível concluir a operação.'
}

function nomeDia(dia: DiaSemana): string {
  return dias.find((item) => item.valor === dia)?.rotulo ?? dia
}

export default function DisponibilidadePage() {
  const [veterinarios, setVeterinarios] = useState<Veterinario[]>([])
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([])
  const [filtroVeterinario, setFiltroVeterinario] = useState('')
  const [formulario, setFormulario] = useState(formularioInicial)
  const [editando, setEditando] = useState<number | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [carregandoVeterinarios, setCarregandoVeterinarios] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState<number | null>(null)
  const [erroLista, setErroLista] = useState('')
  const [erroOperacao, setErroOperacao] = useState('')
  const [erroVeterinarios, setErroVeterinarios] = useState('')
  const [erroFormulario, setErroFormulario] = useState('')
  const [sucesso, setSucesso] = useState('')
  const operacaoEmAndamento = useRef(false)

  const carregarDisponibilidades = useCallback(() => {
    return disponibilidadeService.listar(
      filtroVeterinario ? Number(filtroVeterinario) : undefined,
    )
  }, [filtroVeterinario])

  async function atualizarLista(
    mensagemFalha = 'A operação foi concluída, mas não foi possível atualizar a lista. Tente recarregar.',
  ): Promise<boolean> {
    setCarregando(true)

    try {
      const dados = await carregarDisponibilidades()
      setDisponibilidades(dados)
      setErroLista('')
      return true
    } catch (error) {
      setErroLista(`${mensagemFalha} ${mensagemErro(error)}`)
      return false
    } finally {
      setCarregando(false)
    }
  }
  useEffect(() => {
    let ativo = true

    carregarDisponibilidades()
      .then((dados) => {
        if (!ativo) return
        setDisponibilidades(dados)
        setErroLista('')
      })
      .catch((error: unknown) => {
        if (ativo) setErroLista(mensagemErro(error))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [carregarDisponibilidades])
  useEffect(() => {
    let ativo = true

    async function carregarVeterinarios() {
      setCarregandoVeterinarios(true)
      setErroVeterinarios('')

      try {
        const dados = await veterinariosService.listar()
        if (ativo) setVeterinarios(dados)
      } catch (error) {
        if (ativo) setErroVeterinarios(mensagemErro(error))
      } finally {
        if (ativo) setCarregandoVeterinarios(false)
      }
    }

    void carregarVeterinarios()

    return () => {
      ativo = false
    }
  }, [])


  function alterarCampo(
    campo: keyof typeof formulario,
    valor: string,
  ) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  function iniciarEdicao(item: Disponibilidade) {
    setEditando(item.id)
    setFormulario({
      veterinario_id: String(item.veterinario_id),
      dia_semana: item.dia_semana,
      hora_inicio: item.hora_inicio,
      hora_fim: item.hora_fim,
    })
    setErroFormulario('')
    setSucesso('')
  }

  function cancelarEdicao() {
    setEditando(null)
    setFormulario(formularioInicial)
    setErroFormulario('')
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (salvando || excluindo !== null || operacaoEmAndamento.current) return

    setErroFormulario('')
    setErroOperacao('')
    setSucesso('')

    const inicio = formulario.hora_inicio
    const fim = formulario.hora_fim

    if (carregandoVeterinarios || veterinarios.length === 0) {
      setErroFormulario('Cadastre ou carregue um veterinário antes de continuar.')
      return
    }

    if (!formulario.veterinario_id) {
      setErroFormulario('Selecione um veterinário.')
      return
    }

    if (inicio >= fim) {
      setErroFormulario('O horário inicial deve ser anterior ao horário final.')
      return
    }

    const dados: DisponibilidadePayload = {
      veterinario_id: Number(formulario.veterinario_id),
      dia_semana: formulario.dia_semana,
      hora_inicio: inicio,
      hora_fim: fim,
    }

    operacaoEmAndamento.current = true
    setSalvando(true)

    try {
      try {
        if (editando !== null) {
          await disponibilidadeService.atualizar(editando, dados)
          setSucesso('Disponibilidade atualizada com sucesso.')
        } else {
          await disponibilidadeService.cadastrar(dados)
          setSucesso('Disponibilidade cadastrada com sucesso.')
        }
      } catch (error) {
        setErroFormulario(mensagemErro(error))
        return
      }

      setEditando(null)
      setFormulario(formularioInicial)

      await atualizarLista('O cadastro ou a atualização foi concluído, mas não foi possível atualizar a lista.')
    } finally {
      operacaoEmAndamento.current = false
      setSalvando(false)
    }
  }

  async function excluir(item: Disponibilidade) {
    if (salvando || excluindo !== null || operacaoEmAndamento.current) return

    const veterinario = veterinarios.find(
      (vet) => vet.id === item.veterinario_id,
    )

    const confirmar = window.confirm(
      `Deseja excluir a disponibilidade de ${veterinario?.nome ?? 'este veterinário'} em ${nomeDia(item.dia_semana)}, das ${item.hora_inicio} às ${item.hora_fim}?`,
    )

    if (!confirmar) return

    operacaoEmAndamento.current = true
    setExcluindo(item.id)
    setErroOperacao('')
    setSucesso('')

    try {
      try {
        await disponibilidadeService.excluir(item.id)
      } catch (error) {
        setErroOperacao(mensagemErro(error))
        return
      }

      setSucesso('Disponibilidade excluída com sucesso.')

      if (editando === item.id) {
        cancelarEdicao()
      }

      await atualizarLista('A disponibilidade foi excluída, mas não foi possível atualizar a lista.')
    } finally {
      operacaoEmAndamento.current = false
      setExcluindo(null)
    }
  }

  return (
    <section className="disponibilidade-page">
      <header className="disp-header">
        <div>
          <h1>Disponibilidade dos veterinários</h1>
          <p>Consulte e organize os períodos de atendimento.</p>
        </div>
        <span className="disp-total">
          {disponibilidades.length} período(s)
        </span>
      </header>

      <div className="disp-panel">
        <h2>{editando !== null ? 'Editar disponibilidade' : 'Cadastrar disponibilidade'}</h2>

        <form className="disp-form" onSubmit={salvar}>
          {erroVeterinarios && <p className="disp-error" role="alert">{erroVeterinarios}</p>}
          <label>
            Veterinário
            <select
              value={formulario.veterinario_id}
              onChange={(event) => alterarCampo('veterinario_id', event.target.value)}
              required
              disabled={carregandoVeterinarios || veterinarios.length === 0}
            >
              <option value="">Selecione um profissional</option>
              {veterinarios.map((vet) => (
                <option key={vet.id} value={vet.id}>
                  {vet.nome} · {vet.especialidade}
                </option>
              ))}
            </select>
          </label>

          <label>
            Dia da semana
            <select
              value={formulario.dia_semana}
              onChange={(event) => alterarCampo('dia_semana', event.target.value)}
            >
              {dias.map((dia) => (
                <option key={dia.valor} value={dia.valor}>
                  {dia.rotulo}
                </option>
              ))}
            </select>
          </label>

          <label>
            Início
            <input
              type="time"
              value={formulario.hora_inicio}
              onChange={(event) => alterarCampo('hora_inicio', event.target.value)}
              required
            />
          </label>

          <label>
            Fim
            <input
              type="time"
              value={formulario.hora_fim}
              onChange={(event) => alterarCampo('hora_fim', event.target.value)}
              required
            />
          </label>

          {erroFormulario && (
            <p className="disp-error" role="alert">{erroFormulario}</p>
          )}

          <div className="disp-form-actions">
            {editando !== null && (
              <button type="button" className="disp-button secondary" onClick={cancelarEdicao} disabled={salvando || excluindo !== null}>
                Cancelar edição
              </button>
            )}
            <button type="submit" className="disp-button primary" disabled={salvando || excluindo !== null || carregandoVeterinarios || veterinarios.length === 0}>
              {salvando ? 'Salvando...' : editando !== null ? 'Salvar alterações' : 'Cadastrar horário'}
            </button>
          </div>
        </form>
      </div>

      <div className="disp-panel">
        <div className="disp-list-header">
          <h2>Horários cadastrados</h2>
          <label className="disp-filter">
            Filtrar por veterinário
            <select
              value={filtroVeterinario}
              onChange={(event) => { setCarregando(true); setFiltroVeterinario(event.target.value) }}
            >
              <option value="">Todos os veterinários</option>
              {veterinarios.map((vet) => (
                <option key={vet.id} value={vet.id}>{vet.nome}</option>
              ))}
            </select>
          </label>
        </div>


        {sucesso && <p className="disp-success" role="status">{sucesso}</p>}
        {erroOperacao && <p className="disp-error" role="alert">{erroOperacao}</p>}
        {erroLista && (
          <div className="disp-error" role="alert">
            <p>{erroLista}</p>
            <button type="button" onClick={() => void atualizarLista()}>
              Tentar novamente
            </button>
          </div>
        )}

        {carregando ? (
          <p className="disp-feedback" role="status" aria-live="polite">Carregando disponibilidades...</p>
        ) : disponibilidades.length === 0 ? (
          <p className="disp-feedback">Nenhum horário cadastrado para o filtro selecionado.</p>
        ) : (
          <div className="disp-table-wrapper">
            <table className="disp-table">
              <thead>
                <tr>
                  <th>Veterinário</th>
                  <th>Dia</th>
                  <th>Início</th>
                  <th>Fim</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {disponibilidades.map((item) => (
                  <tr key={item.id}>
                    <td>{veterinarios.find((vet) => vet.id === item.veterinario_id)?.nome ?? `Veterinário #${item.veterinario_id}`}</td>
                    <td>{nomeDia(item.dia_semana)}</td>
                    <td>{item.hora_inicio}</td>
                    <td>{item.hora_fim}</td>
                    <td className="disp-actions">
                      <button type="button" disabled={salvando || excluindo !== null} onClick={() => iniciarEdicao(item)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="danger"
                        disabled={salvando || excluindo !== null}
                        onClick={() => void excluir(item)}
                      >
                        {excluindo === item.id ? 'Excluindo...' : 'Excluir'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
