# Quiz de diagnóstico no CTA — desenho

Data: 18/12/2026 · Task 5 da lista de 17/12.

## Intenção

Quem clica em **"Conversar sobre meu negócio"** responde um quiz curto antes da conversa e chega ao WhatsApp da B2WIDE já com um **diagnóstico personalizado** e as próprias respostas. A equipe começa a conversa com contexto, sem perguntar tudo de novo. O quiz atual (gaveta no fim da página) sai.

## Objetivos

- Abrir o quiz a partir dos botões de diagnóstico da página.
- Terminar em um diagnóstico em texto corrido que soe escrito para aquele negócio, não um rótulo genérico.
- Levar direto ao WhatsApp com o diagnóstico e as respostas na mensagem.
- Recomendar o catálogo atual, **incluindo Controle & Gestão**, que o quiz antigo nunca indicava.
- Português, inglês e espanhol.

## Não objetivos

- Não captura nome, e-mail ou telefone, e não grava nada (o telefone já chega pelo WhatsApp).
- Não é uma proposta comercial: sem preço, sem prazo.
- Não usa IA nesta versão (decidido: caminho A).

## Anti-objetivos (seria falha mesmo funcionando)

- Prometer algo que a B2WIDE não vende, ou apresentar o WideChat como disponível.
- Virar uma barreira: quem só quer falar precisa conseguir pular em um toque.
- Ser longo: mais de ~1 minuto para terminar.

## Abordagens consideradas

- **A — Regras com texto montado a partir das respostas (escolhida).** Pontuação por resposta, como hoje, e o texto final composto de trechos ligados às escolhas. Instantâneo, sem custo, sem risco de promessa indevida, funciona nos 3 idiomas.
- B — Texto escrito por IA na hora. Único, mas com espera, custo, chave de API, proteção contra abuso e risco de prometer demais.
- C — A agora, B depois. Na prática é o A; o gerador de texto fica isolado em `src/lib/diagnosis.ts` para poder ser trocado no futuro.

Escolha do usuário: **A**. Fim do quiz: **direto ao WhatsApp** (sem formulário), decidido pelo usuário.

## O que o visitante vê

1. Clica em "Conversar sobre meu negócio" (hero, seção de comparação, fim da página). Em vez de abrir o WhatsApp, abre uma janela por cima da página: no celular sobe de baixo como uma folha; no desktop é um painel centralizado. Abre com a mola do site (`--spring-bouncy`).
2. Topo da janela: progresso (5 traços), "Pergunta 2 de 5", botão fechar (X), e o link **"Pular e falar direto"**, que abre o WhatsApp com a mensagem padrão de hoje.
3. Uma pergunta por tela, 4 opções em botões grandes. Tocar numa opção já avança (troca de tela com a mola). "Voltar" volta uma pergunta, mantendo as respostas.
4. Tela final: **"Seu diagnóstico"**, um parágrafo personalizado, 1 solução principal e até 1 complementar (nome + uma linha de motivo cada). WideChat, se aparecer, vem com o selo "Em desenvolvimento". Nota pequena: "Orientação inicial; a equipe confirma com você no WhatsApp."
5. Botão principal **"Continuar no WhatsApp"**: abre o WhatsApp comercial em nova aba com a mensagem montada. Botão secundário "Refazer".

```
┌──────────────────────────────┐
│ ▬ ▬ ▬ ▭ ▭   Pergunta 3 de 5  ✕│
│                              │
│ Em que momento o cliente     │
│ costuma desistir?            │
│                              │
│ [A  Quando não acha as info ]│
│ [B  Quando quer ver preços  ]│
│ [C  Na hora de pedir/agendar]│
│ [D  Ao tentar falar comigo  ]│
│                              │
│ ← Voltar   Pular e falar direto│
└──────────────────────────────┘
```

## Perguntas (proposta; o texto final pode ser ajustado)

1. **Que tipo de negócio é o seu?** Comida e bebida (restaurante, café, padaria) · Serviços com hora marcada (clínica, salão, estúdio) · Loja ou marca própria · Profissional ou empresa de serviços (consultoria, arquitetura, agência).
2. **Onde o negócio mais trava hoje?** Faltam clientes novos · Clientes e vendas espalhados, sem controle · As pessoas não entendem o que eu ofereço · O atendimento toma tempo demais.
3. **Por onde a maioria dos clientes chega?** Passando no meu espaço · Redes sociais · Indicação · Google e buscas.
4. **Como o negócio aparece na internet hoje?** Tenho site ou cardápio digital · Só redes sociais · Quase não apareço · Apareço, mas quero melhorar.
5. **O que seria um alívio resolver primeiro?** Organizar clientes, vendas e financeiro · Ser encontrado e bem apresentado · Facilitar o caminho até o pedido ou o contato · Ganhar tempo no atendimento.

