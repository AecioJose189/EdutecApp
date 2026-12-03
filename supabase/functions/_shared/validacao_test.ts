// Testes da validação da resposta da IA: npx deno test -A supabase/functions/_shared/validacao_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  type Alternativa,
  type Atividade,
  type Conceito,
  encontrarCiclo,
  normalizarQuestao,
  type Questao,
  validarAtividade,
} from "./validacao.ts";

// ---------- fábricas ----------

const alternativas = (correta = 0): Alternativa[] =>
  ["a", "b", "c", "d"].map((t, i) => ({ texto: `Opção ${t}`, correta: i === correta, feedback: `Porque ${t}` }));

const me = (conceitos: string[], extra: Partial<Questao> = {}): Questao => ({
  tipo: "multipla_escolha",
  enunciado: "Qual é a resposta?",
  conceitos,
  pagina_origem: 1,
  alternativas: alternativas(),
  rubrica: null,
  ...extra,
});

const aberta = (conceitos: string[], extra: Partial<Questao> = {}): Questao => ({
  tipo: "aberta",
  enunciado: "Explique.",
  conceitos,
  pagina_origem: null,
  alternativas: null,
  rubrica: "Cita o algoritmo e a complexidade.",
  ...extra,
});

const conceitos: Conceito[] = [
  { nome: "Jogos", prerequisitos: [] },
  { nome: "Minimax", prerequisitos: ["Jogos"] },
  { nome: "Poda Alfa-Beta", prerequisitos: ["Minimax"] },
];

const valida = (questoes: Questao[], c: Conceito[] = conceitos): Atividade => ({ conceitos: c, questoes });

/** Confere que algum problema contém o trecho (as mensagens vão para o log). */
function temProblema(problemas: string[], trecho: string) {
  assert(problemas.some((p) => p.includes(trecho)), `esperava "${trecho}" em ${JSON.stringify(problemas)}`);
}

// ---------- caminho feliz ----------

Deno.test("atividade correta de múltipla escolha não tem problemas", () => {
  const a = valida([me(["Jogos"]), me(["Minimax", "Jogos"]), me(["Poda Alfa-Beta"])]);
  assertEquals(validarAtividade(a, 3, "multipla_escolha"), []);
});

Deno.test("mista com os dois tipos não tem problemas", () => {
  const a = valida([me(["Jogos"]), aberta(["Minimax"])]);
  assertEquals(validarAtividade(a, 2, "mista"), []);
});

Deno.test("mista com uma questão só não exige os dois tipos", () => {
  assertEquals(validarAtividade(valida([aberta(["Jogos"])]), 1, "mista"), []);
});

// ---------- estrutura ----------

Deno.test("sem listas: um único problema, sem lançar", () => {
  assertEquals(validarAtividade({} as Atividade, 3, "mista"), ["faltam as listas de conceitos ou de questões"]);
  assertEquals(validarAtividade(null as unknown as Atividade, 3, "mista"), [
    "faltam as listas de conceitos ou de questões",
  ]);
});

Deno.test("quantidade de questões diferente da pedida", () => {
  temProblema(validarAtividade(valida([me(["Jogos"])]), 5, "multipla_escolha"), "1 questões (pedido: 5)");
});

// ---------- conceitos ----------

Deno.test("menos de 3 ou mais de 8 conceitos", () => {
  const dois = conceitos.slice(0, 2);
  temProblema(validarAtividade(valida([me(["Jogos"])], dois), 1, "multipla_escolha"), "2 conceitos (esperado: 3 a 8)");
  const nove = Array.from({ length: 9 }, (_, i) => ({ nome: `C${i}`, prerequisitos: [] }));
  temProblema(validarAtividade(valida([me(["C0"])], nove), 1, "multipla_escolha"), "9 conceitos");
});

Deno.test("reforço aceita a partir de 1 conceito (minConceitos)", () => {
  const um = [{ nome: "Minimax", prerequisitos: [] }];
  assertEquals(validarAtividade(valida([me(["Minimax"])], um), 1, "multipla_escolha", 1), []);
});

Deno.test("conceito sem nome e conceito repetido", () => {
  const c = [...conceitos, { nome: "  ", prerequisitos: [] }, { nome: "Jogos", prerequisitos: [] }];
  const p = validarAtividade(valida([me(["Jogos"])], c), 1, "multipla_escolha");
  temProblema(p, "conceito sem nome");
  temProblema(p, 'conceito repetido "Jogos"');
});

Deno.test("pré-requisito desconhecido ou de si mesmo", () => {
  const c = [
    { nome: "Jogos", prerequisitos: ["Teoria dos Grafos"] },
    { nome: "Minimax", prerequisitos: ["Minimax"] },
    { nome: "Poda", prerequisitos: [] },
  ];
  const p = validarAtividade(valida([me(["Jogos"])], c), 1, "multipla_escolha");
  temProblema(p, 'pré-requisito desconhecido "Teoria dos Grafos" em "Jogos"');
  temProblema(p, '"Minimax" é pré-requisito de si mesmo');
});

Deno.test("pré-requisitos ausentes (undefined) contam como lista vazia", () => {
  const c = conceitos.map((x) => ({ nome: x.nome })) as Conceito[];
  assertEquals(validarAtividade(valida([me(["Jogos"])], c), 1, "multipla_escolha"), []);
});

