import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const serve=(req,res)=>{
  let pathname;
  try {pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}
  catch {res.writeHead(400).end();return}
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end('Not found');return}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
  });
};
const port=Number(process.env.PORT||5173);
const ipv4=http.createServer(serve);
ipv4.on('error',err=>{console.error('IPv4:',err.message);process.exitCode=1});
ipv4.listen(port,'127.0.0.1',()=>console.log('Forma Transit: http://127.0.0.1:'+port));
const ipv6=http.createServer(serve);
ipv6.on('error',err=>console.warn('IPv6 unavailable:',err.message));
ipv6.listen(port,'::1');
