#!/usr/bin/env node
// One-shot, non-interactive replacement for `bubblewrap init`'s project
// generation. `bubblewrap init` always runs a long interactive wizard
// (host, name, packageId, colors, icons, signing key, ...) with no flag to
// skip it, which makes it unusable from CI. This script instead loads an
// already-complete twa-manifest.json (committed to the repo) directly and
// calls the same internal project-generation code `init` would have called
// after the wizard, so the Android project can be (re)generated with zero
// prompts whenever twa-manifest.json changes.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

function resolveBubblewrapCore() {
  const npmRoot = execSync('npm root -g').toString().trim();
  return path.join(npmRoot, '@bubblewrap', 'cli', 'node_modules', '@bubblewrap', 'core');
}

async function main() {
  const manifestFile = path.resolve('./twa-manifest.json');
  const corePath = resolveBubblewrapCore();
  const { TwaManifest, TwaGenerator, ConsoleLog, BufferedLog } = require(corePath);

  console.log('Loading twa-manifest.json ...');
  const twaManifest = await TwaManifest.fromFile(manifestFile);

  console.log('Generating Android (TWA) project ...');
  const twaGenerator = new TwaGenerator();
  const log = new BufferedLog(new ConsoleLog('Generating TWA'));
  await twaGenerator.createTwaProject('.', twaManifest, log, () => {});
  log.flush();

  const manifestContents = fs.readFileSync(manifestFile);
  const sum = crypto.createHash('sha1').update(manifestContents).digest('hex');
  fs.writeFileSync(path.resolve('./manifest-checksum.txt'), sum);

  console.log('Done: Android project + manifest-checksum.txt generated.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
