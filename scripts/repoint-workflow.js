#!/usr/bin/env node
// Riscrive i nodi Contabo di un export workflow verso un altro pacchetto.
// Uso:
//   node repoint-workflow.js <input.json> <output.json> <nuovo-pacchetto>
// Esempio:
//   node repoint-workflow.js workflow.json workflow-fork.json n8n-nodes-contabo-anub-bizcom
//
// Cambia solo il prefisso del tipo nodo:
//   n8n-nodes-contabo-anub.contabo -> <nuovo-pacchetto>.contabo
// Le credenziali (contaboApi, smtp) e i nomi dei nodi restano invariati.

const fs = require('node:fs');

const [input, output, newPackage] = process.argv.slice(2);

if (!input || !output || !newPackage) {
	console.error('Uso: node repoint-workflow.js <input.json> <output.json> <nuovo-pacchetto>');
	process.exit(1);
}

const OLD_PACKAGE = 'n8n-nodes-contabo-anub';

const workflow = JSON.parse(fs.readFileSync(input, 'utf8'));
let changed = 0;

for (const node of workflow.nodes ?? []) {
	if (typeof node.type === 'string' && node.type.startsWith(`${OLD_PACKAGE}.`)) {
		node.type = `${newPackage}.${node.type.slice(OLD_PACKAGE.length + 1)}`;
		changed++;
	}
}

if (changed === 0) {
	console.error(`Nessun nodo con tipo "${OLD_PACKAGE}.*" trovato in ${input}`);
	process.exit(2);
}

fs.writeFileSync(output, JSON.stringify(workflow, null, 2) + '\n');
console.log(`Riscritti ${changed} nodi verso "${newPackage}" -> ${output}`);
