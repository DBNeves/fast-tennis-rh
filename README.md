# Portal RH · Fast Tennis Santa Rosa

Portal interno de RH da unidade: documentação dos funcionários, recibos de pagamento, escalas e horas extras.

- **Administrador**: cadastra funcionários, guarda documentos, publica recibos, monta escalas e lança horas extras.
- **Colaborador**: entra com e-mail e senha e vê **só os próprios recibos de pagamento**.

A folha continua sendo calculada pela contabilidade. O portal só guarda e distribui os recibos em PDF.

## Arquitetura

```
Navegador
   |  abre https://dbneves.github.io/fast-tennis-rh/    <- GitHub Pages serve o site
   |  o site fala direto com https://<ID>.supabase.co   <- Supabase: login + banco + arquivos
```

- **GitHub Pages** hospeda o site. O repositório é **público e só tem código**. Nenhum dado de funcionário entra aqui.
- **Supabase** guarda tudo: login, cadastros, escalas, horas extras e os arquivos (recibos e documentos, em pastas privadas).
- As regras de acesso ficam **no banco** (RLS), em `supabase/migrations/0001_init.sql`. Um colaborador não vê o recibo de outro nem que mexa no código do navegador.
- No código vai só a chave **publishable** (pública por natureza). A chave `secret`/`service_role` nunca entra aqui, no chat ou em lugar nenhum.
- O site é escrito em React. O GitHub monta e publica sozinho a cada mudança (`.github/workflows/pages.yml`), e você não precisa instalar nada no computador.
- Custo: zero, nos planos grátis do GitHub e do Supabase.

## Telas

- **Painel**: funcionários ativos, recibos do mês, recibos ainda não abertos, horas extras do mês e próximas escalas.
- **Funcionários**: cadastro (nome, e-mail, cargo, contrato, admissão, desligamento, observações), documentos (contrato, ASO, atestados…) e recibos de cada pessoa.
- **Recibos**: escolha a competência e o tipo e suba o PDF de cada funcionário numa lista só. Mostra quem ainda não abriu.
- **Escalas**: turnos por dia (padrão 07h–12h e 12h–17h), com versão para imprimir.
- **Horas extras**: lançamento manual. No fim do mês, gera o resumo para a contabilidade (texto ou CSV) e marca o mês como enviado.

## Colocar no ar (uma vez)

Regra: **o Daniel cria as contas, digita as senhas e clica nos botões de criar e rodar**. O Claude guia e confere.

### Fase 0: GitHub (repositório público e Pages)
1. No repositório, **Settings > General**, no fim da página (**Danger Zone**): **Change repository visibility > Make public**.
2. **Settings > Pages > Build and deployment > Source**: escolha **GitHub Actions**.
3. Aba **Actions** > **Publicar no GitHub Pages** > **Run workflow**. Em 1 a 2 minutos o site abre em https://dbneves.github.io/fast-tennis-rh/, mostrando "Falta configurar" até a Fase D.

### Fase A: projeto no Supabase
1. supabase.com > **Sign in with GitHub**.
2. **New project** (projeto próprio da Fast Tennis, sem reaproveitar nenhum outro):
   - Nome: `fast-tennis-rh`.
   - Senha do banco: **Generate a password**, copiar e guardar. O site não usa essa senha.
   - Região: **South America (São Paulo)**.
   - Marcar **Enable Data API** e **Enable RLS on new tables automatically**.
   - **Desmarcar** **Grant API access to new tables automatically**. As permissões vão no SQL, tabela por tabela.
3. **Create new project** e esperar o status Healthy. O ID do projeto aparece na URL do painel.

### Fase B: tabelas e regras
1. **SQL Editor > New query**, colar todo o `supabase/migrations/0001_init.sql` e clicar em **Run**. Se aparecer o aviso de "destructive operations", aceite: são só os `drop ... if exists` que deixam o script rodar de novo.
2. A última consulta do script mostra as 6 tabelas. Confira **rls = true** e **anon_privilegios = 0** em todas.
3. Numa query nova, cadastre seu e-mail como administrador:
   ```sql
   insert into admins (email) values ('seu-email@exemplo.com');
   ```

