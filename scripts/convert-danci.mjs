import fs from 'fs';
import path from 'path';

const raw = JSON.parse(fs.readFileSync(
  path.resolve('D:\\English\\danci', '高考教材大纲英语单词表.json'), 'utf-8'
));

const entries = raw.sections.flatMap(s => s.entries).filter(e => e.word && e.word.trim());

function esc(s) {
  return (s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

const idCount = new Map();
const rows = entries.map(e => {
  const word = esc(e.word);
  const phone = esc(e.pronunciation);
  const posArr = (e.part_of_speech || e.pos || '').split(';').map(s => s.trim()).filter(Boolean);
  const def = esc(e.meaning);
  let baseId = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!baseId) baseId = 'x';
  const count = idCount.get(baseId) || 0;
  idCount.set(baseId, count + 1);
  const id = count > 0 ? baseId + '_' + count : baseId;
  return { word, phone, posArr, def, id, needsSuffix: count > 0 };
});

const lines = rows.map(r => {
  const idParam = r.needsSuffix ? `, '${r.id}'` : '';
  return `  w('${r.word}', '${r.phone}', ${JSON.stringify(r.posArr)}, '${r.def}', '', '', 'tier1', []${idParam}),`;
});

const out = `import type { Word } from "@/types";
import { w } from "./_helpers";

export const danciWords: Word[] = [
${lines.join('\n')}
];
`;

fs.writeFileSync('lib/vocabulary/danci.ts', out, 'utf-8');
console.log('done: ' + entries.length + ' words');
