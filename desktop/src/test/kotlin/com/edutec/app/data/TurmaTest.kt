package com.edutec.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TurmaTest {
    private fun turma(alunos: Int = 10, c: Int = 50, d: Int = 30, r: Int = 20, atividades: Int = 1) = Turma(
        id = "t", nome = "IA", codigo = "A", alunos = alunos,
        consolidado = c, desenvolvimento = d, revisar = r, rodape = "", atividades = atividades,
    )

    @Test
    fun `turma recem-criada nao tem dados`() {
        assertTrue(turma(alunos = 0, c = 0, d = 0, r = 0, atividades = 0).semDados)
    }

    @Test
    fun `sem alunos nao tem dados mesmo com percentuais (simulacao antiga)`() {
        assertTrue(turma(alunos = 0).semDados)
    }

    @Test
    fun `alunos sem respostas nao tem dados`() {
        assertTrue(turma(c = 0, d = 0, r = 0).semDados)
    }

    @Test
    fun `com alunos e respostas tem dados`() {
        assertFalse(turma().semDados)
        assertFalse(turma(c = 0, d = 0, r = 100).semDados)
    }

    @Test
    fun `sem atividade publicada`() {
        assertTrue(turma(atividades = 0).semAtividade)
        assertFalse(turma(atividades = 3).semAtividade)
    }

    @Test
    fun `rotulo de alunos no singular e no plural`() {
        assertEquals("nenhum aluno", turma(alunos = 0).rotuloAlunos)
        assertEquals("1 aluno", turma(alunos = 1).rotuloAlunos)
        assertEquals("38 alunos", turma(alunos = 38).rotuloAlunos)
    }

    @Test
    fun `dados de exemplo dos previews somam 100 por cento`() {
        for (t in DadosExemplo.turmas) {
            assertEquals("${t.nome} ${t.codigo}", 100, t.consolidado + t.desenvolvimento + t.revisar)
        }
    }

    @Test
    fun `rotulos dos estados de aprendizagem`() {
        assertEquals(
            listOf("Revisar", "Em desenvolvimento", "Consolidado"),
            EstadoConceito.entries.map { it.rotulo },
        )
    }
}