## Como o diagnóstico é montado (`src/lib/diagnosis.ts`)

- Soluções possíveis: `gestao` (Controle & Gestão), `site` (Site vitrine/institucional), `landing` (Landing page), `menu` (Cardápio digital), `nfc` (Placa NFC + QR Code), `biolink` (Mini-site/Biolink), `widechat` (WideChat, em desenvolvimento). IDs iguais aos de `src/config/solutions.ts`.
- Cada opção soma pesos às soluções (tabela de pesos no arquivo). A maior pontuação é a principal; a segunda entra como complementar só se tiver pelo menos 60% da pontuação da principal. Empate: ordem fixa `gestao, site, menu, nfc, landing, biolink, widechat`.
- `widechat` nunca é a principal: se vencer, vira complementar e `gestao` assume a principal (é o que existe hoje para organizar o atendimento).
- Texto: frase de abertura pelo tipo de negócio + trava (pergunta 1 + 2), frase da solução principal ligada ao alívio desejado (pergunta 5), frase opcional da complementar. Cada trecho existe em PT/EN/ES. Exemplo: "Para um negócio de comida e bebida que perde clientes na hora de pedir, o primeiro passo é um cardápio digital fácil de abrir na mesa. Uma placa NFC com QR Code leva o cliente até ele em um toque."
- Função pura: recebe as 5 respostas e o idioma, devolve `{ primary, secondary?, text }`. Sem efeitos colaterais, testável em unidade.

## Mensagem do WhatsApp

```
Olá! Fiz o diagnóstico no site da B2WIDE.

<parágrafo do diagnóstico>

Sugestão: <principal> (+ <complementar>)

Minhas respostas:
1. Tipo de negócio: …
…
5. Resolver primeiro: …
```
No idioma do site. Usa `commercialHref()` (mesmo número comercial dos outros CTAs).

## Onde cada coisa muda

- Novo: `src/lib/diagnosis.ts` (perguntas, pesos, textos, montagem), `src/components/DiagnosticQuiz.tsx` + `.module.css` (a janela), um provedor/abridor leve para que qualquer botão abra a janela.
- Botões de diagnóstico (`data-cta-solution="diagnostico"` em `Hero.tsx`, `BusinessComparison.tsx`, `CTAFinal.tsx`): continuam sendo links para o WhatsApp no HTML (funciona sem JS); com JS, o clique abre o quiz. Links para `#contact` também abrem o quiz.
- O botão de WhatsApp do header e o flutuante do celular **não** mudam: são contato direto, não diagnóstico.
- Sai: gaveta do quiz em `CTAFinal.tsx`, `ContactForm.tsx`, `src/lib/lead-quiz.ts`, `src/lib/quiz-recommendation.ts`, a rota `src/app/api/contact` (só o quiz a usava; o Notion deixa de receber esses leads, conforme decidido) e sua entrada em `src/proxy.ts`. CSS sem uso de `Refactor.module.css` e `Sections.module.css` relacionado à gaveta.
- Testes: `tests/quiz-recommendation.test.mjs` vira `tests/diagnosis.test.mjs` (no `test:unit`); `tests/browser/lead-quiz.spec.ts` é reescrito para o fluxo novo; trechos de `landing-experience.spec.ts`, `scroll-layout.spec.ts` e `performance-lifecycle.spec.ts` que dependem da gaveta são atualizados ou removidos.

## Comportamento e acessibilidade

- `<dialog>` nativo com `showModal()` (como o menu do header): foco preso, Esc fecha, foco volta ao botão que abriu, rolagem da página travada (`useScrollLock`).
- Título de cada pergunta recebe foco ao trocar de tela; progresso com `role="progressbar"`.
- Opções são botões reais; teclas 1–4 / A–D escolhem no desktop (bônus barato).
- Mola em tudo que é clicável vem do `SpringPress` global; abertura da janela e troca de perguntas usam os tokens `--spring-*`. Fechar é rápido, sem quique. Respeita a política de movimento do header (OS com movimento reduzido: sem animação).
- Carregado sob demanda (`dynamic`) no primeiro clique, para não pesar o carregamento da página.

## Fica para quem constrói

Tamanhos e espaçamentos exatos, a cópia fina dos trechos dentro das regras acima, a tabela de pesos (desde que os testes de casos claros passem), e o visual seguindo o vidro escuro do header e os acentos rosa/limão do site.
