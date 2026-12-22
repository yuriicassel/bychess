const {redis,playerKey,matchKey}=require('../../lib/redis-rest');
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{30,40}$/.test(value);
const validId=value=>typeof value==='string'&&/^[a-f0-9]{24}$/.test(value);

module.exports=async function(req,res){
  if(req.method!=='GET')return res.status(405).json({error:'Método não permitido.'});
  const id=req.query.id,token=req.query.token;
  if(!validId(id)||!validToken(token))return res.status(400).json({error:'Partida inválida.'});
  try{
    const key=matchKey(id),fields=await redis('HGETALL',key);
    if(!Array.isArray(fields)||fields.length===0)return res.status(404).json({error:'Partida não encontrada.'});
    const room=Object.fromEntries(Array.from({length:fields.length/2},(_,i)=>[fields[i*2],fields[i*2+1]]));
    if(room.w!==token&&room.b!==token)return res.status(403).json({error:'Jogador inválido.'});
    await redis('EXPIRE',key,7200);
    await redis('EXPIRE',playerKey(token),7200);
    return res.status(200).json({seq:Number(room.seq||0),state:room.state?JSON.parse(room.state):null});
  }catch(error){
    console.error('Game read failed:',error);
    return res.status(503).json({error:'Não foi possível sincronizar a partida.'});
  }
};
