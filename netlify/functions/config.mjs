import { CATEGORIAS, getConfig, json, resultados } from "../lib/shared.mjs";

export default async () => {
  const cfg = await getConfig();
  const resp = { aberta: cfg.aberta, titulo: cfg.titulo, categorias: CATEGORIAS };

  // Resultado público: só depois de fechar E divulgar. Mostra apenas os vencedores
  // (com empate, todos os empatados), sem número de votos.
  if (!cfg.aberta && cfg.divulgado) {
    const r = await resultados();
    resp.resultado = CATEGORIAS.map((c) => {
      const grupos = r.contagem[c.id].grupos;
      const max = grupos.length ? grupos[0].votos : 0;
      return { id: c.id, vencedores: grupos.filter((g) => g.votos === max && max > 0).map(({ nome, foto }) => ({ nome, foto })) };
    });
  }
  return json(resp);
};

export const config = { path: "/api/config" };
