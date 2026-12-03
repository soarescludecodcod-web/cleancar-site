# Clean Car Centro Automotivo — site

Landing page de conversão e página de catálogo completo, em HTML/CSS/JS puro, sem build e sem
dependências. Feita com dados reais do catálogo da loja, endereço, horários e nota do Google.

## Como abrir

Dê dois cliques em `index.html`. Funciona direto no navegador (Chrome, Edge, Safari, Firefox),
inclusive no celular se você enviar a pasta por WhatsApp/Drive e abrir o arquivo. A página
`servicos.html` é aberta pelo menu e pelos botões “Catálogo completo”.

## Como publicar (gratuito)

O site é estático — precisa apenas de um serviço de hospedagem de arquivos.

1. **Netlify Drop** (mais rápido): acesse `app.netlify.com/drop` e arraste a pasta
   `cleancar` inteira. Em segundos você recebe um link `algo.netlify.app`.
2. **Vercel**: `vercel.com` → New Project → arraste a pasta ou conecte um repositório.
3. **Cloudflare Pages**: `pages.cloudflare.com` → Upload assets → arraste a pasta.

Para publicar, só são necessários:

```
index.html
servicos.html
assets/css/styles.css
assets/css/services.css
assets/js/data.js
assets/js/app.js
assets/js/hero-threads.js
assets/js/flip.js
assets/js/quote.js
assets/js/services.js
assets/js/schedule.js
assets/img/  (logo, hero-portrait, hero-wide, og, ba1/ba2 before/after)
```

A pasta `_fonte/` é material de trabalho (catálogo bruto, imagens originais, script de
download) e **não precisa** ser enviada.

### Cloudflare Pages (via GitHub)

1. Suba este repositório no GitHub (branch `main`).
2. Em `dash.cloudflare.com` → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Selecione o repositório `cleancar-site`.
4. Configuração de build:
   - **Framework preset:** None
   - **Build command:** (deixe vazio)
   - **Build output directory:** `/`
5. **Save and Deploy**. O site fica em `https://cleancar-site.pages.dev`.
6. Cada `git push` na branch `main` publica uma nova versão automaticamente.
7. Para domínio próprio: **Custom domains** → adicione o domínio e siga o DNS indicado.

`_fonte/` está no `.gitignore`, então não é publicado.

### Atualizar o site publicado

O site está em **https://cleancar-site.pages.dev** (projeto `cleancar-site` no Cloudflare,
publicado por upload direto com Wrangler).

Depois de qualquer alteração nos arquivos, rode no PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\publicar.ps1
```

O script monta uma pasta limpa (sem `_fonte/`, README ou `.gitignore`) e envia para o
Cloudflare. Se o login tiver expirado, ele abre o navegador para autorizar de novo.

Para versionar as alterações no GitHub:

```powershell
git add -A
git commit -m "Descricao da alteracao"
git push
```

## O que editar quando tiver domínio

Depois de apontar um domínio (ex.: `cleancar.com.br`), ajuste no `<head>` do `index.html` e
do `servicos.html`:

- `og:image` e `twitter:image` → trocar por URL absoluta:
  `https://seudominio.com.br/assets/img/og.jpg`
- adicionar `<link rel="canonical" href="https://seudominio.com.br/">` no `index.html`
  e `https://seudominio.com.br/servicos.html` no catálogo
- (opcional) criar `robots.txt` e `sitemap.xml`

Redes sociais só geram miniatura de link com URL absoluta — por isso hoje o preview
funciona apenas depois de publicado.

## Onde ficam os dados

- **Contato, horários, nota, serviços e preços:** `assets/js/data.js`
- **Textos das seções:** `index.html`
- **Página de catálogo:** `servicos.html` + `assets/css/services.css` + `assets/js/services.js`.
  Os 25 itens vêm de `data.all` (mesma base da tabela rápida) e são agrupados por `cat`.
  Cada item é um flip card igual ao do site principal: a frente mostra categoria, nome,
  variante, preço e prazo; o verso abre o orçamento com PIX, débito, crédito ou dinheiro
  e o agendamento.
  A busca ignora acentos e procura em nome, variante, categoria e prazo. Os filtros usam
  `data-filter` e o total é atualizado em `#svcCount`. O parâmetro `?cat=higienizacao`
  (também `estetica`, `lavagens`, `polimentos`, `geral`) abre o catálogo já filtrado —
  é o que os links do rodapé usam.
- **Tabela rápida do index (25 itens):** renderizada por `assets/js/app.js` a partir de `data.js`
- **Fios animados do hero:** `assets/js/hero-threads.js` — as cores, quantidade de fios e
  velocidade ficam no objeto `CFG` no topo do arquivo (hoje: vermelho `#ff3927` e branco).
  O efeito pausa sozinho fora da tela, respeita `prefers-reduced-motion` e não interfere
  em cliques nem na leitura do texto.
