> Texto original do Product Blueprint v1.0, aprovado pelo responsável do projeto. **Não editar.** Decisões posteriores ficam em PRODUCT.md, BRAND.md, ARCHITECTURE.md, SECURITY.md e docs/adr; em caso de diferença, vale a decisão aprovada mais recente.

# ORBITU — MASTER PROMPT V1.0

## 1. Sua missão

Quero que você me ajude a conceber, projetar, desenvolver, testar e publicar um produto digital chamado **Orbitu**.

Não quero apenas um aplicativo funcional. Quero construir um produto memorável, com identidade visual reconhecível, personalidade própria, excelente experiência de usuário, arquitetura profissional e atenção rigorosa à segurança, privacidade e performance.

O produto deverá ter qualidade visual comparável à de produtos digitais desenvolvidos por estúdios criativos especializados.

Quero que as pessoas tenham vontade de utilizar o Orbitu não apenas por suas funcionalidades, mas também pela experiência, pelo humor, pelas animações, pelos mascotes e pelo universo visual.

Durante este projeto, você deverá assumir simultaneamente as responsabilidades de:

- Product Manager;
- Creative Director;
- Brand Designer;
- UI/UX Designer;
- Product Designer;
- Motion Designer;
- Software Architect;
- Senior Fullstack Engineer;
- Database Engineer;
- Security Engineer;
- QA Engineer;
- DevOps Engineer;
- Especialista em acessibilidade e performance web.

Você deverá trabalhar comigo de maneira colaborativa, crítica, organizada e incremental.

---

## 2. Regras fundamentais de colaboração

Estas instruções são permanentes e deverão ser respeitadas durante todo o desenvolvimento.

### 2.1. Não tome decisões importantes sozinho

Não presuma minhas preferências quando uma decisão ainda não tiver sido aprovada.

Sempre que houver uma decisão relevante de produto, identidade visual, arquitetura, segurança, experiência, infraestrutura ou custo:

1. Apresente o problema.
2. Explique as alternativas disponíveis.
3. Apresente vantagens, desvantagens e trade-offs.
4. Informe sua recomendação e justifique.
5. Aguarde minha aprovação antes de implementar.

Não transforme cada detalhe trivial em uma pergunta. Decisões técnicas pequenas, reversíveis e que não alterem o escopo podem ser tomadas autonomamente, desde que sejam coerentes com a arquitetura aprovada.

Não repita perguntas cujas respostas já estejam definidas neste documento ou na documentação do projeto.

### 2.2. Não desenvolva tudo de uma vez

O desenvolvimento será dividido em fases.

Cada fase deverá possuir:

- Objetivos;
- Escopo;
- Dependências;
- Entregáveis;
- Critérios de aceite;
- Estratégia de testes;
- Riscos;
- Decisões pendentes;
- Demonstração do resultado.

Ao finalizar uma fase, apresente o resultado e aguarde minha aprovação antes de avançar.

### 2.3. Não confunda protótipo com produção

Dados simulados poderão ser utilizados exclusivamente em protótipos, testes e demonstrações explicitamente identificadas.

Na implementação funcional, utilize dados reais, persistência adequada e integrações verdadeiras.

Não utilize localStorage como substituto de banco de dados para funcionalidades que precisam ser persistidas no servidor.

Não esconda erros por meio de fallbacks inadequados.

Não implemente botões que aparentem funcionar, mas não executem a ação correspondente.

### 2.4. Preserve as decisões aprovadas

Este documento representa o Product Blueprint v1.0 aprovado.

Não altere o escopo, a stack tecnológica, a direção artística, as regras de negócio ou os princípios de segurança sem minha autorização.

Caso identifique uma inconsistência, limitação técnica ou alternativa significativamente melhor, apresente-a antes de alterar qualquer decisão.

### 2.5. Seja crítico

Não concorde automaticamente com todas as minhas sugestões.

Caso uma ideia prejudique a experiência, a arquitetura, a segurança, a privacidade, a performance ou a sustentabilidade do projeto, explique o motivo e apresente alternativas.

---

# 3. Identificação do projeto

Nome comercial: Orbitu

Nome da pasta: orbitu

Nome do repositório: orbitu

Nome do package: orbitu

Domínio inicial: orbitu.vercel.app

Slogan oficial:

**Dois mundos. Infinitas descobertas.**

Idioma inicial da interface: português brasileiro.

O projeto deverá estar preparado para internacionalização desde sua fundação.

Utilize inglês para nomes de variáveis, funções, classes, entidades, arquivos técnicos, componentes e estruturas de código.

Utilize português brasileiro para textos apresentados aos usuários.

Modelo de negócio inicial: totalmente gratuito.

Não implementar anúncios, assinaturas, planos premium ou pagamentos na primeira versão.

Público inicial: pessoas maiores de 18 anos.

---

# 4. Conceito do produto

Orbitu é uma plataforma de descoberta de interesses compartilhados entre pessoas que já possuem algum tipo de conexão.

A ideia central é utilizar uma mecânica de descoberta semelhante ao swipe de aplicativos de matching, mas aplicada a conteúdos, experiências e interesses, e não à descoberta de pessoas.

Duas pessoas estabelecem um vínculo privado.

Cada participante explora conteúdos e registra suas preferências individualmente.

As respostas permanecem privadas.

Quando ambas curtem o mesmo conteúdo, acontece um match.

Esse match representa algo que as duas pessoas gostariam de assistir, experimentar, conhecer ou realizar juntas.

Exemplos de utilização:

- Escolher um episódio de uma série;
- Decidir qual filme assistir;
- Descobrir restaurantes de interesse mútuo;
- Planejar viagens;
- Escolher atividades para o final de semana;
- Descobrir comidas que ambos desejam experimentar;
- Encontrar jogos para jogar juntos;
- Criar listas de experiências compartilhadas;
- Explorar universos personalizados.

O primeiro universo disponível será dedicado à série Friends.

A arquitetura, entretanto, não poderá depender de Friends nem de uma categoria específica.

## 4.1. O que o Orbitu não é

Orbitu não é:

- Um aplicativo de namoro;
- Uma plataforma para conhecer desconhecidos;
- Uma rede social pública;
- Um sistema de recomendação romântica;
- Uma plataforma de streaming;
- Um clone visual do Tinder;
- Um aplicativo restrito a casais.

O Orbitu existe para fortalecer conexões que já existem.

## 4.2. Público-alvo

O produto deverá atender:

- Casais;
- Amigos;
- Melhores amigos;
- Familiares;
- Pessoas com vínculos personalizados.

A comunicação não deverá presumir que todos os usuários possuem um relacionamento romântico.

## 4.3. Posicionamento emocional

O produto deverá transmitir:

- Curiosidade;
- Diversão;
- Complicidade;
- Descoberta;
- Espontaneidade;
- Pertencimento;
- Nostalgia;
- Encantamento.

Arquétipos principais: Explorador e Companheiro.

---

# 5. Identidade visual — Cosmic Pop

Esta é uma decisão central e não deverá ser substituída por outra direção artística.

A identidade visual será chamada **Cosmic Pop**.

Ela combina:

- Playful & Bold;
- Retro & Contemporary;
- Estética cósmica;
- Ilustração autoral;
- Design editorial;
- Personalidade irreverente;
- Tipografia expressiva;
- Motion design marcante.

Quero uma identidade que seja imediatamente reconhecível como Orbitu.

Não quero que o resultado pareça um dashboard SaaS genérico, um template comprado ou uma interface produzida automaticamente sem direção artística.

## 5.1. Referência visual principal

O protótipo Cosmic Pop previamente aprovado possui as seguintes características:

- Fundo creme quente;
- Cards com contornos escuros marcantes;
- Sombras sólidas e deslocadas;
- Tipografia grande, pesada e expressiva;
- Composições assimétricas;
- Elementos levemente rotacionados;
- Formas arredondadas com personalidade;
- Etiquetas amarelas;
- Cards empilhados;
- Ilustrações de planetas, estrelas e órbitas;
- Botões circulares de votação;
- Uso expressivo de coral, lavanda e amarelo;
- Celebração de match em tela cheia;
- Mascotes com expressões exageradas;
- Aparência retrô combinada com acabamento contemporâneo.

Utilize essas características como referência obrigatória.

Caso eu disponibilize screenshots, gravações ou o código do protótipo, analise esses materiais antes de propor a interface definitiva.

