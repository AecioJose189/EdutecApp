// Testes do que dá para conferir sem o Auth no ar: npx deno test -A supabase/functions/_shared/auth_test.ts
import { assertEquals } from "jsr:@std/assert@1";
import { urlSite, usuarioDoPedido } from "./auth.ts";

const pedido = (authorization?: string) =>
  new Request("http://localhost/aluno-api", {
    method: "POST",
    headers: authorization === undefined ? {} : { authorization },
  });

Deno.test("sem cabeçalho Authorization não há usuário (e não chama o Auth)", async () => {
  assertEquals(await usuarioDoPedido(pedido()), null);
});

Deno.test("cabeçalho que não é Bearer <token> não há usuário", async () => {
  assertEquals(await usuarioDoPedido(pedido("Basic dXNlcjpzZW5oYQ==")), null);
  assertEquals(await usuarioDoPedido(pedido("Bearer")), null);
  assertEquals(await usuarioDoPedido(pedido("Bearer um dois")), null);
});

Deno.test("urlSite: secret SITE_URL sem a barra final; padrão localhost", () => {
  const antes = Deno.env.get("SITE_URL");
  try {
    Deno.env.set("SITE_URL", "https://lumini-aluno.vercel.app///");
    assertEquals(urlSite(), "https://lumini-aluno.vercel.app");
    Deno.env.delete("SITE_URL");
    assertEquals(urlSite(), "http://localhost:5173");
  } finally {
    if (antes === undefined) Deno.env.delete("SITE_URL");
    else Deno.env.set("SITE_URL", antes);
  }
});
