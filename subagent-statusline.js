#!/usr/bin/env node
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
// One row per subagent in Claude Code's agent panel: name · model · effort · state.
// Claude Code sends {tasks:[...]} on stdin and reads one {"id","content"} JSON line per row.

const C_NAME = '\x1b[97m', C_MODEL = '\x1b[38;5;30m', C_EFFORT = '\x1b[38;5;135m', C_CTX = '\x1b[38;5;59m', C_DIM = '\x1b[90m', RST = '\x1b[39m';

function shortModel(id) {
  const m = /^claude-([a-z]+)-(\d{1,2})(?:-(\d{1,2}))?(?!\d)/.exec(String(id || ''));
  return m ? m[1][0].toUpperCase() + m[1].slice(1) + ' ' + m[2] + (m[3] ? '.' + m[3] : '') : String(id || '');
}

function tokens(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'k';
  return String(n);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', function (c) { raw += c; });
process.stdin.on('end', function () {
  let data;
  try { data = JSON.parse(raw); } catch (e) { return; }
  // A subagent that sets no effort runs at the session's, which the main status line saved.
  let sessionEffort = null;
  try {
    sessionEffort = fs.readFileSync(path.join(os.homedir(), '.cache', 'ccstatusline', 'effort-' + data.session_id + '.txt'), 'utf8').trim() || null;
  } catch (e) {}
  for (const t of (data && data.tasks) || []) {
    const effort = (t.effort && (t.effort.level || t.effort)) || sessionEffort;
    const parts = [
      C_NAME + (t.name || t.label || t.description || t.agentType || 'agent') + RST,
      t.agentType && (t.name || t.label || t.description) ? C_DIM + t.agentType + RST : null,
      t.model ? C_MODEL + shortModel(t.model) + RST : null,
      effort ? C_EFFORT + 'Effort: ' + effort + RST : null,
      t.tokenCount ? C_CTX + 'Ctx: ' + tokens(Number(t.tokenCount)) + RST : null,
      t.status ? C_DIM + t.status + RST : null
    ].filter(Boolean);
    process.stdout.write(JSON.stringify({ id: t.id, content: parts.join(' | ') }) + '\n');
  }
});
