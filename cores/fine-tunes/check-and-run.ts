import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeCoreHashes, syncAllCores } from './sync-cores';
import { executeFineTunes } from './run-finetunes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STATE_PATH = path.join(__dirname, '.cores-state.json');

function main() {
  const force = process.argv.includes('--force');

  // Always sync /cores → generated files (including UI_THEME.md → theme.generated.css)
  syncAllCores();

  const currentHashes = computeCoreHashes();
  let previousHash = '';
  let previousFiles: Record<string, string> = {};

  if (fs.existsSync(STATE_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
      previousHash = parsed.combinedBalanceHash || '';
      previousFiles = parsed.balanceAffecting || {};
    } catch {
      previousHash = '';
    }
  }

  if (!force && previousHash === currentHashes.combinedBalanceHash) {
    console.log(
      '[finetune:check] No non-UI core files changed (UI_THEME.md changes do not trigger fine-tunes). Skipping fine-tunes.'
    );
    return;
  }

  const changedFiles = Object.keys({ ...previousFiles, ...currentHashes.balanceAffecting }).filter(
    (k) => previousFiles[k] !== currentHashes.balanceAffecting[k]
  );

  console.log(
    force
      ? '[finetune:check] Forced fine-tune run requested.'
      : `[finetune:check] Balance-affecting core changes detected (${changedFiles.join(', ') || 'initial run'}). Re-running fine-tunes...`
  );
  executeFineTunes();
}

main();
