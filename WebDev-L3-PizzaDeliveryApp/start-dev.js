const { spawn } = require('child_process');
const path = require('path');

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(name, cwd, args) {
  const child = spawn(npmCmd, args, {
    cwd: path.join(__dirname, cwd),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return child;
}

console.log('Starting Ovenly Backend (port 5000) & Frontend (port 5173)...');
const backend = launch('backend', 'backend', ['run', 'dev']);
const frontend = launch('frontend', 'frontend', ['run', 'dev']);

const shutdown = () => {
  backend.kill();
  frontend.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
