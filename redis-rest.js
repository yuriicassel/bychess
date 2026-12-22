const redisUrl=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL;
const redisToken=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...command){
  if(!redisUrl||!redisToken)throw new Error('Redis ainda não foi conectado ao projeto Vercel.');
  const response=await fetch(redisUrl,{method:'POST',headers:{authorization:`Bearer ${redisToken}`,'content-type':'application/json'},body:JSON.stringify(command)});
  const result=await response.json();
  if(!response.ok||result.error)throw new Error(result.error||`Redis retornou HTTP ${response.status}.`);
  return result.result;
}

const playerKey=token=>`bychess:player:${token}`;
const matchKey=id=>`bychess:match:${id}`;
module.exports={redis,playerKey,matchKey};
