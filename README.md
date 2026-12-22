# ByChess

## Iniciar localmente

Requer Node.js 18 ou mais recente. No terminal, dentro desta pasta, execute:

```bash
npm start
```

Depois abra `http://localhost:3000`.

## Publicar na Vercel

1. Importe o repositório do GitHub na Vercel e escolha **Other** como framework. Deixe o diretório raiz como `.` e não configure comando de build.
2. No painel do projeto Vercel, abra **Storage** e crie/conecte um banco **Upstash Redis**. A integração configura as variáveis de ambiente do Redis.
3. Faça o deploy novamente depois de conectar o banco. As funções em `api/` usam esse Redis para a fila e as partidas online.
4. Compartilhe o endereço `*.vercel.app` com os jogadores.

O plano Hobby da Vercel tem cotas mensais; confira os limites atuais no painel da Vercel. O modo local continua disponível com `npm start`, usando a memória do processo local.

