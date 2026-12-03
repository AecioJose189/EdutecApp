import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErroApi } from './tipos'

// O cliente real do Supabase é trocado por um falso: testa só a tradução de erros e a renovação do login.
const invoke = vi.fn()
const refreshSession = vi.fn()
vi.mock('./config', () => ({ apiSimulada: false }))
vi.mock('./supabase', () => ({
  supabase: () => ({ functions: { invoke }, auth: { refreshSession } }),
}))

const { chamarAlunoApi, quandoSessaoExpirar } = await import('./alunoApi')

/** Erro HTTP como o supabase-js entrega: o `context` é a Response da função. */
function erroHttp(status: number, corpo?: unknown) {
  const resposta = new Response(corpo === undefined ? 'Unauthorized' : JSON.stringify(corpo), { status })
  return new FunctionsHttpError(resposta)
}

async function falha(p: Promise<unknown>): Promise<ErroApi> {
  try {
    await p
  } catch (e) {
    expect(e).toBeInstanceOf(ErroApi)
    return e as ErroApi
  }
  throw new Error('era para falhar')
}

beforeEach(() => {
  invoke.mockReset()
  refreshSession.mockReset()
  vi.stubGlobal('navigator', { onLine: true })
})
afterEach(() => {
  quandoSessaoExpirar(null)
  vi.unstubAllGlobals()
})

describe('chamarAlunoApi', () => {
  it('manda a ação e os parâmetros no corpo e devolve os dados', async () => {
    invoke.mockResolvedValue({ data: { turmas: [] }, error: null })
    await expect(chamarAlunoApi('minhas_turmas', {})).resolves.toEqual({ turmas: [] })
    expect(invoke).toHaveBeenCalledWith('aluno-api', { body: { acao: 'minhas_turmas' } })
  })

  it('erro do contrato vira ErroApi com código, mensagem e campos extras', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: erroHttp(403, {
        erro: 'nao_matriculado',
        mensagem: 'Você não está nesta turma.',
        turma: { id: 't1', nome: 'IA', codigo: 'ABC234' },
      }),
    })
    const e = await falha(chamarAlunoApi('entrar_sessao', { token: 'x' }))
    expect(e.codigo).toBe('nao_matriculado')
    expect(e.message).toBe('Você não está nesta turma.')
    expect(e.detalhes).toEqual({ turma: { id: 't1', nome: 'IA', codigo: 'ABC234' } })
  })

  it('mensagem ausente vira texto vazio', async () => {
    invoke.mockResolvedValue({ data: null, error: erroHttp(410, { erro: 'sessao_encerrada' }) })
    const e = await falha(chamarAlunoApi('entrar_sessao', { token: 'x' }))
    expect(e.codigo).toBe('sessao_encerrada')
    expect(e.message).toBe('')
  })

  it('401 da plataforma (sem JSON) renova o login e repete a chamada uma vez', async () => {
    invoke
      .mockResolvedValueOnce({ data: null, error: erroHttp(401) })
      .mockResolvedValueOnce({ data: { turmas: [{ id: 't1' }] }, error: null })
    refreshSession.mockResolvedValue({ error: null })
    const expirou = vi.fn()
    quandoSessaoExpirar(expirou)

    await expect(chamarAlunoApi('minhas_turmas', {})).resolves.toEqual({ turmas: [{ id: 't1' }] })
    expect(refreshSession).toHaveBeenCalledTimes(1)
    expect(invoke).toHaveBeenCalledTimes(2)
    expect(expirou).not.toHaveBeenCalled()
  })

  it('401 sem conseguir renovar avisa que a sessão expirou', async () => {
    invoke.mockResolvedValue({ data: null, error: erroHttp(401) })
    refreshSession.mockResolvedValue({ error: new Error('refresh token inválido') })
    const expirou = vi.fn()
    quandoSessaoExpirar(expirou)

    const e = await falha(chamarAlunoApi('minhas_turmas', {}))
    expect(e.codigo).toBe('nao_autenticado')
    expect(invoke).toHaveBeenCalledTimes(1)
    expect(expirou).toHaveBeenCalledTimes(1)
  })

  it('401 de novo depois de renovar também avisa', async () => {
    invoke.mockResolvedValue({ data: null, error: erroHttp(401) })
    refreshSession.mockResolvedValue({ error: null })
    const expirou = vi.fn()
    quandoSessaoExpirar(expirou)

    expect((await falha(chamarAlunoApi('minhas_turmas', {}))).codigo).toBe('nao_autenticado')
    expect(invoke).toHaveBeenCalledTimes(2)
    expect(expirou).toHaveBeenCalledTimes(1)
  })

  it('outros erros não tentam renovar o login', async () => {
    invoke.mockResolvedValue({ data: null, error: erroHttp(409, { erro: 'tentativa_ja_enviada' }) })
    await falha(chamarAlunoApi('enviar_respostas', { tentativa_id: 't', respostas: [] }))
    expect(refreshSession).not.toHaveBeenCalled()
  })

  it('500 sem o JSON do contrato vira erro_interno', async () => {
    invoke.mockResolvedValue({ data: null, error: erroHttp(500, { message: 'boom' }) })
    expect((await falha(chamarAlunoApi('minhas_turmas', {}))).codigo).toBe('erro_interno')
  })

  it('falha de rede vira sem_conexao', async () => {
    invoke.mockResolvedValue({ data: null, error: new FunctionsFetchError(new TypeError('Failed to fetch')) })
    expect((await falha(chamarAlunoApi('minhas_turmas', {}))).codigo).toBe('sem_conexao')
  })

  it('celular offline com erro desconhecido também vira sem_conexao', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    invoke.mockResolvedValue({ data: null, error: new Error('???') })
    expect((await falha(chamarAlunoApi('minhas_turmas', {}))).codigo).toBe('sem_conexao')
  })

  it('erro desconhecido online vira erro_interno', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('???') })
    expect((await falha(chamarAlunoApi('minhas_turmas', {}))).codigo).toBe('erro_interno')
  })
})
