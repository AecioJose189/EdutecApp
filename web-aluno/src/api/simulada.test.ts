// O modo simulado segue docs/contrato-api-fase2.md à risca: o site é testado contra ele até o servidor estar no ar.
import { beforeEach, describe, expect, it } from 'vitest'
import { chamarSimulada, reiniciarSimulacao, semEsperaNaSimulacao } from './simulada'
import { ErroApi } from './tipos'

semEsperaNaSimulacao()
beforeEach(reiniciarSimulacao)

const entrarNaTurmaIA = () => chamarSimulada('aceitar_convite', { codigo: 'K7QF2M' })

describe('enviar_respostas (fase 2)', () => {
  it('devolve quais questões errou, na ordem, sem a alternativa correta', async () => {
    const t = await chamarSimulada('entrar_sessao', { token: 'teste' })
    const r = await chamarSimulada('enviar_respostas', {
      tentativa_id: t.tentativa_id,
      respostas: [
        { questao_id: 'q1', alternativa_id: 'b' },
        { questao_id: 'q2', alternativa_id: 'a' },
        { questao_id: 'q5', texto: 'texto' },
      ],
    })
    expect(r.acertos).toBe(1)
    expect(r.total_multipla_escolha).toBe(4)
    expect(r.abertas_aguardando_correcao).toBe(1)
    // q3 e q4 em branco contam como erradas; a aberta vem null.
    expect(r.questoes).toEqual([
      { questao_id: 'q1', acertou: true },
      { questao_id: 'q2', acertou: false },
      { questao_id: 'q3', acertou: false },
      { questao_id: 'q4', acertou: false },
      { questao_id: 'q5', acertou: null },
    ])
    expect(JSON.stringify(r)).not.toMatch(/correta|feedback|rubrica/)
  })
})

describe('minhas_atividades', () => {
  it('lista só as das turmas do aluno, da mais recente para a mais antiga', async () => {
    expect((await chamarSimulada('minhas_atividades', {})).atividades).toEqual([])
    await entrarNaTurmaIA()
    const t = await chamarSimulada('entrar_sessao', { token: 'teste' })
    await chamarSimulada('enviar_respostas', { tentativa_id: t.tentativa_id, respostas: [] })

    const { atividades } = await chamarSimulada('minhas_atividades', {})
    expect(atividades.map((a) => a.atividade.numero)).toEqual([3, 2, 1])
    expect(atividades.map((a) => a.gabarito_liberado)).toEqual([false, false, true])
    expect(atividades[1]).toMatchObject({
      tentativa_id: 'exemplo-sem-gabarito',
      turma: { nome: 'Inteligência Artificial', codigo: 'Turma A' },
      acertos: 1,
      total_multipla_escolha: 2,
    })
  })

  it('filtra pela turma', async () => {
    await entrarNaTurmaIA()
    expect((await chamarSimulada('minhas_atividades', { turma_id: 'outra' })).atividades).toEqual([])
  })
})

