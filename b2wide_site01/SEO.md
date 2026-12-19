# SEO do B2WIDE — checklist por prioridade

## P1 — Conteúdo e rastreamento

- [x] Home com conteúdo comercial no HTML inicial, sem clique ou rolagem para desbloquear.
- [x] Home abre diretamente no conteúdo, inclusive no F5 e em links de seção. A apresentação Waves é opcional, carregada somente pelo botão “Ver apresentação” no rodapé.
- [x] Seções de serviços, contato, FAQ e rodapé renderizadas no servidor.
- [x] Conteúdo legível mesmo com JavaScript desativado.
- [x] JavaScript e CSS de `/_next/` liberados no robots da aplicação.
- [x] Domínio centralizado em `src/lib/seo.ts`, com padrão `https://b2wide.com.br`.
- [x] Canônica própria para cada página pública indexável.

## P2 — Relevância e apresentação

- [x] Título e descrição da home explicitam sites, landing pages, cardápios e placas NFC.
- [x] Imagem de compartilhamento PNG de 1200 × 630 em `/og`.
- [x] Dados estruturados Organization e WebSite com informações públicas da empresa.
- [x] Dados estruturados Service/BreadcrumbList nas páginas de serviços e Product na página da placa.
- [x] Conteúdo específico, perguntas frequentes e canais de contratação em quatro páginas:
  - `/criacao-de-sites`
  - `/landing-pages`
  - `/cardapio-digital`
  - `/placa-nfc`
- [x] Links internos na home e entre as soluções.
- [x] Sitemap inclui as páginas comerciais; não inventa datas de modificação a cada acesso.
- [x] Código de verificação de exemplo removido.
- [x] Verificação por metatag preparada com a variável opcional `GOOGLE_SITE_VERIFICATION`.

## P3 — Ações na conta Google

Essas ações dependem de acesso ao Search Console e, para verificação por DNS, ao painel do domínio.

1. Acesse https://search.google.com/search-console e selecione a propriedade existente.
2. Se não houver propriedade, adicione `b2wide.com.br` como **Domínio** e publique o TXT que o Google fornecer no DNS. Essa opção cobre HTTP/HTTPS e subdomínios.
3. Alternativamente, crie uma propriedade **Prefixo do URL** para `https://b2wide.com.br/`. Na opção “Tag HTML”, copie apenas o valor `content` para `GOOGLE_SITE_VERIFICATION` nas variáveis do projeto Vercel e faça um novo deploy. Não use o código do OAuth/Google Login.
4. Em **Sitemaps**, envie `https://b2wide.com.br/sitemap.xml`.
5. Na **Inspeção de URL**, teste a home e as quatro páginas comerciais na versão publicada. Confira o HTML renderizado e solicite indexação.
6. Acompanhe os relatórios de páginas indexadas, consultas, impressões e cliques. A solicitação não garante indexação nem posição.

- [x] Confirmar a propriedade e a verificação no Search Console (conclusão informada pelo proprietário).
- [x] Enviar o sitemap na conta Google (conclusão informada pelo proprietário).
- [x] Inspecionar as URLs publicadas e solicitar indexação (conclusão informada pelo proprietário).
- [ ] Medir Core Web Vitals com dados de campo, quando houver tráfego suficiente.
- [x] Executar a rodada de otimização mobile orientada pelo diagnóstico de laboratório, reduzindo LCP e trabalho de JavaScript.
- [ ] Refinar o LCP até a meta de 2,5 s, guiado pelas próximas medições e pelos dados de campo.
- [ ] Publicar cases, fotos e resultados reais autorizados conforme estiverem disponíveis.

## Infraestrutura e manutenção

- O projeto Vercel é `b2wide`, com root directory `b2wide/`.
- O Cloudflare adiciona regras próprias ao robots. Confira também o arquivo servido pelo domínio depois de publicar; mudar o código não altera essas regras externas.
- O código já configura redirecionamento permanente do host `www`. Se o domínio continuar respondendo com 307, a configuração que antecede a aplicação precisa ser revisada no painel correspondente. Preserve o caminho e a query string.
- Não adicione palavras-chave ocultas, avaliações inventadas ou páginas repetidas para cidades.
- Novas alterações de preço devem continuar usando `src/config.ts` como fonte, inclusive nos dados estruturados da placa.

## Verificação técnica

```bash
npm run typecheck
npm run build
npx playwright test seo.spec.ts performance.spec.ts
```

Os testes verificam o HTML sem interação, a navegação sem JavaScript, as canônicas, o sitemap, o robots, o PNG social, os dados estruturados e a navegação mobile.

- [x] TypeScript e ESLint dos arquivos alterados aprovados.
- [x] Build de produção aprovado localmente e na Vercel.
- [x] Dezesseis testes de navegador aprovados em `tests/browser/seo.spec.ts` e `tests/browser/performance.spec.ts`.
- [x] Publicação de produção em `https://b2wide.com.br`, deployment `dpl_BqVo3rZS2gVE1RQkZWgbNsYabuAH` em estado `READY`.
- [x] As dez URLs públicas do sitemap retornam HTTP 200 em produção, com canônicas próprias.
- [x] Robots sem bloqueio de `/_next/` e imagem `/og` PNG 1200 × 630 confirmados no domínio publicado.
- [x] Home e navegação para a página de sites verificadas em produção sem JavaScript, em viewport mobile.
- [x] Revisão visual em desktop/mobile e temas claro/escuro.

### Medição de laboratório em produção — 03/10/2026

Lighthouse 13.5.0, perfil mobile padrão, em `https://b2wide.com.br/` após a primeira publicação das correções:

- SEO técnico: **100/100**.
- Acessibilidade: **94/100** antes dos ajustes pontuais de contraste e ARIA.
- Performance: **57/100**.
- FCP: **1,8 s**; LCP: **6,6 s**; TBT: **560 ms**; CLS: **0**.

São resultados de uma execução sintética, não dados de campo nem garantia de ranking. A carga de JavaScript e os efeitos visuais ainda merecem uma rodada específica de otimização. O relatório também apontou problemas em recursos externos do Cloudflare, que devem ser investigados no contexto da política CSP e do painel do serviço.

Após os ajustes finais, nova execução direcionada de Lighthouse em produção, às 21:56 UTC de 03/10/2026, confirmou **SEO 100/100 e acessibilidade 100/100**, sem auditorias reprovadas nessas duas categorias. A performance não foi medida novamente nessa execução.

### Rodada de desempenho — 04/10/2026 UTC

