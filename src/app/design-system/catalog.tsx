'use client'

import { useState } from 'react'
import { Button, VoteButton, type VoteChoice } from '@/ui/button'
import { ChatBubble, ContentCard, MatchRow, SpoilerVeil, type MatchState } from '@/ui/content'
import { Dialog, Notice, Skeleton, useToast } from '@/ui/feedback'
import { Checkbox, RadioGroup, Switch, TextField } from '@/ui/fields'
import { ChatIcon, DiscoverIcon, OursIcon, YouIcon } from '@/ui/icons'
import { Logo } from '@/ui/logo'
import { Mascot } from '@/ui/mascots/mascot'
import type { MascotPose } from '@/ui/mascots/rig'
import { NavBar, OrbitChip } from '@/ui/navigation'
import type { ThemePreference } from '@/ui/theme'
import { ThemeControl } from '@/ui/theme-control'
import type { ContrastRow } from './contrast'
import { FictionalArt } from '../fictional-art'
import EPISODES from '../fictional-episodes.json'

// Catálogo interno: textos ficam aqui, fora do i18n, porque nenhum usuário os vê.
const CODE = 'ORB-7K4M-Q2XP'
const VOTES: [VoteChoice, string][] = [
  ['no', 'Não curtir'],
  ['maybe', 'Talvez'],
  ['like', 'Curtir'],
]
const ROWS: [MatchState, string, number][] = [
  ['pending', 'Pendente', 1],
  ['planned', 'Planejado para sexta, 20h', 3],
  ['completed', 'Realizado', 4],
  ['inactive', 'Inativo', 5],
]
const NAV = [
  { id: 'discover', label: 'Descobrir', icon: DiscoverIcon },
  { id: 'ours', label: 'Nossos', icon: OursIcon },
  { id: 'chat', label: 'Chat', icon: ChatIcon },
  { id: 'you', label: 'Você', icon: YouIcon },
]
const COPY = [
  ['Primeiro acesso', 'Bora descobrir algo juntos?', 'Bem-vindo(a) à nossa plataforma!'],
  ['Dúvida no voto', 'Houston, temos uma indecisão.', 'Voto "Talvez" registrado com sucesso.'],
  ['Match desativado', 'Este match não está mais ativo.', 'Lia mudou de ideia.'],
  [
    'Notificação na tela bloqueada',
    'Tem novidade na sua órbita.',
    'Deu match: O da mala trocada, com Lia',
  ],
  [
    'Convite expirado',
    'Este convite expirou. Peça um novo para quem convidou você.',
    'Ops! Esse cometa já passou.',
  ],
  [
    'Excluir conta',
    'Excluir sua conta apaga seus dados. Essa ação não pode ser desfeita.',
    'Vai mesmo abandonar a galáxia?',
  ],
] as const
const RHYTHMS = {
  touch: {
    duration: 160,
    frames: [{ transform: 'scale(1)' }, { transform: 'scale(.78)' }, { transform: 'scale(1)' }],
  },
  orbit: { duration: 420, frames: [{ transform: 'translateX(-190px)' }, { transform: 'none' }] },
  bigbang: {
    duration: 640,
    frames: [
      { transform: 'scale(0) rotate(-60deg)' },
      { transform: 'scale(1.7,1.3)', offset: 0.55 },
      { transform: 'none' },
    ],
  },
}

const decimal = (value: number) => value.toFixed(1).replace('.', ',')
const checkCode = (value: string) =>
  value.trim() && !/^ORB-?[0-9A-HJKMNP-TV-Z]{4}-?[0-9A-HJKMNP-TV-Z]{4}$/i.test(value.trim())
    ? `Esse código não está completo. Confira se ele se parece com ${CODE}.`
    : undefined

const Art = ({ index }: { index: number }) => <FictionalArt svg={EPISODES[index]!.art} />

type CatalogProps = { contrast: ContrastRow[]; theme: ThemePreference }

export const Catalog = (props: CatalogProps) => (
  <>
    <Pieces {...props} />
  </>
)

