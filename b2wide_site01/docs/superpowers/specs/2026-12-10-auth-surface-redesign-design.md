# Redesign das telas de acesso e páginas do portal

Data: 2026-12-10 · Branch: `perf/otimizacao-mobile`

## Intenção

As telas de login e as que derivam dele estão feias e pouco práticas. O fundo Silk (shader WebGL animado) sai e entra uma linguagem visual única: a paisagem do hero, estática, com um card de vidro escuro que "sobe" do rodapé. Isso vale para todas as páginas que hoje usam a moldura do Silk, para que o portal inteiro pareça um produto só. Mais tarde a paisagem dá lugar a um fundo que o usuário vai montar, e um mascote (ou o cubo da logo animado) vai ocupar o espaço acima do card.

## Objetivos

- Fundo único: paisagem do hero (`images/vv2tech.jpg`) em P&B, mesma sombra em degradê e grão do hero, **estática** (sem parallax, sem WebGL).
- Card de vidro escuro (decidido pelo usuário no mockup): translúcido com desfoque, borda clara fina, **campos e botões em pílula**, botão principal rosa da marca (`--purple-400` #ff3f9f), links de destaque em `--purple-300`.
- Card em "folha que sobe do rodapé" (opção 1 do mockup): centralizado, começa abaixo do topo e encosta na borda inferior da tela; só os cantos de cima são arredondados. No celular a folha ocupa a largura toda.
- Telas de acesso **sem rolagem da página** nos tamanhos normais.
- Mudança uniforme: nenhuma tela ou estado fica com o visual antigo.
- Trocar o fundo depois deve ser mudar um arquivo.

## Fora do escopo

- Mascote ou cubo animado acima do card (etapa futura; só reservamos o espaço).
- Mudanças nas regras de autenticação (já revisadas nesta sessão).
- Login de admin (removido do site; vai para dash.b2wide.com.br).

## Anti-objetivos

- Fundo que pese no celular: nada de filtro CSS em tempo real sobre a imagem, nada de animação contínua (o plano de otimização registra que filtros e WebGL do hero travam o mobile).
- Botão inacessível: com teclado do celular aberto ou tela baixa, o usuário precisa conseguir chegar ao botão.
- Perder o que já funciona: Turnstile, mensagens de erro acessíveis, OTP de 6 dígitos, Caps Lock, mostrar senha, animação de confirmação (`AuthTransition`).

## Abordagens consideradas

- **A. Moldura nova compartilhada + formulário dividido em etapas (escolhida).** Um componente desenha fundo e folha para todas as páginas, com modo fixo (sem rolagem) e modo rolável. O `LoginForm` é dividido em etapas que usam as mesmas peças. Troca de fundo em um lugar; uniformidade garantida pela estrutura.
- B. Manter componentes e trocar só CSS. Mais rápido, mas preserva a organização confusa que o usuário chamou de "nada prática".
- C. Tela dividida (imagem de um lado, formulário do outro). Não é o card arredondado sobre o fundo que o usuário descreveu; no celular vira A.

## Telas e estados cobertos

Modo **fixo** (sem rolagem da página):

1. `/portal/acesso`: login (e-mail + senha, chave de acesso, código por e-mail).
2. Esqueci a senha → formulário e "verifique seu e-mail" (reenviar com contagem, usar outro e-mail).
3. Código por e-mail → pedir código e digitar código (OTP 6 dígitos, reenviar, trocar e-mail).
4. 2FA → código do autenticador (OTP) e código de recuperação; "sair e usar outra conta".
5. Animação de confirmação/sucesso (`AuthTransition`) dentro da folha.
6. `/portal/redefinir` com token (nova senha + confirmação + medidor de força) e sem token ("Link necessário").
7. `/verificar` (desafio Turnstile de entrada do site). É um documento HTML avulso gerado em `src/app/verificar/route.ts`, sem React; recebe o mesmo visual por CSS próprio inline (sem `backdrop-filter` obrigatório se não couber; ver "Para o construtor").

Modo **rolável** (a página rola, o fundo fica parado, a folha cresce com o conteúdo):

8. `/conta` (`AccountClient`, inclusive esqueleto de carregamento e estado 503).
9. `/portal/seguranca` (`SecuritySettings`, estado 503).
10. Páginas legais: `/privacidade`, `/termos`, `/cookies`, `/lgpd`, `/reembolso` (`LegalPage`).

## Como fica

### Fundo (`AuthBackdrop`)

- Arquivo pré-tratado em `public/media/`: a paisagem já em P&B com o mesmo contraste e brilho do hero (`grayscale(1) contrast(1.15) brightness(.82)`) e no enquadramento do hero (escala 1.22 ancorada no topo), exportada em WebP em duas larguras (~1600 e ~2560 px) e uma versão de recorte vertical para celular. Assim nenhum filtro roda no navegador.
- Camada `position: fixed; inset: 0` com a imagem (`object-fit: cover`, posição 56% no celular como no hero), a sombra em degradê do hero e o grão `/media/hero-grain.png` a 5% em `overlay`.
- Trocar o fundo no futuro = trocar os arquivos em `public/media/` (e, se preciso, a sombra) dentro deste componente.

### Folha (`AuthSheet`)

- Vidro: `background: rgb(14 14 18 / 48%)`, `backdrop-filter: blur(22px) saturate(1.2)`, borda `1px rgb(255 255 255 / 14%)` sem borda inferior, sombra para cima, raio 28px só nos cantos de cima (24px no celular).
- Desktop/tablet: largura ~440px (até ~720px no modo rolável, para conta/legal), centralizada; topo da folha começa em `max(56px, 14vh)`, deixando a faixa da paisagem livre em cima (espaço reservado para o mascote futuro, vazio por enquanto).
- Celular (< 768px): largura total, sem bordas laterais; topo em ~22vh no modo fixo.
- Modo fixo: página com `height: 100dvh; overflow: hidden`; a folha vai do topo calculado até `bottom: 0` e o conteúdo flui a partir do topo (logo, título, campos, ações, como no mockup); só os links legais e "Voltar ao site" ficam presos ao pé da folha. Se o conteúdo não couber (tela baixa ou teclado aberto), **a folha rola por dentro** (`overflow-y: auto`, `overscroll-behavior: contain`) e o topo da folha sobe até um mínimo (~16px) antes de rolar.
- Modo rolável: página rola normalmente; fundo fixo; a folha começa no mesmo topo e se estende até o fim do conteúdo, encostando no fim da página. O `PageHeader` da conta/legal fica acima, sobre a paisagem; o `PageFooter` vai dentro da folha, no fim.
- Respeita `safe-area-inset-bottom` no iPhone.

### Peças do formulário (uniformes em todas as etapas)

- `AuthField`: rótulo acima (12px, peso 500, recuo de 14px para alinhar com o texto da pílula), campo em pílula 48px de altura, fundo `rgb(255 255 255 / 7%)`, borda `rgb(255 255 255 / 16%)`, foco com anel rosa; estado de erro com borda e texto de erro abaixo (o erro fica dentro do formulário, perto dos campos, como hoje).
- `PasswordField`: `AuthField` + botão olho dentro da pílula + aviso de Caps Lock; mantém a posição do cursor ao alternar (comportamento atual).
- `CodeField`: o `OtpInput` atual com células em pílula/arredondadas no mesmo material.
- Botão principal: pílula 48px, rosa, texto branco, estado de carregamento; secundários: pílula com contorno claro, lado a lado (chave de acesso / código por e-mail) e empilhados no celular estreito.
- Links de texto em `--purple-300`; rodapé da folha com Privacidade · Termos · LGPD · Cookies e "Voltar ao site".
- Logo b2wide (versão escura) no topo da folha, como no mockup.
- Contraste de todos os textos ≥ WCAG AA sobre o vidro (placeholder incluso, mínimo 4.5:1 contra o tom médio do vidro sobre a paisagem).

### Estrutura do código

- `ClientPortalSurface`, `SilkBackground`, `silk-shader.ts`, `silk-background-engine.ts`, `PortalGlassOptics` e o CSS associado saem; os usos passam a `AuthShell` (`AuthBackdrop` + `AuthSheet`, prop `mode: 'fixed' | 'scroll'`).
- `CustomerAuthPanel` vira a folha padrão das telas fixas (cabeçalho com logo, título, descrição; conteúdo; rodapé).
- `LoginForm` (~300 linhas, um componente para todos os estados) é dividido em etapas: `PasswordStep`, `ForgotStep` (formulário + enviado), `EmailCodeStep` (usa `EmailCodeChallenge`), `TwoFactorStep`. O estado compartilhado (busy, erro, captcha, destino, fase da animação) fica no `LoginForm`, que só escolhe a etapa. Lógica de autenticação e chamadas ao `authClient` não mudam.
- `LoginForm.module.css` é reescrito do zero para as peças novas; classes que sobrarem do Silk/admin saem.
- `/verificar`: o CSS inline do documento é reescrito para o mesmo visual (fundo + folha + botão em pílula), usando os mesmos arquivos de `public/media/`.

## Testes

- Specs de navegador que citam Silk (`tests/browser/portal-silk.spec.ts`) são substituídos por um spec do novo visual: fundo presente e estático, folha encostada embaixo, sem rolagem da página em 1366×768, 390×844 e 360×640 em todas as telas fixas, botão principal sempre alcançável (inclusive com viewport baixa simulando teclado: 390×400), modo rolável funcionando em `/conta` e legais.
- Specs de comportamento existentes do login (erros, OTP, esqueci a senha, CAPTCHA) são atualizados para o novo DOM; as 5 falhas antigas encontradas nesta sessão são revisadas junto (testes de cadastro removidos, pois o cadastro público está desligado).
- Testes de identidade/consistência (`identity`, `login-copy`, `page-consistency`, `design`) atualizados para o novo visual.
- Capturas de tela antes/depois em desktop e celular para o usuário aprovar antes de publicar.

## Decidido pelo usuário

- Abordagem A; todas as páginas que usam a moldura do Silk + `/verificar` mudam.
- Sem Silk; fundo = paisagem do hero, estática, por enquanto.
- Vidro escuro + campos em pílula; folha que sobe do rodapé, só cantos de cima arredondados.
- Sem rolagem nas telas de acesso.
- Mascote / cubo animado acima do card: depois.

## Decisões minhas (para o usuário corrigir)

- Em tela baixa ou com teclado aberto, a folha rola por dentro em vez de cortar o botão.
- Imagem pré-tratada (P&B já aplicado no arquivo) em vez de filtro CSS, pelo desempenho no celular.
- Logo dentro da folha, no topo; a faixa acima da folha fica vazia até o mascote.
- Páginas roláveis mantêm o cabeçalho do site acima da folha e o rodapé dentro dela.
- Largura da folha: ~440px nas telas de acesso, ~720px nas roláveis.

## Para o construtor

- Valores exatos de espaçamento interno, tipografia dos títulos (usar `--font-display`/Sora como hoje) e transições entre etapas (reaproveitar `ResizeTransition` para a folha mudar de altura suavemente).
- Em `/verificar`, se o `backdrop-filter` não for desejável num documento avulso, usar um vidro mais opaco equivalente.
- Recorte exato da versão de celular da imagem.
