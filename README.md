# Fieldwork

Fieldwork is a browser-based desk for reviewing remote opportunities in French. Choose an example and ask about working terms or payment. Two specialist agents read the example's evidence and report what it establishes. The examples are fictional.

[Open the demo](https://marcodipolo.github.io/fieldwork-agentic-web/) · [Agent manifest](https://marcodipolo.github.io/fieldwork-agentic-web/agent-manifest.json)

The demo runs locally in the browser. It needs no account or paid model. The default router handles the listed questions deterministically. To run the site from this source, serve this directory with a static web server, for example `python -m http.server 8000`, and open the resulting localhost address.

## Ask a question with a local model

On a compatible desktop Chrome with Gemini Nano installed, open **How this review runs**, enter an English question and choose **Ask**. Ask whether you can work from France in French to see the terms reader. Ask who holds the money and when it will be paid to see the payment reader. A question that covers both subjects opens both reviews. The model proposes a scope. When every clause names a recognized subject, the coordinator checks the proposed scope against those subjects. You can change the scope using the menu.

We tested six questions in Chrome 158 on Windows on November 26, 2026. All six returned the intended readers. The subject check corrected two of the model's suggestions. The page made no network requests during these questions. The default route also passed 18 checks in Edge, including manual scope changes, mobile layout and retrieval of the published graph from a second origin.

The published network name is `fieldwork` and its front agent is `desk`. The portable network definition and default peer bindings are in `fieldwork.network.json` and `links.json`.

## Licenses

The original Fieldwork code is distributed under the [MIT License](LICENSE). The bundled nsdeploy browser runtime is distributed under [Apache License 2.0](runtime/LICENSE.txt). Its [upstream attribution and change notices](runtime/README.md) and the notices in its bundled dependencies are retained.
