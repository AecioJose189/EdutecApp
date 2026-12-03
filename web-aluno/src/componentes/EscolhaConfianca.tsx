import type { Confianca } from '../api/tipos'

/** Ordem da tela, do mais seguro ao menos. */
export const NIVEIS_CONFIANCA: Confianca[] = ['certeza', 'acho', 'chute']

export const TEXTO_CONFIANCA: Record<Confianca, string> = {
  certeza: 'Tenho certeza',
  acho: 'Acho que sei',
  chute: 'Chutei',
}

/**
 * "Quão seguro você está?" depois de responder. Opcional: tocar de novo no escolhido desmarca.
 * Só ajuda o professor a ver equívocos e chutes; não muda o domínio estimado.
 */
export function EscolhaConfianca({
  valor,
  aoMudar,
  desabilitada = false,
  id,
}: {
  valor: Confianca | undefined
  aoMudar: (c: Confianca | undefined) => void
  desabilitada?: boolean
  /** Para ligar o rótulo ao grupo (um por questão). */
  id: string
}) {
  const idRotulo = `confianca-${id}`
  return (
    <div className="confianca">
      <p id={idRotulo} className="confianca-pergunta">
        Quão seguro você está? <span className="secundario">(opcional)</span>
      </p>
      <div role="radiogroup" aria-labelledby={idRotulo} className="confianca-opcoes">
        {NIVEIS_CONFIANCA.map((n) => {
          const marcada = valor === n
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={marcada}
              className={`confianca-opcao${marcada ? ' marcada' : ''}`}
              disabled={desabilitada}
              onClick={() => aoMudar(marcada ? undefined : n)}
            >
              {marcada && <span aria-hidden="true">✓ </span>}
              {TEXTO_CONFIANCA[n]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
