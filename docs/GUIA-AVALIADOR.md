# Lumini — guia do avaliador

**O que é:** o Lumini ajuda o professor a acompanhar o que a turma aprendeu. O professor envia um PDF,
a IA gera as questões, os alunos respondem pelo celular e o app mostra um **mapa do conhecimento** com o
**domínio estimado** de cada um (não é nota).

Você vai precisar de **um computador** (professor) e **um celular** (aluno), com **duas contas Google
diferentes** (a mesma conta não pode ser professor e aluno na mesma turma).

## 1. Instalar o app do professor

Baixe o instalador da versão **1.1.0** para o seu sistema em **https://github.com/AecioJose189/EdutecApp/releases/tag/v1.1.0**.
Se já tem uma versão anterior, instale por cima.

- **Windows** (`...windows-x64.msi`): abra o arquivo. Se aparecer **"O Windows protegeu o computador"**,
  clique em **Mais informações → Executar assim mesmo**. Não precisa de senha de administrador.
- **macOS** (`...macos-apple-silicon.dmg` para M1/M2/M3...; `...macos-intel.dmg` para Mac Intel): abra o
  `.dmg` e arraste o Lumini para **Aplicativos**. Na primeira vez, clique no Lumini com o **botão direito → Abrir**
  e confirme **Abrir**. No macOS 15 ou mais novo, se não aparecer o botão: **Ajustes do Sistema → Privacidade e
  Segurança → Abrir Mesmo Assim**.
- **Linux (Ubuntu 22.04 ou mais novo)** (`...linux-amd64.deb`): `sudo apt install ./Lumini-1.1.0-linux-amd64.deb` e procure
  "Lumini" no menu de aplicativos.

## 2. Material de teste

Use um PDF de aula seu (até 20 MB).

Na Nova atividade, deixe as **opções padrão** (5 questões, múltipla escolha, dificuldade média). A IA pode
levar **um minuto ou pouco mais** para gerar as questões.

## 3. Roteiro

**No computador (professor)**

1. Abra o Lumini e clique em **Entrar com Google** (o navegador abre; depois de entrar, o Lumini volta sozinho).
2. **Nova turma** → dê um nome e crie.
3. Abra a turma → **Convidar alunos**: aparece um código, um link e um QR.
4. **Nova atividade** → **Material da aula (PDF)** → escolha o PDF → **Gerar atividade**.
5. Confira as questões na **Revisão** → **Publicar para a turma**.
6. Aba **Atividades** → **Abrir sessão em sala**: aparece um QR que muda sozinho (deixe na tela).

**No celular (aluno)** — site **https://lumini-aluno.vercel.app**

7. Abra o **link do convite** (ou leia o QR do convite) e **entre com Google** (outra conta).
8. Leia o **QR da sessão** na tela do professor, responda as questões e envie.
9. Veja o seu **mapa do conhecimento**.

**De volta ao computador**

10. Acompanhe "entraram/enviaram" ao vivo → **Encerrar sessão** → veja o **mapa do conhecimento** da turma
    (✓ consolidado, ~ em desenvolvimento, ! revisar, ? sem dados) e clique nos conceitos.
11. Veja a aba **Estatísticas** e clique em um aluno para abrir o mapa dele.

## 4. Limitações conhecidas

- O site do aluno ainda **não** pede a confiança na resposta nem tem os flashcards: no app do professor essas partes
  aparecem sem dados.
- Questões **abertas** ainda não são corrigidas (não entram no mapa); use múltipla escolha.
- O **feedback com IA** para o aluno fica para a entrega final.
- A IA gratuita às vezes fica sobrecarregada: o app pede para **tentar de novo** (ou gerar menos questões).

## Problemas?

Abra uma issue no GitHub: **https://github.com/AecioJose189/EdutecApp/issues**
