import { getStore } from "@netlify/blobs";

export const FAIXAS = [
  { id: "branca", nome: "Faixa Branca" },
  { id: "azul", nome: "Faixa Azul" },
  { id: "roxa", nome: "Faixa Roxa" },
  { id: "marrom", nome: "Faixa Marrom" },
  { id: "preta", nome: "Faixa Preta" },
];

export const CATEGORIAS = FAIXAS.flatMap((f) => [
  { id: `${f.id}-f`, faixa: f.id, nome: `${f.nome} · Feminino` },
  { id: `${f.id}-m`, faixa: f.id, nome: `${f.nome} · Masculino` },
]);

// Consistência forte: um voto gravado é visto na hora por todos.
export const store = (name) => getStore({ name, consistency: "strong" });

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

export const CONFIG_PADRAO = {
  aberta: false,
  divulgado: false,
  titulo: "Votação Alunos Destaque 2026",
  // aliases[categoria][nomeNormalizado] = nome que deve aparecer no resultado
  aliases: {},
};

export async function getConfig() {
  const c = await store("config").get("config", { type: "json" });
  return { ...CONFIG_PADRAO, ...(c || {}), aliases: (c && c.aliases) || {} };
}

// Limpa o que o aluno digitou: tira espaços extras e limita o tamanho.
export function limparNome(s) {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, 60);
}

// Chave para agrupar grafias: sem acento, minúsculas, espaços únicos.
export function normNome(s) {
  return limparNome(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export async function saveConfig(cfg) {
  await store("config").setJSON("config", cfg);
}

export function normCode(s) {
  return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
}

export async function lerCorpo(req) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export async function chaves(nome) {
  const { blobs } = await store(nome).list();
  return blobs.map((b) => b.key);
}

// Conta os votos juntando grafias parecidas (acento, maiúscula, espaço)
// e as junções feitas à mão no painel.
export async function resultados(cfg) {
  const votosStore = store("votos");
  const ids = await chaves("votos");
  const cedulas = (await Promise.all(ids.map((id) => votosStore.get(id, { type: "json" })))).filter(Boolean);
  const contagem = {};
  for (const c of CATEGORIAS) {
    const aliases = cfg.aliases[c.id] || {};
    const grupos = new Map();
    let brancos = 0;
    for (const ced of cedulas) {
      const v = ced.votos && ced.votos[c.id];
      if (!v) { brancos++; continue; }
      const alvo = aliases[normNome(v)];
      const chave = normNome(alvo || v);
      if (!grupos.has(chave)) grupos.set(chave, { alvo: null, votos: 0, variantes: new Map() });
      const g = grupos.get(chave);
      if (alvo) g.alvo = alvo;
      g.votos++;
      g.variantes.set(v, (g.variantes.get(v) || 0) + 1);
    }
    const lista = [...grupos.values()].map((g) => {
      const variantes = [...g.variantes.entries()].sort((a, b) => b[1] - a[1]).map(([grafia, votos]) => ({ grafia, votos }));
      return { nome: g.alvo || variantes[0].grafia, votos: g.votos, variantes, unificado: !!g.alvo };
    }).sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome, "pt-BR"));
    contagem[c.id] = { brancos, grupos: lista };
  }
  return { totalCedulas: cedulas.length, contagem };
}

