import { describe, expect, it } from 'vitest'
import { codigoErro, ehProfessorDaTurma, explicarErro, turmaForaDaTurma } from './erros'
import { ErroApi } from './tipos'

describe('explicarErro', () => {
  const codigos = [
    'nao_autenticado',
    'convite_invalido',
    'qr_expirado',
    'sessao_encerrada',
    'nao_matriculado',
    'tentativa_ja_enviada',
    'tempo_esgotado',
    'sem_conexao',
    'erro_interno',
  ]
  it.each(codigos)('%s tem título e dica próprios', (codigo) => {
    const e = explicarErro(new ErroApi(codigo, 'texto do servidor'))
    expect(e.titulo.length).toBeGreaterThan(0)
    expect(e.dica.length).toBeGreaterThan(0)
    expect(e.mensagem).toBe('texto do servidor')
  })
  it('títulos diferentes para cada código', () => {
    const titulos = codigos.map((c) => explicarErro(new ErroApi(c, '')).titulo)
    expect(new Set(titulos).size).toBe(codigos.length)
  })
  it('só erros passageiros oferecem "Tentar de novo"', () => {
    expect(explicarErro(new ErroApi('sem_conexao', '')).repetir).toBe(true)
    expect(explicarErro(new ErroApi('erro_interno', '')).repetir).toBe(true)
    expect(explicarErro(new ErroApi('tentativa_ja_enviada', '')).repetir).toBe(false)
    expect(explicarErro(new ErroApi('sessao_encerrada', '')).repetir).toBe(false)
  })
  it('código desconhecido cai no erro_interno com a mensagem do servidor', () => {
    const e = explicarErro(new ErroApi('codigo_novo_do_servidor', 'algo'))
    expect(e.titulo).toBe(explicarErro(new ErroApi('erro_interno', '')).titulo)
    expect(e.mensagem).toBe('algo')
  })
  it('erro que não é da API (exceção qualquer) vira erro_interno sem mensagem técnica', () => {
    const e = explicarErro(new TypeError('Cannot read properties of undefined'))
    expect(e.titulo).toBe('Algo deu errado')
    expect(e.mensagem).toBe('')
    expect(e.repetir).toBe(true)
  })
})

describe('codigoErro', () => {
  it('código do ErroApi ou null', () => {
    expect(codigoErro(new ErroApi('qr_expirado', ''))).toBe('qr_expirado')
    expect(codigoErro(new Error('x'))).toBeNull()
    expect(codigoErro('texto')).toBeNull()
  })
})

describe('turmaForaDaTurma (corpo malformado)', () => {
  it('turma sem id ou nome devolve null', () => {
    expect(turmaForaDaTurma(new ErroApi('nao_matriculado', '', { turma: { nome: 'IA' } }))).toBeNull()
    expect(turmaForaDaTurma(new ErroApi('nao_matriculado', '', { turma: { id: 1, nome: 'IA' } }))).toBeNull()
  })
  it('código ausente vira texto vazio', () => {
    expect(turmaForaDaTurma(new ErroApi('nao_matriculado', '', { turma: { id: 't', nome: 'IA' } }))).toEqual({
      id: 't',
      nome: 'IA',
      codigo: '',
    })
  })
})

describe('turmaForaDaTurma', () => {
  it('devolve a turma do nao_matriculado', () => {
    const e = new ErroApi('nao_matriculado', '', { turma: { id: 't1', nome: 'IA', codigo: 'Turma A' } })
    expect(turmaForaDaTurma(e)).toEqual({ id: 't1', nome: 'IA', codigo: 'Turma A' })
  })
  it('sem turma no corpo (servidor do MVP) devolve null', () => {
    expect(turmaForaDaTurma(new ErroApi('nao_matriculado', ''))).toBeNull()
  })
  it('outros erros devolvem null', () => {
    expect(turmaForaDaTurma(new ErroApi('qr_expirado', '', { turma: { id: 't1', nome: 'IA' } }))).toBeNull()
    expect(turmaForaDaTurma(new Error('x'))).toBeNull()
  })
})

describe('professor da turma', () => {
  const qr = new ErroApi('nao_matriculado', 'Você é o professor desta turma. Para responder como aluno, use outra conta Google.')
  const convite = new ErroApi('convite_invalido', 'Você é o professor desta turma. Para entrar como aluno, use outra conta Google.')
  it('reconhece o QR e o convite do próprio professor', () => {
    expect(ehProfessorDaTurma(qr)).toBe(true)
    expect(ehProfessorDaTurma(convite)).toBe(true)
    expect(ehProfessorDaTurma(new ErroApi('nao_matriculado', 'Você não está nesta turma.'))).toBe(false)
    expect(ehProfessorDaTurma(new ErroApi('convite_invalido', 'Este link de convite não existe.'))).toBe(false)
  })
  it('tem título próprio, sem a dica de pedir convite', () => {
    const e = explicarErro(qr)
    expect(e.titulo).toBe('Você é o professor desta turma')
    expect(e.dica).toMatch(/outra conta Google/)
    expect(e.repetir).toBe(false)
    expect(turmaForaDaTurma(qr)).toBeNull()
  })
})
