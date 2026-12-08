import { getConfig, json, lerCorpo, normCode, store } from "../lib/shared.mjs";

// Confere se o código existe e ainda não foi usado, antes de mostrar a cédula.
export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);
  const body = await lerCorpo(req);
  const codigo = normCode(body && body.codigo);
  if (!codigo) return json({ erro: "Digite o seu código." }, 400);

  const cfg = await getConfig();
  if (!cfg.aberta) return json({ erro: "A votação está fechada no momento." }, 403);

  const existe = await store("codigos").get(codigo);
  if (existe === null) return json({ erro: "Código não encontrado. Confira as letras e números." }, 404);

  const usado = await store("usados").get(codigo);
  if (usado !== null) return json({ erro: "Este código já foi usado. Cada código vale um único voto." }, 409);

  return json({ ok: true, codigo });
};

export const config = { path: "/api/verificar" };
