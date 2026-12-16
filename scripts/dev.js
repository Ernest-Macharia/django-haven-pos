import { spawn } from 'node:child_process';

const server = spawn('python3', ['server/app.py'], { stdio: 'inherit' });
let vite;
let stopping = false;

const stop = () => {
  if (stopping) return;
  stopping = true;
  server.kill('SIGTERM');
  vite?.kill('SIGTERM');
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.on('exit', (code) => {
  if (!stopping && code !== 0) process.exitCode = code || 1;
  stop();
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
for (let attempt = 0; attempt < 100 && !stopping; attempt += 1) {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/health');
    if (response.ok) break;
  } catch { /* Django is running migrations or starting its dev server. */ }
  await wait(300);
}

if (!stopping) {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/health');
    if (!response.ok) throw new Error('Django did not become ready.');
    vite = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'dev:vite'], { stdio: 'inherit' });
    vite.on('exit', (code) => { if (!stopping && code !== 0) process.exitCode = code || 1; stop(); });
  } catch (error) {
    console.error(error.message);
    stop();
  }
}
