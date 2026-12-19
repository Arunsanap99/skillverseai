import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');
const PYTHON_STUDY_EXE = path.join(REPO_ROOT, 'ai-study-env', 'Scripts', 'python.exe');

const JUDGE0_LANG_IDS = {
  java: 62,
  python: 71,
  'c++': 54,
  cpp: 54,
  javascript: 63,
  js: 63,
};

function findLocalJdkBin() {
  const roots = [
    process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin') : '',
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft',
  ].filter(Boolean);

  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    const directJavac = path.join(root, 'javac.exe');
    const directJava = path.join(root, 'java.exe');
    if (fs.existsSync(directJavac) && fs.existsSync(directJava)) {
      return { javac: directJavac, java: directJava };
    }
    try {
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const binDir = path.join(root, entry.name, 'bin');
        const jc = path.join(binDir, 'javac.exe');
        const jv = path.join(binDir, 'java.exe');
        if (fs.existsSync(jc) && fs.existsSync(jv)) return { javac: jc, java: jv };
      }
    } catch {}
  }
  return null;
}

function runLocalProcess(exe, args, timeoutMs = 4500) {
  return new Promise((resolve) => {
    const child = spawn(exe, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { child.kill('SIGKILL'); } catch {}
        resolve({ exitCode: -1, stdout, stderr: `${stderr}\nExecution timed out`.trim() });
      }
    }, timeoutMs);

    child.stdout?.on('data', (d) => {
      if (stdout.length < 4000) stdout += d.toString();
    });
    child.stderr?.on('data', (d) => {
      if (stderr.length < 4000) stderr += d.toString();
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ exitCode: -1, stdout, stderr: err.message });
      }
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ exitCode: code ?? 0, stdout: stdout.trim(), stderr: stderr.trim() });
      }
    });
  });
}

async function tryJudge0Execution({ code, language, stdin = '' }) {
  const langKey = String(language || 'java').toLowerCase().trim();
  const languageId = JUDGE0_LANG_IDS[langKey];
  if (!languageId) return null;

  const baseUrl = String(env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
  }

  try {
    const res = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(7500),
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        stdin,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const statusId = Number(data?.status?.id || 0);
    const stdout = String(data?.stdout || '').trim();
    const stderr = String(data?.stderr || data?.compile_output || data?.message || '').trim();
    return {
      executed: statusId === 3,
      provider: 'judge0',
      stdout,
      stderr,
      exitCode: statusId === 3 ? 0 : 1,
      statusDescription: String(data?.status?.description || ''),
    };
  } catch {
    return null;
  }
}

/**
 * Executes programming code via Judge0 (if reachable/configured) or verified local runtimes
 * (Python / Node.js) without ever fabricating execution output.
 */
export async function executeCodeVerified({ code = '', language = 'Java', stdin = '' } = {}) {
  const source = String(code || '').trim();
  if (!source) {
    return { executed: false, provider: 'unavailable', stdout: '', stderr: 'Empty code', exitCode: 1 };
  }

  const langKey = String(language || 'Java').toLowerCase().trim();

  // 1. Try Judge0 first (supports Java, Python, C++, JavaScript)
  const j0 = await tryJudge0Execution({ code: source, language: langKey, stdin });
  if (j0) return j0;

  // 2. Local verified fallback for Java (if JDK installed), Python & JavaScript
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-exec-'));
  try {
    if (langKey === 'java') {
      const jdk = findLocalJdkBin();
      if (jdk) {
        const javaFile = path.join(tmpDir, 'Main.java');
        fs.writeFileSync(javaFile, source, 'utf-8');
        const comp = await runLocalProcess(jdk.javac, [javaFile], 6000);
        if (comp.exitCode !== 0) {
          return { executed: false, provider: 'local-jdk', stdout: comp.stdout, stderr: comp.stderr, exitCode: comp.exitCode };
        }
        const runRes = await runLocalProcess(jdk.java, ['-cp', tmpDir, 'Main'], 4500);
        return {
          executed: runRes.exitCode === 0,
          provider: 'local-jdk',
          stdout: runRes.stdout,
          stderr: runRes.stderr,
          exitCode: runRes.exitCode,
        };
      }
    }

    if (langKey === 'python' && fs.existsSync(PYTHON_STUDY_EXE)) {
      const pyFile = path.join(tmpDir, 'main.py');
      fs.writeFileSync(pyFile, source, 'utf-8');
      const r = await runLocalProcess(PYTHON_STUDY_EXE, [pyFile]);
      return {
        executed: r.exitCode === 0,
        provider: 'local-python',
        stdout: r.stdout,
        stderr: r.stderr,
        exitCode: r.exitCode,
      };
    }

    if (langKey === 'javascript' || langKey === 'js') {
      const jsFile = path.join(tmpDir, 'main.mjs');
      fs.writeFileSync(jsFile, source, 'utf-8');
      const r = await runLocalProcess(process.execPath, [jsFile]);
      return {
        executed: r.exitCode === 0,
        provider: 'local-node',
        stdout: r.stdout,
        stderr: r.stderr,
        exitCode: r.exitCode,
      };
    }
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }

  return {
    executed: false,
    provider: 'unavailable',
    stdout: '',
    stderr: `${language} runtime unavailable (Judge0 unreachable)`,
    exitCode: -1,
  };
}
