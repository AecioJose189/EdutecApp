package com.edutec.app.data

import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * O desktop lê o JSON das Edge Functions com estes modelos (mesma configuração dos repositórios).
 * Servidor mais novo pode mandar campos a mais; servidor antigo, campos a menos: nos dois casos o app
 * não pode quebrar.
 */
class ContratoJsonTest {
    private val json = Json { ignoreUnknownKeys = true }

    // ---------- gerar-atividade ----------

    private val geracaoCompleta = """
        {
          "conceitos": [
            {"nome": "Jogos", "prerequisitos": []},
            {"nome": "Minimax", "prerequisitos": ["Jogos"]}
          ],
          "questoes": [
            {
              "tipo": "multipla_escolha",
              "enunciado": "O que o Minimax maximiza?",
              "conceitos": ["Minimax"],
              "pagina_origem": 3,
              "alternativas": [
                {"texto": "A utilidade do MAX", "correta": true, "feedback": "Isso."},
                {"texto": "O tempo", "correta": false, "feedback": "Não."}
              ],
              "rubrica": null
            },
            {
              "tipo": "aberta",
              "enunciado": "Explique a poda.",
              "conceitos": ["Jogos", "Minimax"],
              "pagina_origem": null,
              "alternativas": null,
              "rubrica": "Cita alfa e beta."
            }
          ],
          "arquivo": "teste.pdf",
          "modelo": "gemini-3.8-flash",
          "nivel_raciocinio": "low",
          "tokens": {"entrada": 1000, "saida": 200, "raciocinio": 50, "total": 1250},
          "duracao_ms": 67000,
          "reaproveitado": true,
          "gerado_em": "2026-11-27T12:00:00.000Z",
          "geracao_id": 42,
          "reserva": false,
          "tentativas": [{"modelo": "gemini-3.8-flash", "ms": 67000, "resultado": "ok"}]
        }
    """.trimIndent()

    @Test
    fun `geracao completa (com campos que o desktop ignora, como reserva e tentativas)`() {
        val a = json.decodeFromString<AtividadeGerada>(geracaoCompleta)
        assertEquals(listOf("Jogos", "Minimax"), a.conceitos.map { it.nome })
        assertEquals(listOf("Jogos"), a.conceitos[1].prerequisitos)
        assertEquals(2, a.questoes.size)
        assertTrue(a.questoes[0].multiplaEscolha)
        assertFalse(a.questoes[1].multiplaEscolha)
        assertEquals(1, a.questoes[0].alternativas!!.count { it.correta })
        assertEquals(3, a.questoes[0].paginaOrigem)
        assertNull(a.questoes[1].alternativas)
        assertEquals("Cita alfa e beta.", a.questoes[1].rubrica)
        assertTrue(a.reaproveitado)
        assertEquals(42L, a.geracaoId)
        assertEquals(1250, a.tokens!!.total)
        assertTrue(a.foco.isEmpty())
        assertNull(a.origem)
    }

    @Test
    fun `geracao minima (servidor da 1a VA) usa os padroes`() {
        val a = json.decodeFromString<AtividadeGerada>(
            """{"conceitos":[{"nome":"A"}],"questoes":[{"tipo":"aberta","enunciado":"?","conceitos":["A"]}]}""",
        )
        assertEquals(emptyList<String>(), a.conceitos[0].prerequisitos)
        assertFalse(a.reaproveitado)
        assertNull(a.geracaoId)
        assertNull(a.questoes[0].paginaOrigem)
    }

    @Test
    fun `reforco traz foco e origem`() {
        val a = json.decodeFromString<AtividadeGerada>(
            """
            {"conceitos":[],"questoes":[],"foco":["Minimax","Poda"],
             "origem":{"atividade":{"id":"x","numero":2,"titulo":"Jogos"},"outros_materiais":["Poda"]}}
            """.trimIndent(),
        )
        assertEquals(listOf("Minimax", "Poda"), a.foco)
        assertEquals(listOf("Poda"), a.origem!!.outrosMateriais)
    }

