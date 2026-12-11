# Central de Ferramentas da APS

Catálogo de extensões do Chrome, aplicativos e sistemas web para as equipes da Atenção Primária à Saúde de Betim.

## Desenvolvimento

```sh
npm install
npm run dev
npm run build
```

As entradas de demonstração ficam em `src/tools.js`. Para publicar uma ferramenta, preencha o nome, a descrição, a categoria e a URL.

## Vercel

Importe o repositório, selecione o preset Vite e configure `main` como branch de produção. O comando de build é `npm run build` e a saída é `dist`.


Site publicado: https://dapsbetim.vercel.app

[Acessar Planilha - Painel](https://dapsbetim.vercel.app/ferramentas/01/)

## Login institucional e gestão de acessos

A Central usa **Entrar com Google**. Após verificar o token e o domínio
`betim.mg.gov.br`, o servidor exige um cadastro ativo. A conta inicial
`guilherme.paicheco@betim.mg.gov.br` tem perfil DAPS e administra os acessos.
Ela é protegida contra alterações pela tela de gestão.

- **APS** abre as ferramentas marcadas como APS.
- **DAPS** abre todas as ferramentas. Ter perfil DAPS não concede administração.
- A gestão permite cadastrar, mudar o perfil, revogar e reativar contas.
- As requisições protegidas consultam o cadastro ativo, inclusive por URL direta.
- O acesso aos próprios sistemas externos segue as regras de cada sistema.

Em `src/tools.js`, marque cada ferramenta com `audience: 'APS'` ou
`audience: 'DAPS'`. A Planilha – Painel começa restrita à DAPS e o SGF fica
visível para ambos os perfis no catálogo. Para novas ferramentas internas,
cadastre o caminho canônico em `url` e mantenha arquivos exclusivos sob esse
caminho ou vincule seus arquivos de build ao mesmo perfil no middleware.

### Configuração

1. Execute `supabase/central-access.sql` no banco destinado à Central. A migração
   cria o esquema privado `central_aps` e o usuário dedicado `central_aps_app`.
   Configure uma senha para esse usuário e use o host do Transaction pooler
   mostrado em **Connect**. No pooler, o usuário é `central_aps_app.<project-ref>`.
   Use essa conexão na Vercel com TLS e sem instruções preparadas.
2. No Google Cloud, configure um cliente OAuth do tipo **Aplicativo da Web**.
   Adicione a origem exata de cada site habilitado em Origens JavaScript
   autorizadas. O botão usa uma janela do Google e envia a credencial ao
   próprio site. Esse fluxo não exige URI de redirecionamento cadastrada.
3. Nas variáveis da Vercel, configure `GOOGLE_CLIENT_ID`,
   `CENTRAL_DATABASE_URL` (conexão do usuário dedicado) e
   `CENTRAL_SESSION_SECRET` (valor aleatório com pelo menos 32 bytes).
   Mantenha a conexão do banco e o segredo de sessão somente no servidor.
4. Teste em uma URL de homologação previamente autorizada no Google Cloud.
   Entre como administradora inicial, cadastre uma conta APS e outra DAPS e
   verifique o catálogo, a rota direta da Planilha – Painel e a revogação.
   Cadastre as contas iniciais antes de ativar o login em produção.

Use `vercel dev` para rodar o fluxo de login em desenvolvimento com a função
e o middleware. O Vite isolado só compila a interface.
