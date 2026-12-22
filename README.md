# ByChess

## Iniciar localmente

Requer Node.js 18 ou mais recente. No terminal, dentro desta pasta, execute:

```bash
npm start
```

Depois abra `http://localhost:3000`.

## Partidas online

O botão **Online** procura automaticamente outra pessoa conectada ao mesmo servidor. Para partidas pela internet, hospede este projeto num serviço que execute Node.js e mantenha o processo `npm start` ativo. O serviço deve encaminhar a porta informada pela variável `PORT` para o processo. Os dois jogadores abrem o mesmo endereço público.

O pareamento e as partidas ficam na memória do processo; reiniciar o servidor encerra a fila e as partidas ativas.

