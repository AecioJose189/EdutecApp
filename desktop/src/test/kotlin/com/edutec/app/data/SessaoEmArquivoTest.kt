package com.edutec.app.data

import io.github.jan.supabase.auth.user.UserSession
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files
import java.nio.file.attribute.PosixFilePermission

/** Sessão do login guardada em arquivo: sobrevive a fechar o app, some no "Sair", não quebra se corromper. */
class SessaoEmArquivoTest {
    private val pasta: File = Files.createTempDirectory("lumini-sessao").toFile()
    // Pasta que ainda não existe: o app cria na primeira gravação.
    private val arquivo = File(pasta, "lumini/sessao.json")
    private val sessoes = SessaoEmArquivo(arquivo)

    private fun sessao(acesso: String = "jwt-de-acesso") = UserSession(
        accessToken = acesso,
        refreshToken = "refresh-123",
        expiresIn = 3600,
        tokenType = "bearer",
    )

    @After
    fun limpar() {
        pasta.deleteRecursively()
    }

    @Test
    fun `sem arquivo nao ha sessao`() = runBlocking {
        assertNull(sessoes.loadSession())
    }

    @Test
    fun `grava e le de volta os tokens`() = runBlocking {
        sessoes.saveSession(sessao())
        val lida = sessoes.loadSession()
        assertNotNull(lida)
        assertEquals("jwt-de-acesso", lida!!.accessToken)
        assertEquals("refresh-123", lida.refreshToken)
        assertEquals(3600L, lida.expiresIn)
    }

    @Test
    fun `gravar de novo substitui e nao deixa o temporario`() = runBlocking {
        sessoes.saveSession(sessao("primeiro"))
        sessoes.saveSession(sessao("segundo"))
        assertEquals("segundo", sessoes.loadSession()!!.accessToken)
        assertEquals(listOf("sessao.json"), arquivo.parentFile.list()!!.toList())
    }

    @Test
    fun `sair apaga o arquivo`() = runBlocking {
        sessoes.saveSession(sessao())
        sessoes.deleteSession()
        assertFalse(arquivo.exists())
        assertNull(sessoes.loadSession())
    }

    @Test
    fun `apagar sem sessao nao falha`() = runBlocking {
        sessoes.deleteSession()
        assertFalse(arquivo.exists())
    }

    @Test
    fun `arquivo corrompido pede login de novo e e apagado`() = runBlocking {
        arquivo.parentFile.mkdirs()
        arquivo.writeText("{isto não é uma sessão")
        assertNull(sessoes.loadSession())
        assertFalse(arquivo.exists())
    }

    @Test
    fun `campos desconhecidos (outra versao do supabase-kt) sao ignorados`() = runBlocking {
        sessoes.saveSession(sessao())
        val texto = arquivo.readText()
        arquivo.writeText(texto.replaceFirst("{", """{"campo_do_futuro":1,"""))
        assertEquals("jwt-de-acesso", sessoes.loadSession()!!.accessToken)
    }

    @Test
    fun `no Linux e no macOS so o dono le e escreve`() = runBlocking {
        assumeTrue("sistema sem permissões POSIX", Files.getFileStore(pasta.toPath()).supportsFileAttributeView("posix"))
        sessoes.saveSession(sessao())
        val permissoes = Files.getPosixFilePermissions(arquivo.toPath())
        assertEquals(setOf(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE), permissoes)
    }

    @Test
    fun `no Windows o dono continua lendo o arquivo`() = runBlocking {
        sessoes.saveSession(sessao())
        assertTrue(arquivo.canRead())
        assertTrue(arquivo.canWrite())
    }
}
