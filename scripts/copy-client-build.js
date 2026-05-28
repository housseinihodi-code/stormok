const fs = require('fs');
const path = require('path');

const sourceDir = path.join(__dirname, '..', 'client', 'build');
const targetDir = path.join(__dirname, '..', 'build');

if (!fs.existsSync(sourceDir)) {
  console.error('Source build directory not found:', sourceDir);
  process.exit(1);
}

fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });

console.log('Copied', sourceDir, 'to', targetDir);
