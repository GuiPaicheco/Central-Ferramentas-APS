# Central de Ferramentas da APS

Cat�logo de extens�es do Chrome, aplicativos e sistemas web para as equipes da Aten��o Prim�ria � Sa�de de Betim.

## Desenvolvimento

```sh
npm install
npm run dev
npm run build
```

As entradas de demonstra��o ficam em `src/tools.js`. Para publicar uma ferramenta, preencha o nome, a descri��o, a categoria e a URL.

## Vercel

Importe o reposit�rio, selecione o preset Vite e configure `main` como branch de produ��o. O comando de build � `npm run build` e a sa�da � `dist`.


Site publicado: https://dapsbetim.vercel.app

[Acessar Planilha - Painel](https://dapsbetim.vercel.app/ferramentas/01/)

## Login institucional e gest�o de acessos

A Central usa **Entrar com Google**. Ap�s verificar o token e o dom�nio
`betim.mg.gov.br`, o servidor exige um cadastro ativo. A conta inicial
`guilherme.paicheco@betim.mg.gov.br` tem perfil DAPS e administra os acessos.
Ela � protegida contra altera��es pela tela de gest�o.

- **APS** abre as ferramentas marcadas como APS.
- **DAPS** abre todas as ferramentas. Ter perfil DAPS n�o concede administra��o.
- A gest�o permite cadastrar, mudar o perfil, revogar e reativar contas.
- As requisi��es protegidas consultam o cadastro ativo, inclusive por URL direta.
- O acesso aos pr�prios sistemas externos segue as regras de cada sistema.

Em `src/tools.js`, marque cada ferramenta com `audience: 'APS'` ou
`audience: 'DAPS'`. A Planilha - Painel come�a restrita � DAPS e o SGF fica
vis�vel para ambos os perfis no cat�logo. Para novas ferramentas internas,
cadastre o caminho can�nico em `url` e mantenha arquivos exclusivos sob esse
caminho ou vincule seus arquivos de build ao mesmo perfil no middleware.

### Configura��o

1. Execute `supabase/central-access.sql` no projeto Supabase destinado � Central.
2. No Google Cloud, configure um cliente OAuth do tipo **Aplicativo da Web**.
   Adicione a origem do site e a URI exata de redirecionamento, por exemplo
   `https://dapsbetim.vercel.app/api/access?action=login`. Configure tamb�m a
   origem e a URI de homologa��o caso v� testar nesse ambiente.
3. Nas vari�veis da Vercel, configure `GOOGLE_CLIENT_ID`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` (a chave JWT legada do papel `service_role`) e
   `CENTRAL_SESSION_SECRET` (valor aleat�rio com pelo menos 32 bytes).
   Mantenha a chave do Supabase e o segredo de sess�o somente no servidor.
4. Teste em uma URL de homologa��o previamente autorizada no Google Cloud.
   Entre como administradora inicial, cadastre uma conta APS e outra DAPS e
   verifique o cat�logo, a rota direta da Planilha - Painel e a revoga��o.
   Cadastre as contas iniciais antes de ativar o login em produ��o.

Use `vercel dev` para rodar o fluxo de login em desenvolvimento com a fun��o
e o middleware. O Vite isolado s� compila a interface.
