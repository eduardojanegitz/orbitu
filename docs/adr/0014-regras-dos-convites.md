# ADR 0014: Regras dos convites e do par

- **Status:** Aceita em 17/12/2026
- **Data:** 2026-12-17
- **Complementa:** [ADR 0003](0003-trava-por-orbita.md) e [ADR 0006](0006-autorizacao-no-dominio.md)

## Contexto

As regras aprovadas pedem só o hash do convite no banco, e as telas aprovadas mostram link, QR Code e código sempre que a pessoa volta à órbita pendente. Além disso, algumas disputas acontecem entre duas órbitas diferentes do mesmo par, e a trava da órbita não as alcança.

## Problema e decisão

| Problema | Decisão |
|---|---|
| Um hash não permite mostrar o link de novo | Link e código são calculados com HMAC a partir do id do convite e do segredo do servidor. O banco guarda só hashes, e uma cópia dele não revela convites |
| Dois convites cruzados, aceitos juntos, criariam duas órbitas do mesmo par | Aceite e bloqueio travam também o par. Uma coluna única no banco recusa a segunda órbita ativa |
| Bloqueio no instante de um aceite deixaria uma órbita ativa com alguém bloqueado | A mesma trava do par ordena os dois |
| Outra aba troca o convite guardado no cookie | O aceite informa o convite que estava na tela; se for outro, é recusado |
| Cadastro faria a pessoa perder o convite | Cookie `HttpOnly` de 24 horas, como o link de confirmação de e-mail. Entrar volta à tela do convite, sem aceitá-lo |

## Alternativas

- **Mostrar o link só uma vez:** mais simples, mas contraria as telas aprovadas e gera convites repetidos.
- **Guardar o token cifrado:** mesmo efeito, com mais uma coluna e gestão de chave.
- **Travar a linha das duas pessoas:** funciona, mas faz fila em tudo que muda a conta.

## Consequências

- Trocar o segredo do servidor invalida os convites abertos, que valem no máximo 7 dias.
- Quem tem o link pode recusar sem conta, e isso encerra o convite. É o que a tela "Não conheço essa pessoa" promete.
- O convite encerrado não registra se foi aceito, recusado ou cancelado. Quem convidou vê a mesma mensagem.
- Limites: 10 códigos por hora, 20 órbitas e 20 convites novos por hora, 10 denúncias por dia, por conta.