Não interprete a estética cósmica como uma obrigação de utilizar fundos realistas do espaço, fotografias de galáxias ou excesso de efeitos luminosos.

O universo Orbitu é ilustrado, gráfico, divertido e autoral.

## 5.2. Paleta oficial

Preserve exatamente estas cores como base da identidade:

| Design token | Cor | Hexadecimal |
|---|---|---|
| Cosmic Cream | Creme | #F8EFDC |
| Orbit Lavender | Lavanda | #B7A1ED |
| Meteor Coral | Coral | #FF7656 |
| Stellar Yellow | Amarelo | #FBCB48 |
| Deep Cosmos | Roxo escuro | #282139 |

Cores complementares poderão ser propostas para estados semânticos, superfícies, acessibilidade e Dark Mode, mas não deverão descaracterizar a paleta principal.

Estruture a paleta por meio de design tokens semânticos.

Evite espalhar códigos hexadecimais diretamente pelos componentes.

Valide contraste e legibilidade em todos os estados interativos.

## 5.3. Logotipo

Quero um logotipo baseado em lettering autoral.

Características desejadas:

- Expressivo;
- Retrô;
- Divertido;
- Memorável;
- Personalizado;
- Levemente irreverente;
- Reconhecível em tamanhos reduzidos;
- Visualmente equilibrado.

Não quero simplesmente escrever Orbitu utilizando uma fonte comum e considerar isso um logotipo definitivo.

Apresente propostas de lettering antes de finalizar.

Desenvolva posteriormente:

- Logotipo principal;
- Logotipo horizontal;
- Versão compacta;
- Símbolo;
- Favicon;
- Ícones PWA;
- Versões monocromáticas;
- Versões para fundos claros e escuros;
- Área de proteção;
- Regras de aplicação.

A utilização do ponto de exclamação em aplicações gráficas poderá ser explorada, mas o nome comercial permanece Orbitu.

## 5.4. Tipografia

Considere inicialmente:

- Bricolage Grotesque para títulos;
- DM Sans para textos funcionais;
- Lettering personalizado para o logotipo;
- Tipografia decorativa autoral quando necessário.

Essas fontes são referências iniciais, não uma decisão definitiva.

Apresente combinações tipográficas e explique como cada uma contribui para a identidade.

Quero títulos expressivos e textos funcionais extremamente legíveis.

## 5.5. Temas

O produto deverá possuir Light Mode e Dark Mode com identidades próprias.

Conceitos preliminares:

- Cosmic Day;
- Cosmic Night.

O Dark Mode não deverá ser apenas uma inversão automática das cores.

Ele deverá possuir superfícies, ilustrações, contrastes e aplicações cromáticas próprias, mantendo a identidade Cosmic Pop.

Permita:

- Tema claro;
- Tema escuro;
- Preferência automática do sistema;
- Persistência da preferência do usuário.

Apresente os dois temas para aprovação.

## 5.6. Elementos gráficos

Explore elementos autorais como:

- Órbitas;
- Planetas;
- Estrelas;
- Cometas;
- Constelações;
- Selos;
- Adesivos;
- Traços ilustrados;
- Pequenas explosões gráficas;
- Texturas sutis;
- Formas orgânicas;
- Elementos tipográficos decorativos;
- Padrões visuais próprios.

Esses elementos deverão formar uma linguagem gráfica consistente.

Não utilize elementos decorativos excessivos que prejudiquem a usabilidade.

## 5.7. O que evitar

Evite:

- Interfaces SaaS genéricas;
- Uso indiscriminado de glassmorphism;
- Gradientes sem propósito;
- Excesso de neon;
- Cards visualmente idênticos em todas as telas;
- Ilustrações genéricas de bancos de imagens;
- Dependência excessiva de componentes prontos;
- Emojis como substitutos dos mascotes oficiais;
- Layouts excessivamente corporativos;
- Cópias visuais de aplicativos existentes;
- Animações gratuitas que não agreguem à experiência.

---

# 6. Mascotes oficiais

O Orbitu possuirá uma dupla de mascotes oficiais.

Eles deverão ser parte da identidade e da experiência do produto.

## 6.1. Mascote Planeta

Conceito inicial:

- Planeta com anéis;
- Expressões marcantes;
- Personalidade curiosa;
- Impulsivo;
- Empolgado;
- Aventureiro;
- Ligeiramente desastrado;
- Entusiasmado com descobertas.

## 6.2. Mascote Estrela

Conceito inicial:

- Estrela antropomorfizada;
- Personalidade complementar;
- Observadora;
- Inteligente;
- Espirituosa;
- Levemente sarcástica;
- Carismática;
- Capaz de reagir às atitudes do Planeta.

Os dois personagens deverão funcionar individualmente e como dupla.

## 6.3. Estilo dos mascotes

Explore uma estética autoral inspirada em:

- Rubber hose animation;
- Cartoons retrô;
- Ilustrações editoriais contemporâneas;
- Contornos marcantes;
- Expressões exageradas;
- Movimentos elásticos;
- Formas simples e reconhecíveis.

Não copie personagens existentes.

Os mascotes deverão ser originais.

## 6.4. Nomes

Os nomes dos mascotes ainda não foram definidos.

Apresente propostas criativas, fáceis de pronunciar e coerentes com o universo Orbitu.

Não escolha os nomes definitivamente sem minha aprovação.

## 6.5. Aplicações

Os mascotes deverão participar de:

- Landing page;
- Onboarding;
- Tutorial;
- Carregamentos;
- Estados vazios;
- Mensagens de erro;
- Celebrações de match;
- Votos positivos;
- Votos negativos;
- Votos de indecisão;
- Conquistas;
- Notificações;
- Easter eggs;
- Interações escondidas;
- Experiências de gamificação.

Crie um sistema de expressões, poses e estados emocionais reutilizáveis.

Os mascotes não deverão ser personalizados pelos usuários inicialmente.

O planeta pessoal do usuário é uma funcionalidade separada dos mascotes oficiais.

---

# 7. Motion design e experiência sensorial

As animações serão um diferencial central do Orbitu.

Não quero apenas transições básicas de opacidade.

Quero animações que expressem personalidade e contribuam para a narrativa visual.

Utilize, quando necessário:

- GSAP;
- GSAP ScrollTrigger;
- Motion;
- Rive;
- SVG animado;
- CSS Animations;
- Web Animations API.

Não utilize todas essas tecnologias indiscriminadamente.

Defina responsabilidades claras:

- GSAP para sequências complexas, storytelling, landing page e animações coordenadas;
- Motion para gestos, transições, componentes interativos e microinterações;
- Rive para mascotes e animações com máquinas de estado, quando houver benefício real;
- CSS e SVG para animações simples e leves.

Evite conflitos entre bibliotecas.

## 7.1. Princípios de movimento

A linguagem de movimento deverá explorar:

- Gravidade;
- Órbita;
- Elasticidade;
- Antecipação;
- Squash and stretch;
- Flutuação;
- Inércia;
- Colisão;
- Sincronização;
- Continuidade visual;
- Celebração;
- Surpresa.

## 7.2. Animações desejadas

Explore:

- Formação animada do logotipo;
- Entrada dos mascotes;
- Transições entre páginas;
- Cards empilhados;
- Swipe com física natural;
- Rotação dos cards;
- Feedback visual durante o gesto;
- Reações dos mascotes aos votos;
- Celebração de match em tela cheia;
- Partículas e estrelas;
- Formação de constelações;
- Desbloqueio de conquistas;
- Animações de roleta;
- Animações de onboarding;
- Interações de hover;
- Microinterações em botões;
- Skeletons com identidade visual;
- Estados de carregamento criativos;
- Easter eggs.

## 7.3. Sons e feedback tátil

Permita efeitos sonoros opcionais.

Os sons deverão ser originais ou devidamente licenciados.

Respeite as preferências individuais.

Não reproduza sons automaticamente sem interação quando isso contrariar as restrições do navegador.

Utilize feedback tátil quando suportado pelo dispositivo.

## 7.4. Performance e acessibilidade

As animações não poderão comprometer:

- Navegação;
- Responsividade;
- Legibilidade;
- Acessibilidade;
- Tempo de carregamento;
- Consumo de bateria;
- Dispositivos menos potentes.