Deno.test("ciclo de pré-requisitos (RN03) aparece com o caminho", () => {
  const c = [
    { nome: "A", prerequisitos: ["C"] },
    { nome: "B", prerequisitos: ["A"] },
    { nome: "C", prerequisitos: ["B"] },
  ];
  temProblema(validarAtividade(valida([me(["A"])], c), 1, "multipla_escolha"), "ciclo de pré-requisitos: ");
});

// ---------- questões ----------

Deno.test("RN07: questão sem conceito ou com conceito desconhecido", () => {
  const p = validarAtividade(valida([me([]), me(["Árvores"])]), 2, "multipla_escolha");
  temProblema(p, "questão 1 sem conceito (RN07)");
  temProblema(p, 'questão 2 usa conceito desconhecido "Árvores"');
});

Deno.test("questão sem enunciado", () => {
  temProblema(validarAtividade(valida([me(["Jogos"], { enunciado: " " })]), 1, "multipla_escolha"), "sem enunciado");
});

Deno.test("tipo diferente do formato pedido", () => {
  temProblema(validarAtividade(valida([aberta(["Jogos"])]), 1, "multipla_escolha"), 'é "aberta" (pedido: multipla_escolha)');
  temProblema(validarAtividade(valida([me(["Jogos"])]), 1, "aberta"), 'é "multipla_escolha" (pedido: aberta)');
});

Deno.test("mista só com um tipo", () => {
  temProblema(validarAtividade(valida([me(["Jogos"]), me(["Minimax"])]), 2, "mista"), "pede os dois tipos");
});

Deno.test("múltipla escolha precisa de 4 alternativas", () => {
  const tres = alternativas().slice(0, 3);
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: tres })]), 1, "multipla_escolha"), "tem 3 alternativas");
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: null })]), 1, "multipla_escolha"), "tem 0 alternativas");
});

Deno.test("múltipla escolha precisa de exatamente 1 correta", () => {
  const nenhuma = alternativas().map((a) => ({ ...a, correta: false }));
  const duas = alternativas().map((a, i) => ({ ...a, correta: i < 2 }));
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: nenhuma })]), 1, "multipla_escolha"), "0 alternativas corretas");
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: duas })]), 1, "multipla_escolha"), "2 alternativas corretas");
});

Deno.test("correta como texto \"true\" não conta (só booleano)", () => {
  const alts = alternativas().map((a, i) => ({ ...a, correta: (i === 0 ? "true" : false) as unknown as boolean }));
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: alts })]), 1, "multipla_escolha"), "0 alternativas corretas");
});

Deno.test("alternativa sem texto ou sem feedback", () => {
  const alts = alternativas();
  alts[2] = { ...alts[2], feedback: "" };
  temProblema(validarAtividade(valida([me(["Jogos"], { alternativas: alts })]), 1, "multipla_escolha"), "sem texto ou sem feedback");
});

Deno.test("aberta sem rubrica", () => {
  temProblema(validarAtividade(valida([aberta(["Jogos"], { rubrica: null })]), 1, "aberta"), "(aberta) sem rubrica");
});

Deno.test("tipo inválido", () => {
  const q = me(["Jogos"], { tipo: "verdadeiro_falso" as Questao["tipo"] });
  temProblema(validarAtividade(valida([q]), 1, "mista"), 'tipo inválido "verdadeiro_falso"');
});

// ---------- encontrarCiclo ----------

Deno.test("sem ciclo devolve null (inclusive com pré-requisito desconhecido)", () => {
  assertEquals(encontrarCiclo(conceitos), null);
  assertEquals(encontrarCiclo([{ nome: "A", prerequisitos: ["Fora"] }]), null);
  assertEquals(encontrarCiclo([]), null);
});

Deno.test("ciclo devolvido começa e termina no mesmo conceito", () => {
  const ciclo = encontrarCiclo([
    { nome: "Base", prerequisitos: [] },
    { nome: "A", prerequisitos: ["Base", "B"] },
    { nome: "B", prerequisitos: ["A"] },
  ]);
  assert(ciclo);
  assertEquals(ciclo[0], ciclo[ciclo.length - 1]);
  assertEquals(new Set(ciclo), new Set(["A", "B"]));
});

Deno.test("laço (conceito pré-requisito de si mesmo) é um ciclo", () => {
  assertEquals(encontrarCiclo([{ nome: "A", prerequisitos: ["A"] }]), ["A", "A"]);
});

Deno.test("diamante não é ciclo", () => {
  assertEquals(
    encontrarCiclo([
      { nome: "A", prerequisitos: [] },
      { nome: "B", prerequisitos: ["A"] },
      { nome: "C", prerequisitos: ["A"] },
      { nome: "D", prerequisitos: ["B", "C"] },
    ]),
    null,
  );
});

// ---------- normalizarQuestao ----------

Deno.test("normalizar: aberta perde alternativas, múltipla escolha perde rubrica", () => {
  assertEquals(normalizarQuestao(aberta(["A"], { alternativas: alternativas() })).alternativas, null);
  const q = normalizarQuestao(me(["A"], { rubrica: "sobrou" }));
  assertEquals(q.rubrica, null);
  assertEquals(q.alternativas?.length, 4);
});
