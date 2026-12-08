import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { CATEGORIAS, chaves, getConfig, json, lerCorpo, limparNome, normNome, resultados, saveConfig, store } from "../lib/shared.mjs";

// Sem 0/O, 1/I/L, para não confundir na hora de digitar.
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const TAM_CODIGO = 6;

function senhaConfere(digitada, correta) {
  const a = createHash("sha256").update(String(digitada || "")).digest();
  const b = createHash("sha256").update(String(correta)).digest();
  return timingSafeEqual(a, b);
}

function novoCodigo() {
  let s = "";
  for (let i = 0; i < TAM_CODIGO; i++) s += ALFABETO[randomInt(ALFABETO.length)];
  return s;
}

async function estado() {
  const cfg = await getConfig();
  const [codigos, usados, res] = await Promise.all([chaves("codigos"), chaves("usados"), resultados(cfg)]);
  return {
    aberta: cfg.aberta,
    divulgado: !!cfg.divulgado,
    titulo: cfg.titulo,
    categorias: CATEGORIAS,
    totalCodigos: codigos.length,
    totalUsados: usados.length,
    ...res,
  };
}

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);
  const senha = process.env.ADMIN_PASSWORD;
  if (!senha) return json({ erro: "Falta configurar a senha: crie a variável ADMIN_PASSWORD no Netlify e publique de novo." }, 500);

  const body = await lerCorpo(req);
  if (!body) return json({ erro: "Requisição inválida." }, 400);
  if (!senhaConfere(body.senha, senha)) return json({ erro: "Senha incorreta." }, 401);

  const cfg = await getConfig();
  const catValida = (id) => CATEGORIAS.some((c) => c.id === id);

  switch (body.acao) {
    case "estado":
      return json(await estado());

    // Junta o grupo "de" dentro do grupo "para" numa categoria.
    case "unificar": {
      const cat = String(body.categoria || "");
      const de = limparNome(body.de), para = limparNome(body.para);
      if (!catValida(cat) || !de || !para) return json({ erro: "Dados inválidos." }, 400);
      if (normNome(de) === normNome(para)) return json(await estado());
      const a = { ...(cfg.aliases[cat] || {}) };
      for (const k of Object.keys(a)) if (normNome(a[k]) === normNome(de)) a[k] = para;
      a[normNome(de)] = para;
      a[normNome(para)] = para;
      await saveConfig({ ...cfg, aliases: { ...cfg.aliases, [cat]: a } });
      return json(await estado());
    }

    // Desfaz as junções de um grupo.
    case "separar": {
      const cat = String(body.categoria || "");
      const nome = limparNome(body.nome);
      if (!catValida(cat) || !nome) return json({ erro: "Dados inválidos." }, 400);
      const a = { ...(cfg.aliases[cat] || {}) };
      for (const k of Object.keys(a)) if (normNome(a[k]) === normNome(nome)) delete a[k];
      await saveConfig({ ...cfg, aliases: { ...cfg.aliases, [cat]: a } });
      return json(await estado());
    }

    case "abrir":
      // Reabrir a votação esconde o resultado de novo.
      await saveConfig({ ...cfg, aberta: !!body.aberta, divulgado: body.aberta ? false : !!cfg.divulgado });
      return json(await estado());

    case "divulgar":
      if (cfg.aberta && body.divulgado) return json({ erro: "Feche a votação antes de divulgar o resultado." }, 400);
      await saveConfig({ ...cfg, divulgado: !!body.divulgado });
      return json(await estado());

    case "titulo": {
      const titulo = String(body.titulo || "").trim().slice(0, 80) || "Votação Alunos Destaque 2026";
      await saveConfig({ ...cfg, titulo });
      return json(await estado());
    }

    case "gerarCodigos": {
      const n = Math.floor(Number(body.quantidade));
      if (!(n >= 1 && n <= 500)) return json({ erro: "Escolha entre 1 e 500 códigos." }, 400);
      const codigos = store("codigos");
      const existentes = new Set(await chaves("codigos"));
      const novos = [];
      while (novos.length < n) {
        const c = novoCodigo();
        if (existentes.has(c)) continue;
        const { modified } = await codigos.set(c, "1", { onlyIfNew: true });
        if (modified) {
          existentes.add(c);
          novos.push(c);
        }
      }
      return json({ novos, ...(await estado()) });
    }

    // Voto completo de cada código usado, do mais recente para o mais antigo.
    case "votosPorCodigo": {
      const votosStore = store("votos");
      const ids = await chaves("votos");
      const lista = (await Promise.all(ids.map(async (codigo) => {
        const v = await votosStore.get(codigo, { type: "json" });
        return v ? { codigo, em: v.em || null, votos: v.votos || {} } : null;
      }))).filter(Boolean).sort((a, b) => String(b.em).localeCompare(String(a.em)));
      return json({ categorias: CATEGORIAS, votos: lista });
    }

    case "listarCodigos": {
      const [codigos, usados] = await Promise.all([chaves("codigos"), chaves("usados")]);
      const u = new Set(usados);
      return json({ codigos: codigos.sort().map((c) => ({ codigo: c, usado: u.has(c) })) });
    }

    case "zerarVotos": {
      // Apaga votos e junções e libera todos os códigos de novo (útil depois de testar).
      await store("votos").deleteAll();
      await store("usados").deleteAll();
      await saveConfig({ ...cfg, aliases: {} });
      return json(await estado());
    }

    case "apagarTudo": {
      await store("votos").deleteAll();
      await store("usados").deleteAll();
      await store("codigos").deleteAll();
      await saveConfig({ ...cfg, aliases: {} });
      return json(await estado());
    }

    default:
      return json({ erro: "Ação desconhecida." }, 400);
  }
};

export const config = { path: "/api/admin" };