A etapa do Search Console foi registrada como concluída conforme informado pelo proprietário, sem presumir posições ou resultados de indexação.

Implementações:

- Texto principal da home e links de ação nativos, sem animação de JavaScript no primeiro conteúdo.
- Benefícios, estrutura do rodapé e perguntas frequentes simplificados; FAQ nativo funciona sem JavaScript, com todas as respostas no HTML.
- Estrelas estáticas no mobile e em movimento reduzido; efeitos GPU e dithering opcionais somente em desktop, depois do carregamento inicial.
- Biblioteca de desenho de fontes e fonte Lastoria carregadas perto do rodapé.
- Captcha carregado perto do formulário, mantendo o envio bloqueado enquanto a verificação é necessária.
- Apresentação de marca carregada sob demanda e consulta de sessão decorativa removida da home pública.
- Prioridade de fontes reservada às famílias usadas no conteúdo principal.
- SVG fornecido pelo proprietário preservado e registrado pela convenção `app/icon.svg`.
- Exceção `email_off` documentada pelo Cloudflare aplicada ao contato e às páginas legais, preservando os endereços e links `mailto:` sem mudar a CSP nem configurações globais do domínio.

Comparação das execuções Lighthouse 13.5.0, perfil mobile padrão, no mesmo domínio:

| Métrica | Diagnóstico às 00:22 UTC | Versão final às 01:06 UTC |
| --- | --- | --- |
| Performance | 49/100 | 76/100 |
| LCP | 6,8 s | 3,7 s |
| TBT | 1.000 ms | 390 ms |
| FCP | 1,8 s | 1,7 s |
| CLS | aproximadamente 0 | 0,001 |
| SEO | — | 100/100 |
| Acessibilidade | — | 100/100 |
| Boas práticas | — | 81/100 |

Execuções intermediárias variaram entre 67 e 77 pontos de performance; a tabela apresenta o diagnóstico inicial e a última versão publicada, sem tratar a melhor pontuação isolada como resultado final. O último relatório não registrou erros no console. As medições são sintéticas, não garantem ranking e não substituem dados de campo. O LCP ainda está acima da meta de 2,5 s.

Validação final: dez URLs públicas com HTTP 200 e canônicas próprias, sitemap com dez URLs, robots sem bloqueio dos recursos, PNG social e SVG de ícone válidos, e-mail íntegro após o processamento do Cloudflare, navegação/FAQ sem JavaScript e revisão mobile nos temas claro e escuro sem overflow ou erros de execução.

### Fechamento da tarefa retomada — 04/10/2026 UTC

O histórico local apontava a validação final como a etapa ainda em andamento. O fechamento foi concluído sobre a versão já publicada, sem nova alteração no código da aplicação.

- [x] Deployment `dpl_BqVo3rZS2gVE1RQkZWgbNsYabuAH` confirmado novamente como **Ready**, com alias `https://b2wide.com.br`, pela Vercel CLI.
- [x] `npm run typecheck` e `npm run build` aprovados.
- [x] ESLint aprovado nos componentes de desempenho, layout, hook de efeitos e testes envolvidos na rodada.
- [x] `npx playwright test seo.spec.ts performance.spec.ts`: **16 testes aprovados**.
- [x] Dez páginas públicas revalidadas com HTTP 200, canônicas próprias e dados estruturados; sitemap, robots, PNG social, SVG de ícone e links de e-mail íntegros.
- [x] Home revisada em desktop (1366 × 768) e mobile (390 × 844), nos temas claro e escuro, sem overflow horizontal nem erros de execução; FAQ e navegação sem JavaScript revalidados em produção.

Lighthouse 13.5.0, perfil mobile padrão, execução isolada às **15:43 UTC**:

| Métrica | Resultado |
| --- | --- |
| Performance | 84/100 |
| LCP | 3,6 s |
| TBT | 220 ms |
| FCP | 1,7 s |
| CLS | 0,001 |
| Speed Index | 4,1 s |
| SEO | 100/100 |
| Acessibilidade | 100/100 |
| Boas práticas | 81/100 |

A primeira execução desta retomada, às 15:40 UTC, ocorreu em paralelo com o build local e registrou performance 70/100, LCP 3,8 s e TBT 570 ms. A repetição isolada acima reduz a interferência da disputa por CPU. As duas medições usam o mesmo deployment: a diferença demonstra variabilidade de laboratório, não uma nova melhoria de código nesta retomada.

O relatório isolado não registrou erros no console. As três advertências de APIs obsoletas apontam para o script externo do Cloudflare `/cdn-cgi/challenge-platform/scripts/jsd/main.js`. A meta de LCP de 2,5 s e a avaliação com dados de campo permanecem como próximos objetivos; a validação e o relatório desta rodada estão concluídos.

### Identidade na busca: nome antigo “Lovable App” — 04/10/2026

O proprietário informou que a busca ainda apresenta o nome antigo. Antes do ajuste, o código e o HTML público já não continham referências a Lovable, inclusive em requisições com user-agent do Googlebot. O resultado exibido na busca não foi confirmado automaticamente; a persistência do nome antigo é compatível com informações ainda não reprocessadas pelo buscador.

