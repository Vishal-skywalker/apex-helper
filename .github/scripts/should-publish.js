const { execFileSync } = require('child_process');
const fs = require('fs');

const before = process.env.BEFORE;
const after = process.env.AFTER;

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function setPublish(publish) {
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\n`);
  }
}

function skip(reason) {
  console.log(reason);
  setPublish(false);
  process.exit(0);
}

function readJsonAt(commit, file) {
  return JSON.parse(git(['show', `${commit}:${file}`]));
}

function withoutVersion(pkg) {
  const copy = { ...pkg };
  delete copy.version;
  return copy;
}

function normalizeLockVersions(lock) {
  const copy = JSON.parse(JSON.stringify(lock));
  if (copy.version !== undefined) {
    copy.version = 'VERSION';
  }
  if (copy.packages && copy.packages[''] && copy.packages[''].version !== undefined) {
    copy.packages[''].version = 'VERSION';
  }
  return copy;
}

if (!before || /^0+$/.test(before) || !after) {
  skip('No previous commit to compare; skipping publish.');
}

const changed = git(['diff', '--name-only', before, after]).split('\n').filter(Boolean);
const allowed = new Set(['package.json', 'package-lock.json']);
const unexpected = changed.filter((file) => !allowed.has(file));
if (unexpected.length) {
  skip(`Publish skipped; files other than the version changed: ${unexpected.join(', ')}`);
}
if (!changed.includes('package.json')) {
  skip('Publish skipped; package.json version did not change.');
}

const oldPkg = readJsonAt(before, 'package.json');
const newPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!oldPkg.version || oldPkg.version === newPkg.version) {
  skip('Publish skipped; package.json version is unchanged.');
}

if (JSON.stringify(withoutVersion(oldPkg)) !== JSON.stringify(withoutVersion(newPkg))) {
  skip('Publish skipped; package.json changed beyond the version.');
}

if (changed.includes('package-lock.json')) {
  const oldLock = readJsonAt(before, 'package-lock.json');
  const newLock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
  if (oldLock.version !== oldPkg.version || newLock.version !== newPkg.version) {
    skip('Publish skipped; package-lock.json version does not match package.json.');
  }
  if (JSON.stringify(normalizeLockVersions(oldLock)) !== JSON.stringify(normalizeLockVersions(newLock))) {
    skip('Publish skipped; package-lock.json changed beyond the version.');
  }
}

console.log(`Version changed from ${oldPkg.version} to ${newPkg.version}; publishing.`);
setPublish(true);
