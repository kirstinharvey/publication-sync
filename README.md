# Publication sync

A free, daily GitHub Actions job that collects original Substack Notes and essays from **Mesologue** and **Culture Intelligence Lab** into one public file, `publications.json`. Both websites read that file directly. No server, database, API key, or paid service is involved.

## What it does

- Runs once a day (11:17 UTC, about 6 a.m. Eastern), or on demand from the **Actions** tab.
- Reads each publication's public Notes listing on Substack and its essay RSS feed.
- Keeps only your own original Notes and essays. Replies, restacks, and other people's posts are excluded.
- Merges new items with earlier ones, removes duplicates, and sorts newest first.
- If a source fails, items saved earlier are kept, and the failure is recorded under `sources`.

## One-time setup

1. Create a **public** repository named `publication-sync` in your GitHub account.
2. Upload `sync.mjs`, `publications.json`, `README.md`, and the `.github/workflows/sync.yml` file, keeping that folder path.
3. Open **Settings > Actions > General**, set **Workflow permissions** to **Read and write permissions**, and save.
4. Open the **Actions** tab, choose **Sync publications**, and click **Run workflow** once to confirm it works.

The shared feed address is then:

```
https://raw.githubusercontent.com/<your-github-username>/publication-sync/main/publications.json
```

## Connecting a website

Fetch the address above from the browser. GitHub serves it publicly and allows other websites to read it. Each item looks like:

```json
{
  "publicationKey": "cultureintelligencelab",
  "publication": "Culture Intelligence Lab",
  "type": "Note",
  "date": "2026-11-30T18:26:34.218Z",
  "title": "What happens when people and performance are treated as separate priorities?",
  "excerpt": "...",
  "url": "https://substack.com/@cultureintelligencelab/note/c-400659927"
}
```

The Culture Intelligence Lab website can show only its own writing by keeping items where `publicationKey` is `cultureintelligencelab`.

## Limits and upkeep

- **Free.** Public repositories get unlimited free GitHub Actions minutes. Each run takes under a minute.
- **Timing.** GitHub can start scheduled runs late, sometimes by an hour or more at busy times. GitHub's public file address can also show an older copy for up to about 5 minutes.
- **Inactivity.** GitHub pauses scheduled workflows after 60 days without repository activity. Each run that finds new writing commits an update, which counts as activity. If you go 60 days without posting, GitHub emails you; click **Enable workflow** on the Actions tab to resume.
- **Substack changes.** The Notes listing is a public Substack page, not an official API. If Substack changes it, Notes stop updating and the failure is shown in `sources`, while saved items remain.
