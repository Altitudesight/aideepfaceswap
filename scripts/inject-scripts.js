import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const i = trimmed.indexOf('=');
    const key = trimmed.slice(0, i).trim();
    const val = trimmed.slice(i + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnvFile(path.join(root, '.env.local'));
loadEnvFile(path.join(root, '.env.production'));
loadEnvFile(path.join(root, '.env'));

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

async function injectScripts() {
  const indexPath = path.resolve(root, 'index.html');

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('inject-scripts: missing VITE_SUPABASE_* — skipping script inject');
    return;
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data, error } = await supabase
      .from('site_settings')
      .select('ga4_script, custom_head_scripts')
      .maybeSingle();

    if (error) {
      console.warn('inject-scripts: could not load site_settings —', error.message);
      return;
    }

    let html = fs.readFileSync(indexPath, 'utf-8');
    // Avoid duplicating if already injected
    if (html.includes('data-dfs-injected="true"')) {
      console.log('inject-scripts: already injected, skipping');
      return;
    }

    const scripts = `<!-- data-dfs-injected="true" -->\n${data?.ga4_script || ''}\n${data?.custom_head_scripts || ''}`;
    html = html.replace('</head>', `${scripts}\n</head>`);
    fs.writeFileSync(indexPath, html);
    console.log('Scripts injected successfully');
  } catch (error) {
    console.warn('inject-scripts: skipped due to error —', error?.message || error);
  }
}

injectScripts();
