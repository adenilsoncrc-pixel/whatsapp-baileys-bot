const fs = require("node:fs"), vm = require("node:vm"), assert = require("node:assert/strict");
const src = fs.readFileSync(__dirname+"/server.js","utf8");
let envio;
const ctx = vm.createContext({GROQ_API_KEY:"simulado",setInterval:()=>({unref(){}}),https:{request:()=>({
  on(){},setTimeout(){},write(body){envio=JSON.parse(body)},end(){}
})}});
vm.runInContext(src.slice(src.indexOf("const FOOTER ="),src.indexOf("var latestQR ="))+
  src.match(/function removeAccents[\s\S]*?\n}/)[0],ctx);
const t=ctx.triagem;
assert.match(t("a","Oi","Cláudia Reis").res,/Olá, Cláudia!/);
assert.match(t("a","Pode me chamar de Clau").res,/Clau!/);
assert.match(t("a","Obrigado").res,/Clau\./);
for(const [id,p] of ["Loja Central","551234","🌹","Clínica Central",""].entries())
  assert.match(t(id,"Olá",p).res,/prefere/);
assert.match(t(1,"João").res,/João/);
const q="Quanto custa abrir uma empresa com 2 sócios?";
const area=t("b",q).area;
assert.ok(area);
ctx.askAI(q,"b",area);
assert.equal(envio.messages.at(-1).content,q);
assert.equal(t("b","Está caro").area,area);
assert.match(t("c","Está caro").res,/qual serviço/);
assert.equal(t("b","MEI e divórcio").pausa,true);
assert.equal(t("d","Já tenho contador").area,area);
assert.equal(t("d","Não tenho interesse").pausa,true);
assert.equal(t("e","Preciso de laudo pericial").area,"perícia contábil");
assert.equal(t("f","6").pausa,true);
assert.match(t("g","Quero terapia").res,/privacidade/);
assert.match(t("h","Quero me matar").res,/192/);
assert.equal(t("i","Meu processo").pausa,true);
const passo=x=>t("contas",x,"Adriana Rocha");
passo("Boa noite, tudo bem?");
assert.match(passo("Balanço contábil para prestação de contas").res,/Adriana.*empresa/);
assert.match(passo("Associação, exercício de 2025").res,/receber/);
assert.match(passo("Está caro").res,/valor depende/);
passo("Apenas o balanço");
passo("Assembleia");
assert.match(passo("Em dia").res,/Até quando/);
const resumo=passo("Até 20/12/2026");
assert.equal(resumo.pausa,false);
assert.match(resumo.res,/Associação.*2025.*Assembleia.*20\/12\/2026/);
assert.match(passo("O período é 2024").res,/período: 2024/);
assert.equal(passo("Sim").pausa,true);
assert.equal(t("manual","Balanço para ação judicial").pausa,true);
assert.equal(t("direto","Quero falar com Adenilson sobre o balanço").pausa,true);
console.log("Triagem, nomes, limites e primeira mensagem aprovados sem rede.");
