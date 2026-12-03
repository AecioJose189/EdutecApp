import { describe, expect, it } from 'vitest'
import { formatarEnvio, letra, textoAcertos, hojeEmBrasilia, quandoVolta } from './formatar'

describe('formatarEnvio', () => {
  it('mostra data e hora no fuso pedido', () => {
    const texto = formatarEnvio('2026-11-04T21:40:00.000Z', 'America/Sao_Paulo')
    expect(texto).toMatch(/2026/)
    expect(texto).toMatch(/18:40/)
  })
  it('data inválida vira texto vazio', () => {
    expect(formatarEnvio('ontem')).toBe('')
  })
})

describe('textoAcertos', () => {
  it('singular, plural e sem múltipla escolha', () => {
    expect(textoAcertos(1, 1)).toBe('1 de 1 acerto')
    expect(textoAcertos(3, 4)).toBe('3 de 4 acertos')
    expect(textoAcertos(0, 0)).toBeNull()
  })
})

describe('letra', () => {
  it('vem da posição, não do id', () => {
    expect([0, 1, 2].map(letra)).toEqual(['A', 'B', 'C'])
  })
})

describe('quandoVolta', () => {
  it('fala em dias a partir de hoje', () => {
    expect(quandoVolta('2026-12-03', '2026-12-03')).toBe('hoje')
    expect(quandoVolta('2026-12-04', '2026-12-03')).toBe('amanhã')
    expect(quandoVolta('2026-12-06', '2026-12-03')).toBe('em 3 dias (dom. 6/12)')
    expect(quandoVolta('2026-12-10', '2026-12-03')).toMatch(/^em 7 dias \(qui\. 10\/12\)$/)
  })
  it('hoje é o dia de Brasília, não o UTC', () => {
    // 01:30 UTC de 4/12 ainda é 22:30 de 3/12 em Brasília.
    expect(hojeEmBrasilia(new Date('2026-12-04T01:30:00Z'))).toBe('2026-12-03')
  })
})