describe('revisao_tentativa', () => {
  it('sem o gabarito, correta, feedback e rubrica não vêm (nem como null)', async () => {
    const r = await chamarSimulada('revisao_tentativa', { tentativa_id: 'exemplo-sem-gabarito' })
    expect(r.gabarito_liberado).toBe(false)
    for (const q of r.questoes) {
      expect(q).not.toHaveProperty('rubrica')
      expect(typeof q.acertou === 'boolean' || q.acertou === null).toBe(true)
      if (q.tipo === 'multipla_escolha') {
        for (const a of q.alternativas) expect(Object.keys(a).sort()).toEqual(['id', 'texto'])
      }
    }
    // Em branco: minha_resposta vazia e acertou false.
    expect(r.questoes[1]).toMatchObject({ questao_id: 'q4', minha_resposta: {}, acertou: false })
  })

  it('com o gabarito, traz a correta, o feedback de cada alternativa e a rubrica', async () => {
    const r = await chamarSimulada('revisao_tentativa', { tentativa_id: 'exemplo-liberado' })
    expect(r.gabarito_liberado).toBe(true)
    expect(r.atividade).toEqual({ id: 'atividade-1', numero: 1, titulo: 'Jogos de soma zero e Minimax' })
    const [q1, q2, aberta] = r.questoes
    // Ordem que o aluno viu (embaralhada); o rótulo vem da posição, o id continua o original.
    expect(q1.tipo === 'multipla_escolha' && q1.alternativas.map((a) => a.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(q1.tipo === 'multipla_escolha' && q1.alternativas.every((a) => a.feedback && 'correta' in a)).toBe(true)
    expect(q2.acertou).toBe(false)
    expect(aberta).toMatchObject({ tipo: 'aberta', acertou: null })
    expect(aberta.tipo === 'aberta' && aberta.rubrica).toBeTruthy()
  })

  it('tentativa de outra pessoa → nao_matriculado', async () => {
    await expect(chamarSimulada('revisao_tentativa', { tentativa_id: 'outra-pessoa' })).rejects.toBeInstanceOf(ErroApi)
    await expect(chamarSimulada('revisao_tentativa', { tentativa_id: 'outra-pessoa' })).rejects.toHaveProperty(
      'codigo',
      'nao_matriculado',
    )
  })
})

describe('confiança (fase 2b)', () => {
  it('é guardada no envio e volta na revisão; valor inválido vira null', async () => {
    await entrarNaTurmaIA()
    const t = await chamarSimulada('entrar_sessao', { token: 'teste' })
    await chamarSimulada('enviar_respostas', {
      tentativa_id: t.tentativa_id,
      respostas: [
        { questao_id: 'q1', alternativa_id: 'b', confianca: 'chute' },
        { questao_id: 'q2', alternativa_id: 'a', confianca: 'talvez' as never },
      ],
    })
    const r = await chamarSimulada('revisao_tentativa', { tentativa_id: t.tentativa_id })
    expect(r.questoes.map((q) => q.confianca)).toEqual(['chute', null, null, null, null])
  })
})

describe('revisão espaçada (fase 4)', () => {
  it('fora da turma o baralho vem vazio', async () => {
    expect(await chamarSimulada('revisao_baralho', {})).toEqual({ cartoes: [], pendentes_hoje: 0, total_cartoes: 0 })
    expect((await chamarSimulada('revisao_resumo', {})).turmas).toEqual([])
  })

  it('vencidos primeiro, depois novos de "revisar" e "em desenvolvimento"; sem o gabarito', async () => {
    await entrarNaTurmaIA()
    const b = await chamarSimulada('revisao_baralho', {})
    expect(b.cartoes.map((c) => [c.questao_id, c.novo, c.caixa])).toEqual([
      ['q1', false, 2],
      ['q4', true, 1],
      ['q3', true, 1],
    ])
    expect(b.pendentes_hoje).toBe(3)
    expect(b.total_cartoes).toBe(1)
    expect(JSON.stringify(b)).not.toMatch(/correta|feedback/)
    expect((await chamarSimulada('revisao_baralho', { limite: 1 })).cartoes).toHaveLength(1)
  })

  it('acerto sobe a caixa; responder de novo no mesmo dia não conta', async () => {
    await entrarNaTurmaIA()
    const r = await chamarSimulada('revisao_responder', { cartao_id: 'cartao-q1', alternativa_id: 'b', confianca: 'acho' })
    expect(r).toMatchObject({ acertou: true, alternativa_correta: 'b', nova_caixa: 3, contou_para_caixa: true })
    expect(r.alternativas.map((a) => a.id)).toEqual(['c', 'b', 'd', 'a'])
    expect(r.alternativas.every((a) => typeof a.feedback === 'string')).toBe(true)

    const de_novo = await chamarSimulada('revisao_responder', { cartao_id: 'cartao-q1', alternativa_id: 'a' })
    expect(de_novo).toMatchObject({ acertou: false, nova_caixa: 3, contou_para_caixa: false })
    expect(de_novo.proxima_revisao).toBe(r.proxima_revisao)

    const b = await chamarSimulada('revisao_baralho', {})
    expect(b.cartoes.map((c) => c.questao_id)).toEqual(['q4', 'q3'])
    const resumo = (await chamarSimulada('revisao_resumo', {})).turmas[0]
    expect(resumo).toMatchObject({ pendentes_hoje: 2, total_cartoes: 1, treinos_7_dias: 2, acertos_7_dias: 1 })
    expect(resumo.cartoes_por_caixa).toEqual({ '1': 0, '2': 0, '3': 1 })
  })

  it('erro num cartão novo fica na caixa 1, para amanhã', async () => {
    await entrarNaTurmaIA()
    const r = await chamarSimulada('revisao_responder', { cartao_id: 'cartao-q4', alternativa_id: 'b' })
    expect(r).toMatchObject({ acertou: false, alternativa_correta: 'a', nova_caixa: 1, contou_para_caixa: true })
  })

  it('cartão inexistente → nao_matriculado; alternativa inexistente → erro_interno', async () => {
    await entrarNaTurmaIA()
    await expect(chamarSimulada('revisao_responder', { cartao_id: 'x', alternativa_id: 'a' })).rejects.toMatchObject({
      codigo: 'nao_matriculado',
    })
    await expect(
      chamarSimulada('revisao_responder', { cartao_id: 'cartao-q1', alternativa_id: 'z' }),
    ).rejects.toBeInstanceOf(ErroApi)
  })
})
