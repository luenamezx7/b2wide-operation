/**
 * Diagnostic quiz: questions, scoring and the personalised diagnosis text.
 * Rule-built on purpose (no AI): instant, free, and it can never promise what
 * B2WIDE does not sell. Pure module, so it is unit-tested and shared by the UI.
 * Copy lives here in all three languages because the text is assembled from parts.
 */
export type DiagnosisLocale = 'pt' | 'en' | 'es';
export type Copy = Record<DiagnosisLocale, string>;
export type SolutionId = 'gestao' | 'site' | 'landing' | 'menu' | 'nfc' | 'biolink' | 'widechat';
export type Answers = readonly [number, number, number, number, number];

const c = (pt: string, en: string, es: string): Copy => ({ pt, en, es });

type Question = {
  id: 'business' | 'blocker' | 'channel' | 'presence' | 'relief';
  title: Copy;
  /** Label for the answer list in the WhatsApp message. */
  short: Copy;
  options: readonly [Copy, Copy, Copy, Copy];
};

export const DIAGNOSTIC_QUESTIONS: readonly Question[] = [
  {
    id: 'business',
    title: c('Que tipo de negócio é o seu?', 'What kind of business do you run?', '¿Qué tipo de negocio tienes?'),
    short: c('Tipo de negócio', 'Business type', 'Tipo de negocio'),
    options: [
      c('Comida e bebida (restaurante, café, padaria)', 'Food and drink (restaurant, café, bakery)', 'Comida y bebida (restaurante, café, panadería)'),
      c('Serviços com hora marcada (clínica, salão, estúdio)', 'Appointment-based services (clinic, salon, studio)', 'Servicios con cita (clínica, salón, estudio)'),
      c('Loja ou marca própria', 'Shop or own brand', 'Tienda o marca propia'),
      c('Profissional ou empresa de serviços (consultoria, arquitetura, agência)', 'Professional or service firm (consulting, architecture, agency)', 'Profesional o empresa de servicios (consultoría, arquitectura, agencia)'),
    ],
  },
  {
    id: 'blocker',
    title: c('Onde o negócio mais trava hoje?', 'Where does the business get stuck the most today?', '¿Dónde se traba más el negocio hoy?'),
    short: c('Onde trava', 'Where it gets stuck', 'Dónde se traba'),
    options: [
      c('Faltam clientes novos', 'Not enough new customers', 'Faltan clientes nuevos'),
      c('Clientes e vendas espalhados, sem controle', 'Customers and sales scattered, with no control', 'Clientes y ventas dispersos, sin control'),
      c('As pessoas não entendem o que eu ofereço', 'People do not understand what I offer', 'La gente no entiende lo que ofrezco'),
      c('O atendimento toma tempo demais', 'Customer service takes too much time', 'La atención toma demasiado tiempo'),
    ],
  },
  {
    id: 'channel',
    title: c('Por onde a maioria dos clientes chega?', 'How do most customers find you?', '¿Por dónde llega la mayoría de los clientes?'),
    short: c('Como os clientes chegam', 'How customers arrive', 'Cómo llegan los clientes'),
    options: [
      c('Passando no meu espaço', 'Walking past my place', 'Pasando por mi local'),
      c('Redes sociais', 'Social media', 'Redes sociales'),
      c('Indicação', 'Referrals', 'Recomendación'),
      c('Google e buscas', 'Google and search', 'Google y búsquedas'),
    ],
  },
  {
    id: 'presence',
    title: c('Como o negócio aparece na internet hoje?', 'How does the business show up online today?', '¿Cómo aparece el negocio en internet hoy?'),
    short: c('Presença online', 'Online presence', 'Presencia online'),
    options: [
      c('Tenho site ou cardápio digital', 'I have a website or digital menu', 'Tengo sitio web o menú digital'),
      c('Só redes sociais', 'Social media only', 'Solo redes sociales'),
      c('Quase não apareço', 'I barely show up', 'Casi no aparezco'),
      c('Apareço, mas quero melhorar', 'I show up, but want to improve', 'Aparezco, pero quiero mejorar'),
    ],
  },
  {
    id: 'relief',
    title: c('O que seria um alívio resolver primeiro?', 'What would be a relief to solve first?', '¿Qué sería un alivio resolver primero?'),
    short: c('Resolver primeiro', 'Solve first', 'Resolver primero'),
    options: [
      c('Organizar clientes, vendas e financeiro', 'Organising customers, sales and finances', 'Organizar clientes, ventas y finanzas'),
      c('Ser encontrado e bem apresentado', 'Being found and well presented', 'Ser encontrado y bien presentado'),
      c('Facilitar o caminho até o pedido ou o contato', 'Making it easy to order or get in touch', 'Facilitar el camino hasta el pedido o el contacto'),
      c('Ganhar tempo no atendimento', 'Saving time on customer service', 'Ganar tiempo en la atención'),
    ],
  },
];

