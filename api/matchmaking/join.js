const crypto=require('node:crypto');
const {redis,playerKey,matchKey}=require('../../lib/redis-rest');
const queueKey='bychess:queue',lockKey='bychess:queue-lock';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

module.exports=async function(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido.'});
  const token=crypto.randomBytes(24).toString('base64url');
  const lockToken=crypto.randomBytes(12).toString('hex');
  try{
    await redis('SET',playerKey(token),JSON.stringify({status:'waiting'}),'EX',300);
    let locked=false;
    for(let attempt=0;attempt<30;attempt++){
      if(await redis('SET',lockKey,lockToken,'NX','EX',5)==='OK'){locked=true;break}
      await pause(40);
    }
    if(!locked){await redis('DEL',playerKey(token));return res.status(503).json({error:'A fila está ocupada. Tente novamente.'})}
    try{
      const candidate=await redis('RPOP',queueKey);
      const waitingPlayer=candidate?await redis('GET',playerKey(candidate)):null;
      if(candidate&&waitingPlayer&&JSON.parse(waitingPlayer).status==='waiting'){
        const id=crypto.randomBytes(12).toString('hex');
        const key=matchKey(id);
        await redis('HSET',key,'w',candidate,'b',token,'seq','0');
        await redis('EXPIRE',key,7200);
        await redis('SET',playerKey(candidate),JSON.stringify({status:'matched',matchId:id,color:'w'}),'EX',7200);
        await redis('SET',playerKey(token),JSON.stringify({status:'matched',matchId:id,color:'b'}),'EX',7200);
        return res.status(200).json({token,status:'matched',matchId:id,color:'b'});
      }
      await redis('LPUSH',queueKey,token);
      return res.status(200).json({token,status:'waiting'});
    }finally{
      await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",1,lockKey,lockToken);
    }
  }catch(error){
    console.error('Matchmaking join failed:',error);
    try{await redis('DEL',playerKey(token))}catch{}
    return res.status(503).json({error:'Não foi possível acessar a fila. Confira a conexão Redis no Vercel.'});
  }
};