Foi reforçada a preferência de nome conforme a documentação de [nomes de sites do Google](https://developers.google.com/search/docs/appearance/site-names):

- Título da home: **B2WIDE | Criação de Sites, Landing Pages e Placas NFC**; títulos sociais usam a mesma identificação.
- Metadado `application-name`: **B2WIDE**, herdado pelas páginas públicas.
- `og:site_name` e `WebSite.name`: **B2WIDE**.
- O nó `WebSite` existente inclui `alternateName: ["b2wide.com.br"]`, oferecendo o domínio como nome alternativo caso o Google não selecione a marca.
- Testes de SEO verificam a identidade publicada, a existência de um único nó `WebSite` na home e a ausência de Lovable no HTML público.

TypeScript, ESLint, build e os 16 testes de SEO/desempenho passaram. Deployment `dpl_AeikYrGm1dsQoZ9N1rSitWtWid3G` confirmado como **Ready** e associado a `https://b2wide.com.br`. As dez páginas públicas servem os metadados B2WIDE; HTTP e `www` convergem para a home HTTPS canônica.

**Ação após esta publicação:** no Search Console, inspecionar `https://b2wide.com.br/`, executar **Testar URL publicada** e **Solicitar indexação**. Essa nova solicitação corresponde aos metadados atualizados nesta publicação. O Google precisa rastrear e reprocessar a página para atualizar o nome; a documentação indica que isso pode levar de alguns dias a algumas semanas. Não há garantia de atualização imediata nem edição direta do nome exibido na busca pela aplicação.

### Descoberta pelas buscas de marca — 05/10/2026 UTC

O proprietário informou ausência nas buscas “B2WIDE online” e “B2WIDE performance”. A auditoria confirmou uma lacuna de identificação: antes desta rodada, o HTML não mencionava “B2WIDE” ou “B2WIDE Performance” como nomes da marca.

Correções publicadas:

- Nome completo `B2WIDE` e nome alternativo `B2WIDE Performance` centralizados em `src/config.ts`, preservando a marca curta `B2WIDE`.
- Home com título **B2WIDE | Criação de Sites, Landing Pages e Placas NFC**, descrição de busca e texto principal identificando a marca.
- Rodapé apresenta os dois nomes em texto visível, disponível também sem JavaScript na home e nas páginas comerciais.
- `WebSite.name`, `og:site_name` e `application-name`: **B2WIDE**. O nó `WebSite` relaciona `B2WIDE`, `B2WIDE Performance` e `b2wide.com.br` como alternativas; o nó `Organization` relaciona os nomes da mesma empresa.
- Build, TypeScript, ESLint e 16 testes de navegador aprovados. Verificação em produção das dez páginas com HTTP 200, canônicas próprias e identidade atualizada; conteúdo legível sem JavaScript e sem overflow em 360, 390 e 1366 px.
- Deployment `dpl_336BxdCEwHk4Xd4SSBNBpgD3ZADM` confirmado como **Ready**, associado a `https://b2wide.com.br`.

Diagnóstico de rastreamento e limites da auditoria:

- Robots servido pelo Cloudflare permite a busca e não bloqueia o Googlebot. Os bloqueios de `Google-Extended` e de crawlers de treinamento não equivalem a um bloqueio da busca Google.
- Home e sitemap acessíveis com HTTP 200; metadados `index, follow`, sem `X-Robots-Tag: noindex`. O HTML completo também foi servido em requisição com user-agent do Googlebot, o que não comprova o acesso de um Googlebot real/verificado.
- A consulta automatizada à pesquisa Google foi bloqueada por verificação de tráfego. Não foi possível confirmar o índice ou a posição do site por essa via.
- O `www` ainda retorna 307 antes de convergir para a URL HTTPS canônica. A consulta à configuração Vercel confirmou apenas o domínio principal no projeto, sem uma regra de redirecionamento `www` editável ali; a regra externa precisa ser revisada no painel que a fornece. Não foi presumido que isso explique a ausência na pesquisa.
- Nota SEO do Lighthouse e aprovação do sitemap não comprovam indexação nem posição para uma consulta.

**Próximo diagnóstico necessário:** no Search Console, usar **Inspeção de URL** para `https://b2wide.com.br/` e conferir **Indexação de páginas**, a última data de rastreamento e a canônica selecionada pelo Google. Solicitar uma captura dessa tela ao proprietário. Se a URL não estiver no Google, registrar o motivo exato (não descoberta, descoberta sem indexação, rastreada sem indexação, duplicidade, erro ou bloqueio) antes de escolher a próxima correção. Se já estiver no Google, investigar associação de marca e consultas/impressões no relatório de desempenho. Testar a URL publicada e solicitar indexação após esta publicação; não repetir pedidos diariamente esperando acelerar o processamento.

### Buscas de marca e favicon da pesquisa — 05/10/2026

O proprietário informou que encontra o site pesquisando pelo domínio exato, mas não por “b2wide”, “B2WIDE” ou “b2wide performance”, e pediu o mesmo ícone do navegador nos resultados.

Auditoria do deployment ativo `dpl_HtWsKvB8wnu3uSPiciBw8ZBT5rff`:

- Home HTTP 200, canônica no domínio oficial, `index, follow` e sem cabeçalho `noindex`.
- Os três nomes já estavam nos metadados e no nó `WebSite`. Não foi identificado bloqueio do Googlebot ou Googlebot-Image no robots publicado. Isso não comprova rastreamento real, indexação ou posição por consulta.
- Havia apenas um favicon SVG retangular, 307 × 257, com query gerada pelo Next.js. `/favicon.ico` retornava 404.
- A [documentação atual de favicons do Google](https://developers.google.com/search/docs/appearance/favicon-in-search) exige proporção quadrada, recomenda mais de 48 × 48 px e lista formatos raster como PNG e ICO; SVG não consta nessa lista. A URL deve ser estável e acessível aos crawlers.

Correções:

- SVG original preservado integralmente em `public/icon.svg`, mantendo a URL pública `/icon.svg`.
- `/favicon.png` gera no build um PNG 192 × 192 a partir desse SVG, sem recorte ou distorção. O desenho fica centralizado sobre fundo preto para preservar o contraste em resultados claros e escuros.
- Metadados globais anunciam explicitamente o PNG com URL fixa e dimensões, além do SVG para navegadores. `/favicon.ico` redireciona permanentemente para o PNG.
- `Organization.name`, autoria e publicação usam `B2WIDE`, alinhados a `WebSite.name`; `B2WIDE` e `B2WIDE Performance` são nomes alternativos da mesma organização.
- A FAQ esclarece os três nomes em texto visível, aberto inicialmente e disponível sem JavaScript, incluindo o domínio oficial e os serviços oferecidos.

Validação local: TypeScript, ESLint dos arquivos envolvidos e build aprovados; **17 testes** de SEO/desempenho aprovados. O teste de favicon verifica os links no HTML, acesso como Googlebot-Image, PNG real quadrado, desenho contrastante não vazio, redirecionamento legado e preservação do SVG. O PNG gerado também foi revisado visualmente.

Publicação: deployment **`dpl_9TVbTJ3kXbg5q3SwXRPLcRtDPq7W`**, confirmado como **Ready**, com alias `https://b2wide.com.br`. Dez páginas públicas verificadas com HTTP 200, canônicas próprias, nome e alternativas da organização e links explícitos para os dois formatos de ícone. `/favicon.png` retorna PNG 192 × 192, inclusive com user-agent Googlebot-Image, com cache público de um dia; `/favicon.ico` retorna 308 para o PNG. FAQ e associação de marca foram verificadas sem JavaScript; viewport de 360 px e navegação mobile claro/escuro em 390 px sem overflow.

Observação adicional da navegação em produção: algumas cargas diretas com JavaScript registraram o erro recuperável React #418 (hidratação); outras execuções com respostas interceptadas pelo navegador não o reproduziram. A página continuou funcional e o HTML público e favicon estavam íntegros. O domínio injeta scripts externos do Cloudflare, mas estes experimentos não comprovaram a causa nem uma regressão em relação ao deployment anterior. Investigar esse aviso separadamente; não considerar a ausência de erro numa repetição como resolução.

**Próximas ações na conta Google:** após publicar, inspecionar a home, testar a URL publicada e solicitar indexação uma vez para atualizar os sinais de marca e favicon. Registrar a última data de rastreamento e a canônica escolhida pelo Google. Em **Desempenho → Resultados da pesquisa**, filtrar consultas por `b2wide` e comparar impressões e posição média nas próximas semanas. Se houver indexação mas pouca visibilidade, manter nome, site e link oficial consistentes no Instagram e em perfis públicos reais da empresa; buscar referências legítimas de clientes/parceiros. A consulta curta “b2wide” pode competir com outras entidades; dados estruturados e favicon não garantem posição ou exibição imediata. O Google pode levar dias ou semanas para reprocessar a home e o ícone.

### Evidência dos prints e home antiga com www — 05/10/2026

Foram analisadas quatro capturas em `PRINTS-IA`: três de 05/10 e uma de 04/10. As capturas de 05/10 mostram:

- Na consulta `B2WIDE online`, o domínio aparece como resultado orgânico, abaixo do resumo de IA. Portanto, nessas capturas a descoberta não se limita à consulta pelo domínio exato.
- O resultado da home exibe `https://www.b2wide.com.br`, título do link **Lovable App**, descrição antiga iniciada por “Acelere seu negócio com B2WIDE” e o favicon antigo “OS”.
- Na consulta `b2wide.com.br`, as quatro páginas comerciais sem `www` já aparecem com títulos e descrições B2WIDE. O processamento do buscador está mostrando versões de épocas distintas da home e das páginas comerciais.
- Na área visível da consulta `B2WIDE`, aparecem outras empresas com nomes semelhantes. As capturas não permitem concluir ausência em toda a lista, posição estável ou desempenho para `b2wide performance`, que não foi mostrado.

Reverificação atual do site, com user-agents de navegador e Googlebot:

- A home sem `www` retorna 200 e título **B2WIDE | Criação de Sites, Landing Pages e Placas NFC**, sem qualquer ocorrência de Lovable no HTML.
- A versão HTTPS com `www` retorna **307** para a home sem `www`, que serve o título e ícones novos; não foi encontrada uma aplicação Lovable ainda ativa nessa cadeia.
- HTTP redireciona com 308 para HTTPS. O redirecionamento de `www` preserva caminho e parâmetros. A regra anterior à aplicação continua devolvendo um código temporário 307, apesar da regra permanente já existente no Next.js.

O título, descrição e ícone antigos nas capturas são compatíveis com uma representação ainda desatualizada no índice ou sinais antigos usados pelo Google; o conteúdo atual não os fornece. Confirmar no Search Console inspecionando **as duas URLs** (`https://b2wide.com.br/` e `https://www.b2wide.com.br/`): última data de rastreamento, canônica declarada e escolhida pelo Google e, se disponível, **Ver página rastreada → HTML**, pesquisando `Lovable`. Testar a URL publicada da home canônica e solicitar indexação se essa solicitação ainda não tiver sido feita após a publicação do favicon. Revisar a regra externa de `www` no painel responsável para redirecionamento permanente 301/308; não presumir que o 307 seja a causa única do título antigo ou da posição nas buscas. Não usar remoção de resultados ou `noindex` para tentar atualizar o título.

### Search Console: conflito de canônicas confirmado e www corrigido — 05/10/2026

O proprietário substituiu as capturas anteriores por oito prints do Search Console em `PRINTS-IA`, de 15:55 a 15:58. Eles confirmam:

| URL | Estado registrado no índice | Último rastreamento mostrado | Canônica |
| --- | --- | --- | --- |
| `https://www.b2wide.com.br/` | Indexada | 09/09/2026, 19:25:39 | Nenhuma declarada; Google escolheu a própria URL com www |
| `https://b2wide.com.br/` | Não indexada separadamente: “Cópia, o Google e o usuário selecionaram uma página canônica diferente” | 03/10/2026, 21:17:25 | Declarada sem www; Google escolheu a versão com www |

Ambas as inspeções registram rastreamento e indexação permitidos e busca de página com êxito. O teste em tempo real de `www` informa disponibilidade para o Google, o que não significa mudança da canônica escolhida no índice. A captura de 15:58:38 mostra **Indexação solicitada** para a home sem www; não é necessário repetir esse pedido agora. “Nenhum sitemap de referência foi detectado” aparece nesses registros de URL, mas não comprova que o sitemap atual não tenha sido enviado ou esteja inválido: a verificação pública confirmou HTTP 200 e dez URLs canônicas no sitemap.

O Google ainda está usando uma versão da home com www rastreada antes das correções recentes. Isso é consistente com o resultado “Lovable App” e favicon antigo observado anteriormente. O HTML da página rastreada de setembro não foi fornecido nos prints; não foi presumido que a captura de HTML do teste em tempo real fosse uma cópia desse registro antigo.

Investigação da infraestrutura:

- A resposta temporária 307 de www continha `x-vercel-id`; `server: cloudflare` sozinho não determinava a origem da regra.
- A API Vercel, acessada pela CLI autenticada na equipe `nex-os2`, confirmou que apenas o domínio sem www estava associado ao projeto `prj_HuEB41QNsOmunUVqGs09ximPX3PM`. A consulta de aliases para www não encontrou alias na equipe. A configuração de DNS indica nameservers Cloudflare e serviço externo, sem presumir necessidade de alteração de DNS.
- Foi adicionado **`www.b2wide.com.br` ao mesmo projeto**, como domínio de redirecionamento para **`b2wide.com.br`**, com **`redirectStatusCode: 308`**. A Vercel confirmou **`verified: true`**. Uma segunda leitura confirmou os dois domínios e a configuração permanente.

Validação pública após a alteração: www retorna **308 permanente** na home, na página de sites com query string e em `/favicon.png`, tanto com user-agent de navegador quanto Googlebot. Caminhos e parâmetros são preservados e os destinos retornam 200. A home canônica continua com o título B2WIDE e sem Lovable. Não foi necessário alterar DNS, trocar a canônica da aplicação ou fazer novo deploy.

**Próximo acompanhamento:** manter a solicitação de indexação já enviada e observar no Search Console um rastreamento posterior às correções de 05/10, a escolha da home sem www como canônica e o reprocessamento do título e favicon. Pode-se executar **Testar URL publicada** em www para conferir a resposta atual, lembrando que o teste pode acompanhar o redirecionamento e exibir a disponibilidade do destino. Quando o índice se atualizar, www pode passar a “Página com redirecionamento”; isso é esperado, não um motivo para removê-lo manualmente ou usar noindex. Se a home sem www continuar excluída após novo rastreamento, comparar novamente as duas inspeções e os sinais de canônica. A correção consolida os endereços, mas não garante posição para buscas de marca ou atualização imediata da pesquisa.

### Abertura Waves solicitada pelo proprietário — 05/10/2026

- Nova tela anterior à home, com a frase exata **“B2WIDE, a performance que seu business merece.”**, em Satoshi Black 900 auto-hospedada, centralizada e responsiva.
- Fragment shader fornecido preservado em `src/lib/shaders/waves.ts`. Um único triângulo fullscreen em WebGL1 nativo, sem biblioteca de renderização, com todas as cores e uniforms empacotadas exatamente conforme a receita. Presença do cursor e coordenadas do ponteiro permanecem zero.
- DPR limitado a 2, fluxo limitado a 30 FPS sem mudar a velocidade temporal `seconds * -0.73`. RAF pausado com aba oculta; preferência de movimento reduzido renderiza um quadro estático. Recursos WebGL são liberados no fechamento, e perda/restauração de contexto é tratada.
- Fallback estático mantém a paleta se WebGL não estiver disponível. Um scrim independente do canvas garante a leitura da frase sem alterar o shader.
- Entrada por botão, Enter ou Escape. Dialog nativo na top layer, com título, foco contido, travamento e restauração da rolagem. Conclusão vai diretamente à home, sem etapa adicional de logo ou temporizador obrigatório.
- Uma abertura por sessão de aba (`b2wide-boot-seen`); replay pelo rodapé. Links com hash seguem diretamente para a seção. Armazenamento indisponível não bloqueia a entrada.
- Conteúdo comercial completo permanece no HTML inicial, com um único h1 da home, títulos, canônicas, sitemap e favicon preservados. Sem JavaScript, o fallback `noscript` oculta a apresentação e a home continua acessível. Essa preservação técnica não constitui garantia de posição na busca.
- Os outros efeitos opcionais GPU e a animação das estrelas são pausados durante a apresentação, evitando múltiplos backgrounds ativos.

Validação local: build/TypeScript aprovados, ESLint sem erros nos arquivos envolvidos (Button mantém avisos preexistentes de props não utilizadas) e **24 testes de navegador aprovados** nas suítes Waves, SEO e desempenho. Verificados: uniforms reais e shader ligado em WebGL1, desenho, foco/teclado, memória de sessão, pausa/resumo, movimento reduzido e retorno, DPR em retina, fallback sem WebGL, perda/restauração de contexto, links diretos, SEO e navegação sem JavaScript. Revisão visual nos temas claro e escuro em 1366 × 768, 360 × 740 e 844 × 390, sem overflow ou cortes.

A primeira publicação (`dpl_CoVWZVjWteFr8iLTdeGtGkVA34Sr`) foi validada no domínio em desktop e mobile: shader animado, entrada, persistência de sessão e navegação sem JavaScript funcionais, sem erros de execução nas verificações. Uma medição Lighthouse mobile de 05/10 às 20:05 UTC apontou LCP 6,6 s e TBT 3.054 ms, indicando custo excessivo da compilação inicial no thread principal. Isso motivou a otimização a seguir, mantendo o fragment shader original.

Otimização final: WebGL1 é renderizado em **OffscreenCanvas em um Dedicated Worker** nos navegadores compatíveis. O renderer nativo compartilhado mantém a mesma receita e oferece compatibilidade no thread principal quando necessário. O worker é encerrado ao fechar a apresentação; visibilidade, tamanho/DPR e preferência de movimento são sincronizados pelo componente, sem React state por frame. A CSP permite somente workers da própria origem (`worker-src 'self'`). O script inicial com nonce evita flash da abertura em retornos da sessão e links diretos; o replay continua disponível. Build/TypeScript, lint e **25 testes de navegador**, incluindo o worker real e pausa/restauração, aprovados; **14 testes de segurança** aprovados.

Fechamento: ativação e remoção da abertura são agendadas após o primeiro frame, evitando forçar hidratação síncrona da home inteira no layout effect. A frase fica legível imediatamente, com revelação por deslocamento, enquanto o botão mantém a entrada suave. A versão final foi publicada no deployment **`dpl_31CvJ5xvtHYaQyMfFzSBevYh12C8`**, confirmado **Ready** e associado ao domínio. Worker animado, texto exato, fechamento com Escape, sessão sem reapresentação, desktop/mobile sem erros de execução e redirecionamento www 308 revalidados em produção.

Última medição Lighthouse 13.5.0, perfil mobile padrão, em produção:

| Métrica | Resultado |
| --- | --- |
| Performance | 65/100 |
| SEO | 100/100 |
| Acessibilidade | 100/100 |
| Boas práticas | 81/100 |
| FCP | 1,8 s |
| LCP | 3,9 s |
| TBT | 575 ms |
| CLS | 0,001 |

Sem erros de console nesse relatório. A otimização reduziu o bloqueio em relação à primeira implementação da abertura (3.054 ms), mas a performance mobile e a meta de LCP de 2,5 s ainda têm espaço de melhoria. As medições são sintéticas, sujeitas a variação, e não substituem dados de campo nem comprovam posição na busca. Relatório local: `C:\Users\User\AppData\Local\Temp\opencode\b2wide-waves-final-lighthouse.json`.

### Refinamento da abertura: rosa, transição e estrelas ASCII — 05/10/2026

Solicitado pelo proprietário: substituir apenas a paleta azul pelos tons rosados da marca, suavizar a transição que apresentava cortes e adicionar as estrelas do ASCII Flow à apresentação.

- Paleta baixa → alta: **#180810, #D60070, #FF459F, #FFF3FA**, alinhando o rosa principal e o rosa de destaque do site. Fallback, scrim e cores de leitura usam a mesma família. Texto, fonte e parâmetros matemáticos do shader permanecem iguais.
- Estrelas brancas e glifos ASCII reaproveitam o componente `Slipstream`, em uma camada decorativa sobre as ondas e sob o scrim/texto. Brilho discreto, sem interação com o cursor, com movimento reduzido respeitado e pausa na saída. A atmosfera da home continua suspensa durante a abertura.
- Saída com crossfade de **700 ms**, backdrop transparente e conclusão pelo evento real de transição. O último quadro do shader é congelado após confirmação do renderer, mantendo canvas/worker alocados até a saída terminar; as estrelas também preservam o último quadro. Isso evita tela escura, descarte do drawing buffer e competição entre renderização e fade.
- O topo da home é preparado enquanto a abertura ainda está opaca, inclusive ao voltar da apresentação aberta no rodapé. Cada replay recebe uma instância própria e callbacks antigos não podem fechar uma nova apresentação.
- Build/TypeScript e lint aprovados. **27 testes** de Waves, SEO e desempenho aprovados, incluindo pixels brancos reais das estrelas, shaders/worker, fallback, pausa, movimento reduzido, crossfade intermediário e replay em 1366 e 390 px. Revisão visual desktop/mobile nos temas claro e escuro.

As medições Lighthouse anteriores acima correspondem à versão anterior à camada de estrelas e a este refinamento; não foram apresentadas como medições novas dessa alteração.

Publicação confirmada: **`dpl_5Q1Gs7AfaEdX8NLFrSwqpnGrkh3n`**, estado **Ready**, alias `https://b2wide.com.br`. Em produção, paleta rosada, estrelas animadas/pixels brancos, pausa de ambos os canvases durante o crossfade, backdrop transparente e chegada ao topo da home foram verificados em 1366 e 390 px, sem erros de execução nas verificações. Nova medição Lighthouse mobile: **performance 67/100, acessibilidade 100/100, SEO 100/100 e boas práticas 81/100**. Relatório: `C:\Users\User\AppData\Local\Temp\opencode\b2wide-waves-rose-stars-lighthouse.json`; resultados sintéticos, sujeitos a variação.

### Glyph Portal na apresentação — 05/10/2026

Componente fornecido pelo proprietário integrado em `src/components/ui/glyph-portal.tsx`, preservando **Glyph Portal © 2026 Christian Katzmann. MIT** e a origem indicada no código. O demo fornecido foi copiado para `src/components/ui/glyph-portal-demo.tsx`; a apresentação usa sua própria composição B2WIDE, não o conteúdo SUBLIME do demo.

- O projeto já atende shadcn, Tailwind v4 e TypeScript. O alias `@/components/ui` corresponde a `src/components/ui`; os estilos globais estão em `src/app/globals.css`. Nenhuma dependência nova foi necessária: o componente usa React, SVG e Canvas 2D.
- A câmera original de zoom exponencial, rotação discreta e busca de uma região segura de tinta foi mantida. Extensões locais opcionais permitem frase em linhas centradas, início da medição após a fonte estar disponível e máscara inversa para revelar a página real abaixo da apresentação.
- Frase preservada, Satoshi 900 auto-hospedada, paleta rosada, shader e estrelas mantidos em um único background montado. A fonte é carregada antes da medição, com fallback limitado no tempo. Nenhuma foto é necessária para essa composição.
- Scroll dentro do dialog aproxima a frase e entra pela letra **N**. A máscara abre para o **hero real já renderizado**, sem screenshot, cópia do hero ou duplicação de h1. O avanço pode ser revertido antes de concluir a entrada. Percurso de 1,5 alturas visíveis.
- O botão faz o mesmo percurso com scroll suave nativo. Wheel, toque, PageDown/ArrowDown e End são suportados. Escape mantém a saída suave; movimento reduzido ou geometria indisponível permitem entrada direta. A home continua acessível sem JavaScript e links diretos para seções não são reposicionados pela apresentação.
- A animação usa refs e mutações SVG/CSS por frame, sem React state a cada scroll. O corpo fica imóvel durante o portal; a chegada libera a rolagem normal e direciona o foco ao hero.
- Build/TypeScript e ESLint aprovados. **33 testes** nas suítes Glyph Portal, Waves, SEO e desempenho aprovados. Incluem scroll real por wheel, gesto touch real via CDP, teclado, botão, reversão, geometria responsive, shader/estrelas, fallback, replay, foco, um único hero/h1, canônicas e navegação sem JavaScript. Frames de início, zoom e revelação foram revisados em desktop e mobile.

Publicação: **`dpl_Bznqtkd22fAheonUmyhwsQmwdQNU`**, confirmado **Ready**, associado a `https://b2wide.com.br`. No domínio, wheel ampliou a escala real do SVG em 1366 e 390 px, End concluiu o percurso para o hero único, e não houve erros de execução nas verificações. Conteúdo comercial sem JavaScript confirmado. Lighthouse mobile desta publicação: **performance 70/100, acessibilidade 100/100, SEO 100/100 e boas práticas 81/100**. Relatório `C:\Users\User\AppData\Local\Temp\opencode\b2wide-glyph-portal-lighthouse.json`; medição sintética sujeita a variação, sem garantia de posição na busca.

### Scroll exclusivo, abertura por documento e Topography azul — 05/10/2026

Solicitado pelo proprietário: remover o botão da apresentação, eliminar o intervalo com apenas background no fim do zoom, trocar os tons rosados do tema claro por azul/azul-bebê e integrar o Topography do React Bits. A instrução posterior refinou a abertura: mostrar ao abrir/reabrir o documento ou atualizar com F5, sem reiniciar em navegação interna ou ao entrar/sair de seções.

- A apresentação não tem botão nem link de entrada. Wheel, gesto vertical no celular e teclas de rolagem são as formas de avançar. Enter/Escape não pulam a abertura. Movimento reduzido e geometria indisponível continuam permitindo entrada por rolagem sem exigir zoom.
- Cena e texto fazem crossfade independente do suporte à máscara SVG, ficando transparentes até progresso .68; o handoff ao hero acontece em .70, no mesmo intervalo visual. A antiga cauda de rolagem até .92 foi removida. Não há espera por confirmação do renderer no fim normal do portal. Gestos recebidos durante o carregamento da fonte são limitados e reaplicados suavemente.
- `PresentationVisitProvider` guarda a elegibilidade apenas no ciclo do documento do navegador. Contexto do layout persiste nas transições do App Router: voltar à home de uma página interna não abre a apresentação. Abrir a home em um novo documento ou F5 recria o contexto e abre novamente. A antiga marca `b2wide-boot-seen` não controla mais esse comportamento. Links diretos de seção são preservados; recarga da home com hash também reabre a apresentação.
- Tema claro: base #eff8ff, texto navy, gradientes de azul/azul-bebê, cartões/campos e superfícies frias. Cores fixas rosadas de cabeçalho, cookies, conta, mockups e acabamento dos botões foram substituídas por tokens de tema. O tema escuro mantém a identidade rosada.
- `src/components/ui/Topography.tsx` e `Topography.css`: shader de elevação/contornos fornecido preservado, usando `ogl` já instalado, com tipos TypeScript, controle de visibilidade, movimento reduzido, pausa, teto de DPR/FPS e liberação de programas/geometria/contexto. Cores claras #2470b3 → #86cbf9 → #ffffff. Background da apresentação e camada ambiental da página recebem intensidades diferentes; esta última fica estática enquanto a apresentação está aberta.
- Conteúdo comercial, h1 único, metadados, canônicas, sitemap e navegação sem JavaScript preservados.

Validação: build/TypeScript e ESLint aprovados; **34 testes** de portal, apresentação, tema, SEO e desempenho aprovados. Casos incluem toque real, scroll/teclado, ausência de CTA, opacidade da cena durante a revelação, F5, marca de sessão antiga ignorada, rotas internas/retorno, documento inicialmente aberto em rota interna, âncoras, parâmetros reais WebGL2 do Topography, alternância de tema e revisão visual desktop/mobile/paisagem. Testes de tema foram repetidos após o acabamento final dos botões para confirmar que as camadas CSS também são azuis no claro.

Publicação final: **`dpl_GihtDE6JfBuvqtbPvWQ6ucTkgtEY`**, confirmado **Ready** e associado a `https://b2wide.com.br`. Em produção, claro/escuro verificados sem botão/link de entrada, com opacidade da cena de aproximadamente .216 em progresso .56, hero imediato ao concluir, apresentação reaberta no F5 e sem reapresentação após ida/volta de rota interna. Nenhum erro de execução nas verificações. Lighthouse mobile: **performance 69/100, acessibilidade 100/100, SEO 100/100 e boas práticas 81/100**; relatório `C:\Users\User\AppData\Local\Temp\opencode\b2wide-topography-scroll-only-lighthouse.json`. São dados sintéticos, sujeitos a variação, sem garantia de posição na busca.

### Cobertura do Search Console e apresentação opcional — 26/10/2026

Fonte: quatro CSVs em `-/b2wide.com.br-Coverage-2026-10-26/`. A exportação está filtrada por **Todas as páginas conhecidas**, não apenas pelo sitemap. O gráfico termina em **22/10/2026**, com **5 URLs indexadas e 13 não indexadas**.

| Motivo | URLs |
| --- | ---: |
| Página com redirecionamento | 4 |
| Não encontrado (404) | 1 |
| Página alternativa com tag canônica adequada | 1 |
| Detectada, mas não indexada no momento | 5 |
| Rastreada, mas não indexada no momento | 2 |
| Cópia, Google e usuário selecionaram canônicas diferentes | 0 |

Entre 12 e 22/10, o total indexado permaneceu em cinco e o não indexado aumentou de oito para treze. Esses totais não identificam quais URLs entraram ou saíram do índice. Os arquivos não incluem os endereços de cada grupo; não é possível atribuir os motivos às páginas comerciais ou legais somente pelas quantidades. Redirecionamentos e alternativas canônicas intencionais são exclusões esperadas.

Auditoria pública anterior à alteração:

- As dez páginas do sitemap responderam HTTP 200, com títulos próprios, canônicas para os respectivos endereços oficiais, `index, follow`, sem cabeçalho `X-Robots-Tag: noindex`, conteúdo e links internos no HTML.
- Sitemap com dez URLs e robots sem bloqueio das páginas públicas ou de `/_next/`. As regras para `Google-Extended` não bloqueiam o Googlebot da pesquisa.
- HTTP e www redirecionaram com 308; o teste de www em página interna preservou caminho e parâmetros.
- Em navegador mobile com JavaScript, após 12 segundos sem interação, a apresentação continuava modal, cobria o hero e mantinha o corpo com `overflow: hidden`. Sem JavaScript, o fallback exibia o conteúdo. A observação é um risco de experiência/renderização, não prova da causa das exclusões do Google.

Correção implementada no projeto:

- Home inicia diretamente no conteúdo, em documentos novos, recargas, retorno de páginas internas e links com hash, para todos os visitantes.
- Apresentação preservada como experiência opcional no rodapé. Seu componente e renderizadores são importados sob demanda, após solicitação do visitante.
- Removidos o provider de elegibilidade por visita e os sinalizadores de recarga/âncora que abriam a apresentação automaticamente.
- Hero entregue em estado visível no servidor; o snapshot de apresentação ativa agora corresponde à home sem modal. As animações de revelação continuam disponíveis no replay.
- Botão de replay habilitado somente após sua hidratação, evitando perder cliques antes de o handler estar disponível. End conclui a experiência também durante o carregamento de fontes/geometria.
- Testes de apresentação usam o botão real do rodapé. Verificações obsoletas de textos, seletores de background e blur foram alinhadas ao layout atual, preservando os testes de contraste, efeitos, scroll e navegação.

Validação local: build de produção, TypeScript e ESLint dos arquivos envolvidos aprovados. **58 cenários de navegador aprovados** nas suítes SEO, desempenho, apresentação, Glyph Portal, temas, navegação, refinamento e ciclo de vida dos efeitos (57 na última rodada ampla e o cenário visual restante em execução direcionada após atualizar sua expectativa de contraste do tema claro). Nenhuma nova medição Lighthouse foi feita nesta etapa.

Verificação adicional do build: o h1 veio no HTML com `opacity:1;transform:none`, sem markup da apresentação. Com JavaScript habilitado no navegador, mas os bundles da aplicação bloqueados para simular falha/carregamento incompleto, o título permaneceu descoberto e opaco e a rolagem livre em 390 e 1366 px.

**Publicação concluída em 26/10/2026:** deployment `dpl_6wZ1Tk6wbfQCEGnK4NLMR1N7pAgk`, estado **READY**, associado a `https://b2wide.com.br`. As verificações públicas anteriores à correção e os testes locais estão distinguidos acima; a validação após publicação está registrada no fechamento abaixo.

Próximos dados necessários no Search Console:

1. Abrir **Indexação → Páginas → Detectada, mas não indexada no momento** e exportar a tabela de exemplos.
2. Repetir para **Rastreada, mas não indexada no momento** e **Não encontrado (404)**.
3. Exportar **Ver dados sobre as páginas indexadas** para identificar as cinco URLs presentes no índice.
4. Salvar cada exportação em uma subpasta própria de `-/`, preservando a categoria, pois os arquivos de detalhes podem ter nomes iguais.
5. Inspecionar a home e as páginas comerciais afetadas: estado no índice, última data de rastreamento, canônica escolhida pelo Google e HTML/captura renderizados. Após publicação, testar a URL publicada e solicitar indexação da home quando cabível.

O 404 deve ser tratado após identificar o endereço e sua eventual substituta. A correção da apresentação não confirma a indexação das sete URLs pendentes, nem garante prazo ou posição de busca.

### Desempenho orgânico: páginas comerciais com impressões — 26/10/2026

Novas fontes: sete CSVs em `-/b2wide.com.br-Performance-on-Search-2026-10-26/` e `-/Captura de tela 2026-10-26 190324.png`. Filtro informado: pesquisa Web, últimos três meses; o gráfico fornecido contém linhas entre **28/09 e 24/10/2026**.

Totais do período disponíveis no gráfico, países e dispositivos: **17 cliques, 39 impressões, CTR de 43,59% e posição média de 3,64**. Todo o volume por país é do Brasil. Computador: 16 cliques/37 impressões; celular: 1 clique/2 impressões. Amostra pequena, insuficiente para concluir boa posição para termos específicos ou dificuldade de acesso mobile.

| Página | Cliques | Impressões | Posição média |
| --- | ---: | ---: | ---: |
| `https://b2wide.com.br/` | 14 | 28 | 3,89 |
| `https://www.b2wide.com.br/` | 2 | 9 | 2,33 |
| `/placa-nfc` | 1 | 4 | 6,00 |
| `/cardapio-digital` | 0 | 4 | 5,25 |
| `/criacao-de-sites` | 0 | 2 | 4,00 |
| `/landing-pages` | 0 | 2 | 5,00 |

A soma de impressões por página é 49, diferente das 39 no total da propriedade; as agregações por propriedade e por página não devem ser somadas como se fossem a mesma medida. A tabela demonstra que home e quatro páginas comerciais receberam impressões no período, não que todas estejam indexadas hoje ou que apareçam nessas posições para “B2WIDE”, “B2WIDE”, “B2WIDE Performance” ou buscas genéricas de serviços.

`Consultas.csv` e `Aspecto da pesquisa.csv` contêm somente os cabeçalhos. Não há dados para atribuir os cliques a buscas de marca versus buscas comerciais. Baixo volume/limitações de privacidade podem explicar ausência de consultas, mas a exportação não confirma o motivo.

O print lista exatamente as seis URLs da tabela **Páginas principais** de desempenho. Não é uma inspeção de indexação nem a lista das URLs com 404, detectadas ou rastreadas sem indexação. A presença de www no desempenho histórico não comprova conflito atual de canônicas; o redirecionamento permanente atual deve ser mantido e a canônica selecionada precisa ser conferida na Inspeção de URL.

Diagnóstico atualizado: existe presença orgânica comprovada, porém com alcance pequeno. Prioridades: publicar a correção já validada da home, inspecionar as cinco URLs comerciais canônicas no Search Console, identificar os endereços das exclusões e acompanhar consultas/páginas após novo rastreamento. Aumentar relevância com exemplos reais de projetos/produtos e referências públicas consistentes é uma frente editorial posterior; não presumir que o problema seja somente técnico ou prometer posições.

### Fechamento da publicação e validação no domínio — 26/10/2026

- Acesso da conexão Vercel à equipe autorizado pelo proprietário. Projeto confirmado: `prj_HuEB41QNsOmunUVqGs09ximPX3PM`, equipe `team_OLq2pPhGeBQBWgk4IsWdE2L3`, root directory `b2wide/`.
- Envio pela CLI do código local corrigido. Primeira tentativa (`dpl_DBAXHh7fnF8aauaEWXopYsvA7jqw`) falhou no build porque as exclusões de `design-/**` não reincluíam os arquivos importados. A versão anterior continuou ativa.
- `.vercelignore` corrigido com exclusões por nível e reinclusão explícita dos diretórios necessários. O modo `--dry --json` confirmou a presença da fonte Raithon e das duas imagens importadas antes da nova publicação. Relatórios/prints em `b2wide/-/` e arquivos `.env` não integram o envio.
- Segunda tentativa: `dpl_6wZ1Tk6wbfQCEGnK4NLMR1N7pAgk`, URL `https://b2wide-hqzjcgul9-nex-os2.vercel.app`, build/TypeScript aprovados na Vercel; API confirmou **READY**, alvo produção e aliases `b2wide.com.br`/`www.b2wide.com.br`.
- No domínio oficial, as dez URLs do sitemap responderam HTTP 200, com canônicas próprias, `index, follow`, sem `X-Robots-Tag: noindex` e sem markup de apresentação automática. Home com `<h1 ... style="opacity:1;transform:none">`.
- Sitemap: HTTP 200, dez URLs. Robots: HTTP 200, sem bloqueio de Googlebot ou `/_next/`. HTTP e www: 308 permanente, preservando caminho e query no teste de página interna.
- Navegador real no domínio em 390 e 1366 px, com e sem JavaScript: h1 visível e descoberto, ausência de modal de apresentação, rolagem livre e sem overflow horizontal. Com JavaScript: replay pelo rodapé e conclusão por End funcionaram; F5 voltou diretamente ao conteúdo. Nenhum erro de execução nessas quatro verificações.
- TypeScript e verificação de whitespace aprovados antes da publicação. As 58 verificações locais descritas acima continuam sendo da etapa de implementação; não foram apresentadas como uma nova rodada completa em produção.

**Publicação técnica concluída; acompanhamento Google pendente.** Na conta Search Console, inspecionar `https://b2wide.com.br/`, executar **Testar URL publicada**, conferir HTML/captura e solicitar indexação uma vez para a alteração publicada. Inspecionar também `/criacao-de-sites`, `/landing-pages`, `/cardapio-digital` e `/placa-nfc` para conferir o estado atual e as canônicas. Essas ações na conta Google não foram executadas por esta conexão. A exportação de desempenho não fornece as consultas nem os endereços das exclusões; o 404 e as sete URLs detectadas/rastreadas sem indexação ainda precisam das listas de exemplos de seus respectivos motivos.
