import { getStore } from "@netlify/blobs";
import { CANDIDATOS } from "./candidatos.mjs";

export const FAIXAS = [
  { id: "branca", nome: "Faixa Branca" },
  { id: "azul", nome: "Faixa Azul" },
  { id: "roxa", nome: "Faixa Roxa" },
  { id: "marrom", nome: "Faixa Marrom" },
  { id: "preta", nome: "Faixa Preta" },
];

// Só entram as categorias que têm alunos na lista (ex.: não há faixa marrom feminina).
export const CATEGORIAS = FAIXAS.flatMap((f) => [
  { id: `${f.id}-f`, faixa: f.id, nome: `${f.nome} · Feminino` },
  { id: `${f.id}-m`, faixa: f.id, nome: `${f.nome} · Masculino` },
])
  .map((c) => ({ ...c, candidatos: CANDIDATOS.filter((a) => a.categoria === c.id).map(({ id, nome, foto }) => ({ id, nome, foto })) }))
  .filter((c) => c.candidatos.length);

const POR_ID = new Map(CANDIDATOS.map((a) => [a.id, a]));
export const candidato = (id) => POR_ID.get(id) || null;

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
};

export async function getConfig() {
  const c = await store("config").get("config", { type: "json" });
  return { ...CONFIG_PADRAO, ...(c || {}) };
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

// Conta os votos de cada aluno por categoria. Quem não recebeu voto aparece com 0.
export async function resultados() {
  const votosStore = store("votos");
  const ids = await chaves("votos");
  const cedulas = (await Promise.all(ids.map((id) => votosStore.get(id, { type: "json" })))).filter(Boolean);
  const contagem = {};
  for (const c of CATEGORIAS) {
    const n = new Map(c.candidatos.map((a) => [a.id, 0]));
    let brancos = 0;
    for (const ced of cedulas) {
      const v = ced.votos && ced.votos[c.id];
      if (v && n.has(v)) n.set(v, n.get(v) + 1);
      else brancos++;
    }
    const lista = c.candidatos
      .map((a) => ({ ...a, votos: n.get(a.id) }))
      .sort((x, y) => y.votos - x.votos || x.nome.localeCompare(y.nome, "pt-BR"));
    contagem[c.id] = { brancos, grupos: lista };
  }
  return { totalCedulas: cedulas.length, contagem };
}
