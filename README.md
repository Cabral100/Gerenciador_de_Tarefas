# Gerenciador de Tarefas

Um **aplicativo web de gerenciamento de tarefas** desenvolvido em **JavaScript, HTML e CSS**, com suporte a **autenticação de usuários, quadros Kanban, edição em tempo real, persistência via API e troca de tema (dark/light)**.  

O sistema permite **criar, editar, excluir, arquivar e ordenar tarefas**, além de movimentá-las entre colunas através de **drag-and-drop**.

---

## Funcionalidades

- Autenticação de usuários (registro, login e logout)  
- Persistência de dados via API REST  
- CRUD de tarefas: criar, editar, excluir, arquivar  
- Classificação de tarefas por prioridade e data de entrega  
- Busca em tempo real nas tarefas  
- Ordenação dinâmica por prioridade ou data  
- Drag & Drop estilo Kanban (A Fazer, Em Progresso, Bloqueada, Concluída, Arquivada)  
- Modo claro/escuro com salvamento de preferência no navegador  

---

## Estrutura do Projeto

gerenciador-tarefas ├── index.html ├── style.css ├── script.js └── README.md



---

## Pré-requisitos

- Navegador moderno (Chrome, Firefox, Edge, etc.)
- Node.js instalado (para rodar o backend, se houver)
- Git instalado

---

## Instalação e Uso

### 1. Clone este repositório
```bash
git clone https://github.com/seu-usuario/gerenciador-tarefas.git
cd gerenciador-tarefas

2. Instale as dependências do backend (se houver)
npm install

3. Execute o servidor backend (para autenticação e persistência)
npm start
