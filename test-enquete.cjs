const vm=require("node:vm"),assert=require("node:assert/strict");
const src=require("node:fs").readFileSync(__dirname+"/server.js","utf8");
const envios=[];
const ctx=vm.createContext({
  sock:{user:{}},schedulerLog:[],enquetesEnviadas:{},setTimeout:fn=>fn(),
  dataAtualBR:()=>({mes:12,ano:2026}),isIgnoredJid:jid=>jid.startsWith("003@"),
  lerClientesFull:()=>({clientes:[
    {numero:"001",nome:"Jhonatan",empresa:"Empresa A"},
    {numero:"001",nome:"Jhonatan",empresa:"Empresa A"},
    {numero:"002",pago_mes_atual:true,docs_enviados_mes:true},
    {numero:"003",nome:"Bloqueado"},{numero:"004",ativo:false}
  ]}),
  botSend:async(jid,content)=>{envios.push({jid,content});return {key:{id:String(envios.length)}};}
});
vm.runInContext(src.slice(src.indexOf("var TEMPLATES_ENQUETE"),src.indexOf("var TEMPLATES_LEMBRETE"))+
 src.slice(src.indexOf("async function enviarEnqueteAutomatica"),src.indexOf("// Processa voto")),ctx);
(async()=>{
  for(const tipo of ["dia15","dia20","dia5","dia25"]){
    const antes=envios.length;
    await ctx.enviarEnqueteAutomatica(tipo,["dia15","dia20"].includes(tipo)?"nao_pago":"docs_pendentes");
    assert.equal(envios.length,antes+1);
    const {jid,content:{poll}}=envios.at(-1);
    assert.equal(jid,"001@s.whatsapp.net");
    assert.match(poll.name,/Olá, Jhonatan!/);
    assert.match(poll.name,/digite 0/);
    assert.ok(poll.name.includes(tipo==="dia5"?"11/2026":"12/2026"));
    assert.equal(poll.values.length,3);
    assert.equal(poll.selectableCount,1);
    assert.equal(poll.values[0],["dia15","dia20"].includes(tipo)?"Já paguei":"Já enviei");
    assert.doesNotMatch(poll.name,/[{}]/);
  }
  assert.doesNotMatch(src,/clean === "0"/);
  console.log("Quatro enquetes simuladas sem rede: texto, datas, filtros, opções e duplicidade aprovados.");
})().catch(e=>{console.error(e);process.exitCode=1});
