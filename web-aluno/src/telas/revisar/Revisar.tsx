import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { chamarAlunoApi } from '../../api/alunoApi'
import { codigoErro } from '../../api/erros'
import type { Baralho, Cartao, Confianca, RespostaCartao, Turma } from '../../api/tipos'
import { AvisoErro } from '../../componentes/AvisoErro'
import { Carregando } from '../../componentes/Carregando'
import { EscolhaConfianca } from '../../componentes/EscolhaConfianca'
import { MarcaAcerto } from '../../componentes/MarcaAcerto'
import { TextoLatex } from '../../componentes/TextoLatex'
import { Topo } from '../../componentes/Topo'
import { useChamada } from '../../componentes/useChamada'
import { hojeEmBrasilia, letra, quandoVolta } from '../atividades/formatar'

const POR_RODADA = 10

/**
 * Revisão espaçada (fase 4): cartões com as questões que o professor já aplicou e encerrou, um por vez.
 * O treino fica fora do domínio estimado. `?turma=<id>` limita a uma turma (vindo do mapa).
 */
export function Revisar() {
  const [params] = useSearchParams()
  const turmaId = params.get('turma') ?? undefined
  const turma = (useLocation().state as { turma?: Turma } | null)?.turma
  const [rodada, setRodada] = useState(0)
  const { estado, repetir } = useChamada(
    () => chamarAlunoApi('revisao_baralho', turmaId ? { turma_id: turmaId, limite: POR_RODADA } : { limite: POR_RODADA }),
    [turmaId, rodada],
  )
  const voltar = turmaId ? `/turmas/${turmaId}/grafo` : '/'

  return (
    <main className="pagina">
      <Topo titulo="Revisar" voltarPara={voltar} />
      {turma && (
        <p className="secundario">
          {turma.nome} · {turma.codigo}
        </p>
      )}
      {estado.tipo === 'carregando' && <Carregando texto="Separando os seus cartões…" />}
      {estado.tipo === 'erro' && (
        <AvisoErro erro={estado.erro} aoRepetir={repetir}>
          <Link to={voltar} className="botao secundario-btn">
            Voltar
          </Link>
        </AvisoErro>
      )}
      {estado.tipo === 'ok' &&
        (estado.dados.cartoes.length === 0 ? (
          <NadaParaHoje baralho={estado.dados} voltar={voltar} />
        ) : (
          <Rodada key={rodada} baralho={estado.dados} voltar={voltar} aoContinuar={() => setRodada((r) => r + 1)} />
        ))}
    </main>
  )
}

function NadaParaHoje({ baralho, voltar }: { baralho: Baralho; voltar: string }) {
  return (
    <>
      <div className="cartao aviso-ok" role="status">
        <span className="selo-simbolo estado-consolidado grande" aria-hidden="true">
          ✓
        </span>
        <h1>Nada para revisar hoje</h1>
        {baralho.total_cartoes > 0 && (
          <p className="corpo">
            Você já treinou {baralho.total_cartoes} {baralho.total_cartoes === 1 ? 'cartão' : 'cartões'}. Eles voltam
            aqui no dia certo para você não esquecer.
          </p>
        )}
      </div>
      <ComoFunciona />
      <Link to={voltar} className="botao largo secundario-btn">
        Voltar
      </Link>
    </>
  )
}

function ComoFunciona() {
  return (
    <div className="cartao dica">
      <p>
        <strong>Como funciona:</strong> os cartões são questões que o seu professor já aplicou em sala, depois que ele
        encerra a sessão. Entram primeiro os conceitos do seu mapa que pedem revisão. Acertou, o cartão demora mais para
        voltar; errou, volta amanhã. Treinar aqui não muda o seu domínio estimado.
      </p>
    </div>
  )
}

type Feito = { cartao: Cartao; acertou: boolean }

