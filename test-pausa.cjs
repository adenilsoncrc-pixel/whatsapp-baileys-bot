const assert=require("node:assert/strict"),vm=require("node:vm");
const src=require("node:fs").readFileSync(__dirname+"/server.js","utf8");
const codigo=src.slice(src.indexOf("const arquivoPausas="),src.indexOf("const ultimosEnvios="));
let agora=Date.parse("2026-12-15T18:44:00-03:00");
const disco=new Map();
function iniciar(){
  const ctx=vm.createContext({Date:{now:()=>agora},path:require("node:path"),AUTH_DIR:"simulado",
    criptoEntrevista:require("node:crypto"),humanTakeover:new Map(),perfis:new Map(),
    aguardandoRetorno:new Map(),conversationHistory:new Map(),setInterval:()=>({unref(){}}),
    fs:{existsSync:p=>disco.has(p),readFileSync:p=>disco.get(p),writeFileSync:(p,v)=>disco.set(p,v),
      renameSync:(a,b)=>{disco.set(b,disco.get(a));disco.delete(a);}}});
  vm.runInContext(codigo,ctx);
  return ctx;
}
const jid="5500000000000@s.whatsapp.net",alt="123456789@lid";
let c=iniciar();
c.perfis.set(alt,{ts:agora});
c.pausarAtendimento({remoteJid:alt,remoteJidAlt:jid},true);
assert.equal(c.perfis.has(alt),false);
assert.doesNotMatch([...disco.values()].join(""),/5500000000000|123456789|@lid|whatsapp/);
agora+=10*60000;
c=iniciar();
agora+=8*60000;
assert.ok(c.isHumanTakeover(jid));
assert.ok(c.isHumanTakeover("123456789:1@lid"));
assert.ok(c.isHumanTakeover("outro@lid",jid));
assert.equal(c.isHumanTakeover("outro@lid"),false);
const citada=texto=>({extendedTextMessage:{contextInfo:{quotedMessage:{conversation:texto}}}});
const perfil={ts:agora};
assert.ok(c.confirmacaoSemPergunta("Combinado",citada("Consulta empresarial on-line R$ 200,00"),perfil));
assert.ok(c.confirmacaoSemPergunta("Combinado!",{}));
assert.ok(c.confirmacaoSemPergunta("OK, obrigado.",{}));
assert.ok(!c.confirmacaoSemPergunta("Sim",citada("Quer uma proposta?"),perfil));
assert.ok(!c.confirmacaoSemPergunta("Confirmo",{},perfil));
assert.ok(!c.confirmacaoSemPergunta("Combinado, qual o horário?",{}));
assert.ok(!c.confirmacaoSemPergunta("Combinado, quero agendar",{}));
agora+=102*60000;
assert.equal(c.isHumanTakeover(alt),false);
c.limparPausas();
assert.deepEqual(JSON.parse([...disco.values()][0]).itens,{});
c.pausarAtendimento({remoteJid:alt,remoteJidAlt:jid});
c=iniciar();c.retomarAtendimento(jid);c=iniciar();
assert.equal(c.isHumanTakeover(alt),false);
assert.equal(c.isHumanTakeover(jid),false);
console.log("Pausa após reinício, prazo original, retomada, citações e confirmações aprovados sem rede.");
agora=Date.parse("2026-12-15T17:50:00-03:00");
const pedido={extendedTextMessage:{text:"Dá para lavar a Duster do escritório amanhã\n?"}};
assert.ok(c.pedidoAoPrestador(pedido));
assert.ok(c.pedidoAoPrestador({conversation:"consegue liberar até 16h?"}));
assert.ok(!c.pedidoAoPrestador({conversation:"Consegue entregar o balanço até as 16h?"}));
assert.ok(!c.pedidoAoPrestador({conversation:"Pode ser"}));
c.pausarAtendimento({remoteJid:alt,remoteJidAlt:jid},true,c.pedidoAoPrestador(pedido));
agora+=125*60000;
c=iniciar();
assert.ok(c.isHumanTakeover(jid));
for(const s of ["Consigo sim","Consigo, sim!","Depois 12:00","Depois das 12h","Às 16h","Amanhã às 15:30"])assert.ok(c.confirmacaoSemPergunta(s,{}),s);
for(const s of ["Depois 12:00","Consigo sim"])assert.ok(!c.confirmacaoSemPergunta(s,{},{ts:agora,agenda:true}));
for(const s of ["Consigo abrir um CNPJ?","Depois 12:00 pode me atender?","Quero agendar","0","6","Sim, preciso de um balanço"])assert.ok(!c.confirmacaoSemPergunta(s,{}),s);
c.pausarAtendimento({remoteJid:alt},true);
agora+=18*3600000;
c=iniciar();
assert.ok(c.isHumanTakeover(alt));
assert.ok(c.isHumanTakeover(jid));
agora+=4*3600000;
assert.ok(!c.isHumanTakeover(jid));
assert.ok(!c.isHumanTakeover(alt));
console.log("Prestador: intervalo de 2h05, reinício, continuação, horário e expiração aprovados.");
