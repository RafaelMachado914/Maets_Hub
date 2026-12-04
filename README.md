# Maets HUB — Biblioteca de jogos

Aplicação web full stack para cadastrar e organizar uma biblioteca pessoal de jogos.

## Funcionalidades

- Cadastro, listagem, edição e exclusão de jogos (CRUD).
- Upload opcional de capa (JPG, JPEG, PNG ou WEBP).
- Upload opcional de arquivo compactado ZIP ou RAR, com link para download.
- Gênero selecionável e plataforma (PlayStation, Xbox, Nintendo ou PC).
- Avaliação de 1 a 5 estrelas.
- Pesquisa por nome, gênero ou plataforma e filtro de plataforma.
- Interface responsiva, HTML semântico e controles acessíveis por teclado.

## Tecnologias

HTML5, CSS3, JavaScript ES6+, Fetch API, Node.js, Express.js, Multer e MySQL (via XAMPP).

## Requisitos

- Node.js e NPM instalados.
- XAMPP com MySQL/MariaDB. O usuário configurado precisa ter permissão para criar bancos e tabelas.
- Navegador atualizado.

## Como executar

1. Abra o XAMPP e clique em **Start** somente na linha **MySQL**. O Apache e o phpMyAdmin não são necessários.
2. Abra a pasta `maets-hub/backend` no terminal. No Windows, você pode abrir essa pasta no Explorador de Arquivos, clicar na barra de endereço, digitar `powershell` e pressionar Enter.
3. Instale as dependências (somente na primeira vez):

   ```bash
   npm install
   ```

4. (Opcional) Confira o arquivo `.env`. No XAMPP padrão, normalmente basta usar `DB_USER=root` e deixar `DB_PASSWORD` vazio. Se não existir um arquivo `.env`, copie `.env.example` e renomeie a cópia para `.env`.
5. Inicie o projeto:

   ```bash
   npm start
   ```

6. Na primeira inicialização, o sistema cria automaticamente o banco `maets_hub` e a tabela `games`. Não é necessário abrir o phpMyAdmin nem importar o arquivo SQL.
7. Acesse `http://localhost:3000` no navegador.

## Estrutura

```text
maets-hub/
├── backend/
│   ├── sql/maets_hub.sql
│   ├── uploads/
│   │   ├── images/
│   │   └── games/
│   ├── database.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```

## API REST

| Método | Rota | Ação |
|---|---|---|
| GET | `/api/games` | Listar e pesquisar |
| GET | `/api/games/:id` | Consultar um jogo |
| POST | `/api/games` | Cadastrar |
| PUT | `/api/games/:id` | Atualizar |
| DELETE | `/api/games/:id` | Excluir |

As rotas de criação e atualização recebem `multipart/form-data` para permitir os uploads. A listagem e as respostas da API utilizam JSON.

## Banco de dados e arquivos

O MySQL guarda os dados textuais, avaliação e caminhos dos arquivos. As imagens e os arquivos compactados ficam em `backend/uploads`. Faça backup dessa pasta junto com o banco de dados para preservar a biblioteca.

O limite de envio configurado é de 500 MB por arquivo. Apenas imagens JPG/JPEG/PNG/WEBP e arquivos ZIP/RAR são aceitos. O sistema não executa os arquivos enviados; oferece apenas armazenamento e download.

## Acessibilidade e usabilidade

Foram utilizados elementos semânticos (`header`, `main`, `section`, `footer`, `form`), rótulos associados aos campos, textos alternativos para capas, mensagens de erro, foco visível, contraste visual e layout responsivo. A avaliação inicial pode ser feita com Lighthouse (Accessibility) no Chrome DevTools e navegação por teclado.

## Observações

- A fonte Barlow Condensed e DM Sans são carregadas do Google Fonts; sem internet, o navegador usa fontes substitutas.
- Para uso público na internet, é necessário adicionar autenticação, autorização, proteção contra abuso e armazenamento seguro. Esta versão foi pensada para execução local na atividade acadêmica.
