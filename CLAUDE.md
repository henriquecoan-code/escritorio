# Instruções para o Claude neste projeto

## README sempre atualizado (obrigatório)

O [README.md](README.md) é o mapa do projeto: estrutura, módulos, coleções do Firestore, regras, testes e o **Histórico de melhorias**. Leia-o antes de mexer no projeto.

**Toda alteração no projeto atualiza o README no mesmo trabalho**, antes de dar a tarefa por concluída:

1. Atualize a seção do módulo afetado (Comercial, Relacionamento, Financeiro, Administração, regras, testes…) para descrever o comportamento atual — não só acrescente, corrija o que ficou desatualizado.
2. Se um arquivo foi criado, removido ou renomeado, atualize a árvore em **Estrutura**.
3. Registre o trabalho em **Histórico de melhorias**, na entrada do mês/branch atual (crie uma se não existir), no topo da seção.
4. Mudou `firestore.rules`? Diga no README que é preciso publicar: `firebase deploy --only firestore:rules`.

## Layout dos painéis

Nos dashboards, cada linha tem **2 tabelas/painéis de mesma largura** (`grid2` = `1fr 1fr`). Não deixe painel sozinho em largura total nem colunas desiguais; reorganize as linhas.

## Idioma

A interface e a documentação são em português do Brasil.
