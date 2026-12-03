import type { ReactNode } from 'react'
import { ehProfessorDaTurma, explicarErro } from '../api/erros'
import { useSessao } from '../sessao/SessaoProvider'

/** Erro em linguagem simples: título, mensagem do servidor e o que fazer. */
export function AvisoErro({
  erro,
  aoRepetir,
  children,
}: {
  erro: unknown
  aoRepetir?: () => void
  children?: ReactNode
}) {
  const e = explicarErro(erro)
  const { sair } = useSessao()
  return (
    <div className="cartao aviso-erro" role="alert">
      <h2>
        <span aria-hidden="true">! </span>
        {e.titulo}
      </h2>
      {e.mensagem && <p>{e.mensagem}</p>}
      <p>
        <strong>{e.dica}</strong>
      </p>
      {e.repetir && aoRepetir && (
        <button className="botao" onClick={aoRepetir}>
          Tentar de novo
        </button>
      )}
      {ehProfessorDaTurma(erro) && (
        <button className="botao" onClick={() => void sair()}>
          Sair e entrar com outra conta
        </button>
      )}
      {children}
    </div>
  )
}
