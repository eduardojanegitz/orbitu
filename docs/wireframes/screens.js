// Wireframes do Orbitu: cada tela é uma função do estado. Dados fictícios.
// data-go = navega para outra tela; data-act = muda o estado do wireframe.
const EPS = ['O da lasanha que ninguém assumiu', 'O do karaokê às três da manhã', 'O da mala trocada', 'O da planta que se recusa a morrer'];
const initialState = () => ({ guest: false, accepted: false, card: 0, train: 0, tried: '', type: 'Amizade', filter: 'Todos', plan: false, sent: [], on: { match: true, msg: true, plan: true }, keep: 'manter', season: 'Todas', maybe: true });

/* Blocos de baixa fidelidade */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (t, go, o = {}) => `<button type="button" class="w-btn ${o.main ? 'main' : ''} ${o.link ? 'link' : ''}" ${o.act ? `data-act="${o.act}"` : ''} ${go ? `data-go="${go}"` : ''} ${o.on !== undefined ? `aria-pressed="${o.on}"` : ''}>${t}</button>`;
const row = (...c) => `<div class="w-row">${c.join('')}</div>`;
const img = (t, h = 150) => `<div class="w-img" style="height:${h}px"><span>${t}</span></div>`;
const field = (l, o = {}) => `<label class="w-field">${l}<input type="${o.type || 'text'}" value="${esc(o.value || '')}" ${o.id ? `id="${o.id}"` : ''}>${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
const check = t => `<label class="w-check"><input type="checkbox"><span>${t}</span></label>`;
const box = (...c) => `<div class="w-box">${c.join('')}</div>`;
const h = (t, n = 1) => `<h${n} ${n === 1 ? 'tabindex="-1"' : ''}>${t}</h${n}>`;
const p = t => `<p>${t}</p>`;
const back = (go, t = 'Voltar') => btn(t, go, { link: true });
const line = (t, sub, go) => `<button type="button" class="w-line" data-go="${go}"><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><i aria-hidden="true">›</i></button>`;
const toggle = (t, key, s) => `<button type="button" class="w-line" role="switch" aria-checked="${s.on[key]}" data-act="toggle:${key}"><span>${t}</span><i class="w-sw ${s.on[key] ? 'on' : ''}"></i></button>`;
const page = (...c) => `<div class="w-page">${c.join('')}</div>`;
const other = s => s.guest ? 'Téo' : 'Lia';
const voteRow = act => `<div class="w-votes">${btn('Não curtir', '', { act: act + ':no' })}${btn('Talvez', '', { act: act + ':maybe' })}${btn('Curtir', '', { act: act + ':like', main: true })}</div>`;
const app = (tab, s, ...c) => `<div class="w-app"><header><button type="button" class="w-chip" data-go="orbitas">Você e ${other(s)}${s.accepted ? '' : ' (convite pendente)'} ▾</button></header><nav aria-label="Navegação do wireframe">${[['Descobrir', 'descobrir'], ['Nossos', 'nossos'], ['Chat', 'chat'], ['Você', 'voce']].map(([t, go]) => `<button type="button" data-go="${go}" ${t === tab ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav><div class="w-main">${c.join('')}</div></div>`;

const SCREENS = {
  landing: { group: 'Público', name: 'Landing page', why: 'O Planeta e a Estrela começam em lados opostos e se aproximam a cada seção. A rolagem é normal, sem travar a página.', open: 'Textos definitivos e SEO entram na Fase 01.',
    view: s => `<div class="w-land"><header>${h('Orbitu', 2)}${row(btn('Entrar', 'entrar', { link: true }), btn('Criar conta', 'cadastro'))}</header>
      <section class="hero">${img('Lettering gigante, com Planeta e Estrela em lados opostos', 230)}${h('Dois mundos. Infinitas descobertas.')}${p('Descubra o que vocês dois querem fazer, sem ninguém precisar sugerir primeiro.')}${btn('Criar minha órbita', 'cadastro', { main: true })}</section>
      <section class="two">${box(h('Você vota do seu lado', 2), img('Planeta votando', 120))}${box(h('A outra pessoa, do dela', 2), img('Estrela votando', 120))}</section>
      <section>${h('Sua vez', 2)}${p('Experimente com um episódio fictício.')}${img('Card de exemplo', 150)}${voteRow('try')}<p aria-live="polite"><b>${s.tried}</b></p></section>
      <section>${h('Quando os dois curtem, dá match', 2)}${img('Os mundos se encontram', 170)}</section>
      <section>${h('Seu voto é só seu', 2)}${p('Vocês só descobrem o que os dois curtiram. O resto não aparece para ninguém da órbita.')}${btn('Entender a privacidade', 'privacidade', { link: true })}</section>
      <section>${h('Universos', 2)}<div class="w-grid">${img('Friends', 90)}${img('Em breve: filmes', 90)}${img('Em breve: viagens', 90)}</div></section>
      <section class="hero">${h('O universo é de vocês', 2)}${btn('Criar minha órbita', 'cadastro', { main: true })}${btn('Privacidade e termos', 'privacidade', { link: true })}</section></div>` },
  privacidade: { group: 'Público', name: 'Privacidade e termos', why: 'Linguagem simples antes do texto jurídico. Admite o limite: um match revela interesse dos dois.', open: 'Texto jurídico depende da etapa de segurança e de validação profissional.',
    view: () => page(back('landing', 'Voltar ao início'), h('O que cada pessoa vê'), box(h('A outra pessoa vê', 2), p('Os matches, as mensagens e os planos da órbita.')), box(h('A outra pessoa não vê', 2), p('Seus votos, sua lista de Talvez, seu progresso e suas outras órbitas.')), box(h('Bom saber', 2), p('Um match mostra que os dois curtiram. Se alguém mudar o voto, o match fica inativo e os dois percebem isso.'))) },
  cadastro: { group: 'Conta', name: 'Criar conta', why: 'A confirmação de idade é uma declaração, sem data de nascimento. Quem vem por convite mantém o convite durante todo o cadastro.', open: 'Verificar se a autodeclaração de idade é suficiente na legislação atual.',
    view: s => page(back(s.guest ? 'convite-recebido' : 'landing'), h('Criar sua conta'), s.guest ? box(p('Depois do cadastro, você volta ao convite de Téo.')) : '', btn('Continuar com Google', 'idade'), p('ou'), field('Nome de exibição'), field('E-mail', { type: 'email' }), field('Senha', { type: 'password', hint: 'Use pelo menos 12 caracteres.' }), check('Tenho 18 anos ou mais'), check('Li e aceito os termos e a política de privacidade'), btn('Criar conta', 'verificar', { main: true }), btn('Já tenho conta', 'entrar', { link: true })) },
  idade: { group: 'Conta', name: 'Completar cadastro com Google', why: 'O Google não confirma idade nem aceite dos termos, então esta tela é obrigatória no primeiro acesso.',
    view: s => page(h('Falta pouco'), field('Nome de exibição', { value: s.guest ? 'Lia' : 'Téo' }), check('Tenho 18 anos ou mais'), check('Li e aceito os termos e a política de privacidade'), btn('Concluir cadastro', s.guest ? 'aceitar' : 'treino', { main: true }), back('cadastro')) },
  verificar: { group: 'Conta', name: 'Verificar e-mail', why: 'A conta só cria ou aceita órbitas depois da verificação. O reenvio tem limite de tentativas.',
    view: s => page(h('Confirme seu e-mail'), img('Ilustração: carta em órbita', 130), p('Enviamos um link para o e-mail informado. Ele vale por tempo limitado.'), btn('Simular clique no link', s.guest ? 'aceitar' : 'treino', { main: true }), btn('Corrigir o e-mail', 'cadastro', { link: true })) },
  entrar: { group: 'Conta', name: 'Entrar', why: 'A mensagem de erro é a mesma para e-mail ou senha incorretos, para não revelar quem tem conta.',
    view: s => page(back(s.guest ? 'convite-recebido' : 'landing'), h('Entrar'), btn('Continuar com Google', s.guest ? 'aceitar' : 'orbitas'), p('ou'), field('E-mail', { type: 'email' }), field('Senha', { type: 'password' }), btn('Entrar', s.guest ? 'aceitar' : 'orbitas', { main: true }), btn('Esqueci minha senha', 'recuperar', { link: true }), btn('Criar conta', 'cadastro', { link: true })) },
  recuperar: { group: 'Conta', name: 'Recuperar senha', why: 'A resposta é idêntica para e-mails com e sem conta.',
    view: () => page(back('entrar'), h('Recuperar senha'), field('E-mail', { type: 'email' }), p('Se houver uma conta com esse e-mail, você receberá um link.'), btn('Enviar link', 'entrar', { main: true })) },

  treino: { group: 'Onboarding', name: 'Treino: votar', why: 'A pessoa aprende votando em três cards fictícios. Nada é salvo. Pode pular a qualquer momento.',
    view: s => page(row(p(`Treino, ${s.train + 1} de 3`), btn('Pular treino', 'criar', { link: true })), h(['Curtiu? Vai para a direita', 'Na dúvida? Existe o Talvez', 'A Estrela quer ver este. E você?'][s.train]), img('Card fictício com a dupla reagindo', 250), voteRow('train'), p('Também funciona arrastando ou pelas setas do teclado.')) },
  'treino-match': { group: 'Onboarding', name: 'Treino: match', why: 'A comemoração real aparece no primeiro minuto de uso, identificada como treino.',
    view: () => page(h('Deu match de treino!'), img('Celebração em tela cheia', 260), p('Você e a Estrela querem ver o mesmo episódio. Com alguém de verdade, é assim.'), btn('Entender meus votos', 'treino-segredo', { main: true })) },
  'treino-sem': { group: 'Onboarding', name: 'Treino: sem match', why: 'Quem não curte o último card também aprende: ninguém é avisado quando não há match.',
    view: () => page(h('Sem match, sem climão'), img('Estrela dando de ombros', 200), p('Quando os dois não curtem a mesma coisa, ninguém recebe aviso.'), btn('Ver como é um match', 'treino-match', { main: true }), btn('Entender meus votos', 'treino-segredo')) },
  'treino-segredo': { group: 'Onboarding', name: 'Treino: privacidade', why: 'Explica o segredo logo depois de vivê-lo, em uma única tela.',
    view: s => page(h('Seus votos são só seus'), img('Planeta guardando um cofre', 170), box(p('<b>Deu match:</b> os dois ficam sabendo.')), box(p('<b>Qualquer outro caso:</b> o app não mostra seu voto.')), p('Tem mais de uma órbita? Elas não se misturam.'), btn(s.accepted ? 'Voltar para Descobrir' : 'Criar minha órbita', s.accepted ? 'descobrir' : 'criar', { main: true })) },

  criar: { group: 'Órbitas', name: 'Criar órbita', why: 'O tipo só muda detalhes de apresentação, nunca permissões. O apelido serve até a pessoa aceitar.',
    view: s => page(back('orbitas', 'Minhas órbitas'), h('Com quem você quer orbitar?'), p('Tipo de vínculo'), `<div class="w-row">${['Casal', 'Amizade', 'Família', 'Personalizado'].map(t => btn(t, '', { act: 'type:' + t, on: s.type === t })).join('')}</div>`, field('Como você chama essa pessoa?', { value: 'Lia', hint: 'Só você vê. Depois do aceite, usamos o nome dela.' }), btn('Criar e convidar', 'convite', { main: true })) },
  convite: { group: 'Órbitas', name: 'Convidar', why: 'Link, QR e código levam ao mesmo convite, que vale para uma só pessoa. O pedido de notificação aparece aqui porque faz sentido neste momento.', open: 'Validade proposta: 7 dias.',
    view: s => page(back('orbitas', 'Minhas órbitas'), h('Convide Lia'), img('QR Code', 170), box(p('Código <b>ORB-7K4M-Q2XP</b>'), p('Vale por 7 dias e para uma pessoa.')), row(btn('Copiar link', '', { act: 'say:Link copiado (simulação).', main: true }), btn('Compartilhar', '', { act: 'say:Abriria o compartilhamento do aparelho.' })), toggle('Avisar quando aceitarem', 'msg', s), btn('Começar a votar', 'descobrir'), btn('Cancelar este convite', 'trocar', { link: true })) },
  trocar: { group: 'Órbitas', name: 'Convidar outra pessoa', why: 'Seus votos já feitos gerariam matches com quem entrar. Por isso a escolha é explícita quando a pessoa muda.',
    view: s => page(back('convite'), h('O convite será cancelado'), p('O link atual para de funcionar. O que fazer com os votos que você já deu nesta órbita?'), btn('Manter meus votos', '', { act: 'keep:manter', on: s.keep === 'manter' }), btn('Apagar meus votos', '', { act: 'keep:apagar', on: s.keep === 'apagar' }), p('Vai convidar a mesma pessoa? Manter costuma fazer mais sentido.'), btn('Criar novo convite', 'convite', { main: true })) },
  orbitas: { group: 'Órbitas', name: 'Minhas órbitas', why: 'Porta de entrada para quem tem várias. Nenhuma órbita mostra dados da outra.',
    view: s => page(h('Suas órbitas'), line(`Você e ${other(s)}`, s.accepted ? 'Amizade' : 'Convite pendente', 'descobrir'), s.accepted ? line('Gerenciar esta órbita', 'Encerrar, bloquear ou denunciar', 'gerenciar') : line('Ver convite', 'Link, QR Code e código', 'convite'), btn('Criar outra órbita', 'criar', { main: true }), btn('Tenho um código', 'codigo')) },
  codigo: { group: 'Órbitas', name: 'Usar código', why: 'Tentativas limitadas. Código errado, expirado ou já usado recebe a mesma resposta.',
    view: () => page(back('orbitas'), h('Digite o código do convite'), field('Código', { hint: 'Como ORB-7K4M-Q2XP.' }), btn('Ver convite', 'convite-recebido', { main: true, act: 'guest' }), btn('Ver caso de código inválido', 'convite-expirado', { link: true })) },
  gerenciar: { group: 'Órbitas', name: 'Gerenciar órbita', why: 'Ações sérias ficam juntas, sem mascotes e sem humor.', open: 'Prazo de retenção após o encerramento será definido na etapa de segurança.',
    view: s => page(back('orbitas'), h(`Você e ${other(s)}`), line('Encerrar órbita', 'O acesso acaba para os dois', 'encerrar'), line(`Bloquear ${other(s)}`, 'Encerra a órbita e impede novos convites', 'bloquear'), line('Denunciar abuso', 'Nossa equipe analisa', 'denunciar')) },
  encerrar: { group: 'Órbitas', name: 'Encerrar órbita', why: 'Diz o que se perde antes da confirmação. Oferece exportar sem expor votos da outra pessoa.',
    view: s => page(back('gerenciar'), h(`Encerrar a órbita com ${other(s)}?`), p('O chat, os matches e os planos deixam de ficar acessíveis para vocês dois. Os lembretes são cancelados.'), btn('Exportar meus dados antes', '', { act: 'say:Exportação solicitada (simulação). Votos da outra pessoa nunca entram no arquivo.' }), btn('Encerrar órbita', 'orbitas', { act: 'end' }), btn('Manter órbita', 'orbitas', { main: true })) },
  bloquear: { group: 'Órbitas', name: 'Bloquear', why: 'A outra pessoa vê apenas que a órbita foi encerrada, não que houve bloqueio.',
    view: s => page(back('gerenciar'), h(`Bloquear ${other(s)}?`), p('A órbita será encerrada e novos convites entre vocês ficarão bloqueados. O app não informa o bloqueio à outra pessoa.'), btn('Bloquear e encerrar', 'orbitas', { act: 'end' }), btn('Cancelar', 'gerenciar', { main: true })) },
  denunciar: { group: 'Órbitas', name: 'Denunciar', why: 'A pessoa escolhe o que compartilhar. A equipe não abre a conversa inteira.',
    view: () => page(back('gerenciar'), h('O que aconteceu?'), line('Assédio ou ameaça', '', 'denuncia-ok'), line('Conteúdo impróprio', '', 'denuncia-ok'), line('Alguém se passando por outra pessoa', '', 'denuncia-ok'), line('Outro motivo', '', 'denuncia-ok')) },
  'denuncia-ok': { group: 'Órbitas', name: 'Denúncia enviada', why: 'Confirma e oferece proteção imediata, sem prometer prazo.',
    view: () => page(h('Denúncia recebida'), p('Nossa equipe vai analisar. Você pode bloquear a pessoa agora, sem esperar a análise.'), btn('Bloquear agora', 'bloquear', { main: true }), btn('Voltar às órbitas', 'orbitas')) },

  'convite-recebido': { group: 'Quem recebe o convite', name: 'Convite recebido', why: 'Mostra quem convidou e o que é o Orbitu antes de pedir cadastro. Não mostra se já há votos na órbita.',
    view: () => page(h('Téo chamou você para uma órbita'), img('Planeta acenando para a Estrela', 200), p('Vocês votam separados e descobrem o que os dois querem ver. Seus votos são só seus.'), btn('Criar conta e continuar', 'cadastro', { main: true }), btn('Já tenho conta', 'entrar'), btn('Não conheço essa pessoa', 'recusado', { link: true })) },
  aceitar: { group: 'Quem recebe o convite', name: 'Aceitar convite', why: 'Entrar na conta não aceita o convite. O aceite é sempre um gesto próprio.',
    view: () => page(h('Entrar em órbita com Téo?'), img('Duas órbitas se cruzando', 180), p('Téo verá seu nome e avatar, os matches, as mensagens e os planos desta órbita.'), btn('Aceitar convite', 'descobrir', { act: 'accept', main: true }), btn('Recusar', 'recusado')) },
  recusado: { group: 'Quem recebe o convite', name: 'Convite recusado', why: 'Quem convidou vê apenas que o convite não está mais ativo.',
    view: () => page(h('Convite recusado'), p('Esse convite não pode mais ser usado.'), btn('Ir para o início', 'landing', { act: 'host', main: true }), btn('Bloquear ou denunciar quem enviou', 'denunciar', { link: true })) },
  'convite-expirado': { group: 'Quem recebe o convite', name: 'Convite indisponível', why: 'Uma única mensagem para expirado, cancelado ou usado, para não dar pistas a quem tenta adivinhar códigos.',
    view: () => page(h('Este convite não está disponível'), p('Ele pode ter expirado ou sido cancelado. Peça um novo para quem convidou você.'), btn('Digitar outro código', 'codigo', { main: true }), btn('Ir para o início', 'landing', { act: 'host' })) },

  descobrir: { group: 'Descoberta', name: 'Descobrir', why: 'A órbita ativa fica sempre no topo. O progresso mostrado é só o da própria pessoa.',
    view: s => app('Descobrir', s, s.accepted ? '' : box(p('Os votos já valem. Os matches começam quando o convite for aceito.'), btn('Ver convite', 'convite', { link: true })), `<div class="w-bar">${h('Friends (exemplo)')}${btn(`Temporada: ${s.season}`, 'filtros')}</div>`, `<div class="w-disc"><div>${img('Card do episódio', 250)}${h(EPS[s.card], 2)}${p('Sinopse curta do episódio. Pode ficar oculta.')}${voteRow('vote')}</div><aside>${line('Talvez', 'Só você vê', 'talvez')}${line('Meus votos', 'Rever e mudar', 'votos')}${line('Trocar de universo', '', 'universos')}${line('Ver fim do universo', 'Caso do wireframe', 'fim')}</aside></div>`) },
  universos: { group: 'Descoberta', name: 'Universos', why: 'Começa com um universo, mas a tela já aceita vários.',
    view: s => app('Descobrir', s, back('descobrir'), h('Universos'), line('Friends', 'Séries', 'descobrir'), p('Novos universos aparecem aqui.')) },
  filtros: { group: 'Descoberta', name: 'Filtros', why: 'Filtrar não apaga progresso nem repete cards já votados.',
    view: s => app('Descobrir', s, back('descobrir'), h('Temporada'), `<div class="w-row">${['Todas', '1', '2', '3', '4', '5'].map(t => btn(t, '', { act: 'season:' + t, on: s.season === t })).join('')}</div>`, btn('Ver episódios', 'descobrir', { main: true })) },
  talvez: { group: 'Descoberta', name: 'Talvez', why: 'Lista privada de indecisões. Mudar para Curtir pode gerar match na hora.',
    view: s => app('Descobrir', s, back('descobrir'), h('Talvez'), p('Só você vê esta lista.'), s.maybe ? box(h(EPS[2], 2), row(btn('Não curtir', '', { act: 'maybe' }), btn('Curtir', '', { act: 'maybe', main: true }))) : box(p('Nenhuma indecisão por aqui.'), btn('Descobrir episódios', 'descobrir', { main: true }))) },
  votos: { group: 'Descoberta', name: 'Meus votos', why: 'Antes de retirar um like que virou match, o app avisa que a outra pessoa verá o match inativo.',
    view: s => app('Descobrir', s, back('descobrir'), h('Meus votos'), p('Só você vê esta lista.'), line(EPS[0], 'Não curti', 'mudar-voto'), line(EPS[1], 'Curti, deu match', 'mudar-voto')) },
  'mudar-voto': { group: 'Descoberta', name: 'Mudar voto com match', why: 'Honestidade sobre o que a mudança revela, sem dizer qual foi o novo voto.',
    view: s => app('Descobrir', s, back('votos'), h('Mudar este voto?'), p(`Este episódio é um match. Se você mudar o voto, ele fica inativo para vocês dois. ${other(s)} não verá qual foi seu novo voto.`), btn('Manter como está', 'votos', { main: true }), btn('Mudar voto', 'votos', { act: 'say:Match desativado (simulação).' })) },
  fim: { group: 'Descoberta', name: 'Universo concluído', why: 'A conclusão é privada: revelar que alguém terminou permitiria deduzir o que não curtiu.',
    view: s => app('Descobrir', s, h('Você explorou tudo por aqui'), img('A dupla cochilando', 170), p('Novos matches aparecem assim que acontecerem.'), btn('Rever os Talvez', 'talvez', { main: true }), btn('Ver nossos matches', 'nossos')) },
  match: { group: 'Descoberta', name: 'Deu match', why: 'Só aparece após confirmação do servidor. Leva direto ao plano, para o match virar programa de verdade.',
    view: s => page(h('Deu match!'), img('Celebração em tela cheia', 260), h(EPS[1], 2), p(`Você e ${other(s)} querem ver este episódio.`), btn('Marcar quando ver', 'planejar', { main: true }), btn('Continuar descobrindo', 'descobrir')) },

  nossos: { group: 'Juntos', name: 'Nossos', why: 'Reúne matches, planos e realizados em uma lista só, com filtro por estado.',
    view: s => {
      if (!s.accepted) return app('Nossos', s, h('Nossos'), img('A dupla à espera', 170), p('Os matches aparecem aqui depois que o convite for aceito.'), btn('Ver convite', 'convite', { main: true }), btn('Continuar votando', 'descobrir'));
      const all = [[EPS[1], s.plan ? 'Planejado' : 'Pendente'], [EPS[3], 'Realizado'], [EPS[0], 'Inativo']], list = all.filter(x => s.filter === 'Todos' || x[1] === s.filter);
      return app('Nossos', s, h('Nossos'), `<div class="w-row">${['Todos', 'Pendente', 'Planejado', 'Realizado', 'Inativo'].map(t => btn(t, '', { act: 'filter:' + t, on: s.filter === t })).join('')}</div>`, list.map(x => line(x[0], x[1], x[1] === 'Inativo' ? 'inativo' : 'detalhe')).join('') || p('Nada neste estado ainda.'));
    } },
  detalhe: { group: 'Juntos', name: 'Detalhe do match', why: 'Mesmo conteúdo para os dois. Qualquer um pode planejar ou marcar como realizado.', open: 'Favoritos pessoais ou compartilhados: decidir antes da Fase 03.',
    view: s => app('Nossos', s, back('nossos'), img('Imagem do episódio', 190), h(EPS[1]), p(s.plan ? 'Planejado para sexta, 20h' : 'Pendente'), btn(s.plan ? 'Mudar o plano' : 'Marcar quando ver', 'planejar', { main: true }), btn('Ver na conversa', 'chat')) },
  inativo: { group: 'Juntos', name: 'Match inativo', why: 'Não explica quem mudou nem qual foi o voto.',
    view: s => app('Nossos', s, back('nossos'), img('Imagem em cinza', 190), h(EPS[0]), p('Este match não está mais ativo.'), btn('Ver na conversa', 'chat')) },
  planejar: { group: 'Juntos', name: 'Planejar', why: 'Data, hora e lembrete. O fuso fica visível, porque a dupla pode estar em lugares diferentes.', open: 'Precisão do lembrete depende do agendador escolhido antes da Fase 03.',
    view: s => app('Nossos', s, back('detalhe'), h('Quando vocês vão ver?'), field('Data', { type: 'date', value: '2026-12-18' }), field('Horário', { type: 'time', value: '20:00', hint: 'Horário de Brasília. Cada pessoa vê no próprio fuso.' }), toggle('Lembrar perto do horário', 'plan', s), p(`${other(s)} vê o plano na conversa e também pode mudar.`), btn('Salvar plano', 'chat', { act: 'plan', main: true }), s.plan ? btn('Desmarcar', 'detalhe', { act: 'unplan' }) : '') },
  chat: { group: 'Juntos', name: 'Chat', why: 'Matches e planos entram na conversa como cards. Mensagens do sistema não podem ser criadas pelos participantes.',
    view: s => app('Chat', s, h('Conversa'), s.accepted ? `<div class="w-chat"><button type="button" class="w-msg card" data-go="detalhe"><b>Deu match!</b> ${EPS[1]}</button><div class="w-msg">Esse eu quero MUITO ver</div>${s.plan ? `<button type="button" class="w-msg card" data-go="planejar"><b>Plano marcado</b> Sexta, 20h</button>` : ''}${s.sent.map(t => `<div class="w-msg mine">${esc(t)}</div>`).join('')}</div><div class="w-send">${field('Mensagem', { id: 'msg' })}${btn('Enviar', '', { act: 'send', main: true })}</div>` : `${img('A dupla com um telefone de latinha', 170)}${p('A conversa começa quando o convite for aceito.')}${btn('Ver convite', 'convite', { main: true })}`) },

  voce: { group: 'Você', name: 'Você', why: 'Reúne conta e preferências. Planeta pessoal e conquistas entram aqui na Fase 04.',
    view: s => app('Você', s, h('Você'), line('Perfil', 'Nome e avatar', 'perfil'), line('Preferências', 'Tema, spoilers, som e movimento', 'preferencias'), line('Notificações', '', 'notificacoes'), line('Segurança e dados', 'Senha, sessões, exportar e excluir', 'seguranca'), line('Minhas órbitas', '', 'orbitas'), line('Rever o treino', '', 'treino'), btn('Sair da conta', 'landing', { act: 'host', link: true })) },
  perfil: { group: 'Você', name: 'Perfil', why: 'Só pessoas das suas órbitas veem nome e avatar. Não existe busca pública.',
    view: s => app('Você', s, back('voce'), h('Perfil'), img('Avatar', 120), field('Nome de exibição', { value: s.guest ? 'Lia' : 'Téo' }), btn('Salvar perfil', 'voce', { main: true })) },
  preferencias: { group: 'Você', name: 'Preferências', why: 'Mudam na hora, sem botão de salvar. Cada opção vale só para a própria pessoa.',
    view: s => app('Você', s, back('voce'), h('Preferências'), toggle('Esconder possíveis spoilers', 'spoiler', s), toggle('Sons', 'sound', s), toggle('Reduzir movimento', 'calm', s), p('Tema: automático, Cosmic Day ou Cosmic Night. Idioma: português.')) },
  notificacoes: { group: 'Você', name: 'Notificações', why: 'Controle por categoria. Na tela bloqueada, o texto é genérico e não cita nome nem título.',
    view: s => app('Você', s, back('voce'), h('Notificações'), toggle('Novo match', 'match', s), toggle('Mensagens e convites', 'msg', s), toggle('Lembretes de planos', 'plan', s)) },
  seguranca: { group: 'Você', name: 'Segurança e dados', why: 'Tudo o que protege ou encerra a conta, em um só lugar.',
    view: s => app('Você', s, back('voce'), h('Segurança e dados'), line('Alterar senha', '', 'recuperar'), btn('Ativar verificação em duas etapas', '', { act: 'say:Abriria a configuração de duas etapas.' }), btn('Encerrar outras sessões', '', { act: 'say:Outras sessões encerradas (simulação).' }), btn('Exportar meus dados', '', { act: 'say:Exportação solicitada (simulação).' }), line('Excluir conta', 'Não pode ser desfeito', 'excluir')) },
  excluir: { group: 'Você', name: 'Excluir conta', why: 'Pede a senha de novo e diz o que acontece com a outra pessoa. Sem apelo emocional.',
    view: s => app('Você', s, back('seguranca'), h('Excluir sua conta'), p('Sua conta e seus dados serão apagados e suas órbitas serão encerradas. Essa ação não pode ser desfeita.'), field('Digite sua senha para confirmar', { type: 'password' }), btn('Manter conta', 'voce', { main: true }), btn('Excluir conta', 'landing', { act: 'host' })) },
};

// A jornada principal, na ordem em que as duas pessoas a vivem.
const JOURNEY = [['landing', 0, 0], ['cadastro', 0, 0], ['verificar', 0, 0], ['treino', 0, 0], ['treino-match', 0, 0], ['treino-segredo', 0, 0], ['criar', 0, 0], ['convite', 0, 0], ['descobrir', 0, 0], ['convite-recebido', 1, 0], ['cadastro', 1, 0], ['verificar', 1, 0], ['aceitar', 1, 0], ['descobrir', 1, 1], ['match', 1, 1], ['planejar', 1, 1], ['chat', 1, 1], ['nossos', 1, 1]];

// Regras do wireframe. Devolve { go, say } quando a ação navega ou avisa.
function act(name, s, input = '') {
  const [k, v] = [name.split(':')[0], name.slice(name.indexOf(':') + 1)];
  if (k === 'try') s.tried = v === 'like' ? 'A Estrela também curtiu. Deu match!' : 'Sem match. E ninguém fica sabendo do seu voto.';
  if (k === 'train') { if (s.train < 2) s.train++; else { s.train = 0; return { go: v === 'like' ? 'treino-match' : 'treino-sem' }; } }
  if (k === 'vote') { const hit = s.accepted && v === 'like' && s.card === 1; s.card = (s.card + 1) % EPS.length; if (hit) return { go: 'match' }; if (s.card === 0) return { go: 'fim' }; }
  if (k === 'type') s.type = v; if (k === 'filter') s.filter = v; if (k === 'season') s.season = v; if (k === 'keep') s.keep = v;
  if (k === 'toggle') s.on[v] = !s.on[v];
  if (k === 'maybe') s.maybe = false;
  if (k === 'guest') s.guest = true; if (k === 'host') Object.assign(s, initialState());
  if (k === 'accept') { s.accepted = true; s.card = 0; } if (k === 'end') { s.accepted = false; s.plan = false; }
  if (k === 'plan') s.plan = true; if (k === 'unplan') s.plan = false;
  if (k === 'send' && input.trim()) s.sent.push(input.trim());
  if (k === 'say') return { say: v };
  return {};
}
if (typeof module !== 'undefined') module.exports = { SCREENS, JOURNEY, initialState, act };
