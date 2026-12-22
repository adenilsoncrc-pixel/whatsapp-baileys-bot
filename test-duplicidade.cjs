const assert=require("node:assert/strict");
const vm=require("node:vm");
const src=require("node:fs").readFileSync(__dirname+"/server.js","utf8");
let now=100000, chamadas=0, falhar=false, expirar;
const entregas=[];
const ctx=vm.createContext({
  criptoEntrevista:require("node:crypto"),Date:{now:()=>now},
  processed:new Set(),botSentMessages:new Set(),
  setInterval:()=>({unref(){}}),setTimeout:(fn,ms)=>{
    if(ms>1800000)expirar=fn;
    return {unref(){}};
  },
  isIgnoredJid:to=>to==="bloqueado",
  sock:{async sendMessage(to,content){
    entregas.push(content);
    chamadas++;
    if(falhar)throw Error("falha simulada");
    return {key:{id:String(chamadas)}};
  }}
});
vm.runInContext(src.slice(src.indexOf("const ultimosEnvios="),src.indexOf("// ========== LISTA DE CONTATOS IGNORADOS"))+
  src.slice(src.indexOf("function wasSeen("),src.indexOf("function isFlood(")),ctx);
async function testar(){
  const enviar=(to,text,manual=false)=>ctx.botSend(to,{text},manual);
  assert.equal(ctx.wasSeen("evento"),false);
  assert.equal(ctx.wasSeen("evento"),true);
  expirar();
  assert.equal(ctx.wasSeen("evento"),false);
  assert.equal(ctx.wasSeen(undefined),false);
  assert.equal(ctx.wasSeen(undefined),false);
  const emCurso=enviar("1@s.whatsapp.net","Qual é o prazo?");
  const duplicada=enviar("1:2@s.whatsapp.net"," QUAL  É o prazo?\n");
  const terceira=enviar("1@s.whatsapp.net","Qual é o prazo?");
  assert.ok(await emCurso);
  assert.equal(await duplicada,null);
  assert.equal(await terceira,null);
  assert.equal(chamadas,1);
  now+=89999;
  assert.equal(await enviar("1@s.whatsapp.net","Qual é o prazo?"),null);
  assert.ok(await enviar("2@s.whatsapp.net","Qual é o prazo?"));
  now++;
  assert.ok(await enviar("1@s.whatsapp.net","Qual é o prazo?"));
  assert.ok(await enviar("1@s.whatsapp.net","Qual é o período?"));
  assert.ok(await enviar("1@s.whatsapp.net","Qual é o prazo?"));
  assert.ok(await enviar("1@s.whatsapp.net","Qual é o prazo?",true));
  assert.equal(await enviar("bloqueado","teste",true),null);
  falhar=true;
  assert.equal(await enviar("1@s.whatsapp.net","Nova resposta"),null);
  falhar=false;
  assert.ok(await enviar("1@s.whatsapp.net","Nova resposta"));
  assert.equal(chamadas,8);
  const guia="Guia de atendimento: https://adenilsonribeiro.top/";
  assert.ok(entregas.every(c=>!c.text.includes(guia)));
  const original={text:"Olá!  "};
  await ctx.responderComGuia("novo",original);
  assert.equal(original.text,"Olá!  ");
  assert.equal(entregas.at(-1).text,"Olá!\n\n"+guia);
  assert.equal(await ctx.responderComGuia("novo",entregas.at(-1)),null);
  assert.equal(await ctx.responderComGuia("bloqueado",original),null);
  assert.equal(chamadas,9);
  const existente="Consulte https://www.adenilsonribeiro.top/";
  await ctx.responderComGuia("outro",{text:existente});
  assert.equal(entregas.at(-1).text,existente);
  console.log("Antiduplicidade, concorrência, expiração, isolamento e reenvio após falha aprovados sem rede.");
}
testar().catch(e=>{console.error(e);process.exitCode=1;});
