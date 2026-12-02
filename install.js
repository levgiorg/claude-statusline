#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

// Each script and the settings.json key that runs it
const SCRIPTS = [
  { file: 'statusline-command.js', key: 'statusLine' },
  { file: 'subagent-statusline.js', key: 'subagentStatusLine' },
];
const claudeDir = path.join(os.homedir(), '.claude');
const settingsPath = path.join(claudeDir, 'settings.json');
const localSettingsPath = path.join(claudeDir, 'settings.local.json');

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(file + ' is not valid JSON, fix it and rerun: ' + e.message);
  }
}

function installScript(script) {
  const target = path.join(claudeDir, script.file);
  fs.copyFileSync(path.join(__dirname, script.file), target);
  console.log('Installed ' + target);

  // Forward slashes work for node on Windows and survive both cmd and Git Bash
  const command = 'node "' + target.split(path.sep).join('/') + '"';
  return { [script.key]: { type: 'command', command: command } };
}

function install() {
  fs.mkdirSync(claudeDir, { recursive: true });

  const entries = SCRIPTS.map(installScript);
  const settings = readJson(settingsPath);
  if (fs.existsSync(settingsPath)) fs.copyFileSync(settingsPath, settingsPath + '.bak');
  const updated = Object.assign({}, settings, ...entries);
  fs.writeFileSync(settingsPath, JSON.stringify(updated, null, 2) + '\n');

  console.log(SCRIPTS.map(s => s.key).join(' and ') + ' set in ' + settingsPath);

  const local = readJson(localSettingsPath);
  for (const script of SCRIPTS) {
    if (local[script.key]) {
      console.warn('Warning: ' + localSettingsPath + ' has its own ' + script.key + ', which overrides settings.json. Remove it to use this one.');
    }
  }
}

try {
  install();
} catch (e) {
  console.error('Install failed: ' + e.message);
  process.exit(1);
}
