import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Cronometro, formatarTempo } from './Cronometro'

describe('formatarTempo', () => {
  it('minutos e segundos com dois dígitos', () => {
    expect(formatarTempo(0)).toBe('00:00')
    expect(formatarTempo(5)).toBe('00:05')
    expect(formatarTempo(65)).toBe('01:05')
    expect(formatarTempo(59 * 60 + 59)).toBe('59:59')
  })
  it('acima de uma hora mostra as horas sem zero à esquerda', () => {
    expect(formatarTempo(3600)).toBe('1:00:00')
    expect(formatarTempo(3600 + 61)).toBe('1:01:01')
    expect(formatarTempo(10 * 3600)).toBe('10:00:00')
  })
})

describe('Cronometro', () => {
  it('com tempo de sobra: sem destaque e sem anunciar ao leitor de tela', () => {
    const html = renderToStaticMarkup(<Cronometro restante={125} />)
    expect(html).toContain('class="cronometro"')
    expect(html).toContain('aria-live="off"')
    expect(html).toContain('<strong>02:05</strong>')
    expect(html).not.toContain('! ')
  })
  it('no último minuto: destaque com símbolo além da cor e aviso ao leitor de tela', () => {
    const html = renderToStaticMarkup(<Cronometro restante={60} />)
    expect(html).toContain('class="cronometro acabando"')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('! ')
    expect(html).toContain('role="timer"')
  })
})
