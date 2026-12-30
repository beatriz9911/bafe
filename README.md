# Bateria de testes cognitivos

Painel web com seis testes cognitivos para pesquisa: **Go / No-Go**, **Task Switching** e **Span**, cada um nas versões visual e auditiva. O participante faz tudo em sequência, no navegador, e cada resultado é enviado em CSV por e-mail.

## Os testes

Eles aparecem nesta ordem, e cada um só é liberado quando o anterior termina. Todos têm instruções e treino antes da parte oficial.

| Teste                   | O que o participante faz                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| Go / No-Go Visual       | Pressiona a barra de espaço no círculo azul e não responde ao laranja                                  |
| Go / No-Go Auditivo     | Pressiona a barra de espaço a cada palavra ouvida, menos em "sim"                                      |
| Task Switching Visual   | Classifica alimentos com as teclas A e L, por temperatura, por sabor e alternando entre as duas regras |
| Task Switching Auditivo | Classifica números ouvidos com A e L: par ou ímpar, menor ou maior que 5, e alternando conforme a voz  |
| Span Visual             | Repete a sequência de quadrados que piscaram, na ordem direta e depois na inversa                      |
| Span Auditivo           | Digita a sequência de números que ouviu, na ordem direta e depois na inversa                           |

## Como rodar

É preciso ter o [Node.js](https://nodejs.org) 22 (a partir da 22.13) ou 24.

```bash
git clone https://github.com/beatriz9911/bafe.git
cd bafe
npm install
cp .env.example .env.local
npm run dev
```

Depois, abra <http://localhost:3000>.

### Envio dos resultados

O envio usa o [Resend](https://resend.com). Preencha no `.env.local` ou nas variáveis de ambiente da hospedagem:

| Variável             | Para que serve                                                                        |
| -------------------- | ------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`     | Chave da conta no Resend                                                              |
| `RESULTS_EMAIL_TO`   | E-mail que recebe os resultados                                                       |
| `RESULTS_EMAIL_FROM` | Opcional. Remetente em domínio verificado; sem ela, é usado o `onboarding@resend.dev` |

Sem a chave, os testes funcionam, mas os resultados ficam guardados no navegador como não enviados.

## Durante a aplicação

- **Identificação:** o painel pede o ID do participante. Use um código, não o nome da pessoa.
- **Som:** os testes auditivos começam com uma verificação do áudio. Prefira fones de ouvido.
- **Teclado:** use um computador com teclado físico.
- **Interromper:** digite `0001`. As respostas oficiais já dadas são enviadas; durante o treino, nada é registrado.
- **Falha no envio:** o resultado fica salvo no navegador e o envio é repetido. O painel também mostra os botões **Reenviar** e **Baixar CSV**.
- **Conferir sem participante:** o ID `admin` libera todos os testes, tira as esperas e não guarda nem envia nada.

## Resultados

Cada teste gera um arquivo CSV separado por ponto e vírgula, só com a parte oficial.

| Teste                   | Colunas                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Go / No-Go Visual       | `indice`, `tipo_estimulo`, `tempo_reacao_ms`, `status`, `estimativa_tempo_min`                                       |
| Go / No-Go Auditivo     | `indice`, `palavra`, `tipo`, `pressionou`, `tempo_reacao_ms`, `status`                                               |
| Task Switching Visual   | `indice_trial`, `etapa`, `palavra`, `criterio`, `eh_troca`, `tempo_reacao_ms`, `numero_erros`, `tecla_correta`       |
| Task Switching Auditivo | `indice`, `etapa`, `numero`, `voz`, `tarefa`, `tempo_reacao_ms`, `numero_erros`, `eh_troca`, `tempo_desde_inicio_ms` |
| Span Visual             | `etapa`, `span`, `sequencia_esperada`, `resposta_usuario`, `acertou`                                                 |
| Span Auditivo           | `etapa`, `span`, `sequencia_apresentada`, `resposta_usuario`, `acertou`                                              |

- **`status` no Go / No-Go:** `A` é acerto, `O` é omissão, `E` é resposta quando não devia e `OK` é não responder quando não devia.
- **`tempo_reacao_ms` no Task Switching Auditivo:** conta a partir do fim do áudio e fica negativo se a resposta vier antes. `tempo_desde_inicio_ms` conta a partir do início do áudio.
- **`estimativa_tempo_min`:** fica sempre vazia; existe só para manter o formato do arquivo.

## Código

Feito com Next.js, React e TypeScript.

| Pasta            | Conteúdo                                                |
| ---------------- | ------------------------------------------------------- |
| `src/battery`    | Textos, tempos e sequências de estímulos de cada teste  |
| `src/core`       | Regras das tarefas, áudio e medição do tempo, sem React |
| `src/session`    | Participante atual e entrega dos resultados             |
| `src/components` | Telas do painel e dos testes                            |
| `src/app`        | Página e rota que envia os e-mails                      |
| `tests`          | Testes automáticos                                      |

```bash
npm test
npm run build
npm run lint
```

## Origem dos testes

Este painel reúne e reescreve seis sites publicados por [jesjayc](https://github.com/jesjayc), de onde vieram os testes, as imagens e os áudios. Eles começaram em repositórios de [rodolfo-brand](https://github.com/rodolfo-brand) e também tiveram contribuições de [otaviojacobi](https://github.com/otaviojacobi) e [beatriz9911](https://github.com/beatriz9911):

- [Go / No-Go Visual](https://github.com/jesjayc/go-nogo-visual)
- [Go / No-Go Auditivo](https://github.com/jesjayc/go-nogo-auditivo)
- [Task Switching Visual](https://github.com/jesjayc/task-switching-visual)
- [Task Switching Auditivo](https://github.com/jesjayc/task-switching-auditivo)
- [Span Visual](https://github.com/jesjayc/span-visual)
- [Span Auditivo](https://github.com/jesjayc/span-auditivo)
