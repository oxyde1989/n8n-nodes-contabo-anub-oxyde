# Fork locale: n8n-nodes-contabo-anub

Copia locale del pacchetto community `n8n-nodes-contabo-anub@0.0.8`, con una
correzione locale, preparata per essere pubblicata come fork su npm e
installata su Elestio.

## Provenienza

- Pacchetto: `n8n-nodes-contabo-anub@0.0.8` da npm
- Integrità verificata: `sha512-vFF9qyfYClYR/84q3kjgHuk7swmNHSilS1GdJqPKs+tXL8JIJQ/Z45oEo4HKCOKoCLp3okTayub9mSVoP9KtFw==`
- Licenza: MIT (vedi `LICENSE.md`, mantenere il copyright originale)
- Author dichiarato: Antigravity / support@contabo.com
- Repository indicato nei metadati: https://github.com/contabo/n8n-nodes-contabo-anub (404 al 2026-12-09)
- Publisher npm: `anub7com`

## Patch locale applicata

In `dist/nodes/Contabo/Contabo.node.js`, branch `snapshot > delete`: rimosso
`Content-Type: application/json` dalla DELETE (l'API gateway Contabo rifiuta
body vuoto con content-type JSON).

```js
const requestHeaders = { ...headers };
delete requestHeaders['Content-Type'];
```

Dettagli in `/home/davide/Lavoro/TESTN8N/patches/`.

## Cosa cambiare prima di pubblicare

1. `package.json` → `name`: nuovo nome che, tolto l'eventuale scope, inizi con
   `n8n-nodes-` (es. `n8n-nodes-contabo-anub-bizcom`).
2. `package.json` → `version`: es. `0.0.9`.
3. `package.json` → `peerDependencies`: aggiungere `"n8n-workflow": "*"` se manca.
4. `package.json` → `repository`: URL del fork, se esiste.
5. `README.md`: dichiarare che è un fork con modifiche, non il pacchetto
   originale, e mantenere l'attribuzione.
6. Verificare che `dist/` contenga la patch:
   ```bash
   grep -n "delete requestHeaders\['Content-Type'\]" dist/nodes/Contabo/Contabo.node.js
   ```

## Pubblicazione

```bash
npm login
npm view <nome-pacchetto> version   # deve dare 404 se il nome è libero
npm publish --access public
```

Nota: una registry privata su n8n richiede licenza enterprise; per Elestio la
via gratuita è npm pubblico.

## Installazione su Elestio

1. Installare il fork come community node (`<nome>@<versione>`), NON anche
   l'originale: il tipo credenziale `contaboApi` andrebbe in conflitto.
2. Importare il workflow.
3. Ri-selezionare il nodo Contabo nei workflow: il tipo nodo cambia con il
   nome del pacchetto (es. `n8n-nodes-contabo-anub.contabo` →
   `n8n-nodes-contabo-anub-bizcom.contabo`).
4. Ricreare credenziali Contabo API e SMTP.

## Manutenzione

- Conservare il tarball upstream 0.0.8 e la patch.
- A ogni nuova release upstream: scaricare il tarball, confrontare il codice,
  riapplicare la patch (o prenderla upstream se risolta), bump versione, publish.
- Lo script `patches/apply-contabo-snapshot-delete.js` nella repo TESTN8N
  applica la patch in modo idempotente.
