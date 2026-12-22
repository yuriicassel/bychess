const {redis,playerKey}=require('../../lib/redis-rest');
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{30,40}$/.test(value);

module.exports=async function(req,res){
  const token=req.query.token;
  if(!validToken(token))return res.status(400).json({error:'Sessão inválida.'});
  try{
    const key=playerKey(token);
    if(req.method==='GET'){
      const raw=await redis('GET',key);
      return res.status(200).json(raw?JSON.parse(raw):{status:'gone'});
    }
    if(req.method==='DELETE'){
      await redis('LREM','bychess:queue','0',token);
      await redis('DEL',key);
      return res.status(200).json({ok:true});
    }
    return res.status(405).json({error:'Método não permitido.'});
  }catch(error){
    console.error('Matchmaking status failed:',error);
    return res.status(503).json({error:'Não foi possível acessar a fila.'});
  }
};