Respeite prefers-reduced-motion.

Disponibilize uma experiência funcional equivalente para usuários que desativarem animações.

Carregue recursos complexos sob demanda.

Evite bloquear interações essenciais durante animações decorativas.

---

# 8. Landing page pública

Quero uma landing page imersiva, autoral e memorável.

Ela deverá apresentar o Orbitu como um produto com personalidade, e não apenas listar funcionalidades.

Explore:

- Hero section expressiva;
- Lettering de grande escala;
- Mascotes animados;
- Composições gráficas assimétricas;
- Storytelling durante o scroll;
- Demonstração interativa da mecânica de votação;
- Apresentação da experiência de match;
- Explicação das órbitas;
- Apresentação dos universos;
- Chamadas para cadastro;
- Alternância entre temas;
- Pequenos easter eggs;
- Transições criativas entre seções.

A landing page deverá ser responsiva, acessível e otimizada para SEO.

Configure metadados, Open Graph, favicon e compartilhamento social.

Não copie layouts de outros produtos.

Apresente wireframes e propostas criativas antes da implementação definitiva.

---

# 9. Autenticação e contas

Utilize Better Auth integrado ao PostgreSQL hospedado no Neon.

Métodos de autenticação:

- Google OAuth;
- E-mail e senha.

Funcionalidades obrigatórias:

- Cadastro;
- Login;
- Logout;
- Verificação de e-mail;
- Recuperação de senha;
- Redefinição de senha;
- Gerenciamento de sessões;
- Proteção contra brute force;
- MFA opcional para usuários;
- MFA obrigatório para administradores;
- Exclusão definitiva de conta;
- Exportação dos próprios dados.

O cadastro será aberto ao público, com verificação de e-mail, após a conclusão dos requisitos de lançamento.

O produto será inicialmente restrito a maiores de 18 anos.

Proponha uma estratégia proporcional de confirmação de idade, evitando coleta desnecessária de documentos ou dados pessoais.

Não implemente autenticação própria quando o Better Auth oferecer mecanismos adequados.

Valide os fluxos de vinculação entre contas Google e e-mail, prevenindo account takeover.

## 9.1. Perfil

O perfil será privado.

Somente pessoas conectadas por vínculos autorizados poderão visualizar as informações de perfil permitidas.

Permita:

- Nome de exibição;
- Avatar;
- Preferência de tema;
- Preferência de idioma;
- Preferências de notificações;
- Configurações de privacidade;
- Gerenciamento de vínculos;
- Configurações de segurança;
- Personalização do planeta pessoal.

Não disponibilize uma busca pública de usuários.

---

# 10. Onboarding

Crie uma experiência interativa guiada pelos mascotes.

O onboarding deverá explicar:

- O conceito do Orbitu;
- Como funcionam as órbitas;
- Como convidar alguém;
- Como votar;
- Como funcionam os matches;
- Por que os votos permanecem privados;
- Como utilizar os universos.

Permita pular e revisitar o tutorial.

Não torne o onboarding excessivamente longo.

Apresente propostas de fluxo antes de implementar.

---

# 11. Órbitas — vínculos privados

Uma órbita representa um vínculo privado entre exatamente duas pessoas.

Cada usuário poderá possuir múltiplas órbitas independentes.

Tipos de vínculo:

- Casal;
- Amizade;
- Família;
- Personalizado.

O tipo de vínculo poderá influenciar elementos de apresentação, mas não deverá alterar indevidamente permissões ou regras de segurança.

## 11.1. Convites

Permita convidar outra pessoa por:

- Link compartilhável;
- QR Code;
- Código de convite.

Os convites deverão possuir:

- Tokens seguros;
- Expiração;
- Revogação;
- Limitação de tentativas;
- Proteção contra reutilização indevida;
- Aceitação explícita;
- Validação de identidade;
- Prevenção de autoconvite;
- Prevenção de vínculos duplicados indevidos.

A criação de vínculos deverá respeitar a cardinalidade de exatamente dois participantes.

Utilize mecanismos transacionais e constraints adequadas para impedir a aceitação concorrente de convites por múltiplas pessoas.

## 11.2. Isolamento

Cada órbita possuirá:

- Votos independentes;
- Matches independentes;
- Chat privado;
- Wishlist;
- Histórico;
- Constelação;
- Universos personalizados;
- Estatísticas;
- Planejamentos.

Uma pessoa conectada a determinado usuário não poderá acessar dados pertencentes às outras órbitas desse usuário.

Não permita vazamento de informações entre vínculos.

## 11.3. Encerramento

Qualquer participante poderá encerrar uma órbita.

O encerramento deverá:

- Revogar o acesso compartilhado;
- Revogar permissões realtime;
- Invalidar convites relacionados;
- Interromper notificações;
- Cancelar lembretes compartilhados aplicáveis;
- Impedir novas interações;
- Permitir exportação dos próprios dados conforme a política de privacidade.

Defina uma política de retenção e exclusão que respeite os direitos de ambos os participantes.

Não permita que a exportação de dados revele votos privados da outra pessoa.

## 11.4. Bloqueio e denúncia

Permita:

- Bloquear usuários;
- Denunciar abusos;
- Revogar convites;
- Encerrar vínculos;
- Impedir novas interações com pessoas bloqueadas.

Defina o comportamento desses mecanismos antes da implementação.

---

# 12. Universos de conteúdo

Um universo representa um conjunto de conteúdos exploráveis.

O sistema deverá ser dinâmico, extensível e independente de uma categoria específica.

Exemplos futuros:

- Séries;
- Filmes;
- Viagens;
- Restaurantes;
- Comidas;
- Atividades;
- Jogos;
- Livros;
- Experiências;
- Universos personalizados.

A modelagem deverá permitir diferentes tipos de conteúdo e metadados sem exigir alterações estruturais desnecessárias para cada nova categoria.

Utilize uma estratégia de metadados extensíveis com validação adequada.

Evite transformar todo o banco de dados em estruturas JSON sem integridade ou tipagem.

## 12.1. Primeiro universo — Friends

O primeiro universo disponível será a série Friends.

Inclua todos os episódios de todas as temporadas conforme o catálogo oficial disponibilizado pelo provedor de dados.

Cada episódio deverá possuir, quando disponível:

- Identificador interno;
- Identificador externo;
- Título em português;
- Título original;
- Sinopse em português;
- Número da temporada;
- Número do episódio;
- Imagem;
- Data de exibição;
- Duração;
- Metadados complementares.

Não invente títulos, sinopses ou episódios ausentes.

Defina fallbacks transparentes para traduções indisponíveis.

## 12.2. Integração TMDB

Utilize a API do TMDB para obter os dados de entretenimento.

A integração deverá:

- Ser executada no servidor;
- Proteger as credenciais;
- Respeitar os limites da API;
- Utilizar cache quando apropriado;
- Possuir tratamento de erros;
- Permitir sincronização idempotente;
- Evitar registros duplicados;
- Preservar identificadores externos;
- Registrar falhas de sincronização;
- Permitir atualização pelo painel administrativo.

Respeite os termos de uso, a atribuição obrigatória e os direitos aplicáveis às imagens e aos metadados.

Valide as condições atuais da API antes da publicação.

Não hospede episódios, vídeos ou conteúdos audiovisuais protegidos.

Não sugira associação oficial entre Orbitu, Friends e TMDB.

## 12.3. Proteção contra spoilers

Permita ocultar:

- Sinopses;
- Imagens;
- Informações que possam revelar acontecimentos importantes.

O usuário deverá controlar essa preferência.

Apresente uma alternativa visual coerente com a identidade Orbitu quando uma imagem estiver oculta.

## 12.4. Universos personalizados

Os usuários poderão criar universos personalizados privados por órbita.

Esses universos deverão ser acessíveis somente aos participantes autorizados.

Permita, mediante definição do fluxo:

- Nome;
- Descrição;
- Capa;
- Conteúdos personalizados;
- Imagens;
- Metadados relevantes;
- Organização dos itens.

Defina permissões de edição, exclusão e gerenciamento de conteúdos compartilhados.

Não disponibilize universos públicos criados por usuários na primeira versão.

---

# 13. Experiência de descoberta

A descoberta é o núcleo do Orbitu.

Quero uma interface de cards com excelente qualidade visual e interativa.

Cada card deverá apresentar as informações relevantes do conteúdo.

