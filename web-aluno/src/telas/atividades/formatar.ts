/** "4 de nov. de 2026, 18:40" (no fuso do aparelho; `fuso` só para os testes). */
export function formatarEnvio(iso: string, fuso?: string): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short', timeZone: fuso }).format(data)
}

/** "3 de 4 acertos"; sem múltipla escolha (só abertas), não há placar. */
export function textoAcertos(acertos: number, total: number): string | null {
  if (total === 0) return null
  return `${acertos} de ${total} ${total === 1 ? 'acerto' : 'acertos'}`
}

/** Rótulo da alternativa pela POSIÇÃO na lista (A, B, C…), nunca pelo id: as alternativas podem vir embaralhadas. */
export const letra = (posicao: number) => String.fromCharCode(65 + posicao)

/** Dia de hoje em Brasília ("AAAA-MM-DD"), o mesmo "hoje" da revisão espaçada no servidor. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora)
}

/** Quando o cartão volta: "hoje", "amanhã", "em 3 dias (sáb., 5/12)". `proxima` e `hoje` em "AAAA-MM-DD". */
export function quandoVolta(proxima: string, hoje: string): string {
  const dias = Math.round((Date.parse(`${proxima}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86_400_000)
  if (Number.isNaN(dias)) return ''
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'amanhã'
  const d = new Date(`${proxima}T12:00:00Z`)
  const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' }).format(d)
  return `em ${dias} dias (${semana} ${d.getUTCDate()}/${d.getUTCMonth() + 1})`
}
