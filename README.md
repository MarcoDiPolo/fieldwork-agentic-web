# Fieldwork

Fieldwork is a browser-based desk for reviewing remote opportunities in French. Choose an example and ask about working terms or payment. Two specialist agents read the example's evidence and report what it establishes. The examples are fictional.

[Open the demo](https://marcodipolo.github.io/fieldwork-agentic-web/) · [Agent manifest](https://marcodipolo.github.io/fieldwork-agentic-web/agent-manifest.json)

The demo runs locally in the browser. It needs no account or paid model. The default router handles the listed questions deterministically. To run the site from this source, serve this directory with a static web server, for example `python -m http.server 8000`, and open the resulting localhost address.

The published network name is `fieldwork` and its front agent is `desk`. The portable network definition and default peer bindings are in `fieldwork.network.json` and `links.json`.

## Licenses

The original Fieldwork code is distributed under the [MIT License](LICENSE). The bundled nsdeploy browser runtime is distributed under [Apache License 2.0](runtime/LICENSE.txt). Its [upstream attribution and change notices](runtime/README.md) and the notices in its bundled dependencies are retained.
