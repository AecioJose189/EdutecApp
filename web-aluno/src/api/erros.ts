import { ErroApi, type Turma } from './tipos'

export interface ErroExplicado {
  titulo: string
  mensagem: string
  /** O que o aluno deve fazer agora. */
  dica: string
  /** Faz sentido oferecer "Tentar de novo". */
  repetir: boolean
}

const textos: Record<string, Omit<ErroExplicado, 'mensagem'>> = {
  nao_autenticado: { titulo: 'Você saiu da conta', dica: 'Entre com o Google de novo.', repetir: false },
  convite_invalido: {
    titulo: 'Convite não encontrado',
    dica: 'Confira o link com o professor. Ele pode ter gerado um novo convite.',
    repetir: false,
  },
  qr_expirado: { titulo: 'O código mudou', dica: 'Aponte a câmera para o QR de novo.', repetir: false },
  sessao_encerrada: {
    titulo: 'Atividade encerrada',
    dica: 'O professor já fechou esta atividade. Fale com ele se ainda precisar responder.',
    repetir: false,
  },
  nao_matriculado: {
    titulo: 'Você ainda não está nesta turma',
    dica: 'Peça ao professor o link de convite da turma, abra-o e depois leia o QR de novo.',
    repetir: false,
  },
  tentativa_ja_enviada: { titulo: 'Respostas já enviadas', dica: 'Não é preciso enviar de novo.', repetir: false },
  tempo_esgotado: {
    titulo: 'O tempo acabou',
    dica: 'O prazo desta atividade terminou antes do envio. Fale com o professor.',
    repetir: false,
  },
  sem_conexao: { titulo: 'Sem conexão', dica: 'Confira a internet do celular e tente de novo.', repetir: true },
  erro_interno: { titulo: 'Algo deu errado', dica: 'Tente de novo em alguns segundos.', repetir: true },
}

/**
 * O professor abriu o próprio convite ou leu o QR da própria sessão. O servidor responde `convite_invalido`
 * ou `nao_matriculado` (sem `turma`) com a mensagem "Você é o professor desta turma..." (contrato da fase 2):
 * não há código próprio, então a mensagem é o que distingue.
 */
export function ehProfessorDaTurma(e: unknown): boolean {
  return (
    e instanceof ErroApi &&
    (e.codigo === 'nao_matriculado' || e.codigo === 'convite_invalido') &&
    /professor desta turma/i.test(e.message)
  )
}

const PROFESSOR_DA_TURMA: Omit<ErroExplicado, 'mensagem'> = {
  titulo: 'Você é o professor desta turma',
  dica: 'Para responder como aluno, saia e entre com outra conta Google (a de um aluno de teste, por exemplo).',
  repetir: false,
}

/** Mensagem do servidor em linguagem simples + o que fazer. */
export function explicarErro(e: unknown): ErroExplicado {
  // A mensagem do servidor já diz o mesmo que o título: não repete.
  if (ehProfessorDaTurma(e)) return { ...PROFESSOR_DA_TURMA, mensagem: '' }
  const codigo = e instanceof ErroApi ? e.codigo : 'erro_interno'
  const base = textos[codigo] ?? textos.erro_interno
  const mensagem = e instanceof ErroApi && e.message ? e.message : ''
  return { ...base, mensagem }
}

/**
 * Turma da sessão quando quem leu o QR ainda não é aluno dela (`nao_matriculado` com `turma`).
 * Formato PROVISÓRIO (fase 2): `{ erro: "nao_matriculado", mensagem, turma: { id, nome, codigo } }`.
 * Sem `turma` (servidor antigo), devolve null e a tela mostra o erro de sempre.
 */
export function turmaForaDaTurma(e: unknown): Turma | null {
  if (!(e instanceof ErroApi) || e.codigo !== 'nao_matriculado') return null
  const t = e.detalhes.turma as Partial<Turma> | undefined
  if (!t || typeof t.id !== 'string' || typeof t.nome !== 'string') return null
  return { id: t.id, nome: t.nome, codigo: typeof t.codigo === 'string' ? t.codigo : '' }
}

export function codigoErro(e: unknown): string | null {
  return e instanceof ErroApi ? e.codigo : null
}
