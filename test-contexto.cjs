const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(__dirname+"/server.js","utf8");
const ctx=vm.createContext({GROQ_API_KEY:"",setInterval:()=>({unref(){}})});
vm.runInContext(src.slice(src.indexOf("const FOOTER ="),src.indexOf("var latestQR ="))+
  src.match(/function removeAccents[\s\S]*?\n}/)[0],ctx);
const p=vm.runInContext("perfis",ctx),h=vm.runInContext("conversationHistory",ctx);
for(const s of ["Agendar para próxima segunda para assinar, pegar os cheques amanhã e programar o valor de duas parcelas para 10/02/2027","Programar o valor das parcelas para dia 15","As parcelas vencem amanhã"]){
  assert.equal(ctx.combinacaoFinanceira(s),true);
}
for(const s of ["Quanto custa a consulta? Posso pagar em parcelas amanhã?", "Orçamento para assinar amanhã e pagar em parcelas", "Qual o valor do serviço?", "Preciso falar com Adenilson para assinar os cheques amanhã","Prazo judicial para pagar as parcelas amanhã"]){
  assert.equal(ctx.combinacaoFinanceira(s),false);
}
for(const [msg,setor] of [["Sou cliente da advocacia","advocacia"],["Já sou cliente de contabilidade","contabilidade"],["Minha sessão de psicanálise","psicanalise"],["Meu laudo de perícia judicial","pericias"],["Sou cliente de advocacia e contabilidade","indefinido"]]){
  const rota=ctx.entradaReservada(msg,msg,{conhecido:true});
  assert.equal(rota.setor,setor);
  assert.equal(rota.motivo,"reservado");
  assert.doesNotMatch(rota.res,/advocacia|perícia|psicanálise|contabilidade|contratar|pix|honorários/i);
}
for(const msg of ["privacidade","risco de vida","Não quero atendimento"])assert.equal(ctx.entradaReservada("seg",msg,{conhecido:true,setor:"advocacia"}),null);
assert.equal(ctx.setorInicial("Bom dia",{vinculo:"mensal"}),"indefinido");
assert.equal(ctx.setorInicial("Meu processo",{setor:"contabilidade"}),"advocacia");
assert.match(ctx.entradaReservada("saud","Olá",{}).res,/em andamento/);
assert.equal(ctx.entradaReservada("saud","Minha audiência amanhã",{}).prazoTratado,true);
assert.equal(ctx.entradaReservada("guia","Preciso do DAS",{conhecido:true,vinculo:"mensal"}),null);
const t=(id,msg,vinculo="mensal")=>ctx.contextoLocal(id,msg,"",{vinculo,conhecido:true});
assert.match(t("a","Preciso do DAS").res,/mês e ano/);
assert.match(t("b","Alguma novidade?").res,/Qual assunto/);
assert.match(t("a","Vamos continuar").res,/guia/);
assert.equal(t("a","11/2026").motivo,"guia");
assert.match(ctx.resumoInterno(p.get("a"),"X","guia"),/11\/2026/);
assert.equal(p.has("b"),false);
for(const v of ["retorno","cadastrado","desconhecido"]){
  t(v,"Preciso do DAS",v);assert.ok(!p.get(v)?.guiaMensal);
}
t("c","Preciso das notas");assert.ok(!p.get("c")?.guiaMensal);
t("d","Quero a guia");p.get("d").ts-=1800001;h.set("d",["antigo"]);
assert.match(t("d","Onde paramos?").res,/Qual assunto/);
assert.ok(!h.has("d")&&!p.has("d"));
p.set("e",{ts:Date.now(),ia:true,entrevista:{pergunta:"Qual município?"}});
assert.match(t("e","Pode continuar?").res,/município/);
t("e","Outro assunto");assert.ok(!p.get("e").entrevista && p.get("e").ia===undefined);
assert.equal(t("e","Nova demanda: preciso da guia de maio de 2026").motivo,"guia");
assert.notEqual(t("f","Preciso da guia de 10/2026 para processo judicial").motivo,"guia");
assert.equal(t("g","Preciso da guia de 10/2026, quero falar com Adenilson").pausa,true);
console.log("Contexto por contato, retomada, expiração, guias e prioridade: aprovados sem rede.");