function Pieces({ contrast, theme }: CatalogProps) {
  const toast = useToast()
  const [pose, setPose] = useState<MascotPose>('idle')
  const [creating, setCreating] = useState(false)
  const [ending, setEnding] = useState(false)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string>()
  const [alerts, setAlerts] = useState(true)
  const [spoilers, setSpoilers] = useState(false)
  const [tab, setTab] = useState('discover')

  const createInvite = () => {
    setCreating(true)
    setTimeout(() => {
      setCreating(false)
      toast('Convite de exemplo criado.')
    }, 1400)
  }
  const copyCode = () =>
    navigator.clipboard.writeText(CODE).then(
      () => toast('Código copiado.'),
      () => toast(`O navegador não permitiu copiar. O código é ${CODE}.`),
    )
  const play = (rhythm: keyof typeof RHYTHMS, button: HTMLElement) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { frames, duration } = RHYTHMS[rhythm]
    button
      .querySelector('.ball')
      ?.animate(frames, { duration, easing: 'cubic-bezier(.3,1.5,.5,1)' })
    if (rhythm === 'bigbang') {
      setPose('match')
      setTimeout(() => setPose('idle'), 1800)
    }
  }

  return (
    <div className="catalog">
      <header className="top">
        <div className="in">
          <Logo className="logo" />
          <nav aria-label="Seções">
            <a href="#cor">Cor</a>
            <a href="#tipo">Tipo</a>
            <a href="#pecas">Peças</a>
            <a href="#ritmo">Ritmo</a>
            <a href="#voz">Voz</a>
          </nav>
          <ThemeControl initial={theme} />
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="in">
            <div>
              <h1>As peças do universo</h1>
              <p>
                Tudo o que as telas do Orbitu vão usar, nos dois temas. Os componentes desta página
                respondem de verdade; os dados são de exemplo.
              </p>
            </div>
            <div className="duo">
              <Mascot kind="planet" pose={pose} />
              <Mascot kind="star" pose={pose} />
            </div>
          </div>
        </div>

        <section id="cor">
          <div className="in">
            <h2>Cor é superfície, tinta é leitura</h2>
            <p className="lead">
              As cores vivas preenchem formas. Textos e contornos usam sempre a tinta do tema. Coral
              chama para a ação, amarelo marca, lavanda acompanha.
            </p>
            <div className="colors">
              <div style={{ background: 'var(--palette-cosmic-cream)' }}>
                <b>Cosmic Cream</b>#F8EFDC
              </div>
              <div style={{ background: 'var(--palette-meteor-coral)' }}>
                <b>Meteor Coral</b>#FF7656
              </div>
              <div style={{ background: 'var(--palette-orbit-lavender)' }}>
                <b>Orbit Lavender</b>#B7A1ED
              </div>
              <div style={{ background: 'var(--palette-stellar-yellow)' }}>
                <b>Stellar Yellow</b>#FBCB48
              </div>
              <div style={{ background: 'var(--palette-deep-cosmos)' }}>
                <b>Deep Cosmos</b>#282139
              </div>
            </div>
            <div className="scroll" tabIndex={0} role="region" aria-label="Tabela de contraste">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Uso</th>
                    <th scope="col">Mínimo</th>
                    <th scope="col">Cosmic Day</th>
                    <th scope="col">Cosmic Night</th>
                  </tr>
                </thead>
                <tbody>
                  {contrast.map((row) => (
                    <tr key={row.use}>
                      <th scope="row" style={{ fontWeight: 500 }}>
                        {row.use}
                      </th>
                      <td>{String(row.min).replace('.', ',')}:1</td>
                      {[row.day, row.night].map((cell, i) => (
                        <td key={i}>
                          <span className="chip" style={{ color: cell.fg, background: cell.bg }}>
                            {decimal(cell.ratio)}:1
                          </span>{' '}
                          {cell.passes ? 'passa' : <b>reprova</b>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tipo">
          <div className="in">
            <h2>Um fala alto, outro explica</h2>
            <p className="lead">
              Bricolage Grotesque, peso 800, para títulos. DM Sans para todo o resto. Texto de
              leitura nunca fica abaixo de 14 px.
            </p>
            <div className="type">
              <div>
                <p style={{ fontSize: 'var(--text-hero)' }}>Deu match</p>
                <p>Abertura, até 102 px</p>
              </div>
              <div>
                <p style={{ fontSize: 'var(--text-heading)' }}>O universo é de vocês</p>
                <p>Seção, 32 a 54 px</p>
              </div>
              <div>
                <p style={{ fontSize: 'var(--text-title)' }}>O da mala trocada</p>
                <p>Card, 26 px</p>
              </div>
              <div>
                <p style={{ font: '400 var(--text-md)/1.5 var(--font-text)', letterSpacing: 0 }}>
                  A viagem dos sonhos começa com a bagagem de um mágico profissional.
                </p>
                <p>Texto, 17 px</p>
              </div>
              <div>
                <p
                  style={{
                    font: '400 var(--text-sm)/1.5 var(--font-text)',
                    letterSpacing: 0,
                    color: 'var(--color-text-muted)',
                  }}
                >
                  O código expira em 24 horas.
                </p>
                <p>Apoio, 14 px</p>
              </div>
            </div>
          </div>
        </section>

        <section id="pecas">
          <div className="in">
            <h2>Peças para montar telas</h2>
            <p className="lead">
              Contorno grosso indica que algo é um objeto. Sombra sólida fica para o que é mais
              importante tocar. Se tudo tem sombra, nada se destaca.
            </p>
            <div className="parts">
              <div className="w7">
                <h3>Botões</h3>
                <p>Uma ação principal por tela. O nome do botão diz o que acontece.</p>
                <div className="stack">
                  <div className="flow">
                    <Button variant="primary" busy={creating} onClick={createInvite}>
                      {creating ? 'Criando convite…' : 'Criar convite'}
                    </Button>
                    <Button onClick={copyCode}>Copiar código</Button>
                    <Button
                      variant="quiet"
                      onClick={() => toast('Tudo bem. O convite continua em Órbitas.')}
                    >
                      Agora não
                    </Button>
                  </div>
                  <div className="flow">
                    <Button variant="danger" onClick={() => setEnding(true)}>
                      Encerrar órbita
                    </Button>
                    <Button variant="primary" disabled>
                      Indisponível
                    </Button>
                  </div>
                </div>
              </div>
              <div className="w5">
                <h3>Votos</h3>
                <p>Forma, ícone e posição diferem, então a cor não trabalha sozinha.</p>
                <div className="flow">
                  {VOTES.map(([choice, label]) => (
                    <VoteButton
                      key={choice}
                      choice={choice}
                      label={label}
                      onClick={() => {
                        setPose(choice)
                        toast(`Você tocou em ${label}.`)
                      }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3>Campos</h3>
                <p>O erro aparece ao sair do campo e diz como resolver.</p>
                <TextField
                  label="Código do convite"
                  autoComplete="off"
                  placeholder={CODE}
                  hint={`Letras e números, como ${CODE}.`}
                  value={code}
                  error={codeError}
                  onChange={(event) => {
                    setCode(event.target.value)
                    if (codeError) setCodeError(checkCode(event.target.value))
                  }}
                  onBlur={() => setCodeError(checkCode(code))}
                />
              </div>
              <div>
                <h3>Preferências</h3>
                <p>Mudam na hora, sem botão de salvar.</p>
                <Switch label="Avisar quando der match" checked={alerts} onChange={setAlerts} />
                <Switch
                  label="Esconder possíveis spoilers"
                  checked={spoilers}
                  onChange={setSpoilers}
                />
              </div>
              <div>
                <h3>Escolhas em formulário</h3>
                <p>Só valem depois de enviar.</p>
                <RadioGroup
                  name="catalogo"
                  label="Tipo de vínculo"
                  options={['Casal', 'Amizade'].map((label) => ({ value: label, label }))}
                />
                <Checkbox>Tenho 18 anos ou mais</Checkbox>
              </div>
              <div>
                <h3>Card de conteúdo</h3>
                <p>Ligue “Esconder possíveis spoilers” para ver a versão coberta.</p>
                <ContentCard
                  art={spoilers ? <SpoilerVeil label="Imagem escondida" /> : <Art index={2} />}
                  tag="Temporada 1, episódio 3"
                  title={EPISODES[2]!.title}
                >
                  <p>{spoilers ? 'Sinopse escondida para evitar spoilers.' : EPISODES[2]!.text}</p>
                </ContentCard>
              </div>
              <div>
                <h3>Matches e seus estados</h3>
                <p>
                  Cada estado tem um desenho próprio. O inativo nunca explica de quem partiu a
                  mudança.
                </p>
                <div>
                  {ROWS.map(([state, label, index]) => (
                    <MatchRow
                      key={state}
                      state={state}
                      stateLabel={label}
                      title={EPISODES[index]!.title}
                      art={<Art index={index} />}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3>Avisos</h3>
                <p>Dizem o que houve e o que fazer.</p>
                <div className="stack">
                  <Notice tone="danger" title="Não conseguimos registrar seu voto.">
                    Confira sua conexão e vote de novo.
                  </Notice>
                  <Notice tone="success" title="E-mail confirmado.">
                    Agora você já pode criar sua primeira órbita.
                  </Notice>
                </div>
              </div>
              <div>
                <h3>Conversa</h3>
                <p>A própria mensagem muda de lado e de cor. Falhas oferecem nova tentativa.</p>
                <div className="chat">
                  <ChatBubble>A gente precisa falar daquela mala</ChatBubble>
                  <ChatBubble mine>Sexta, com pipoca?</ChatBubble>
                  <span className="hint">Enviada às 20h14</span>
                </div>
              </div>
              <div>
                <h3>Tela vazia</h3>
                <p>Convida para a próxima ação.</p>
                <div className="empty">
                  <div className="duo">
                    <Mascot kind="planet" pose="maybe" />
                    <Mascot kind="star" pose="maybe" />
                  </div>
                  <h4 style={{ fontSize: '1.5rem' }}>Ainda não rolou uma conexão cósmica</h4>
                  <p>Os matches da órbita aparecem aqui.</p>
                  <a className="btn" href="#pecas">
                    Descobrir episódios
                  </a>
                </div>
              </div>
              <div>
                <h3>Carregando</h3>
                <p>Guarda o lugar do conteúdo e evita saltos na tela.</p>
                <Skeleton label="Carregando episódios" />
              </div>
              <div className="w7">
                <h3>Navegação</h3>
                <p>Quatro destinos no celular. No desktop, a mesma lista vira lateral.</p>
                <NavBar label="Exemplo de navegação" items={NAV} current={tab} onSelect={setTab} />
              </div>
              <div className="w5">
                <h3>Órbita ativa</h3>
                <p>Sempre visível ao votar, para ninguém votar na órbita errada.</p>
                <OrbitChip
                  label="Você e Lia"
                  people={[
                    { name: 'Téo', avatar: 'rocket' },
                    { name: 'Lia', avatar: null },
                  ]}
                />
              </div>
            </div>
          </div>
        </section>

        <section id="ritmo">
          <div className="in">
            <h2>Três ritmos, uma física</h2>
            <p className="lead">
              Toque em cada um. Com movimento reduzido no sistema, as mudanças são imediatas e
              nenhuma informação se perde.
            </p>
            <div className="rhythms">
              <button
                className="rhythm"
                type="button"
                onClick={(event) => play('touch', event.currentTarget)}
              >
                <span className="room">
                  <span className="ball"></span>
                </span>
                <b>Toque</b>
                <span>160 ms. Botões, votos e chaves. Responde antes de a pessoa pensar.</span>
              </button>
              <button
                className="rhythm"
                type="button"
                onClick={(event) => play('orbit', event.currentTarget)}
              >
                <span className="room">
                  <span className="ball"></span>
                </span>
                <b>Órbita</b>
                <span>420 ms. Cards, telas e painéis. Chega, passa um pouco e volta.</span>
              </button>
              <button
                className="rhythm"
                type="button"
                onClick={(event) => play('bigbang', event.currentTarget)}
              >
                <span className="room">
                  <span className="ball"></span>
                </span>
                <b>Big bang</b>
                <span>640 ms. Só para match e conquista. Se aparecer todo dia, perde a graça.</span>
              </button>
            </div>
          </div>
        </section>

        <section id="voz">
          <div className="in">
            <h2>Humor tem hora</h2>
            <p className="lead">
              O Planeta se empolga, a Estrela ironiza e a interface informa. Quando há perda,
              segurança ou privacidade em jogo, só a interface fala.
            </p>
            <div className="copy">
              {COPY.map(([situation, yes, no]) => (
                <div key={situation}>
                  <h3>{situation}</h3>
                  <p>
                    <b>Assim</b>
                    <br />
                    {yes}
                  </p>
                  <p className="no">
                    <b>Assim não</b>
                    <br />
                    {no}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Dialog
        open={ending}
        title="Encerrar a órbita com Lia?"
        onClose={() => setEnding(false)}
        actions={
          <>
            <Button autoFocus onClick={() => setEnding(false)}>
              Manter órbita
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setEnding(false)
                toast('Órbita de exemplo encerrada.')
              }}
            >
              Encerrar órbita
            </Button>
          </>
        }
      >
        <p>
          O chat, os matches e os planos deixam de ficar acessíveis para vocês dois. Novos votos e
          mensagens ficam bloqueados.
        </p>
      </Dialog>
    </div>
  )
}
