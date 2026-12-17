// SVG fixo do repositório, não conteúdo de usuário.
export const FictionalArt = ({ svg }: { svg: string }) => (
  <div className="h-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
)