    @Test
    fun `pedido sem conceitos de foco nao e reforco`() {
        val comum = PedidoGeracao(null, "a.pdf", 5, "multipla_escolha", "media")
        assertFalse(comum.reforco)
        assertTrue(comum.copy(conceitosFoco = listOf("Minimax")).reforco)
    }

    // ---------- turma-api: atividades e sessões ----------

    @Test
    fun `atividade do servidor antigo (MVP) sem numero nem contagens`() {
        val a = json.decodeFromString<AtividadePublicada>(
            """{"id":"a1","titulo":"Jogos e Minimax","publicada_em":"2026-10-28T12:00:00Z"}""",
        )
        assertEquals(0, a.numero)
        assertEquals(0, a.sessoes)
        assertEquals(0, a.enviadas)
        assertNull(a.tempoMinutos)
        assertEquals(EstadoAtividade.Publicada, a.estado)
    }

    @Test
    fun `atividade com sessao aberta`() {
        val a = json.decodeFromString<AtividadePublicada>(
            """
            {"id":"a1","titulo":"T","publicada_em":"2026-10-28T12:00:00Z","n_questoes":5,"tempo_minutos":15,
             "numero":3,"n_sessoes":1,"n_enviadas":0,
             "sessao_aberta":{"id":"s1","atividade_id":"a1","aberta":true,"entrada_aberta":false,
                              "aberta_em":"2026-10-28T12:05:00Z"}}
            """.trimIndent(),
        )
        assertEquals(5, a.questoes)
        assertEquals(15, a.tempoMinutos)
        assertEquals(3, a.numero)
        assertFalse(a.sessaoAberta!!.entradaAberta)
        assertEquals(EstadoAtividade.SessaoAberta, a.estado)
    }

    @Test
    fun `estado da atividade`() {
        val base = AtividadePublicada("a", "T", "2026-10-28T12:00:00Z")
        val sessao = SessaoSala("s", "a", aberta = true, entradaAberta = true, abertaEm = "2026-10-28T12:00:00Z")
        assertEquals(EstadoAtividade.Publicada, base.estado)
        assertEquals(EstadoAtividade.Encerrada, base.copy(sessoes = 2, ultimaEncerradaEm = "x").estado)
        // Sessão aberta vence, mesmo com sessões anteriores encerradas.
        assertEquals(EstadoAtividade.SessaoAberta, base.copy(sessoes = 2, sessaoAberta = sessao).estado)
    }

    @Test
    fun `token do QR com e sem janela`() {
        val t = json.decodeFromString<TokenQr>(
            """{"token":"abc.def.ghi","url":"https://lumini-aluno.vercel.app/s/abc.def.ghi","expira_em":"2026-10-28T12:00:20Z"}""",
        )
        assertEquals(20, t.janelaSegundos)
        assertTrue(t.url.endsWith("/s/${t.token}"))
    }

    @Test
    fun `painel da sessao ao vivo`() {
        val p = json.decodeFromString<PainelSessao>(
            """
            {"sessao":{"id":"s","atividade_id":"a","aberta":true,"entrada_aberta":true,"aberta_em":"x"},
             "participantes":[
               {"tentativa_id":"t1","nome":"Ana","iniciada_em":"x"},
               {"tentativa_id":"t2","nome":"Bia","iniciada_em":"x","enviada_em":"y","acertos":3,
                "total_multipla_escolha":5,"abertas_aguardando_correcao":0}
             ]}
            """.trimIndent(),
        )
        assertEquals(listOf(false, true), p.participantes.map { it.enviou })
        assertEquals(3, p.participantes[1].acertos)
        assertNull(p.participantes[0].acertos)
    }

    @Test
    fun `convite`() {
        val c = json.decodeFromString<Convite>("""{"codigo":"ABC234","link":"https://x/convite/ABC234","criado_em":"x"}""")
        assertEquals("ABC234", c.codigo)
    }
}