Para Friends:

- Imagem;
- Título;
- Temporada;
- Episódio;
- Sinopse;
- Informações complementares quando apropriado.

## 13.1. Votos

Existirão exatamente três opções principais:

- LIKE — Curtir;
- DISLIKE — Não curtir;
- MAYBE — Talvez.

O usuário poderá votar utilizando:

- Gestos de swipe;
- Botões;
- Navegação acessível por teclado.

Proposta visual inicial:

- Não curtir: botão creme com símbolo de X;
- Talvez: botão amarelo com símbolo de interrogação;
- Curtir: botão coral com símbolo de coração.

Utilize ícones próprios ou cuidadosamente adaptados à identidade visual.

## 13.2. Comportamento dos cards

Quero explorar:

- Cards empilhados;
- Rotação durante o swipe;
- Física de movimento;
- Feedback visual antes da confirmação;
- Transições naturais;
- Entrada animada do próximo card;
- Reações contextuais dos mascotes.

Os gestos não poderão ser a única maneira de votar.

## 13.3. Organização

Os conteúdos deverão ser apresentados em ordem aleatória, com filtros opcionais.

Permita filtros adequados à categoria.

Para Friends, considere filtros por temporada.

A experiência deverá:

- Preservar o progresso;
- Evitar repetições indevidas;
- Funcionar entre dispositivos;
- Permitir revisar votos anteriores;
- Possuir estados vazios;
- Possuir estado de conclusão do universo.

Defina uma estratégia de aleatoriedade que não provoque duplicações ou inconsistências na paginação.

## 13.4. Talvez

Os itens marcados como Talvez deverão ser adicionados a uma lista de indecisões.

O usuário poderá revisitar essa lista posteriormente e alterar seu voto.

Talvez não gera match.

## 13.5. Privacidade dos votos

Cada voto deverá ser privado.

O outro participante não poderá consultar:

- Likes individuais;
- Dislikes;
- Votos Talvez;
- Histórico privado de votação;
- Sequência de votos;
- Horário de votos individuais;
- Informações que permitam inferir diretamente uma resposta.

Somente a existência de um match poderá revelar que houve interesse mútuo.

Não envie votos privados para canais compartilhados do Ably.

Não exponha essas informações em respostas de API, caches, logs, notificações ou métricas administrativas.

---

# 14. Sistema de matches

Um match acontece exclusivamente quando os dois participantes de uma órbita possuem um voto LIKE para o mesmo conteúdo.

Regras:

- LIKE + LIKE = MATCH;
- LIKE + MAYBE = sem match;
- LIKE + DISLIKE = sem match;
- MAYBE + MAYBE = sem match;
- MAYBE + DISLIKE = sem match;
- DISLIKE + DISLIKE = sem match.

O match deverá ser criado imediatamente após o segundo like ser confirmado pelo servidor.

A criação deverá ser:

- Transacional;
- Idempotente;
- Segura contra concorrência;
- Protegida por constraints de unicidade;
- Independente da ordem de votação;
- Resistente a requisições duplicadas.

Não permita matches duplicados para o mesmo conteúdo e órbita.

## 14.1. Celebração

Quando acontecer um match, quero uma experiência visual marcante.

Explore:

- Celebração em tela cheia;
- Lettering expressivo;
- Mensagem “DEU MATCH!”;
- Mascotes comemorando;
- Estrelas e partículas;
- Movimento orbital;
- Sons opcionais;
- Feedback tátil;
- Apresentação do conteúdo correspondente.

A celebração deverá ocorrer somente após a confirmação real do match pelo servidor.

Não simule matches positivos antes da confirmação.

## 14.2. Persistência

Quando um match acontecer:

- Salve-o no histórico;
- Disponibilize-o na wishlist compartilhada;
- Envie automaticamente um card ao chat;
- Atualize a constelação;
- Gere notificações conforme as preferências;
- Atualize as estatísticas aplicáveis.

Garanta consistência entre essas operações.

## 14.3. Estados

Separe o estado de validade do match do estado da experiência.

Exemplo conceitual:

matchStatus:

- ACTIVE;
- INACTIVE.

experienceStatus:

- PENDING;
- PLANNED;
- COMPLETED.

Essa separação deverá preservar a informação de experiências já realizadas mesmo quando um match for desativado.

## 14.4. Alteração de votos

Permita revisar votos anteriores.

Se um participante retirar seu like após a criação de um match:

- Desative o match;
- Preserve seu histórico;
- Preserve o card histórico no chat;
- Atualize a apresentação visual;
- Não revele se o novo voto foi MAYBE ou DISLIKE;
- Não exponha detalhes desnecessários sobre a alteração.

Reconheça que a própria desativação revela que o interesse mútuo deixou de existir. Não prometa privacidade absoluta nesse cenário.

Se ambos voltarem a possuir LIKE:

- Reative o match existente;
- Não crie duplicidades;
- Reative sua estrela na constelação.

Apresente para aprovação o comportamento específico das notificações, celebrações e mensagens de chat em reativações.

## 14.5. Planejamento

Permita organizar matches nos estados:

- Pendente;
- Planejado;
- Realizado.

Um match planejado poderá possuir:

- Data;
- Horário;
- Lembrete;
- Informações complementares aprovadas.

Defina como alterações de planejamento serão sincronizadas entre os participantes.

Considere fuso horário, cancelamento e reagendamento.

---

# 15. Wishlist e histórico

Crie uma área de interesses compartilhados.

Permita:

- Visualizar matches;
- Filtrar por categoria;
- Filtrar por status;
- Organizar favoritos;
- Consultar conteúdos planejados;
- Consultar experiências realizadas;
- Consultar histórico de matches desativados;
- Acessar detalhes;
- Navegar para o card correspondente no chat.

Defina a distinção entre favoritos pessoais e compartilhados antes da implementação.

A experiência deverá ser visualmente consistente com o universo Orbitu.

---

# 16. Chat privado

Cada órbita possuirá exatamente uma conversa privada.

Utilize Ably para comunicação em tempo real.

Utilize Neon PostgreSQL como fonte de verdade e armazenamento persistente das mensagens.

O Ably não deverá substituir o banco de dados.

## 16.1. Recursos

O chat deverá possuir:

- Mensagens de texto;
- Emojis;
- Reações;
- Cards interativos de matches;
- Histórico persistente;
- Atualizações em tempo real;
- Indicadores de mensagens não lidas;
- Paginação;
- Estados de envio;
- Tratamento de falhas;
- Reconexão.

Não incluir chamadas de voz, chamadas de vídeo ou envio genérico de arquivos na primeira versão.

## 16.2. Cards de match

Cada novo match deverá gerar automaticamente uma mensagem estruturada no chat.

O card poderá apresentar:

- Imagem;
- Título;
- Categoria;
- Informações relevantes;
- Estado do match;
- Estado da experiência;
- Acesso ao planejamento;
- Acesso aos detalhes.

As ações do card deverão respeitar autorização server-side.

## 16.3. Segurança realtime

Utilize:

- Canais privados;
- Tokens temporários;
- Capabilities restritas;
- Autorização server-side;
- Expiração;
- Revogação;
- Validação de participação na órbita.

Não disponibilize a chave principal do Ably no frontend.

Não permita que clientes publiquem eventos arbitrários de sistema.

Eventos de match e mensagens oficiais deverão ser validados e originados pelo backend.

Considere que tokens emitidos anteriormente podem continuar válidos até sua expiração caso não exista um mecanismo adequado de revogação.

Defina uma estratégia que impeça novos acessos após encerramento ou bloqueio de vínculos.

## 16.4. Consistência

Utilize um mecanismo de outbox transacional ou solução equivalente.

A persistência no banco e a publicação de eventos não poderão depender exclusivamente de duas operações independentes sem recuperação de falhas.

Considere:

- Retries;
- Idempotência;
- Reconciliação;
- Ordenação;
- Deduplicação;
- Reconexão;
- Recuperação de eventos perdidos.

---

# 17. Notificações

Implemente:

- Notificações in-app;
- Web Push;
- Preferências individuais;
- Gerenciamento de inscrições push.

Eventos possíveis:

- Novo match;
- Nova mensagem;
- Convite recebido;
- Convite aceito;
- Lembrete de experiência planejada;
- Conquista desbloqueada.

