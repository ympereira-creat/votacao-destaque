import { CATEGORIAS, getConfig, json, lerCorpo, limparNome, normCode, store } from "../lib/shared.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);
  const body = await lerCorpo(req);
  if (!body) return json({ erro: "Requisição inválida." }, 400);

  const codigo = normCode(body.codigo);
  if (!codigo) return json({ erro: "Digite o seu código." }, 400);

  const cfg = await getConfig();
  if (!cfg.aberta) return json({ erro: "A votação está fechada no momento." }, 403);

  const existe = await store("codigos").get(codigo);
  if (existe === null) return json({ erro: "Código não encontrado." }, 404);

  // Cada categoria recebe um nome digitado pelo aluno, ou fica em branco.
  const votos = {};
  for (const cat of CATEGORIAS) {
    const v = limparNome(body.votos ? body.votos[cat.id] : "");
    votos[cat.id] = v || null;
  }

  // Marca o código como usado de forma atômica: se dois envios chegarem
  // juntos, só um consegue. Isso é o que impede o voto duplicado.
  const usados = store("usados");
  const { modified } = await usados.set(codigo, "1", { onlyIfNew: true });
  if (!modified) return json({ erro: "Este código já foi usado. Cada código vale um único voto." }, 409);

  // O voto é guardado com o próprio código, para o organizador poder
  // ver no painel o voto de cada código.
  try {
    await store("votos").setJSON(codigo, { votos, em: new Date().toISOString() });
  } catch (e) {
    await usados.delete(codigo);
    return json({ erro: "Não foi possível registrar o voto. Tente de novo." }, 500);
  }

  return json({ ok: true });
};

export const config = { path: "/api/votar" };
