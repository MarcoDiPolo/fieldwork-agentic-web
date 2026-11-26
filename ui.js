import {examples,fields,readPayment,rankOpportunities,stageLabels} from "./review.js";
import {prompts,startReview} from "./review-network.js";
import {selectOpportunity} from "./site-actions.js";

const byId = id => document.getElementById(id);
const euros = value => new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR",maximumFractionDigits:2}).format(value);
const dateText = value => value ? new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(value+"T00:00:00Z")) : "Unspecified";
const cases=[...examples];
let current=cases[0], revision=0;
const run=startReview().then(fn=>({fn}),error=>({error}));
let turn=Promise.resolve();

function element(tag,text,className) {
  const node=document.createElement(tag);
  if (text!==undefined) node.textContent=text;
  if (className) node.className=className;
  return node;
}
function resultSection(title) {
  const block=element("div",undefined,"result-block");
  block.append(element("h4",title));
  return block;
}

async function review(scope=byId("scope").value, question=null, inferScope=null) {
  const token=++revision;
  const item={...current};
  const output=byId("result");
  output.textContent="Reading the case evidence…";
  const ready=await run;
  if (token!==revision) return;
  if (ready.error) {output.textContent="The review network could not start. "+ready.error.message; return;}
  const runTurn=async () => {
    if (token!==revision) return;
    selectOpportunity(item);
    const result=await ready.fn(question || prompts[scope][0],inferScope);
    if (token!==revision) return;
    output.replaceChildren();
    if (result.payment) {
      const data=result.payment;
      const block=resultSection(data.conclusion);
      block.append(element("p",data.funding+". "+data.evidence+"."));
      if (data.priority) block.append(element("p","Release still depends on the agreement's acceptance conditions."));
      output.append(block);
    }
    if (result.terms) {
      const block=resultSection(result.terms.verdict);
      const list=element("ul");
      for (const check of result.terms.checks) list.append(element("li",check.evidence));
      block.append(list);
      output.append(block);
    }
  };
  turn=turn.then(runTurn).catch(error=>{if(token===revision) output.textContent="This check could not be completed. "+error.message;});
  return turn;
}
function show(item) {
  current=item;
  byId("title").textContent=item.title;
  byId("summary").textContent=item.description;
  const payment=readPayment(item);
  byId("type").textContent=(examples.includes(item)?"Example":"Your case")+" / "+payment.label;
  byId("amount").textContent=euros(item.amount);
  byId("date").textContent=dateText(item.due);
  byId("received").textContent=payment.receivedEUR===null?"Unverified":euros(payment.receivedEUR);
  const list=byId("list");
  list.replaceChildren();
  for(const c of rankOpportunities(cases)) {
    const button=element("button",undefined,"case");
    button.type="button";button.setAttribute("aria-pressed",String(c===item));
    button.append(element("strong",c.title),element("small",euros(c.amount)+" · "+stageLabels[c.stage]));
    button.addEventListener("click",()=>show(c));
    list.append(button);
  }
  byId("count").textContent=cases.length+" cases";
  review();
}

for(const [name,field] of Object.entries(fields)) {
  const label=element("label",field.label);
  const select=element("select");select.name=name;
  for(const [value,title] of Object.entries(field.options)) select.add(new Option(title,value));
  select.value="unknown";
  label.append(select);byId("conditions").append(label);
}
const form=byId("offer");
function setStages(){
  const stages=form.elements.stage;
  const old=stages.value;
  stages.replaceChildren();
  const kind=form.elements.kind.value;
  for(const [key,title] of Object.entries(stageLabels)){
    if ((kind==="prize" && key==="assigned") || (kind==="contract" && key==="awarded")) continue;
    stages.add(new Option(title,key));
  }
  if([...stages.options].some(option=>option.value===old)) stages.value=old;
}
setStages();
form.elements.kind.addEventListener("change",setStages);
byId("scope").addEventListener("change",()=>review());
byId("new").addEventListener("click",()=>byId("editor").showModal());
byId("cancel").addEventListener("click",()=>byId("editor").close());
form.addEventListener("submit",event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  const title=data.title.trim();
  if (!title){form.elements.title.setCustomValidity("Enter an opportunity name.");form.reportValidity();return;}
  const item={...data,title,id:crypto.randomUUID(),amount:Number(data.amount),description:"Reviewed from the terms you entered in this session."};
  cases.push(item);form.reset();setStages();
  for (const name of Object.keys(fields)) form.elements[name].value="unknown";
  byId("editor").close();
  byId("scope").value="full";show(item);
});
form.elements.title.addEventListener("input",()=>form.elements.title.setCustomValidity(""));
const ask=byId("ask");
function requestedScope(question, inferredScope) {
  if (/\b(whole offer|entire offer|everything|full review)\b/i.test(question)) return "full";
  const subjects=new Set();
  // Leave unfamiliar clauses to the model, especially in questions with more than one part.
  for (const clause of question.split(/\b(?:and|or|also)\b|[;?]/i).map(part=>part.trim()).filter(Boolean)) {
    const entryCost=/\b(?:entry|upfront|up-front|application) (?:fee|cost)|\b(?:fee|cost|pay(?:ing)?) to (?:join|enter|apply)\b/gi;
    const clientTerms=clause.replace(entryCost,"upfront");
    const eligibility=/\b(from home|remote(?:ly)?|location|language|french|france|eligib\w*|upfront|up-front)\b/i.test(clientTerms);
    const remuneration=/\b(money|paid|pay me|payday|paycheck|payment|salary|earn(?:ing)?s?|wages?|receipt|reserved funds?|funding|funded|fee|promised amount)\b/i.test(clientTerms);
    if (!eligibility && !remuneration) return inferredScope;
    if (eligibility) subjects.add("terms");
    if (remuneration) subjects.add("payment");
  }
  if (subjects.size===2) return "full";
  return subjects.size===1 ? [...subjects][0] : inferredScope;
}
ask.addEventListener("submit",async event=>{
  event.preventDefault();
  const status=byId("model-status");
  const options={expectedInputs:[{type:"text",languages:["en"]}],expectedOutputs:[{type:"text",languages:["en"]}]};
  const button=ask.querySelector("button");
  button.disabled=true;
  let session;
  try {
    const model=globalThis.LanguageModel;
    if (!model || await model.availability(options)!=="available") {
      status.textContent="An installed browser language model is unavailable. Choose a review scope above.";
      return;
    }
    session=await model.create(options);
    const schema={type:"object",properties:{scope:{type:"string",enum:["terms","payment","full"]}},required:["scope"],additionalProperties:false};
    const inference=async request => {
      const prompt="Classify the following question about a work offer. Use terms for eligibility, location, language or upfront costs, payment for the client's funding and money payable to the worker, and full for a complete review or both topics. Return the scope as JSON. Question: "+request;
      const {scope:inferredScope}=JSON.parse(await session.prompt(prompt,{responseConstraint:schema}));
      if (!Object.hasOwn(prompts,inferredScope)) throw Error("Unknown scope.");
      const scope=requestedScope(request,inferredScope);
      byId("scope").value=scope;
      const source=scope===inferredScope ? "The on-device model selected " : "After checking the question's stated topics, the review uses ";
      status.textContent=source+byId("scope").selectedOptions[0].textContent.toLowerCase()+".";
      return scope;
    };
    await review("full",byId("question").value,inference);
  } catch {
    status.textContent="The on-device model could not route the question. Choose a review scope above.";
  } finally {session?.destroy();button.disabled=false;}
});
show(current);