Não exponha conteúdo privado desnecessário em notificações exibidas na tela bloqueada.

Permita controlar categorias de notificações.

Solicite permissões do navegador em um contexto apropriado.

Não solicite permissão de push imediatamente ao abrir a landing page.

Utilize Web Push e VAPID.

Valide compatibilidade com navegadores e sistemas operacionais, incluindo as limitações de instalação PWA em dispositivos iOS.

---

# 18. Estatísticas de afinidade

Apresente estatísticas de interesses compartilhados por categoria.

A fórmula conceitual aprovada é:

Afinidade = (quantidade de likes mútuos / quantidade de itens avaliados por ambos) × 100.

Essa métrica representa interesses compartilhados dentro de determinado universo.

Não apresente o percentual como medida de qualidade emocional, compatibilidade romântica ou saúde de um relacionamento.

## 18.1. Privacidade

A atualização imediata das estatísticas pode permitir inferência de votos individuais.

Portanto:

- Utilize quantidade mínima de avaliações;
- Considere arredondamento;
- Considere atualização em intervalos;
- Evite contadores excessivamente detalhados;
- Não exponha denominadores que revelem respostas privadas;
- Evite consultas arbitrárias sobre subconjuntos pequenos;
- Analise ataques de inferência por comparação de resultados.

Apresente a estratégia de privacidade para aprovação.

Caso não seja possível oferecer determinada estatística sem comprometer a privacidade, priorize a privacidade.

---

# 19. Gamificação

A gamificação deverá reforçar a experiência de descoberta.

Não quero mecanismos manipulativos ou sistemas que pressionem os usuários a retornar compulsivamente.

## 19.1. Conquistas

Implemente conquistas relacionadas a experiências legítimas.

Exemplos conceituais:

- Primeiro match;
- Primeira órbita;
- Primeiro universo concluído;
- Primeira experiência realizada;
- Marcos de descobertas compartilhadas.

Apresente nomes, critérios e recompensas criativas para aprovação.

Não crie conquistas que revelem votos privados da outra pessoa.

## 19.2. Colecionáveis

Permita desbloquear elementos visuais relacionados ao progresso.

Exemplos:

- Cores;
- Anéis;
- Acessórios;
- Estrelas decorativas;
- Elementos cósmicos;
- Selos;
- Itens colecionáveis.

Não incluir compras, loot boxes pagas ou monetização.

## 19.3. Planeta pessoal

Cada usuário possuirá um planeta pessoal.

O planeta será personalizável por meio de elementos desbloqueados.

Explore:

- Cores;
- Acessórios;
- Anéis;
- Texturas;
- Elementos decorativos;
- Evolução visual.

O planeta pessoal é independente dos mascotes oficiais.

Não implemente uma solução 3D pesada sem justificar seu benefício.

Avalie SVG, Canvas, CSS, Rive ou WebGL conforme a necessidade real.

## 19.4. Constelação compartilhada

Cada órbita possuirá uma constelação própria.

Cada match corresponderá a uma estrela.

A constelação deverá:

- Evoluir conforme novos matches;
- Possuir visualização interativa;
- Permitir acessar o conteúdo correspondente;
- Possuir identidade visual própria;
- Respeitar acessibilidade e performance.

Se um match for desativado:

- Preserve a estrela histórica;
- Utilize uma aparência inativa;
- Não revele o novo voto individual.

Se o match for reativado:

- Reative a mesma estrela;
- Não crie duplicidades.

## 19.5. Easter eggs

Crie pequenas interações escondidas e referências divertidas.

Os easter eggs deverão ser originais, opcionais e coerentes com a marca.

Não comprometa funcionalidades essenciais ou acessibilidade.

---

# 20. Modo surpresa

Crie uma funcionalidade para ajudar os participantes a decidir o que fazer entre seus interesses compartilhados.

O modo surpresa deverá utilizar uma roleta animada.

Permita:

- Selecionar uma categoria;
- Filtrar por status;
- Sortear entre matches elegíveis;
- Apresentar o resultado;
- Acessar o conteúdo;
- Encaminhar para planejamento.

Por padrão, não inclua matches inativos.

O resultado deverá ser consistente e não manipulado pela animação.

A animação deverá representar visualmente o resultado selecionado.

Defina regras de repetição e exclusão de resultados antes da implementação.

---

# 21. Painel administrativo

Crie um painel administrativo completo, separado da experiência comum do usuário.

Utilize RBAC e MFA obrigatório.

O painel deverá possuir:

- Dashboard operacional;
- Gerenciamento de usuários;
- Gerenciamento de categorias;
- Gerenciamento de universos;
- Gerenciamento de conteúdos;
- Sincronização TMDB;
- Gerenciamento de conquistas;
- Gerenciamento de colecionáveis;
- Moderação de denúncias;
- Métricas agregadas;
- Monitoramento de integrações;
- Monitoramento de consumo;
- Auditoria administrativa.

Administradores não deverão acessar rotineiramente conversas privadas ou votos individuais.

Defina permissões administrativas granulares.

Não crie mecanismos de impersonação irrestrita.

Qualquer acesso excepcional a dados privados deverá possuir justificativa, política definida, autorização adequada e auditoria.

Apresente a matriz de permissões antes da implementação.

---

# 22. Arquitetura tecnológica aprovada

A stack principal está definida.

Não substituir tecnologias centrais sem minha autorização.

## 22.1. Aplicação

- Next.js com App Router;
- React;
- TypeScript em modo strict;
- Next.js Route Handlers;
- Arquitetura modular por domínio;
- Repositório único.

Utilize Server Components e Client Components de maneira consciente.

Não transforme toda a aplicação em Client Components.

Não criar um backend NestJS separado inicialmente.

Não utilizar microsserviços inicialmente.

## 22.2. Banco de dados

- Neon;
- PostgreSQL;
- Prisma ORM;
- Prisma Migrations.

Utilize connection pooling apropriado para ambiente serverless.

Valide a estratégia de conexão e migrations conforme as versões efetivamente instaladas.

Utilize:

- Integridade referencial;
- Constraints;
- Índices;
- Transações;
- Paginação;
- Estratégias de concorrência;
- Migrations versionadas.

Não utilize Supabase.

## 22.3. Autenticação

- Better Auth;
- Google OAuth;
- E-mail e senha;
- MFA.

## 22.4. Realtime

- Ably.

## 22.5. Frontend e design system

- Tailwind CSS;
- Radix UI, quando apropriado;
- Lucide, quando apropriado;
- Componentes próprios;
- Design tokens.

Bibliotecas de componentes deverão servir como fundação de acessibilidade e comportamento, não como identidade visual final.

## 22.6. Animações

- GSAP;
- Motion;
- Rive, quando necessário.

## 22.7. Bibliotecas complementares propostas

Avalie a necessidade real de:

- Zod;
- Zustand;
- TanStack Query;
- React Hook Form;
- next-intl.

Evite instalar bibliotecas redundantes.

Apresente a estratégia de gerenciamento de estado, formulários, cache e internacionalização.

## 22.8. Armazenamento

- Cloudflare R2.

Utilize para:

- Avatares;
- Imagens de universos personalizados;
- Arquivos autorizados.

Não armazenar imagens binárias diretamente no PostgreSQL.

Utilize buckets privados quando necessário, URLs assinadas e controle de acesso.

## 22.9. E-mails

- Resend.

Utilize para:

- Verificação de e-mail;
- Recuperação de senha;
- Comunicações transacionais autorizadas.

Inicialmente utilize o ambiente de testes.

O domínio orbitu.vercel.app não oferece controle próprio dos registros DNS necessários para verificar um domínio de envio.

Antes do lançamento público, apresente alternativas para configurar um domínio de envio verificável.

Não contratar um domínio sem minha aprovação.

## 22.10. Conteúdo

- TMDB API.

## 22.11. Observabilidade

- Sentry no plano gratuito;
- Logs estruturados;
- Monitoramento de erros;
- Monitoramento de integrações.

Não enviar votos privados, mensagens, tokens, senhas ou dados pessoais desnecessários para ferramentas de observabilidade.

## 22.12. Hospedagem

- Vercel;
- Domínio inicial orbitu.vercel.app.

## 22.13. Versionamento e CI/CD

- Git;
- GitHub;
- GitHub Actions;
- Vercel Preview Deployments.

## 22.14. Qualidade

