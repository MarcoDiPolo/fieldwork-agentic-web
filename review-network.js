import {Engine} from "./runtime/engine.js";

const prompts = {
  full: ["Review the selected opportunity","Analyse complète","Full review of terms and payment"],
  terms: ["Check the terms","Is it remote with no upfront cost?","Puis-je travailler en français sans avance ?"],
  payment: ["Has money arrived?","What has been paid?","Le paiement est-il reçu ?"]
};
export {prompts};

// The browser routes these published intents locally, without an inference account.
// Website action receipts supply all facts. Unknown prompts receive no invented answer.
async function localCompletion({messages, tools}, inferScope) {
  const available = new Set(tools.map(tool => tool.function.name));
  const lastUser = messages.findLastIndex(message => message.role === "user");
  const request = messages[lastUser].content.trim();
  const receipts = messages.slice(lastUser + 1).filter(message => message.role === "tool");
  const response = content => ({content,toolCalls:[],finishReason:"stop"});
  if (receipts.length) {
    const result = {};
    for (const receipt of receipts) {
      const data = JSON.parse(receipt.content);
      if (receipt.name.startsWith("website_")) {
        if (data.status !== "succeeded") throw Error("The evidence reader could not complete this check.");
        return response(JSON.stringify(data.result));
      }
      if (!data.text) throw Error("Missing specialist result.");
      result[receipt.name === "terms_reader" ? "terms" : "payment"] = JSON.parse(data.text);
    }
    return response(JSON.stringify(result));
  }
  let names;
  const query = request.toLowerCase();
  if (available.has("terms_reader")) {
    const mode = inferScope ? await inferScope(request) : Object.keys(prompts).find(key => prompts[key].some(p => p.toLowerCase() === query));
    if (!Object.hasOwn(prompts,mode)) throw Error("Choose a published review question.");
    names = mode==="full" ? ["terms_reader","payment_reader"] : [mode==="terms" ? "terms_reader" : "payment_reader"];
  } else {
    const instruction = messages.find(message => message.role==="system").content;
    names = [instruction.includes("website_read_terms") ? "website_read_terms" : "website_read_payment"];
  }
  const toolCalls = names.map(name => {
    if (!available.has(name)) throw Error("A required capability is unavailable.");
    return {id:crypto.randomUUID(),type:"function",function:{name,arguments:JSON.stringify(name.startsWith("website_") ? {} : {request})}};
  });
  return {content:"",toolCalls,finishReason:"tool_calls"};
}
export async function startReview() {
  const engine=new Engine({originUrl:new URL("./",import.meta.url).href});
  engine.onConsent=async () => "decline";
  const {validation}=await engine.loadTop();
  if (validation.errors.length) throw Error(validation.errors.join(", "));
  return async (request,inferScope) => {
    engine.resetHistory();
    engine.top.llm={baseUrl:"browser://fieldwork",mock:false,chat:input => localCompletion(input,inferScope)};
    return JSON.parse(await engine.run(request));
  };
}