### Fase C: trancar o acesso (não pular)
1. **Authentication > Sign In / Providers**: desligue **Allow new users to sign up** e salve. Recarregue a página e confira que ficou desligado.
2. **Authentication > URL Configuration**: em **Site URL** e em **Redirect URLs**, coloque `https://dbneves.github.io/fast-tennis-rh/`. É o endereço para onde volta o link de "esqueci a senha".

### Fase D: ligar o site ao Supabase
1. **Project Settings > API Keys**: copie a **Publishable key** (`sb_publishable_...`). Não copie a secret.
2. No GitHub, abra `src/config.ts`, clique no lápis, preencha `SB_URL` (`https://<ID>.supabase.co`) e `SB_KEY` e clique em **Commit changes**.
3. Em 1 a 2 minutos o GitHub publica o site sozinho. Acompanhe na aba **Actions** (bolinha verde = publicado).
4. Abra https://dbneves.github.io/fast-tennis-rh/ com Ctrl+F5.

### Fase E: usuários
O e-mail precisa estar cadastrado **antes** de criar o usuário. Senão o painel recusa, com um erro de banco ("Database error creating new user").

1. **Você**: Authentication > Users > **Add user > Create new user**. Informe seu e-mail e uma senha inicial e marque **Auto Confirm User**. No primeiro acesso, o site obriga a trocar a senha.
2. **Cada funcionário**: primeiro cadastre a pessoa no portal (**Funcionários > Novo**), **com o e-mail**. Depois crie o usuário no painel do Supabase, do mesmo jeito do item 1. Passe a senha inicial para a pessoa. No primeiro acesso ela cria a dela.
3. Quem esquecer a senha usa **Esqueci minha senha** na tela de login.
4. Ao desligar alguém, desmarque **Ativo** no portal. O acesso é cortado na hora, e os documentos ficam guardados.

Três senhas que não se confundem: a do portal (cada usuário), a do banco (não usada no dia a dia) e a do painel do Supabase (entra pelo GitHub).

### Fase F: validar pela tela
1. Como **visitante**, sem login: o site só mostra a tela de login.
2. Como **administrador**: cadastre um funcionário de teste (`ZZTESTE`), publique um recibo, lance uma hora extra e crie uma escala.
3. Como o **funcionário de teste** (usuário criado no painel): troque a senha, abra o recibo e confira que não aparece nada além dele.
4. Apague o funcionário de teste pelo Supabase (**Table Editor > funcionarios**) e o usuário dele em **Authentication > Users**. Confira em **Storage** que os arquivos dele saíram.

## Rotina mensal
1. A contabilidade manda os recibos.
2. **Recibos**: escolha o mês e suba o PDF de cada um.
3. **Horas extras**: lance ao longo do mês. No fechamento, **Copiar texto** ou **Baixar planilha** para a contabilidade e depois **Marcar como enviado**.

## Armadilhas conhecidas
- O plano grátis do Supabase **pausa após 1 semana sem uso**. Abra o painel e clique em **Restore**. Limites: 1 GB de arquivos e 500 MB de banco, folgados para PDFs de recibo. Cada arquivo pode ter até 10 MB.
- O e-mail de "esqueci a senha" sai do servidor de testes do Supabase, que permite poucos envios por hora. Se precisar de mais, configure um SMTP grátis (Resend, Brevo) em **Authentication > Emails > SMTP Settings**.
- O link de "esqueci a senha" precisa ser aberto **no mesmo navegador** em que foi pedido.
- Cache do navegador engana: antes de achar que é bug, abra com Ctrl+F5.
- Se o site mostrar "Falta configurar", o `src/config.ts` ainda está com os valores de exemplo.

## Cuidados (LGPD)
- Recibos e documentos ficam em pastas **privadas**, e os links de download valem só 60 segundos.
- Guarde só o que a rotina de RH exige. Informe a equipe de que os recibos ficam disponíveis no portal.
- Repositório público: nunca coloque aqui dado de funcionário, senha ou chave secret.
- Os dados ficam numa conta pessoal do Supabase. Se a unidade passar a outra pessoa, transfira o projeto.

## Mexer no código (opcional)
```bash
npm install
npm run dev
```