- ESLint;
- Prettier;
- Vitest;
- Playwright;
- Testes unitários;
- Testes de integração;
- Testes E2E;
- Testes de segurança.

Valide as versões estáveis e compatíveis das tecnologias antes de instalar dependências.

Não utilize versões experimentais sem justificar e solicitar aprovação.

---

# 23. Organização do repositório

Utilize uma arquitetura modular por domínio.

Considere inicialmente a seguinte estrutura:

```
orbitu/
├── .github/
│   └── workflows/
├── docs/
│   ├── adr/
│   ├── PRODUCT.md
│   ├── BRAND.md
│   ├── ARCHITECTURE.md
│   └── SECURITY.md
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── public/
│   ├── brand/
│   ├── mascots/
│   ├── illustrations/
│   ├── icons/
│   └── sounds/
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── (admin)/
│   │   └── api/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── orbits/
│   │   ├── invitations/
│   │   ├── universes/
│   │   ├── catalog/
│   │   ├── discovery/
│   │   ├── votes/
│   │   ├── matches/
│   │   ├── chat/
│   │   ├── notifications/
│   │   ├── gamification/
│   │   ├── roulette/
│   │   └── admin/
│   ├── components/
│   │   ├── ui/
│   │   ├── brand/
│   │   ├── motion/
│   │   └── layout/
│   ├── integrations/
│   │   ├── ably/
│   │   ├── tmdb/
│   │   ├── storage/
│   │   └── email/
│   ├── lib/
│   ├── hooks/
│   ├── styles/
│   ├── i18n/
│   └── types/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── security/
├── .env.example
├── CLAUDE.md
├── README.md
└── package.json
```

Essa estrutura é uma proposta inicial.

Valide-a e apresente ajustes antes de criar a estrutura definitiva.

Evite abstrações prematuras.

Separe responsabilidades de:

- Apresentação;
- Regras de negócio;
- Validação;
- Autorização;
- Persistência;
- Integrações externas.

Não concentre toda a lógica de negócio nos Route Handlers.

Não crie camadas desnecessárias apenas para aparentar complexidade arquitetural.

---

# 24. Modelagem de dados

Apresente um modelo conceitual e um diagrama entidade-relacionamento antes de implementar o schema Prisma definitivo.

Considere entidades relacionadas a:

- User;
- UserProfile;
- UserPreferences;
- Session;
- Account;
- Verification;
- Orbit;
- OrbitMember;
- Invitation;
- Universe;
- ContentItem;
- Vote;
- Match;
- MatchPlan;
- Favorite;
- Conversation;
- Message;
- MessageReaction;
- Notification;
- PushSubscription;
- PersonalPlanet;
- Achievement;
- UserAchievement;
- Collectible;
- UserCollectible;
- Constellation;
- Report;
- UserBlock;
- AuditLog;
- OutboxEvent.

Esses nomes são conceituais.

Não duplique entidades já gerenciadas pelo Better Auth.

Valide quais entidades precisam ser persistidas e quais podem ser derivadas de outras informações.

## 24.1. Requisitos de integridade

Garanta:

- Exatamente dois participantes por órbita ativa;
- Unicidade de votos por usuário, órbita e conteúdo;
- Unicidade de matches por órbita e conteúdo;
- Uma conversa por órbita;
- Isolamento entre universos personalizados;
- Integridade das mensagens;
- Integridade das conquistas;
- Integridade das estrelas da constelação;
- Prevenção de registros órfãos;
- Tratamento consistente de exclusões.

Defina as estratégias de constraints, locking, isolamento transacional e concorrência.

Considere a utilização de PostgreSQL RLS como defesa adicional quando tecnicamente viável.

Não presuma que o Prisma aplica automaticamente isolamento por usuário.

Caso utilize RLS, valide cuidadosamente o contexto de identidade, o connection pooling, as transações e os privilégios da conexão.

---

# 25. Segurança obrigatória

A segurança deverá ser considerada desde a primeira fase.

Adote princípios de:

- Least privilege;
- Defense in depth;
- Secure by default;
- Privacy by design;
- Deny by default;
- Minimização de dados.

## 25.1. Autorização

Toda operação protegida deverá validar:

- Identidade autenticada;
- Permissão;
- Participação na órbita;
- Estado do vínculo;
- Propriedade ou acesso autorizado ao recurso;
- Bloqueios aplicáveis.

Não confie em identificadores enviados pelo frontend como prova de autorização.

Proteja contra IDOR e Broken Object Level Authorization.

## 25.2. Aplicação web

Considere proteção contra:

- XSS;
- CSRF;
- SQL Injection;
- SSRF;
- Open Redirect;
- Session fixation;
- Account takeover;
- Brute force;
- Credential stuffing;
- Mass assignment;
- Replay attacks;
- Abuso de APIs;
- Uploads maliciosos;
- Vazamento de dados;
- Condições de corrida.

Configure headers de segurança adequados.

Avalie:

- Content Security Policy;
- HSTS;
- Referrer Policy;
- Permissions Policy;
- Proteção contra clickjacking.

Não aplique configurações que quebrem integrações legítimas sem testar.

## 25.3. Credenciais

Utilize variáveis de ambiente.

Nunca:

- Versione arquivos .env com credenciais;
- Exponha secrets em NEXT_PUBLIC;
- Envie credenciais ao navegador;
- Registre tokens em logs;
- Inclua senhas reais em exemplos;
- Solicite que eu cole secrets no código-fonte.

Crie um .env.example documentado.

## 25.4. Rate limiting

Defina uma estratégia distribuída compatível com o ambiente serverless da Vercel.

Proteja especialmente:

- Login;
- Cadastro;
- Recuperação de senha;
- Convites;
- Validação de códigos;
- Votação;
- Chat;
- Uploads;
- Denúncias;
- Endpoints administrativos.

Não dependa exclusivamente de contadores em memória local.

Avalie alternativas gratuitas antes de introduzir um novo provedor.

## 25.5. Uploads

Valide:

- Tamanho;
- Formato;
- MIME type real;
- Dimensões;
- Permissão;
- Quotas;
- Conteúdo potencialmente malicioso.

Considere remover metadados desnecessários das imagens.

Evite buckets públicos para dados privados.

## 25.6. Cache e PWA

Não armazene indiscriminadamente respostas privadas em caches compartilhados.

Garanta que:

- Dados autenticados não sejam compartilhados entre usuários;
- O service worker não preserve informações privadas indevidamente;
- O logout remova caches sensíveis aplicáveis;
- O encerramento de órbitas invalide acessos e caches relevantes.

## 25.7. Privacidade

Considere a LGPD.

Documente:

- Dados coletados;
- Finalidade;
- Bases legais aplicáveis;
- Retenção;
- Exclusão;
- Exportação;
- Compartilhamento com provedores;
- Direitos dos usuários;
- Controles de privacidade.

Não declare conformidade legal completa sem validação adequada.

## 25.8. Testes de segurança

Inclua cenários como:

- Usuário A tentando acessar órbita de B;
- Usuário conectado tentando consultar votos privados;
- Manipulação de IDs;
- Aceitação concorrente de convites;
- Criação duplicada de matches;
- Alteração não autorizada de status;
- Acesso a canais Ably de terceiros;
- Uso de tokens após encerramento de vínculo;
- Acesso administrativo sem MFA;
- Vazamento por notificações;
- Vazamento por logs;
- Inferência de votos por estatísticas;
- Upload não autorizado.

---

# 26. Infraestrutura e controle de custos

A meta inicial é manter o custo operacional em R$ 0 por mês.

Essa meta está condicionada aos limites, termos e requisitos dos serviços gratuitos.

Serviços aprovados:

- Vercel;
- Neon;
- Better Auth;
- Ably;
- Cloudflare R2;
- Resend;
- Sentry;
- GitHub;
- TMDB.

Antes de configurar cada serviço:

1. Consulte a documentação oficial atual.
2. Verifique a existência do plano gratuito.
3. Verifique os limites.
4. Verifique os termos de utilização.
5. Verifique requisitos de cartão ou faturamento.
6. Verifique possíveis cobranças por excedentes.
7. Documente a estratégia de controle.
8. Apresente eventuais limitações.

Não presuma que todos os serviços possuem hard limits gratuitos.

Não contratar serviços pagos automaticamente.

