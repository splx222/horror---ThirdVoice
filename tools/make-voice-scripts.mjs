// Builds one long Russian text per voice for ElevenLabs (generate by hand), plus a manifest used by tools/splitter.html.
// Run:  npm run voices
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'src/data/voice-lines.json'), 'utf8'));
const outDir = path.join(root, 'voice-scripts');
fs.mkdirSync(outDir, { recursive: true });

const BREAK = '<break time="2.5s" />';
const priority = ['NARRATOR', 'DANIEL_CAR', 'ELIZABETH', 'DANIEL', 'IMITATION', 'ECHO', 'SUBJECT', 'LITTLE_DANIEL', 'GUARD', 'DIRECTOR', 'SCIENTIST1', 'SCIENTIST2', 'ALERT', 'RADIO'];

const groups = {};
for (const l of data.lines) (groups[l.batch || l.voice] ||= []).push(l); // batch: lines added later get their own file

let totalChars = 0;
const summary = [];
for (const v of [...priority, ...Object.keys(groups).filter((k) => !priority.includes(k)).sort()]) {
  const lines = groups[v];
  if (!lines) continue;
  const text = lines.map((l) => l.tts || l.text).join(`\n${BREAK}\n`);
  const chars = text.length;
  totalChars += chars;
  fs.writeFileSync(path.join(outDir, `${v}.txt`), text + '\n', 'utf8');
  fs.writeFileSync(
    path.join(outDir, `${v}.manifest.json`),
    JSON.stringify({ voice: v, count: lines.length, ids: lines.map((l) => l.id) }, null, 2),
    'utf8'
  );
  const notes = lines.map((l, i) => `${String(i + 1).padStart(2, '0')}. ${l.id}${l.note ? '  — ' + l.note : ''}\n    ${l.tts || l.text}`).join('\n');
  fs.writeFileSync(path.join(outDir, `${v}.notes.txt`), `${data.voices[lines[0].voice].name} — ${data.voices[lines[0].voice].desc}${v !== lines[0].voice ? `\n(дополнительные кассеты; тот же голос, что и в ${lines[0].voice}.txt, если он уже есть)` : ''}\n\n${notes}\n`, 'utf8');
  summary.push(`${v.padEnd(14)} ${String(lines.length).padStart(3)} lines  ${String(chars).padStart(5)} chars   ${data.voices[lines[0].voice].desc}`);
}
// the long breaks add no credits; only the spoken characters count (break tags cost nothing in ElevenLabs).
const readme = `# Как сгенерировать голоса (ElevenLabs, бесплатный аккаунт)

1. Модель: **Eleven Multilingual v2** (Russian). Модель v3 тег <break> не понимает.
2. Для каждого файла <ГОЛОС>.txt:
   - выберите подходящий голос (описание ниже и в начале <ГОЛОС>.notes.txt);
   - вставьте весь текст целиком в Text-to-Speech, нажмите Generate;
   - скачайте mp3.
   Строки <break time="2.5s" /> между фразами делают 2.5 секунды тишины; по этой тишине файл потом режется.
   (Если в вашем интерфейсе break-теги читаются вслух — удалите их, а между фразами оставьте пустые строки и "..." — тогда в сплиттере уменьшите порог тишины.)
3. Откройте tools/splitter.html в браузере (двойной клик). Перетащите mp3 и <ГОЛОС>.manifest.json,
   проверьте, что число найденных кусков = числу строк, нажмите «Сохранить все».
4. Сохранённые файлы (<ID>.wav) положите в public/assets/audio/voice/.
   Игра сама найдёт их. Пока файла нет, показываются только субтитры.

Бесплатные кредиты считаются по символам. Всего символов к озвучке: ${totalChars} (лимит free — 10 000 в месяц).
Порядок важности: ELIZABETH, DANIEL, IMITATION, ECHO — остальное можно по мере кредитов.

## Файлы
${summary.map((s) => '- ' + s).join('\n')}

Нелюдские звуки (дыхание, крики, колыбельная, плач, смех) игра синтезирует сама.
Эхо — игра накладывает 3–4 копии голоса ECHO/DANIEL/ELIZABETH с разным питчем.
`;
fs.writeFileSync(path.join(outDir, 'README.md'), readme, 'utf8');
console.log(summary.join('\n'));
console.log('TOTAL chars:', totalChars);
