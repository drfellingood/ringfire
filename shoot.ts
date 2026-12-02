// Takes the screenshots in screenshots/ from the real game: starts headless Chrome, opens
// each scene listed in shots.json on the local server (node serve.ts), waits for the
// staged frame and saves Chrome's own JPEG capture. Node 22.18+, standard library only.
//   node serve.ts &   then   node shoot.ts [--chrome <path>] [--port 8080]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1]!;
};
const chrome = flag('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const port = Number(flag('--port', '8080'));
const debugPort = 9333;
const shots: { name: string; query: string; quality?: number }[] = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const browser = spawn(chrome, [
  '--headless=new',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'ringfire-shoot-'))}`,
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function pageSocket(): Promise<string> {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t: { type: string }) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome still starting.
    }
    await sleep(200);
  }
  throw new Error('Chrome did not open a debugging page');
}

const ws = new WebSocket(await pageSocket());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const waiting = new Map<number, (v: any) => void>();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(String(e.data));
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)!(msg.result ?? msg.error);
    waiting.delete(msg.id);
  }
});
function send(method: string, params: object = {}): Promise<any> {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((r) => waiting.set(id, r));
}

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (const shot of shots) {
  await send('Page.navigate', { url: `http://localhost:${port}/${shot.query}` });
  for (let i = 0; i < 100; i += 1) {
    const r = await send('Runtime.evaluate', { expression: 'document.body && document.body.dataset.ready === "true"', returnByValue: true });
    if (r.result?.value === true) break;
    await sleep(100);
  }
  await sleep(300);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: shot.quality ?? 86 });
  const bytes = Buffer.from(data, 'base64');
  writeFileSync(join(here, 'screenshots', shot.name), bytes);
  console.log(`screenshots/${shot.name}: ${bytes.length} bytes`);
}
ws.close();
browser.kill();