function Rodada({ baralho, voltar, aoContinuar }: { baralho: Baralho; voltar: string; aoContinuar: () => void }) {
  const [indice, setIndice] = useState(0)
  const [feitos, setFeitos] = useState<Feito[]>([])
  const cartoes = baralho.cartoes

  if (indice >= cartoes.length) {
    const acertos = feitos.filter((f) => f.acertou).length
    const restam = Math.max(0, baralho.pendentes_hoje - feitos.length)
    return (
      <>
        <div className="cartao aviso-ok" role="status">
          <span className="selo-simbolo estado-consolidado grande" aria-hidden="true">
            ✓
          </span>
          <h1>{restam > 0 ? 'Rodada concluída' : 'Tudo revisado por hoje'}</h1>
          <p className="placar">
            Você acertou {acertos} de {feitos.length}
          </p>
          {restam > 0 && (
            <p className="corpo">
              Ainda {restam === 1 ? 'há 1 cartão' : `há ${restam} cartões`} para hoje.
            </p>
          )}
        </div>
        {restam > 0 && (
          <button className="botao largo" onClick={aoContinuar}>
            Continuar revisando
          </button>
        )}
        <Link to={voltar} className={`botao largo${restam > 0 ? ' secundario-btn' : ''}`}>
          {restam > 0 ? 'Parar por hoje' : 'Voltar'}
        </Link>
      </>
    )
  }

  return (
    <>
      <p className="secundario" aria-live="polite">
        Cartão {indice + 1} de {cartoes.length}
        {baralho.pendentes_hoje > cartoes.length && ` · ${baralho.pendentes_hoje} para hoje`}
      </p>
      <CartaoRevisao
        key={cartoes[indice].cartao_id}
        cartao={cartoes[indice]}
        ultimo={indice === cartoes.length - 1}
        aoSeguir={(acertou) => {
          setFeitos((f) => [...f, { cartao: cartoes[indice], acertou }])
          setIndice((i) => i + 1)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
      {indice === 0 && <ComoFunciona />}
    </>
  )
}

type FaseCartao =
  | { tipo: 'escolhendo' }
  | { tipo: 'enviando' }
  | { tipo: 'respondido'; resposta: RespostaCartao }
  | { tipo: 'erro'; erro: unknown }

function CartaoRevisao({
  cartao,
  ultimo,
  aoSeguir,
}: {
  cartao: Cartao
  ultimo: boolean
  aoSeguir: (acertou: boolean) => void
}) {
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [confianca, setConfianca] = useState<Confianca | undefined>()
  const [fase, setFase] = useState<FaseCartao>({ tipo: 'escolhendo' })
  const idEnunciado = `enunciado-${cartao.cartao_id}`

  async function conferir() {
    if (!escolhida) return
    setFase({ tipo: 'enviando' })
    try {
      const resposta = await chamarAlunoApi('revisao_responder', {
        cartao_id: cartao.cartao_id,
        alternativa_id: escolhida,
        ...(confianca ? { confianca } : {}),
      })
      setFase({ tipo: 'respondido', resposta })
    } catch (erro) {
      setFase({ tipo: 'erro', erro })
    }
  }

  const respondido = fase.tipo === 'respondido' ? fase.resposta : null

  return (
    <section className="cartao questao cartao-revisao" aria-labelledby={idEnunciado}>
      <div className="questao-revisao-topo">
        <span className="rotulo">
          {cartao.turma.nome} · Atividade {cartao.atividade.numero}
        </span>
        {respondido ? (
          <MarcaAcerto acertou={respondido.acertou} />
        ) : (
          cartao.novo && <span className="etiqueta">Novo</span>
        )}
      </div>
      {cartao.conceitos.length > 0 && (
        <div className="chips">
          {cartao.conceitos.map((c) => (
            <span key={c} className="chip">
              {c}
            </span>
          ))}
        </div>
      )}
      <p id={idEnunciado} className="enunciado">
        <TextoLatex texto={cartao.enunciado} />
      </p>

      {respondido ? (
        <Gabarito resposta={respondido} escolhida={escolhida} />
      ) : (
        <>
          <div role="radiogroup" aria-labelledby={idEnunciado} className="alternativas">
            {cartao.alternativas.map((a, i) => {
              const marcada = escolhida === a.id
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  className={`alternativa${marcada ? ' marcada' : ''}`}
                  disabled={fase.tipo === 'enviando'}
                  onClick={() => setEscolhida(a.id)}
                >
                  <span className="alternativa-letra" aria-hidden="true">
                    {marcada ? '✓' : letra(i)}
                  </span>
                  <span>
                    <TextoLatex texto={a.texto} />
                  </span>
                </button>
              )
            })}
          </div>
          {escolhida && (
            <EscolhaConfianca
              id={cartao.cartao_id}
              valor={confianca}
              aoMudar={setConfianca}
              desabilitada={fase.tipo === 'enviando'}
            />
          )}
        </>
      )}

      {fase.tipo === 'erro' &&
        (codigoErro(fase.erro) === 'nao_matriculado' ? (
          // O professor reabriu a atividade em sala, ou o aluno saiu da turma: o cartão sumiu do baralho.
          <div className="cartao aviso-erro" role="alert">
            <h2>
              <span aria-hidden="true">! </span>Este cartão não está mais disponível
            </h2>
            <p>O professor pode ter reaberto a atividade em sala. Siga para o próximo.</p>
            <button className="botao" onClick={() => aoSeguir(false)}>
              {ultimo ? 'Terminar' : 'Próximo cartão ›'}
            </button>
          </div>
        ) : (
          <AvisoErro erro={fase.erro} aoRepetir={() => void conferir()} />
        ))}

      {respondido ? (
        <>
          <ProximaRevisao resposta={respondido} />
          <button className="botao largo" onClick={() => aoSeguir(respondido.acertou)}>
            {ultimo ? 'Ver resultado' : 'Próximo cartão ›'}
          </button>
        </>
      ) : (
        fase.tipo !== 'erro' && (
          <button className="botao largo" onClick={() => void conferir()} disabled={!escolhida || fase.tipo === 'enviando'}>
            {fase.tipo === 'enviando' ? 'Conferindo…' : 'Conferir resposta'}
          </button>
        )
      )}
    </section>
  )
}

function Gabarito({ resposta, escolhida }: { resposta: RespostaCartao; escolhida: string | null }) {
  return (
    <ul className="alternativas lista-simples">
      {resposta.alternativas.map((a, i) => {
        const minha = a.id === escolhida
        return (
          <li
            key={a.id}
            className={`alternativa revisada${minha ? ' escolhida' : ''}${a.correta ? ' correta' : ''}`}
            aria-label={`Alternativa ${letra(i)}${minha ? ', sua resposta' : ''}${a.correta ? ', resposta certa' : ''}`}
          >
            <span className="alternativa-letra" aria-hidden="true">
              {letra(i)}
            </span>
            <span className="alternativa-corpo">
              <span>
                <TextoLatex texto={a.texto} />
              </span>
              {(minha || a.correta) && (
                <span className="alternativa-rotulos">
                  {minha && <span className="rotulo-alternativa">Sua resposta</span>}
                  {a.correta && (
                    <span className="rotulo-alternativa certa">
                      <span aria-hidden="true">✓ </span>Resposta certa
                    </span>
                  )}
                </span>
              )}
              {/* Feedback da escolhida e da certa; o das outras alternativas só polui o celular. */}
              {(minha || a.correta) && a.feedback && (
                <span className="feedback">
                  <TextoLatex texto={a.feedback} />
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function ProximaRevisao({ resposta }: { resposta: RespostaCartao }) {
  const quando = quandoVolta(resposta.proxima_revisao, hojeEmBrasilia())
  return (
    <p className="secundario proxima-revisao">
      {resposta.contou_para_caixa
        ? `Este cartão volta ${quando}.`
        : `Você já tinha respondido este cartão hoje: o treino conta, mas ele continua voltando ${quando}.`}
    </p>
  )
}
