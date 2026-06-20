import { readFileSync, writeFileSync } from "node:fs";

const sourcePath = new URL("./alibaba-copy-paste-send-pack.md", import.meta.url);
const outputPath = new URL("./alibaba-send-console.html", import.meta.url);
const source = readFileSync(sourcePath, "utf8");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sectionBlocks(markdown) {
  const matches = [...markdown.matchAll(/^##\s+(\d+)\.\s+(.+)$/gm)];

  return matches.map((match, index) => {
    const start = match.index;
    const end = matches[index + 1]?.index ?? markdown.length;
    return {
      number: Number(match[1]),
      title: match[2].trim(),
      body: markdown.slice(start, end),
    };
  });
}

function extractFirst(pattern, text) {
  return text.match(pattern)?.[1]?.trim() || "";
}

function parseSection(section) {
  const urlsBlock = extractFirst(/^URLs?:\n+((?:- .+\n?)+)/m, section.body);
  const inlineUrl = extractFirst(/^URL:\s*(https?:\/\/\S+)/m, section.body);
  const urls = urlsBlock
    ? [...urlsBlock.matchAll(/-\s+(https?:\/\/\S+)/g)].map((match) => match[1])
    : inlineUrl
      ? [inlineUrl]
      : [];
  const focus = extractFirst(/^Focus:\s*(.+)$/m, section.body);
  const message = extractFirst(/```text\n([\s\S]*?)\n```/m, section.body);

  return {
    ...section,
    urls,
    focus,
    message,
  };
}

const entries = sectionBlocks(source)
  .map(parseSection)
  .filter((entry) => entry.message && entry.urls.length)
  .sort((a, b) => a.number - b.number);

const cards = entries
  .map((entry) => {
    const supplierId = `supplier-${entry.number}`;
    const links = entry.urls
      .map((url, index) => {
        const label = entry.urls.length > 1 ? `Open URL ${index + 1}` : "Open supplier";
        return `<a class="link-button" href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label}</a>`;
      })
      .join("");

    return `
      <article class="supplier-card" data-card="${entry.number}">
        <header class="card-header">
          <div>
            <p class="card-kicker">#${entry.number}</p>
            <h2>${escapeHtml(entry.title)}</h2>
            <p>${escapeHtml(entry.focus)}</p>
          </div>
          <div class="card-actions">
            ${links}
            <button type="button" data-copy="${supplierId}">Copy message</button>
          </div>
        </header>
        <textarea id="${supplierId}" spellcheck="false">${escapeHtml(entry.message)}</textarea>
        <footer class="proof-grid">
          <label>
            <input type="checkbox" data-proof="${entry.number}:success" />
            Success page visible
          </label>
          <label>
            <input type="checkbox" data-proof="${entry.number}:bubble" />
            Sent chat bubble visible
          </label>
          <label>
            <input type="checkbox" data-proof="${entry.number}:thread" />
            Message Center thread visible
          </label>
          <input type="text" data-note="${entry.number}" placeholder="Proof note, thread URL, or blocker" />
        </footer>
      </article>
    `;
  })
  .join("\n");

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>DockCycle Alibaba Send Console</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f6f4ef;
        --ink: #17211b;
        --muted: #627069;
        --line: #d9d5c9;
        --panel: #fffdf8;
        --accent: #1f7a5a;
        --accent-dark: #14563e;
        --warning: #8a5a12;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font: 15px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      header.page-header {
        position: sticky;
        top: 0;
        z-index: 2;
        border-bottom: 1px solid var(--line);
        background: rgba(246, 244, 239, 0.94);
        backdrop-filter: blur(12px);
      }

      .header-inner,
      main {
        width: min(1180px, calc(100% - 32px));
        margin: 0 auto;
      }

      .header-inner {
        display: flex;
        gap: 24px;
        align-items: center;
        justify-content: space-between;
        padding: 18px 0;
      }

      h1,
      h2,
      p {
        margin: 0;
      }

      h1 {
        font-size: clamp(24px, 4vw, 38px);
        line-height: 1.05;
      }

      h2 {
        font-size: 20px;
        line-height: 1.15;
      }

      .summary {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        color: var(--muted);
      }

      .summary span {
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--panel);
        padding: 6px 10px;
      }

      main {
        display: grid;
        gap: 18px;
        padding: 24px 0 60px;
      }

      .notice {
        border: 1px solid color-mix(in srgb, var(--warning), var(--line) 65%);
        border-radius: 8px;
        background: #fff7e6;
        color: #4b3612;
        padding: 14px 16px;
      }

      .supplier-card {
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--panel);
        box-shadow: 0 10px 30px rgba(23, 33, 27, 0.06);
        overflow: hidden;
      }

      .card-header {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 16px;
        align-items: start;
        padding: 18px;
        border-bottom: 1px solid var(--line);
      }

      .card-kicker {
        color: var(--accent-dark);
        font-weight: 700;
        letter-spacing: 0;
        margin-bottom: 6px;
      }

      .card-header p:not(.card-kicker) {
        color: var(--muted);
        margin-top: 8px;
      }

      .card-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }

      button,
      .link-button {
        border: 1px solid var(--accent);
        border-radius: 6px;
        background: var(--accent);
        color: white;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 38px;
        padding: 8px 12px;
        text-decoration: none;
        font: inherit;
        font-weight: 700;
        letter-spacing: 0;
      }

      .link-button {
        background: transparent;
        color: var(--accent-dark);
      }

      button:active,
      .link-button:active {
        transform: translateY(1px);
      }

      textarea {
        display: block;
        width: 100%;
        min-height: 290px;
        resize: vertical;
        border: 0;
        border-bottom: 1px solid var(--line);
        background: #fffaf0;
        color: var(--ink);
        padding: 18px;
        font: 13px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }

      .proof-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(160px, 1fr)) minmax(220px, 1.2fr);
        gap: 10px;
        padding: 14px 18px 18px;
      }

      label {
        display: flex;
        gap: 8px;
        align-items: center;
        color: var(--muted);
      }

      input[type="text"] {
        min-width: 0;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: white;
        color: var(--ink);
        padding: 9px 10px;
        font: inherit;
      }

      @media (max-width: 820px) {
        .header-inner,
        .card-header,
        .proof-grid {
          grid-template-columns: 1fr;
        }

        .header-inner {
          align-items: start;
        }

        .card-actions {
          justify-content: flex-start;
        }
      }
    </style>
  </head>
  <body>
    <header class="page-header">
      <div class="header-inner">
        <div>
          <h1>DockCycle Alibaba Send Console</h1>
          <p>Generated from operations/alibaba-copy-paste-send-pack.md.</p>
        </div>
        <div class="summary">
          <span>${entries.length} messages</span>
          <span>Sorted by priority</span>
          <span>Manual proof required</span>
        </div>
      </div>
    </header>
    <main>
      <p class="notice">
        Only mark a supplier as sent after Alibaba shows a success page, sent chat bubble,
        or Message Center thread. This page copies messages and opens supplier links; it does not send automatically.
      </p>
      ${cards}
    </main>
    <script>
      const storageKey = "dockcycle-alibaba-send-console:v1";
      const state = JSON.parse(localStorage.getItem(storageKey) || "{}");

      function saveState() {
        localStorage.setItem(storageKey, JSON.stringify(state));
      }

      document.querySelectorAll("[data-copy]").forEach((button) => {
        button.addEventListener("click", async () => {
          const textarea = document.getElementById(button.dataset.copy);
          const original = button.textContent;
          let copied = false;
          try {
            await navigator.clipboard.writeText(textarea.value);
            copied = true;
          } catch {
            textarea.focus();
            textarea.select();
            try {
              copied = document.execCommand("copy");
            } catch {
              copied = false;
            }
          }
          button.textContent = copied ? "Copied" : "Selected";
          window.setTimeout(() => {
            button.textContent = original;
          }, 1400);
        });
      });

      document.querySelectorAll("[data-proof]").forEach((input) => {
        input.checked = Boolean(state[input.dataset.proof]);
        input.addEventListener("change", () => {
          state[input.dataset.proof] = input.checked;
          saveState();
        });
      });

      document.querySelectorAll("[data-note]").forEach((input) => {
        input.value = state["note:" + input.dataset.note] || "";
        input.addEventListener("input", () => {
          state["note:" + input.dataset.note] = input.value;
          saveState();
        });
      });
    </script>
  </body>
</html>
`;

writeFileSync(outputPath, html);
console.log(`Built ${new URL("./alibaba-send-console.html", import.meta.url).pathname} with ${entries.length} messages.`);
