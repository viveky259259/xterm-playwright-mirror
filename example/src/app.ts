import { Terminal } from '@xterm/xterm';
import { PlaywrightMirrorAddon } from '@viveky/xterm-addon-playwright-mirror';

const PROMPT = '$ ';

const term = new Terminal({
  cols: 80,
  rows: 18,
  cursorBlink: true,
  theme: { background: '#1e1e1e', foreground: '#dddddd' }
});

const mirror = new PlaywrightMirrorAddon();

const container = document.getElementById('terminal-container')!;
term.loadAddon(mirror);
term.open(container);

term.writeln('Welcome to FakeREPL.');
term.writeln('Type a command and press Enter. Try `echo hi` or `help`.');
term.write(PROMPT);

let buffer = '';

term.onData(data => {
  for (const ch of data) {
    if (ch === '\r') {
      term.write('\r\n');
      runCommand(buffer.trim());
      buffer = '';
      term.write(PROMPT);
    } else if (ch === '\u007f') {
      if (buffer.length > 0) {
        buffer = buffer.slice(0, -1);
        term.write('\b \b');
      }
    } else if (ch >= ' ' && ch <= '~') {
      buffer += ch;
      term.write(ch);
    }
  }
});

function runCommand(cmd: string): void {
  if (!cmd) return;
  const [name, ...rest] = cmd.split(/\s+/);
  switch (name) {
    case 'echo':
      term.writeln(rest.join(' '));
      break;
    case 'help':
      term.writeln('Commands: echo <text>, help, date, clear');
      break;
    case 'date':
      term.writeln(new Date().toISOString());
      break;
    case 'clear':
      term.clear();
      break;
    default:
      term.writeln(`fakerepl: command not found: ${name}`);
  }
}

// Expose for tests / debugging
(window as any).term = term;
(window as any).mirror = mirror;
