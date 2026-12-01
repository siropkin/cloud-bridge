import { CHROME_STORE, PUBLIC_HOST } from './kinds';
import { escapeHtml, page } from './util';

// Pages for people, not developers: plain words, one obvious next action each.
// Re-check the apps' menus when they change (both changed within weeks in 2026).
const APPS = {
  claude: {
    name: 'Claude',
    url: 'https://claude.ai/customize/connectors',
    steps: [
      'Click <b>Add connector</b> → <b>Add custom connector</b>.',
      'Name it <b>Cloud Bridge</b>, paste the link, click <b>Add</b>, then <b>Connect</b>.',
      'On the Cloud Bridge page that opens, click <b>Allow</b>.',
    ],
    // Who can add it, from support.claude.com/en/articles/11175166 (read 2026-12-01).
    plan: "Works on Claude Free (one custom connector), Pro, Max and Ultra. On a Team or Enterprise plan an owner adds it first. Add it on the web or in the desktop app. Claude will say the connector isn't verified by Anthropic: that is expected.",
    after: 'Claude asks before it acts in your Chrome. Reading (listing tabs, reading a page, screenshots) can be allowed once for good; for other actions you trust, choose <b>Always allow</b>.',
  },
  chatgpt: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/plugins',
    steps: [
      'Click <b>Add</b> → <b>Add custom MCP server</b>.',
      'Name it <b>Cloud Bridge</b>, paste the link as the Server URL, choose <b>OAuth</b>, tick <b>I understand</b>, then <b>Create as a plugin</b> → <b>Connect</b>.',
      'On the Cloud Bridge page that opens, click <b>Allow</b>.',
    ],
    // From help.openai.com/en/articles/12584461 (read 2026-12-01); a personal plan wasn't tried.
    plan: "OpenAI's help page lists this for ChatGPT Business, Enterprise and Edu, on the web. Don't see the button? Your plan or workspace may not allow it.",
    after: '',
  },
} as const;

export type App = keyof typeof APPS;

// The first thing to type once an AI app has Cloud Bridge: it needs no sign-in on any website.
export const TRY_IT = '<b>Try it:</b> start a new chat and type: <b>Use Cloud Bridge to list my open tabs</b>';

// What signing in with GitHub gives Cloud Bridge (src/auth.ts asks for no scope and keeps the id and the login).
export const GITHUB_SIGN_IN = "A free account works. It is only your sign-in: Cloud Bridge gets your public username and account number, can't see your repositories and posts nothing.";

const COPY_CODE = `for (const b of document.querySelectorAll('button[data-copy]')) b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = 'Copied ✓'; }, () => { b.textContent = 'Select the link and copy it'; }));`;
// CSP hash of COPY_CODE: test/guide.spec.ts recomputes it, so an edit to the code fails until this is updated.
export const COPY_SCRIPT = { code: COPY_CODE, hash: 'yDXG+efyDh5T82T37yo2px34g3qLgIEl5uh5TZeV61w=' };

function connectorUrl(requestUrl: string): string {
  return new URL('/mcp', requestUrl).href;
}

// The connector link with a Copy button, then each app's steps (the chosen app first).
export function addSteps(requestUrl: string, first: App = 'claude'): string {
  const link = escapeHtml(connectorUrl(requestUrl));
  const order: App[] = first === 'chatgpt' ? ['chatgpt', 'claude'] : ['claude', 'chatgpt'];
  const apps = order.map((id) => {
    const a = APPS[id];
    return `<section><h2>${a.name}</h2>
<p><a class="button" href="${a.url}" target="_blank" rel="noopener">Open ${a.name}</a></p>
<ol>${a.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
<p>${TRY_IT}</p>
<p class="note">${[a.plan, a.after].filter(Boolean).join(' ')}</p></section>`;
  });
  return `<p>Your Cloud Bridge link:</p>
<p class="link"><code>${link}</code> <button data-copy="${link}">Copy</button></p>
${apps.join('\n')}
<details><summary>Claude Code, Cursor and other apps</summary>
<p><b>Claude Code</b>: in a terminal, run <code>claude mcp add --transport http cloud-bridge ${link}</code>, then type <code>/mcp</code> in Claude Code, choose cloud-bridge and sign in.</p>
<p><b>Cursor</b>: add this to <code>~/.cursor/mcp.json</code>; Cursor asks you to sign in the first time it connects: <code>{"mcpServers":{"cloud-bridge":{"url":"${link}"}}}</code></p>
<p>Any other app that can add a remote server with sign-in (OAuth) works with the link too.</p>
</details>`;
}

// Who is behind this address: the public one is the developer's, any other is somebody's own copy.
function whoRuns(requestUrl: string): string {
  const source = '<a href="https://github.com/siropkin/cloud-bridge">open source</a>';
  const policy = '<a href="https://github.com/siropkin/chrome-bridge/blob/master/PRIVACY.md">privacy policy</a>';
  return new URL(requestUrl).hostname === PUBLIC_HOST
    ? `Cloud Bridge is run by Ivan Seredkin, who makes Chrome Bridge. It is ${source}, and the ${policy} lists what it keeps.`
    : `This Cloud Bridge is run by whoever gave you this address, not by the maker of Chrome Bridge. Its code is ${source}, and the ${policy} lists what that code keeps.`;
}

export function homePage(request: Request): Response {
  return page(
    'Cloud Bridge',
    `<p>Lets Claude, ChatGPT and other AI apps use your own Chrome, with your tabs and the accounts you're signed in to. You stay in control: switch it off any time in the extension.</p>
<p>${whoRuns(request.url)}</p>
<ol>
<li><b>Install chrome-bridge</b> from the <a href="${CHROME_STORE}" target="_blank" rel="noopener">Chrome Web Store</a>.</li>
<li><b>Connect your Chrome</b>: click the chrome-bridge icon in your toolbar → ⚙ Settings → <b>Cloud AI apps</b> → Connect. Sign in with GitHub and confirm. ${GITHUB_SIGN_IN}</li>
<li><b>Add Cloud Bridge to your AI app</b>:</li>
</ol>
${addSteps(request.url)}
<p>Already set up? <a href="/app">Your Cloud Bridge</a> shows your connected Chrome profiles and AI apps, and lets you remove them or delete your data.</p>`,
    { script: COPY_SCRIPT },
  );
}

// /add?app=claude|chatgpt — the chrome-bridge popup's "Add to Claude" / "Add to ChatGPT".
export function addPage(request: Request): Response {
  const app: App = new URL(request.url).searchParams.get('app') === 'chatgpt' ? 'chatgpt' : 'claude';
  return page(`Add Cloud Bridge to ${APPS[app].name}`, addSteps(request.url, app), { script: COPY_SCRIPT });
}
