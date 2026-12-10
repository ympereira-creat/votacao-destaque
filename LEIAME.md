# Votação Alunos Destaque

App de votação com código individual: cada código vale **um único voto**. O aluno escolhe, pela foto, o aluno e a aluna destaque de cada faixa. O organizador vê no painel o voto de cada código (aba **Votos por código**).

- `/` → página de votação dos alunos
- `/admin.html` → painel do organizador (candidatos, códigos, resultados)

## Como publicar no Netlify (sem programar)

### 1. Colocar os arquivos no GitHub
1. Crie uma conta grátis em https://github.com (se ainda não tiver).
2. Clique em **New** (ou no **+** no canto superior direito → **New repository**).
3. Dê um nome, ex.: `votacao-destaque`. Pode deixar **Private**. Clique em **Create repository**.
4. Na página que abrir, clique no link **uploading an existing file**.
5. Descompacte o .zip no seu computador, abra a pasta e **arraste todo o conteúdo dela** (as pastas `public` e `netlify` e os arquivos `netlify.toml`, `package.json`, `LEIAME.md`) para a página do GitHub.
6. Clique em **Commit changes**.

### 2. Publicar no Netlify
1. Entre em https://app.netlify.com e faça login **com a conta do GitHub**.
2. Clique em **Add new project** (ou *Add new site*) → **Import an existing project** → **GitHub**.
3. Autorize o Netlify e escolha o repositório `votacao-destaque`.
4. Não mude nada nas configurações. Clique em **Deploy**.

### 3. Criar a senha do painel
1. No Netlify, abra o projeto → **Project configuration** (ou *Site configuration*) → **Environment variables** → **Add a variable**.
2. Nome (key): `ADMIN_PASSWORD` · Valor: a senha que você quiser.
3. Vá em **Deploys** → **Trigger deploy** → **Deploy project** para aplicar a senha.

### 4. Usar
1. Abra `https://SEU-SITE.netlify.app/admin.html` e entre com a senha.
2. Os candidatos (nome e foto) já estão no app, separados por faixa e por feminino/masculino.
3. **Códigos**: gere um por aluno (ex.: 50). Copie ou imprima os cartões.
4. Faça um teste votando com um código. Depois, em **Configurações → Zerar votos**, apague o teste.
5. Clique em **Abrir votação** e mande o link do site para os alunos.
6. Acompanhe em **Resultados**.
7. Na aba **Votos por código** você vê o voto completo de cada código e pode copiar tudo para uma planilha.
8. Ao final, clique em **Fechar votação**. Clique em **Divulgar resultado**: quem abrir o link passa a ver os vencedores de cada faixa. **Esconder resultado** volta atrás.

Dica: em *Project configuration → Change project name* você troca o endereço para algo como `destaque-equipe.netlify.app`.

## Trocar a lista de candidatos

A lista fica em `netlify/lib/candidatos.mjs` e as fotos em `public/fotos/` (quadradas, 360×360; a foto inteira fica visível, sem corte, com fundo desfocado onde sobra espaço). Cada aluno tem um `id`, a `categoria` (ex.: `azul-f`, `preta-m`), o `nome` e o caminho da `foto`. Uma categoria sem nenhum aluno some da cédula (hoje é o caso da faixa marrom feminina).

Mude a lista **antes** de abrir a votação: os votos guardam o `id` do aluno.
