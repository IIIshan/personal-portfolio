// Lightweight syntax highlighter for blog code blocks.
// Covers the three languages actually used in content.ts (bash, yaml, dockerfile).
// Security: HTML is escaped BEFORE tokenization so no raw markup can survive.
// Token classes map to the site's 4-accent palette in CodeBlock.css.

type Rule = { re: RegExp; cls: string }

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// Dockerfile instruction keywords (line-leading)
const DOCKER_KW =
  /^(\s*)(FROM|RUN|COPY|CMD|ENTRYPOINT|WORKDIR|ENV|EXPOSE|ARG|USER|VOLUME|LABEL|ADD|HEALTHCHECK|SHELL|STOPSIGNAL|ONBUILD)\b/
// Common shell command-position words
const SHELL_CMD =
  /\b(docker|docker-compose|sudo|apt|apt-get|yum|dnf|brew|curl|wget|git|npm|npx|yarn|pnpm|node|python3?|pip3?|echo|cd|ls|cat|grep|sed|awk|mkdir|rm|cp|mv|chmod|chown|export|source|kubectl|helm|terraform|ansible|systemctl|ssh|scp|tar|make)\b/g

// Escaped-text token rules, applied in order; first match at a position wins.
// Operate on already-escaped text (so &lt; etc. are safe literals).
const COMMON: Rule[] = [
  { re: /#.*$/m, cls: 'tok-comment' }, // # comments (bash/yaml/dockerfile)
  { re: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/, cls: 'tok-string' }, // quoted strings
  { re: /\b\d+(?:\.\d+)?\b/, cls: 'tok-number' }, // numbers
  { re: /(?:^|\s)(--?[a-zA-Z][\w-]*)/, cls: 'tok-flag' }, // CLI flags -x / --long
]

function highlightLine(escLine: string, lang: string): string {
  let out = ''
  let rest = escLine

  // Dockerfile: colour the leading instruction keyword
  if (lang === 'dockerfile' || lang === 'docker') {
    const m = rest.match(DOCKER_KW)
    if (m) {
      out += m[1] + `<span class="tok-keyword">${m[2]}</span>`
      rest = rest.slice(m[0].length)
    }
  }

  // YAML: colour a leading "key:"
  if (lang === 'yaml' || lang === 'yml') {
    const m = rest.match(/^(\s*)([\w.$-]+)(\s*:)/)
    if (m) {
      out += m[1] + `<span class="tok-key">${m[2]}</span>` + m[3]
      rest = rest.slice(m[0].length)
    }
  }

  // Scan the remainder for common tokens (comment/string/number/flag)
  while (rest.length > 0) {
    let best: { idx: number; len: number; cls: string } | null = null
    for (const rule of COMMON) {
      const re = new RegExp(rule.re.source, rule.re.flags.replace('g', ''))
      const m = rest.match(re)
      if (m && m.index !== undefined) {
        // For the flag rule, the capture group (1) is the actual flag; align index/len to it
        const gi = rule.cls === 'tok-flag' && m[1] ? m[0].indexOf(m[1], 0) + m.index : m.index
        const gl = rule.cls === 'tok-flag' && m[1] ? m[1].length : m[0].length
        if (best === null || gi < best.idx) best = { idx: gi, len: gl, cls: rule.cls }
      }
    }
    if (best === null) {
      out += applyShellKeywords(rest, lang)
      break
    }
    out += applyShellKeywords(rest.slice(0, best.idx), lang)
    out += `<span class="${best.cls}">${rest.slice(best.idx, best.idx + best.len)}</span>`
    rest = rest.slice(best.idx + best.len)
  }
  return out
}

// Colour shell command words inside plain (non-token) segments
function applyShellKeywords(seg: string, lang: string): string {
  if (lang !== 'bash' && lang !== 'sh' && lang !== 'shell' && lang !== 'dockerfile' && lang !== 'docker') return seg
  return seg.replace(SHELL_CMD, '<span class="tok-keyword">$1</span>')
}

/** Return highlighted HTML for a code block. Unknown languages → escaped plain text. */
export function highlight(code: string, lang: string): string {
  const escaped = escapeHtml(code)
  const known = ['bash', 'sh', 'shell', 'yaml', 'yml', 'dockerfile', 'docker']
  if (!known.includes(lang)) return escaped // plain, already escaped
  return escaped
    .split('\n')
    .map((line) => highlightLine(line, lang))
    .join('\n')
}