- **Etapa de pagamento (CTAs genéricos):** `assets/js/quote.js` — os links de orçamento
  que não são cards de serviço (hero, CTA final, tabela rápida, catálogo) abrem o diálogo de
  PIX, débito, crédito ou dinheiro antes do WhatsApp, e a escolha entra na mensagem. O botão "Prefiro combinar
  depois" segue sem essa informação. Para mudar as opções, edite os botões `.pay-opt`
  no `index.html` e no `servicos.html` (atributo `data-pay`) e o texto em `quote.js`.
- **Flip card do orçamento:** `assets/js/flip.js` + CSS `.card-flip` — usado nos cards de
  serviço do `index.html` e em todos os 25 itens do catálogo. Ao clicar (ou arrastar na
  horizontal) o card vira e o verso mostra o serviço, o preço de referência e a escolha
  PIX, débito, crédito ou dinheiro. A mola fica em `SPRING` no `flip.js` (k 170, c 20), com tilt de 12°, escala
  1.03 no hover, brilho seguindo o mouse e 1.100px de perspectiva. O foco vai para o título
  do verso, Esc/“Voltar” retorna ao card e o verso só é lido por leitores de tela quando
  está aberto. Com `prefers-reduced-motion` a virada é instantânea. O `quote.js` cuida do
  diálogo genérico de PIX, débito, crédito ou dinheiro; a virada em si fica toda no `flip.js`.
- **Foco animado do título:** `quote.js` + CSS `.true-focus` (usado no diálogo genérico).
  Os colchetes usam `#ff2727` e a palavra em foco usa `#5227FF` (variável `--tf-highlight`
  no CSS); os tempos são 0,5s de transição e 1s de pausa entre palavras.
- **Agendamento:** `assets/js/schedule.js` + o diálogo `#scheduleDialog` no `index.html` e no
  `servicos.html`.
  O cliente escolhe data e horário válidos (seg–sex 9h–18h, sáb 9h–15h, domingo fechado),
  informa nome e carro, e o site monta o pedido no WhatsApp. O horário é um pedido de
  reserva — a loja confirma a disponibilidade na conversa. Não há backend, cadastro nem
  bloqueio de vaga. Regras no topo do `schedule.js`: `WEEK_HOURS` (horários por dia),
  `LEAD_MINUTES` (antecedência mínima hoje, 90 min) e `MAX_DAYS` (janela de 60 dias).
  O agendamento é oferecido no verso de cada flip card, em “Agendar horário”, na página de
  catálogo e no CTA final da página de serviços. Ele leva junto a forma de pagamento se o
  cliente já tiver escolhido PIX, débito, crédito ou dinheiro.

Se um preço mudar, altere só o `data.js` (e, se quiser, o JSON-LD no `index.html`). A página
de catálogo e a tabela rápida se atualizam sozinhas.

## Observações importantes

- **Marca:** `assets/img/logo.png` é a logo recortada e com o fundo removido, usada no topo e
  no rodapé das duas páginas (`assets/img/logo-original.jpeg` em `_fonte/` é só o arquivo
  original). Para trocar por outra arte, substitua o PNG mantendo o fundo transparente.
- **Celular:** o layout é mobile-first e não tem rolagem horizontal. Os chips do topo do
  card quebram de linha em telas estreitas, e o verso dos cards do catálogo ganha altura
  extra (424px até 360px, 456px até 300px) para as quatro formas de pagamento, “Agendar” e
  “Só orçamento” caberem sem corte. A barra fixa inferior também se ajusta abaixo de 300px.
- Preços são **de referência**, extraídos do catálogo público da loja. O texto do site
  deixa claro que o valor final é fechado por foto no WhatsApp.
- As fotos de antes/depois são as duas do catálogo da própria loja (lavagem essencial).
  Substituir pelas fotos dos trabalhos reais é o próximo ganho de conversão.
- Não há depoimentos inventados: a prova social é a nota real **4,2 (15 avaliações)** do
  Google e o "+500 carros atendidos".
- O site não promete garantia (o catálogo não oferece garantia para higienização).
- A seção de dúvidas trata abertamente da troca de administração, o que explica as
  avaliações antigas do Google.
- Horário de funcionamento é calculado no fuso de São Paulo e mostra "aberto/fechado"
  automaticamente, inclusive nos feriados (nesses casos ele segue o horário do dia da semana).
- Sem imagens de banco de imagens: todas as fotos são da loja.