export const DIAGNOSTIC_SOLUTIONS: Record<SolutionId, { name: Copy; reason: Copy; developing?: true }> = {
  gestao: {
    name: c('Controle & Gestão', 'Control & Management', 'Control y Gestión'),
    reason: c('Clientes, vendas e financeiro no mesmo painel, com o próximo passo de cada conversa à vista.', 'Customers, sales and finances in one dashboard, with the next step of every conversation in sight.', 'Clientes, ventas y finanzas en un mismo panel, con el próximo paso de cada conversación a la vista.'),
  },
  site: {
    name: c('Site vitrine', 'Showcase website', 'Sitio vitrina'),
    reason: c('Um endereço próprio que explica o que você faz e aparece nas buscas do Google e das IAs.', 'An address of your own that explains what you do and shows up in Google and AI search.', 'Una dirección propia que explica lo que haces y aparece en las búsquedas de Google y de las IA.'),
  },
  landing: {
    name: c('Landing page', 'Landing page', 'Landing page'),
    reason: c('Uma página focada em uma oferta, feita para transformar visita em contato.', 'A page focused on one offer, built to turn visits into enquiries.', 'Una página enfocada en una oferta, hecha para convertir visitas en contactos.'),
  },
  menu: {
    name: c('Cardápio digital', 'Digital menu', 'Menú digital'),
    reason: c('Abre no celular em segundos, com fotos e categorias, e é fácil de atualizar.', 'Opens on the phone in seconds, with photos and categories, and is easy to update.', 'Se abre en el móvil en segundos, con fotos y categorías, y es fácil de actualizar.'),
  },
  nfc: {
    name: c('Placa NFC + QR Code', 'NFC + QR Code plate', 'Placa NFC + código QR'),
    reason: c('Quem está no seu espaço aproxima o celular e chega ao link certo em um toque.', 'Anyone at your place taps their phone and reaches the right link in one touch.', 'Quien está en tu local acerca el móvil y llega al enlace correcto con un toque.'),
  },
  biolink: {
    name: c('Mini-site / Biolink', 'Mini-site / Biolink', 'Mini-sitio / Biolink'),
    reason: c('Catálogo e links no mesmo endereço, pronto para a bio do Instagram.', 'Catalogue and links at one address, ready for your Instagram bio.', 'Catálogo y enlaces en una misma dirección, listo para la bio de Instagram.'),
  },
  widechat: {
    name: c('WideChat', 'WideChat', 'WideChat'),
    reason: c('Automação do atendimento pelo WhatsApp, ainda em desenvolvimento.', 'WhatsApp customer-service automation, still in development.', 'Automatización de la atención por WhatsApp, todavía en desarrollo.'),
    developing: true,
  },
};

/** weights[question][option]: points each answer gives to each solution. */
const WEIGHTS: readonly (readonly Partial<Record<SolutionId, number>>[])[] = [
  [{ menu: 3, nfc: 1 }, { nfc: 2, gestao: 1, site: 1 }, { biolink: 2, landing: 1, site: 1 }, { site: 2, gestao: 1 }],
  [{ landing: 2, site: 1, nfc: 1 }, { gestao: 4 }, { site: 2, menu: 1 }, { widechat: 3, gestao: 1 }],
  [{ nfc: 3, menu: 1 }, { biolink: 2, landing: 1 }, { site: 1, gestao: 1 }, { site: 2 }],
  [{ nfc: 2, gestao: 1 }, { site: 1, biolink: 1 }, { site: 2 }, { site: 1, landing: 1 }],
  [{ gestao: 4 }, { site: 2, landing: 1 }, { menu: 2, nfc: 2 }, { widechat: 3, gestao: 1 }],
];

/** Tie-break order: earlier wins. */
const ORDER: readonly SolutionId[] = ['gestao', 'site', 'menu', 'nfc', 'landing', 'biolink', 'widechat'];
const SECONDARY_SHARE = 0.6;