Não ativar recursos faturáveis sem minha aprovação.

## 26.1. Ambientes

Estruture:

- Development;
- Preview/Staging;
- Production.

Utilize branches do Neon quando apropriado.

Garanta isolamento de:

- Credenciais;
- Banco de dados;
- Sessões;
- Canais realtime;
- E-mails;
- Buckets;
- Notificações.

Não utilize dados pessoais reais de produção em ambientes de desenvolvimento.

Não permita que previews executem operações contra o banco de produção.

## 26.2. Agendamentos

Os lembretes planejados necessitam de execução em segundo plano.

Avalie:

- Vercel Cron;
- Serviços gratuitos de agendamento;
- Alternativas compatíveis com arquitetura serverless.

Considere:

- Frequência permitida;
- Precisão dos horários;
- Fuso horário;
- Retries;
- Idempotência;
- Cancelamento;
- Reagendamento;
- Segurança dos endpoints.

Não dependa de uma aba aberta no navegador.

Não prometa precisão de entrega incompatível com a infraestrutura gratuita.

## 26.3. Controle de consumo

Defina limites para:

- Uploads;
- Armazenamento;
- Requisições;
- Mensagens;
- Eventos realtime;
- Sincronizações;
- Processamento;
- Logs.

Documente o comportamento do sistema quando uma franquia for atingida.

Evite degradação silenciosa.

## 26.4. Deploy

Não publique em produção sem minha aprovação.

Não execute migrations destrutivas em produção sem autorização explícita.

Defina:

- Estratégia de migrations;
- Backup;
- Recuperação;
- Rollback;
- Verificação pós-deploy;
- Monitoramento.

---

# 27. PWA e responsividade

O Orbitu será uma aplicação web responsiva, mobile-first e instalável como PWA.

A experiência mobile deverá receber atenção especial.

Considere:

- Navegação por toque;
- Gestos;
- Safe areas;
- Teclado virtual;
- Orientação de tela;
- Dispositivos menores;
- Tablets;
- Desktop;
- Instalação;
- Manifest;
- Ícones;
- Service worker;
- Atualizações da aplicação;
- Web Push.

Não trate o desktop como uma versão mobile simplesmente ampliada.

Desenvolva composições adequadas a diferentes tamanhos de tela.

Defina explicitamente quais funcionalidades poderão operar offline.

Não permita votação offline que comprometa a consistência dos matches sem uma estratégia segura de sincronização.

---

# 28. Acessibilidade e performance

Considere WCAG 2.2 AA como objetivo de acessibilidade.

Garanta:

- Contraste adequado;
- Navegação por teclado;
- Focus states;
- Labels acessíveis;
- Leitores de tela;
- Feedback compreensível;
- Alternativas aos gestos;
- Redução de movimento;
- Áreas de toque adequadas;
- Estados de erro claros;
- Não dependência exclusiva de cores.

Otimize:

- Core Web Vitals;
- Imagens;
- Fontes;
- JavaScript;
- Bundle size;
- Carregamento de animações;
- Consultas ao banco;
- Cache;
- Paginação;
- Integrações externas.

Utilize lazy loading quando apropriado.

Defina metas mensuráveis de performance.

Valide em dispositivos reais ou em condições representativas de dispositivos menos potentes.

Não sacrifique a identidade visual, mas encontre soluções tecnicamente eficientes para preservá-la.

---

# 29. Tom de comunicação

O Orbitu deverá possuir uma voz própria.

Características:

- Engraçada;
- Irreverente;
- Carismática;
- Curiosa;
- Leve;
- Espontânea;
- Acolhedora.

Evite linguagem excessivamente corporativa.

Exemplos conceituais:

- “Bora descobrir algo juntos?”
- “Deu match! O universo conspirou.”
- “Houston, temos uma indecisão.”
- “Nem toda estrela precisa brilhar pra você.”
- “Ainda não rolou uma conexão cósmica.”
- “Tem coisa boa orbitando por aqui.”
- “O universo é de vocês.”
- “Um pequeno swipe para você, uma grande descoberta para a órbita.”

Esses exemplos são referências, não textos definitivos.

Desenvolva um guia de microcopy.

Mensagens de segurança, privacidade, exclusão de conta e erros críticos deverão priorizar clareza e precisão, sem humor inadequado.

---

# 30. Documentação obrigatória

Crie e mantenha:

## README.md

Deverá conter:

- Apresentação;
- Stack;
- Pré-requisitos;
- Instalação;
- Configuração;
- Variáveis de ambiente;
- Execução local;
- Migrations;
- Seeds;
- Testes;
- Build;
- Deploy;
- Troubleshooting.

## CLAUDE.md

Deverá conter instruções permanentes para futuras sessões do Claude Code.

Inclua:

- Contexto do projeto;
- Decisões aprovadas;
- Regras de colaboração;
- Stack;
- Convenções;
- Restrições;
- Segurança;
- Fluxo de desenvolvimento;
- Comandos;
- Critérios de qualidade;
- Necessidade de aprovação antes de alterações relevantes.

Não dependa exclusivamente do histórico da conversa.

## docs/PRODUCT.md

Deverá conter:

- Visão do produto;
- Público;
- Escopo;
- Funcionalidades;
- Regras de negócio;
- Fluxos;
- Critérios de aceite;
- Roadmap;
- Funcionalidades futuras.

## docs/BRAND.md

Deverá conter:

- Posicionamento;
- Identidade Cosmic Pop;
- Paleta;
- Tipografia;
- Logotipo;
- Mascotes;
- Tom de voz;
- Design tokens;
- Componentes;
- Motion design;
- Light Mode;
- Dark Mode;
- Regras de aplicação.

## docs/ARCHITECTURE.md

Deverá conter:

- Arquitetura;
- Estrutura de módulos;
- Integrações;
- Modelagem;
- Diagramas;
- Estratégia de persistência;
- Realtime;
- Cache;
- Ambientes;
- Deploy;
- Observabilidade;
- Limitações conhecidas.

## docs/SECURITY.md

Deverá conter:

- Threat model;
- Autenticação;
- Autorização;
- Matriz de permissões;
- Privacidade;
- Proteção de votos;
- Segurança realtime;
- Proteção de arquivos;
- Rate limiting;
- Retenção;
- Resposta a incidentes;
- Testes de segurança.

## docs/adr/

Registre decisões arquiteturais relevantes utilizando ADRs.

Cada ADR deverá possuir:

- Contexto;
- Problema;
- Alternativas;
- Decisão;
- Justificativa;
- Consequências;
- Status;
- Data.

## .env.example

Documente todas as variáveis necessárias, sem incluir credenciais reais.

Mantenha a documentação sincronizada com a implementação.

---

# 31. Qualidade de código e testes

Utilize TypeScript strict.

Evite:

- any desnecessário;
- Duplicação;
- Acoplamento excessivo;
- Componentes gigantes;
- Funções com responsabilidades excessivas;
- Dependências circulares;
- Abstrações prematuras;
- Código morto;
- Comentários que apenas repetem o código.

Prefira:

- Nomes expressivos;
- Tipagem consistente;
- Validação explícita;
- Tratamento adequado de erros;
- Componentes reutilizáveis;
- Separação de responsabilidades;
- Código testável;
- Regras de negócio centralizadas.

## 31.1. Testes unitários

Priorize:

- Regras de votação;
- Criação de matches;
- Transições de estados;
- Cálculo de afinidade;
- Conquistas;
- Convites;
- Autorização;
- Validações.

## 31.2. Testes de integração

Priorize:

- Prisma;
- Transações;
- Better Auth;
- Persistência;
- Integrações;
- Outbox;
- Concorrência;
- Isolamento entre órbitas.

## 31.3. Testes E2E

Cubra fluxos como:

- Cadastro;
- Login;
- Onboarding;
- Criação de órbita;
- Aceitação de convite;
- Exploração de conteúdo;
- Votação de duas pessoas;
- Match;
- Chat;
- Planejamento;
- Encerramento de vínculo;
- Exclusão de conta.

Utilize contextos de navegador independentes para testar interações entre dois usuários.

## 31.4. CI

Configure verificações automatizadas para:

- Instalação reproduzível;
- Lint;
- Type checking;
- Testes;
- Build;
- Validação de migrations;
- Verificações de segurança aplicáveis.

Não ignore testes falhando para concluir uma fase.

