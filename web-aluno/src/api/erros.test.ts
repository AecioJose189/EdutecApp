import { describe, expect, it } from 'vitest'
import { ehProfessorDaTurma, explicarErro, turmaForaDaTurma } from './erros'
import { ErroApi } from './tipos'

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
