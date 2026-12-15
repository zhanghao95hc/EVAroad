'use strict';
const {createServer}=require('node:http');
const {readFile}=require('node:fs');
const {resolve,sep,extname}=require('node:path');
const root=resolve(__dirname,'..'), types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
  let path;
  try {path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}
  catch {res.writeHead(400);return res.end();}
  if(path==='/')path='/index.html';
  const file=resolve(root,'.'+path), type=types[extname(file)];
  if(!file.startsWith(root+sep)||!type||!/^\/(index.html|(src|assets)\/[^/]+)$/.test(path)){
    res.writeHead(404);return res.end();
  }
  readFile(file,(err,data)=>{
    res.writeHead(err?404:200,{'Content-Type':type,'Cache-Control':'no-cache'});
    res.end(err?'':data);
  });
});
const port=Number(process.env.PORT||5186);
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
