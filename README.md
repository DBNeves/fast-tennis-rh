# Portal RH · Fast Tennis Santa Rosa

Portal interno de RH da unidade: documentação dos funcionários, recibos de pagamento, escalas e horas extras.

- **Administrador**: cadastra funcionários, guarda documentos, publica recibos, monta escalas e lança horas extras.
- **Colaborador**: entra com o próprio e-mail e vê **só os próprios recibos de pagamento**.

A folha continua sendo calculada pela contabilidade. O portal só guarda e distribui os recibos em PDF.

## Como funciona

| Parte | Ferramenta | Custo |
|---|---|---|
| Código | GitHub (este repositório, privado) | grátis |
| Login, banco de dados e arquivos | Supabase | plano grátis |
| Site no ar | Vercel, ligado a este repositório | plano grátis |

O login é por **link no e-mail**, sem senha. Só entra quem você cadastrou: e-mail de administrador (tabela `admins`) ou de funcionário ativo. As regras de acesso ficam no próprio banco, em `supabase/migrations/0001_init.sql`. O site não consegue mostrar a um colaborador o recibo de outra pessoa, mesmo que alguém altere o código do navegador.

## Telas

- **Painel**: funcionários ativos, recibos do mês, recibos ainda não abertos, horas extras do mês e próximas escalas.
- **Funcionários**: cadastro (nome, e-mail, cargo, contrato, admissão, desligamento, observações), documentos (contrato, ASO, atestados…) e recibos de cada pessoa.
- **Recibos**: escolha a competência e o tipo e suba o PDF de cada funcionário numa lista só. Mostra quem ainda não abriu.
- **Escalas**: turnos por dia (padrão 07h–12h e 12h–17h), com versão para imprimir.
- **Horas extras**: lançamento manual. No fim do mês, gera o resumo para a contabilidade (texto ou CSV) e marca o mês como enviado.

## Colocar no ar (uma vez)

### 1. Supabase
1. Crie uma conta em supabase.com e um projeto novo, na região **South America (São Paulo)**.
2. Abra **SQL Editor**, cole todo o conteúdo de `supabase/migrations/0001_init.sql` e clique em **Run**.
3. Ainda no SQL Editor, cadastre seu e-mail como administrador:
   ```sql
   insert into admins (email) values ('seu-email@exemplo.com');
   ```
4. Em **Authentication > URL Configuration**, preencha **Site URL** com o endereço do site (depois do passo 2; para testar no computador, `http://localhost:5173`).
5. Em **Project Settings > API**, copie a **Project URL** e a chave **anon public**.

> O e-mail de login vem, de início, do servidor de testes do Supabase, que tem limite baixo de envios por hora. Para uso real, configure um SMTP próprio em **Authentication > Emails > SMTP Settings**. Resend e Brevo têm plano grátis.

### 2. Vercel
1. Entre em vercel.com com a conta do GitHub e importe o repositório `fast-tennis-rh`.
2. Em **Environment Variables**, crie:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = chave anon public
3. Clique em **Deploy**. Cada mudança enviada ao GitHub atualiza o site sozinha.

### 3. Primeiro uso
1. Abra o site, digite seu e-mail e clique no link que chegar.
2. Cadastre os funcionários, **com o e-mail de cada um**. Sem e-mail, a pessoa não consegue entrar.
3. Todo mês, publique os PDFs em **Recibos** e avise a equipe.
4. Quando alguém for desligado, desmarque **Ativo**. O acesso é cortado na hora, e os documentos ficam guardados.

## Rodar no computador

```bash
cp .env.example .env.local   # preencha com os dados do Supabase
npm install
npm run dev
```

## Cuidados (LGPD)

- Recibos e documentos ficam em pastas **privadas** do Supabase. Os links de download valem só 60 segundos.
- Guarde só o que a rotina de RH exige. Informe a equipe de que os recibos ficam disponíveis no portal.
- Ao desligar alguém, os documentos ficam guardados pelo prazo legal. Apague-os pela tela do funcionário quando não forem mais necessários.
- A chave **service_role** do Supabase nunca deve entrar no site nem neste repositório.
