const {redis,matchKey}=require('../../../lib/redis-rest');
const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{30,40}$/.test(value);
const validId=value=>typeof value==='string'&&/^[a-f0-9]{24}$/.test(value);
const updateScript=`
local white=redis.call('HGET',KEYS[1],'w')
local black=redis.call('HGET',KEYS[1],'b')
if not white or not black then return {0,'gone'} end
local color=nil
if ARGV[1]==white then color='w' elseif ARGV[1]==black then color='b' end
if not color then return {0,'player'} end
local expected='w'
local current=redis.call('HGET',KEYS[1],'state')
if current then
  local ok,parsed=pcall(cjson.decode,current)
  if ok and parsed and parsed.turn then expected=parsed.turn end
end
if color~=expected then return {0,'turn'} end
local ok,incoming=pcall(cjson.decode,ARGV[2])
if not ok or type(incoming)~='table' or type(incoming.board)~='table' then return {0,'state'} end
local nextTurn='b'
if color=='b' then nextTurn='w' end
if incoming.turn~=nextTurn then return {0,'turn'} end
redis.call('HSET',KEYS[1],'state',ARGV[2])
local seq=redis.call('HINCRBY',KEYS[1],'seq',1)
redis.call('EXPIRE',KEYS[1],7200)
return {1,seq}
`;

module.exports=async function(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido.'});
  const id=req.query.id;
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  if(!validId(id)||!validToken(body.token))return res.status(400).json({error:'Partida ou jogador inválido.'});
  if(!body.state||!Array.isArray(body.state.board)||body.state.board.length!==8||!['w','b'].includes(body.state.turn))return res.status(400).json({error:'Estado da partida inválido.'});
  try{
    const result=await redis('EVAL',updateScript,1,matchKey(id),body.token,JSON.stringify(body.state));
    if(!Array.isArray(result)||Number(result[0])!==1){
      const reason=Array.isArray(result)?result[1]:'unknown';
      const status=reason==='gone'?404:reason==='player'?403:409;
      return res.status(status).json({error:reason==='turn'?'Não é a vez deste jogador.':reason==='gone'?'Partida não encontrada.':'Jogador inválido.'});
    }
    return res.status(200).json({ok:true,seq:Number(result[1])});
  }catch(error){
    console.error('Game update failed:',error);
    return res.status(503).json({error:'Não foi possível salvar o lance no Redis.'});
  }
};