const BUSINESS: readonly Copy[] = [
  c('um negócio de comida e bebida', 'a food and drink business', 'un negocio de comida y bebida'),
  c('um negócio de serviços com hora marcada', 'an appointment-based service business', 'un negocio de servicios con cita'),
  c('uma loja ou marca própria', 'a shop or own brand', 'una tienda o marca propia'),
  c('um profissional ou empresa de serviços', 'a professional or service firm', 'un profesional o empresa de servicios'),
];
const BLOCKER: readonly Copy[] = [
  c('que precisa de clientes novos', 'that needs new customers', 'que necesita clientes nuevos'),
  c('com clientes e vendas espalhados', 'with customers and sales scattered around', 'con clientes y ventas dispersos'),
  c('que precisa ser entendido mais rápido', 'that needs to be understood faster', 'que necesita entenderse más rápido'),
  c('em que o atendimento toma tempo demais', 'where customer service takes too much time', 'donde la atención toma demasiado tiempo'),
];
const RELIEF: readonly Copy[] = [
  c('para organizar clientes, vendas e financeiro em um só lugar', 'to organise customers, sales and finances in one place', 'para organizar clientes, ventas y finanzas en un solo lugar'),
  c('para ser encontrado e se apresentar bem', 'to be found and come across well', 'para ser encontrado y presentarse bien'),
  c('para encurtar o caminho até o pedido ou o contato', 'to shorten the path to an order or enquiry', 'para acortar el camino hasta el pedido o el contacto'),
  c('para ganhar tempo no atendimento', 'to save time on customer service', 'para ganar tiempo en la atención'),
];
const FRAME = {
  forA: c('Para', 'For', 'Para'),
  firstStep: c('o primeiro passo é', 'the first step is', 'el primer paso es'),
  then: c('Como complemento', 'As a complement', 'Como complemento'),
};
const MESSAGE = {
  greeting: c('Olá! Fiz o diagnóstico no site da B2WIDE.', 'Hi! I took the diagnosis on the B2WIDE website.', '¡Hola! Hice el diagnóstico en el sitio de B2WIDE.'),
  suggestion: c('Sugestão', 'Suggestion', 'Sugerencia'),
  answers: c('Minhas respostas', 'My answers', 'Mis respuestas'),
  developing: c('em desenvolvimento', 'in development', 'en desarrollo'),
};

function score(answers: Answers) {
  const totals = Object.fromEntries(ORDER.map(id => [id, 0])) as Record<SolutionId, number>;
  answers.forEach((choice, question) => {
    for (const [id, points] of Object.entries(WEIGHTS[question]?.[choice] ?? {})) totals[id as SolutionId] += points ?? 0;
  });
  return [...ORDER].sort((a, b) => totals[b] - totals[a] || ORDER.indexOf(a) - ORDER.indexOf(b)).map(id => ({ id, points: totals[id] }));
}

function pick(answers: Answers): { primary: SolutionId; secondary: SolutionId | null } {
  const ranked = score(answers);
  // WideChat is not for sale yet: it may be suggested alongside, never as the answer.
  if (ranked[0].id === 'widechat') return { primary: 'gestao', secondary: 'widechat' };
  const runnerUp = ranked[1];
  const secondary = runnerUp.points > 0 && runnerUp.points >= ranked[0].points * SECONDARY_SHARE ? runnerUp.id : null;
  return { primary: ranked[0].id, secondary };
}

export function diagnose(answers: Answers, locale: DiagnosisLocale) {
  const { primary, secondary } = pick(answers);
  const main = DIAGNOSTIC_SOLUTIONS[primary];
  const parts = [
    `${FRAME.forA[locale]} ${BUSINESS[answers[0]][locale]} ${BLOCKER[answers[1]][locale]}, ${FRAME.firstStep[locale]} ${main.name[locale]}, ${RELIEF[answers[4]][locale]}. ${main.reason[locale]}`,
  ];
  if (secondary) {
    const extra = DIAGNOSTIC_SOLUTIONS[secondary];
    parts.push(`${FRAME.then[locale]}: ${extra.name[locale]}. ${extra.reason[locale]}`);
  }
  return { primary, secondary, text: parts.join(' ') };
}

export function diagnosisMessage(answers: Answers, locale: DiagnosisLocale) {
  const { primary, secondary, text } = diagnose(answers, locale);
  const label = (id: SolutionId) => `${DIAGNOSTIC_SOLUTIONS[id].name[locale]}${DIAGNOSTIC_SOLUTIONS[id].developing ? ` (${MESSAGE.developing[locale]})` : ''}`;
  return [
    MESSAGE.greeting[locale],
    '',
    text,
    '',
    `${MESSAGE.suggestion[locale]}: ${label(primary)}${secondary ? ` + ${label(secondary)}` : ''}`,
    '',
    `${MESSAGE.answers[locale]}:`,
    ...DIAGNOSTIC_QUESTIONS.map((question, index) => `${index + 1}. ${question.short[locale]}: ${question.options[answers[index]][locale]}`),
  ].join('\n');
}
