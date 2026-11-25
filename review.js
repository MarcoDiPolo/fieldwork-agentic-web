export const fields = {
  remote: {label: "Location", options: {yes: "Fully remote", no: "Travel required", unknown: "Unspecified"}},
  french: {label: "Working language", options: {yes: "French accepted throughout", no: "Another language required", unknown: "Unspecified"}},
  upfront: {label: "Upfront cost", options: {yes: "No purchase required", no: "Purchase required", unknown: "Unspecified"}},
  eligibility: {label:"Participation",options:{yes:"France, non-students eligible",no:"Affiliation or location excludes you",unknown:"Unspecified"}},
};

export const examples = [
  {id:"caption", title:"Caption review", kind:"contract", amount:80, stage:"advertised", remote:"yes", french:"yes", upfront:"yes", description:"A studio offers a fixed fee to review French captions from home. The reviewer supplies a computer. No purchase is required."},
  {id:"puzzle", title:"Puzzle prize", kind:"prize", amount:200, stage:"submitted", remote:"yes", french:"yes", upfront:"yes", description:"A free online puzzle contest accepts French entries. An entry receipt confirms submission. A jury will award one prize."},
  {id:"device", title:"Device trial", kind:"contract", amount:60, stage:"assigned", remote:"yes", french:"yes", upfront:"no", description:"The client assigns a remote trial in French and requires the tester to buy a device first."},
  {id:"archive", title:"Archive transcription", kind:"contract", amount:120, stage:"received", remote:"yes", french:"yes", upfront:"yes", description:"A remote French transcription contract has a matching settlement receipt for the full agreed fee. The worker had no required upfront expense."},
  {id:"interview", title:"Interview panel", kind:"contract", amount:50, stage:"advertised", remote:"unknown", french:"unknown", upfront:"unknown", description:"The call for interviews advertises a fee. Location, working language and purchase requirements are missing."}
];
examples.unshift({id:"proof",title:"Museum audio guide",kind:"contract",amount:160,stage:"assigned",remote:"yes",french:"yes",upfront:"yes",eligibility:"yes",funding:"verified",due:"2026-12-12",description:"The client assigned French audio-guide review. An independent escrow receipt covers the full fee. The agreement sets a release date after approval of the completed work."});
const extra = {
  caption:{eligibility:"yes",funding:"promised",due:"2026-12-02"},puzzle:{eligibility:"yes",funding:"unknown",due:""},
  device:{eligibility:"yes",funding:"promised",due:"2026-12-09"},archive:{eligibility:"yes",funding:"unknown",due:""},
  interview:{eligibility:"unknown",funding:"unknown",due:""}
};
for (const item of examples) Object.assign(item,extra[item.id]);

export const stageLabels = {
  advertised:"Listing only", submitted:"Application receipt", assigned:"Assignment received",
  awarded:"Prize awarded", received:"Payment receipt for full amount"
};
export function readTerms(item) {
  const checks = Object.entries(fields).map(([name, field]) => ({
    label:field.label, evidence:field.options[item[name]], result:item[name]
  }));
  const verdict = checks.some(x => x.result==="no") ? "Outside your criteria" :
    checks.some(x => x.result==="unknown") ? "Needs clarification" : "Meets the stated criteria";
  return {verdict,checks};
}
export function readPayment(item) {
  const status=stageLabels[item.stage];
  const label=item.kind==="prize" ? "Competitive prize" : "Contract fee";
  const received = item.stage==="received";
  const reserved = item.funding==="verified";
  const entitled = item.kind==="prize" ? item.stage==="awarded" : item.stage==="assigned";
  const priority = !received && reserved && entitled && Boolean(item.due);
  return {label,advertisedEUR:item.amount,evidence:status,receivedEUR:received ? item.amount : null,
    due:item.due || null, priority, funding:reserved ? "Independent proof that the full amount is reserved" :
      item.funding==="promised" ? "Payer's promise only" : "No independent funding evidence",
    conclusion:received ? "Payment receipt recorded" : priority ? "Reserved funds and a written payment date" :
      item.kind==="prize" && item.stage!=="awarded" ? "Prize depends on selection" : "Payment terms need evidence"};
}
export function priorityGroup(item) {
  if (item.stage==="received") return 4;
  const {verdict}=readTerms(item);
  if (verdict==="Outside your criteria") return 3;
  if (verdict==="Needs clarification") return 2;
  return readPayment(item).priority ? 0 : 1;
}
export function rankOpportunities(items) {
  return [...items].sort((a,b) => priorityGroup(a)-priorityGroup(b) ||
    (priorityGroup(a)===0 ? a.due.localeCompare(b.due) : 0));
}
