import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ResultadoEnvio, Tentativa } from '../../api/tipos'
import {
  guardarTentativa,
  respondida,
  respostasSalvas,
  resultadoSalvo,
  salvarRespostas,
  salvarResultado,
  tentativaDoToken,
} from './armazenamento'

/** Storage em memória (o ambiente de teste é o Node, sem localStorage). */
class ArmazemMemoria implements Storage {
  dados = new Map<string, string>()
  get length() {
    return this.dados.size
  }
  clear() {
    this.dados.clear()
  }
  getItem(k: string) {
    return this.dados.get(k) ?? null
  }
  key(i: number) {
    return [...this.dados.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.dados.delete(k)
  }
  setItem(k: string, v: string) {
    this.dados.set(k, String(v))
  }
}

/** Storage que recusa tudo, como o Safari em modo privado. */
class ArmazemQuebrado extends ArmazemMemoria {
  getItem(): string | null {
    throw new Error('SecurityError')
  }
  setItem(): void {
    throw new Error('QuotaExceededError')
  }
  removeItem(): void {
    throw new Error('SecurityError')
  }
}

const tentativa: Tentativa = {
  tentativa_id: 'tent-1',
  iniciada_em: '2026-12-01T10:00:00Z',
  prazo_em: null,
  ja_enviada: false,
  atividade: { id: 'atv-1', titulo: 'Jogos', questoes: [] } as unknown as Tentativa['atividade'],
}

let local: ArmazemMemoria
let sessao: ArmazemMemoria

beforeEach(() => {
  local = new ArmazemMemoria()
  sessao = new ArmazemMemoria()
  vi.stubGlobal('localStorage', local)
  vi.stubGlobal('sessionStorage', sessao)
})
afterEach(() => vi.unstubAllGlobals())

describe('tentativa por token (sessionStorage)', () => {
  it('guarda e lê de volta a mesma tentativa', () => {
    guardarTentativa('tok', tentativa)
    expect(tentativaDoToken('tok')).toEqual(tentativa)
    expect(sessao.getItem('lumini.tentativa.tok')).not.toBeNull()
    expect(local.length).toBe(0)
  })
  it('token desconhecido devolve null', () => {
    expect(tentativaDoToken('outro')).toBeNull()
  })
  it('JSON corrompido devolve null em vez de quebrar a tela', () => {
    sessao.setItem('lumini.tentativa.tok', '{não é json')
    expect(tentativaDoToken('tok')).toBeNull()
  })
})

describe('respostas por tentativa (localStorage)', () => {
  it('sem nada salvo devolve objeto vazio', () => {
    expect(respostasSalvas('tent-1')).toEqual({})
  })
  it('salva múltipla escolha, aberta e confiança', () => {
    const r = { '1': { alternativa_id: 'b', confianca: 'acho' as const }, '2': { texto: 'Minimax' } }
    salvarRespostas('tent-1', r)
    expect(respostasSalvas('tent-1')).toEqual(r)
    expect(respostasSalvas('tent-2')).toEqual({})
  })
  it('null apaga as respostas (depois do envio)', () => {
    salvarRespostas('tent-1', { '1': { alternativa_id: 'a' } })
    salvarRespostas('tent-1', null)
    expect(local.getItem('lumini.respostas.tent-1')).toBeNull()
    expect(respostasSalvas('tent-1')).toEqual({})
  })
})

describe('resultado salvo', () => {
  it('guarda o "acertou X de Y" depois do envio', () => {
    const r: ResultadoEnvio = { acertos: 3, total_multipla_escolha: 5, abertas_aguardando_correcao: 0 }
    expect(resultadoSalvo('tent-1')).toBeNull()
    salvarResultado('tent-1', r)
    expect(resultadoSalvo('tent-1')).toEqual(r)
  })
})

describe('sem armazenamento (modo privado)', () => {
  it('não lança: lê null e grava em silêncio', () => {
    vi.stubGlobal('localStorage', new ArmazemQuebrado())
    vi.stubGlobal('sessionStorage', new ArmazemQuebrado())
    expect(() => guardarTentativa('tok', tentativa)).not.toThrow()
    expect(() => salvarRespostas('t', { '1': { alternativa_id: 'a' } })).not.toThrow()
    expect(() => salvarRespostas('t', null)).not.toThrow()
    expect(tentativaDoToken('tok')).toBeNull()
    expect(respostasSalvas('t')).toEqual({})
    expect(resultadoSalvo('t')).toBeNull()
  })
})

describe('respondida', () => {
  it('múltipla escolha conta como respondida', () => {
    expect(respondida({ alternativa_id: 'a' })).toBe(true)
  })
  it('aberta só com texto que não seja só espaço', () => {
    expect(respondida({ texto: 'resposta' })).toBe(true)
    expect(respondida({ texto: '   \n ' })).toBe(false)
    expect(respondida({ texto: '' })).toBe(false)
  })
  it('sem resposta', () => {
    expect(respondida(undefined)).toBe(false)
  })
})
