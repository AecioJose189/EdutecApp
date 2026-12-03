// Validação da resposta da IA em gerar-atividade (sem rede nem Deno.serve, para poder testar:
// validacao_test.ts). Regras: 3 a 8 conceitos (1 a 8 no reforço), nomes únicos, pré-requisitos
// existentes e sem ciclos; número de questões pedido; RN07 (toda questão ligada a um conceito
// existente); múltipla escolha com 4 alternativas e exatamente 1 correta; aberta com rubrica.

export const FORMATOS = ["multipla_escolha", "aberta", "mista"] as const;
export type Formato = typeof FORMATOS[number];

export interface Conceito {
  nome: string;
  prerequisitos: string[];
}
export interface Alternativa {
  texto: string;
  correta: boolean;
  feedback: string;
}
export interface Questao {
  tipo: "multipla_escolha" | "aberta";
  enunciado: string;
  conceitos: string[];
  pagina_origem: number | null;
  alternativas: Alternativa[] | null;
  rubrica: string | null;
}
export interface Atividade {
  conceitos: Conceito[];
  questoes: Questao[];
}

export function validarAtividade(a: Atividade, quantidade: number, formato: Formato, minConceitos = 3): string[] {
  const problemas: string[] = [];
  if (!Array.isArray(a?.conceitos) || !Array.isArray(a?.questoes)) {
    return ["faltam as listas de conceitos ou de questões"];
  }

  // Conceitos: 3 a 8, nomes únicos, pré-requisitos existentes e sem ciclos.
  const nomes = new Set<string>();
  for (const c of a.conceitos) {
    const nome = c.nome;
    if (!nome?.trim()) problemas.push("conceito sem nome");
    else if (nomes.has(nome)) problemas.push(`conceito repetido "${nome}"`);
    else nomes.add(nome);
  }
  if (a.conceitos.length < minConceitos || a.conceitos.length > 8) {
    problemas.push(`${a.conceitos.length} conceitos (esperado: ${minConceitos} a 8)`);
  }
  for (const c of a.conceitos) {
    for (const p of c.prerequisitos ?? []) {
      if (p === c.nome) problemas.push(`"${c.nome}" é pré-requisito de si mesmo`);
      else if (!nomes.has(p)) problemas.push(`pré-requisito desconhecido "${p}" em "${c.nome}"`);
    }
  }
  const ciclo = encontrarCiclo(a.conceitos);
  if (ciclo) problemas.push(`ciclo de pré-requisitos: ${ciclo.join(" → ")}`);

  // Questões.
  if (a.questoes.length !== quantidade) {
    problemas.push(`${a.questoes.length} questões (pedido: ${quantidade})`);
  }
  a.questoes.forEach((q, i) => {
    const n = `questão ${i + 1}`;
    if (!q.enunciado?.trim()) problemas.push(`${n} sem enunciado`);
    // RN07: toda questão ligada a pelo menos um conceito existente.
    if (!q.conceitos?.length) problemas.push(`${n} sem conceito (RN07)`);
    for (const c of q.conceitos ?? []) {
      if (!nomes.has(c)) problemas.push(`${n} usa conceito desconhecido "${c}"`);
    }
    if (formato !== "mista" && q.tipo !== formato) problemas.push(`${n} é "${q.tipo}" (pedido: ${formato})`);

    if (q.tipo === "multipla_escolha") {
      const alts = q.alternativas ?? [];
      if (alts.length !== 4) problemas.push(`${n} tem ${alts.length} alternativas (esperado: 4)`);
      const corretas = alts.filter((x) => x.correta === true).length;
      if (corretas !== 1) problemas.push(`${n} tem ${corretas} alternativas corretas (esperado: 1)`);
      if (alts.some((x) => !x.texto?.trim() || !x.feedback?.trim())) {
        problemas.push(`${n} tem alternativa sem texto ou sem feedback`);
      }
    } else if (q.tipo === "aberta") {
      if (!q.rubrica?.trim()) problemas.push(`${n} (aberta) sem rubrica`);
    } else {
      problemas.push(`${n} com tipo inválido "${q.tipo}"`);
    }
  });
  if (formato === "mista" && quantidade >= 2) {
    const tipos = new Set(a.questoes.map((q) => q.tipo));
    if (tipos.size < 2) problemas.push('formato "mista" pede os dois tipos de questão');
  }

  return problemas;
}

/** Formato único para o app: aberta sem alternativas, múltipla escolha sem rubrica (sempre null). */
export function normalizarQuestao(q: Questao): Questao {
  return q.tipo === "aberta" ? { ...q, alternativas: null } : { ...q, rubrica: null };
}

/** Devolve um ciclo do grafo de pré-requisitos (lista de nomes), ou null se não houver. */
export function encontrarCiclo(conceitos: Conceito[]): string[] | null {
  const arestas = new Map(conceitos.map((c) => [c.nome, c.prerequisitos ?? []]));
  const estado = new Map<string, "visitando" | "feito">();
  const pilha: string[] = [];

  const visitar = (nome: string): string[] | null => {
    if (estado.get(nome) === "feito" || !arestas.has(nome)) return null;
    if (estado.get(nome) === "visitando") return [...pilha.slice(pilha.indexOf(nome)), nome];
    estado.set(nome, "visitando");
    pilha.push(nome);
    for (const p of arestas.get(nome)!) {
      const ciclo = visitar(p);
      if (ciclo) return ciclo;
    }
    pilha.pop();
    estado.set(nome, "feito");
    return null;
  };

  for (const nome of arestas.keys()) {
    const ciclo = visitar(nome);
    if (ciclo) return ciclo;
  }
  return null;
}
