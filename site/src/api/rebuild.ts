/* The public site is static, so publishing has to rebuild it. This asks GitHub Actions to run the deploy
   workflow (repository_dispatch). Needs GH_DISPATCH_TOKEN (fine-grained token: this repo, "Contents: read & write"
   is required by the dispatch API). Returns false when not configured or GitHub refuses; the edit is still saved. */
export async function triggerRebuild(env: { GH_DISPATCH_TOKEN?: string; GH_REPO?: string }): Promise<boolean> {
  if (!env.GH_DISPATCH_TOKEN) return false;
  const repo = env.GH_REPO || 'jobaeralam/Executive-Portfolio-Jobaer';
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GH_DISPATCH_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'portfolio-dashboard', 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: 'content-published' }),
    });
    if (!r.ok) console.warn('rebuild dispatch failed', r.status);
    return r.ok;
  } catch (e) { console.warn('rebuild dispatch error', String(e)); return false; }
}