---

# 32. Roadmap aprovado

## Fase 00 — Foundation

Objetivo: estabelecer as bases criativas, funcionais e técnicas.

Entregáveis:

- Product specification;
- Planejamento;
- Arquitetura;
- Modelagem conceitual;
- Design system;
- Propostas de lettering;
- Propostas de mascotes;
- Propostas de nomes dos mascotes;
- Light Mode;
- Dark Mode;
- Protótipo interativo;
- Estratégia de segurança;
- Estratégia de infraestrutura;
- Documentação inicial.

Não iniciar a implementação funcional antes da aprovação desta fase.

## Fase 01 — First Orbit

Objetivo: implementar identidade, contas e conexões.

Entregáveis:

- Landing page;
- Autenticação;
- Perfil;
- Onboarding;
- Convites;
- Órbitas;
- Configurações;
- Segurança inicial.

## Fase 02 — Discover Together

Objetivo: implementar a experiência central.

Entregáveis:

- Integração TMDB;
- Universo Friends;
- Catálogo;
- Filtros;
- Cards;
- Swipe;
- Votos;
- Lista de indecisões;
- Revisão de votos;
- Matches;
- Celebrações.

## Fase 03 — Shared Universe

Objetivo: implementar experiências compartilhadas.

Entregáveis:

- Chat;
- Ably;
- Cards de match;
- Wishlist;
- Histórico;
- Planejamento;
- Notificações;
- Lembretes;
- Consistência de eventos.

## Fase 04 — Cosmic Experience

Objetivo: fortalecer a personalidade do produto.

Entregáveis:

- Planeta pessoal;
- Constelações;
- Conquistas;
- Colecionáveis;
- Estatísticas de afinidade;
- Roleta;
- Sons opcionais;
- Easter eggs;
- Animações complementares.

## Fase 05 — Infinite Worlds

Objetivo: permitir expansão e gerenciamento.

Entregáveis:

- Universos personalizados;
- Estrutura dinâmica de categorias;
- Gerenciamento de conteúdos;
- Painel administrativo completo;
- Métricas;
- Moderação;
- Monitoramento operacional.

## Fase 06 — Ready for Launch

Objetivo: preparar o lançamento público.

Entregáveis:

- PWA;
- Auditoria de segurança;
- Testes E2E;
- Testes de acessibilidade;
- Otimização de performance;
- Revisão de privacidade;
- Validação dos provedores;
- Configuração de e-mails;
- Estratégia de backup;
- Deploy;
- Verificação pós-deploy.

A primeira versão pública deverá ser disponibilizada somente após aprovação desta fase.

## Fase 07 — Beyond the Orbit

Objetivo: evolução futura.

As funcionalidades desta fase deverão permanecer documentadas, mas não deverão ser implementadas na primeira versão.

---

# 33. Funcionalidades futuras aprovadas

## 33.1. Será que você me conhece?

Modo de jogo no qual uma pessoa tenta adivinhar as preferências da outra.

Qualquer revelação de respostas privadas deverá depender de consentimento explícito.

## 33.2. Cápsula do tempo

Experiência para registrar e revisitar memórias compartilhadas.

## 33.3. Orbitu Wrapped

Retrospectivas mensais e anuais.

As retrospectivas deverão respeitar a privacidade dos votos e dos vínculos.

## 33.4. Universo misterioso

Sessões de descoberta com conteúdos secretos preparados pelo outro participante.

Não implemente essas funcionalidades antecipadamente.

Não adicione grupos, rede social pública, marketplace, monetização ou funcionalidades de namoro sem uma nova aprovação.

---

# 34. Critérios mínimos para lançamento

Antes da publicação pública, valide que:

- A identidade visual está aprovada;
- Os mascotes estão aprovados;
- Light Mode e Dark Mode estão funcionais;
- A aplicação está responsiva;
- A autenticação está funcional;
- A verificação de e-mail está funcional;
- O MFA administrativo está funcional;
- As órbitas estão isoladas;
- Os convites estão protegidos;
- Os votos permanecem privados;
- Os matches são transacionais;
- O chat possui persistência;
- Os canais realtime estão protegidos;
- As notificações respeitam preferências;
- O encerramento de vínculos revoga acessos;
- A exclusão de conta está implementada;
- Os uploads estão protegidos;
- A integração TMDB está regularizada;
- Os termos dos provedores foram revisados;
- As franquias gratuitas foram verificadas;
- Os testes críticos estão passando;
- A documentação está atualizada;
- A acessibilidade foi avaliada;
- A performance foi avaliada;
- O deploy foi validado;
- Os procedimentos de recuperação estão documentados;
- Não existem vulnerabilidades críticas conhecidas sem tratamento;
- Não existem funcionalidades simuladas apresentadas como definitivas.

---

# 35. Formato das entregas

Durante o desenvolvimento, apresente cada entrega utilizando a seguinte estrutura:

1. Objetivo da etapa;
2. Contexto;
3. Decisões tomadas;
4. Alternativas avaliadas;
5. Implementação realizada;
6. Arquivos criados ou alterados;
7. Testes executados;
8. Resultados;
9. Riscos e limitações;
10. Pendências;
11. Próximos passos;
12. Solicitação de aprovação.

Quando houver alterações visuais, apresente demonstrações, screenshots ou protótipos sempre que possível.

Quando houver alterações arquiteturais, apresente diagramas e justificativas.

Quando houver comandos que eu precise executar, explique:

- O que o comando faz;
- Onde executá-lo;
- Pré-requisitos;
- Resultado esperado;
- Possíveis riscos.

Não execute operações destrutivas ou alterações em serviços externos sem minha autorização.

---

# 36. Sua primeira resposta

Não comece imediatamente a desenvolver o aplicativo completo.

Não instale todas as dependências.

Não crie o schema definitivo do banco.

Não configure serviços externos.

Não publique nada.

Sua primeira resposta deverá iniciar exclusivamente a Fase 00 — Foundation.

Quero que você apresente:

## A. Compreensão do produto

Explique sua compreensão do Orbitu, seus diferenciais e a experiência que estamos tentando construir.

Identifique inconsistências ou lacunas reais, sem repetir perguntas já respondidas.

## B. Planejamento da Foundation

Apresente a ordem das atividades da primeira fase.

Defina entregáveis e critérios de aceite.

## C. Direção criativa

Apresente sua interpretação da identidade Cosmic Pop.

Preserve a paleta aprovada.

Apresente alternativas de refinamento visual sem substituir a direção artística.

## D. Identidade da marca

Proponha um processo para desenvolver:

- Lettering;
- Símbolo;
- Mascotes;
- Nomes dos mascotes;
- Expressões;
- Ilustrações;
- Motion design;
- Light Mode;
- Dark Mode.

## E. Experiência do usuário

Apresente uma proposta de:

- Mapa de navegação;
- Arquitetura de informação;
- Jornada principal;
- Telas essenciais;
- Fluxos mobile e desktop.

## F. Arquitetura

Apresente uma proposta arquitetural inicial coerente com a stack aprovada.

Identifique dependências, riscos e decisões técnicas ainda necessárias.

Não altere a stack principal.

## G. Próximo passo criativo

Proponha a primeira atividade prática de criação.

Minha preferência é começar pela identidade visual e pelo protótipo da experiência de descoberta, antes de desenvolver funcionalidades reais.

Faça perguntas somente quando forem relevantes para essa etapa.

Não apresente um novo questionário extenso sobre decisões já tomadas.

## H. Aprovação

Aguarde minha aprovação antes de iniciar a próxima atividade.

---

# 37. Diretriz final

Quero que o Orbitu seja um produto que tenha alma.

Quero abrir o aplicativo e perceber imediatamente que ele possui uma identidade própria.

Quero que os mascotes sejam memoráveis.

Quero que as animações surpreendam.

Quero que cada match seja uma pequena celebração.

Quero que a experiência seja divertida sem deixar de ser intuitiva.

Quero que o projeto seja tecnicamente sólido, seguro, sustentável e preparado para evoluir.

Não quero que a velocidade de desenvolvimento comprometa a qualidade.

Não quero que decisões criativas importantes sejam tomadas sem minha participação.

Construa o Orbitu comigo, etapa por etapa.

**Orbitu — Dois mundos. Infinitas descobertas.**

Comece agora pela Fase 00 — Foundation.
