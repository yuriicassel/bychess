const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

const root=__dirname,port=Number(process.env.PORT)||3000;
const waiting=[],tokens=new Map(),matches=new Map();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
function json(res,status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*'});res.end(JSON.stringify(data))}
function token(){return crypto.randomBytes(18).toString('base64url')}
function code(){return crypto.randomBytes(12).toString('hex')}
function body(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>1000000){reject(new Error('Payload muito grande'));req.destroy()}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{})}catch{reject(new Error('JSON inválido'))}});req.on('error',reject)})}
function opponentColor(color){return color==='w'?'b':'w'}
const server=http.createServer(async(req,res)=>{
  if(req.method==='OPTIONS'){res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,DELETE,OPTIONS','access-control-allow-headers':'content-type'});return res.end()}
  const url=new URL(req.url,'http://localhost');
  try{
    if(req.method==='POST'&&url.pathname==='/api/matchmaking/join'){
      const playerToken=token();tokens.set(playerToken,{status:'waiting',joined:Date.now()});
      while(waiting.length&&Date.now()-waiting[0].joined>180000){const stale=waiting.shift();tokens.delete(stale.token)}
      const other=waiting.shift();
      if(!other)waiting.push({token:playerToken,joined:Date.now()});
      else{const id=code(),room={id,players:{w:other.token,b:playerToken},seq:0,state:null,created:Date.now()};matches.set(id,room);tokens.set(other.token,{status:'matched',matchId:id,color:'w'});tokens.set(playerToken,{status:'matched',matchId:id,color:'b'})}
      return json(res,200,{token:playerToken,...tokens.get(playerToken)})
    }
    const queueMatch=url.pathname.match(/^\/api\/matchmaking\/([^/]+)$/);
    if(queueMatch&&req.method==='GET')return json(res,200,tokens.get(queueMatch[1])||{status:'gone'});
    if(queueMatch&&req.method==='DELETE'){const item=tokens.get(queueMatch[1]);if(item?.status==='waiting'){const i=waiting.findIndex(x=>x.token===queueMatch[1]);if(i>=0)waiting.splice(i,1)}tokens.delete(queueMatch[1]);return json(res,200,{ok:true})}
    const statePath=url.pathname.match(/^\/api\/games\/([a-f0-9]+)(?:\/state)?$/);
    if(statePath&&req.method==='GET'){
      const room=matches.get(statePath[1]),playerToken=url.searchParams.get('token');if(!room||!Object.values(room.players).includes(playerToken))return json(res,404,{error:'Partida não encontrada'});
      return json(res,200,{seq:room.seq,state:room.state})
    }
    if(statePath&&req.method==='POST'){
      const room=matches.get(statePath[1]);if(!room)return json(res,404,{error:'Partida não encontrada'});
      const data=await body(req),color=room.players.w===data.token?'w':room.players.b===data.token?'b':null;
      if(!color)return json(res,403,{error:'Jogador inválido'});
      if(!data.state||!Array.isArray(data.state.board))return json(res,400,{error:'Estado inválido'});
      const expected=room.state?room.state.turn:'w';if(color!==expected||data.state.turn!==opponentColor(color))return json(res,409,{error:'Não é a vez deste jogador'});
      room.state=data.state;room.seq++;return json(res,200,{ok:true,seq:room.seq})
    }
    if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Rota não encontrada'});
    const requested=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname),file=path.resolve(root,'.'+requested);
    if(file!==root&&!file.startsWith(root+path.sep))return json(res,403,{error:'Acesso negado'});
    fs.readFile(file,(error,content)=>{if(error){res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});return res.end('Arquivo não encontrado')}res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream','cache-control':'no-cache'});res.end(content)})
  }catch(error){json(res,400,{error:error.message||'Erro na solicitação'})}
});
server.listen(port,'0.0.0.0',()=>console.log(`ByChess server listening on port ${port}`));

