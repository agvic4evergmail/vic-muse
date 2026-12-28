const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const pkgPath = path.join(rootDir, 'package.json');
const versionJsonPath = path.join(rootDir, 'web-vic-muse', 'version.json');

const bumpType = process.argv[2] || 'patch'; // patch | minor | major
const releaseNotes = process.argv[3] || '';

function bumpVersion(current, type) {
  const parts = current.split('.').map((n) => parseInt(n, 10) || 0);
  if (type === 'major') return `${parts[0] + 1}.0.0`;
  if (type === 'minor') return `${parts[0]}.${parts[1] + 1}.0`;
  if (type === 'patch') return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  if (/^\d+\.\d+\.\d+$/.test(type)) return type;
  throw new Error(`Tipe versi tidak valid: "${type}". Gunakan patch, minor, major, atau X.Y.Z`);
}

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const oldVersion = pkg.version;
const newVersion = bumpVersion(oldVersion, bumpType);

pkg.version = newVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

const notes = releaseNotes || `Update VIC MUSE v${newVersion}`;
const manifest = {
  version: newVersion,
  releasedAt: new Date().toISOString(),
  downloadPage: 'https://viccry.id/vic-muse/',
  macDmg: `./downloads/VIC-MUSE-${newVersion}-mac-arm64.dmg`,
  macZip: `./downloads/VIC-MUSE-${newVersion}-mac-arm64.zip`,
  winExe: `./downloads/VIC-MUSE-${newVersion}-win-x64.exe`,
  winZip: `./downloads/VIC-MUSE-${newVersion}-win-x64.zip`,
  notes,
};
fs.writeFileSync(versionJsonPath, JSON.stringify(manifest, null, 2) + '\n');

console.log(`Versi dinaikkan: v${oldVersion} -> v${newVersion}`);

run('git add -A');
run(`git commit -m "release: v${newVersion} - ${notes.replace(/"/g, "'")}"`);
run(`git tag -a v${newVersion} -m "VIC MUSE v${newVersion}"`);
run('git push origin main --tags');

console.log(`\nSelesai! Tag v${newVersion} sudah di-push ke GitHub.`);
console.log('GitHub Actions akan otomatis build macOS & Windows lalu upload ke cPanel viccry.id/vic-muse.');
