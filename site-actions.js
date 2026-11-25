import {examples, readPayment, readTerms} from "./review.js";

let selected = {...examples[0]};
export function selectOpportunity(item) { selected = {...item}; }

export function registerActions(registry) {
  const definitions = [
    ["read_terms","Read the selected opportunity's location, language and entry-cost evidence.",readTerms],
    ["read_payment","Read the selected opportunity's offered fee or prize, assignment status and payment evidence.",readPayment],
  ];
  for (const [name,description,inspect] of definitions) {
    registry.register({name,description,effect:"read",
      inputSchema:{type:"object",properties:{},additionalProperties:false},
      execute:() => ({opportunity:selected.title,...inspect(selected)})});
  }
}
