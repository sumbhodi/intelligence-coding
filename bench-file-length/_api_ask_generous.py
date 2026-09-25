#!/usr/bin/env python3
"""_api_ask_generous.py — COPY of 0z-desk/_api_ask.py with the prereg's changes only:
   max_tokens 1400 -> 24000 (harness bug 5: at 1400 a reasoning model spends the whole
   budget thinking and content never appears — 0/37 -> 35/37 on the same model),
   temperature 0 kept, stop_reason added to the USAGE line, and a fall-back to
   thinking-block content when no text blocks arrive (same rule _mlx_ask.py carries).
   Spends Sum's own credits (keys.json), so the token counts go to stderr every time —
   a bench you cannot price is a bench that teaches you nothing about escalating."""
import json, os, sys, urllib.request, urllib.error
model, path = sys.argv[1], sys.argv[2]
key = json.load(open(os.path.expanduser('~/Local/0z-desk/keys.json')))['anthropic']
prompt = open(path, encoding='utf-8', errors='replace').read()
body = json.dumps({"model": model, "max_tokens": 24000, "temperature": 0,
                   "messages": [{"role": "user", "content": prompt}]}).encode()
try:
    r = urllib.request.urlopen(urllib.request.Request(
        'https://api.anthropic.com/v1/messages', data=body,
        headers={'content-type': 'application/json', 'x-api-key': key,
                 'anthropic-version': '2023-06-01'}), timeout=1800)
    j = json.loads(r.read())
    text = ''.join(b.get('text', '') for b in j.get('content', []) if b.get('type') == 'text')
    if not text.strip():
        # ⚠ REASONING MODELS PUT THE ANSWER SOMEWHERE ELSE (harness bug 5, _mlx_ask.py rule):
        # take content, fall back to thinking, and give it room.
        text = ''.join(b.get('thinking', '') for b in j.get('content', []) if b.get('type') == 'thinking')
        print("WARN: no text blocks — fell back to thinking content", file=sys.stderr)
    print(text)
    u = j.get('usage', {})
    print(f"USAGE in={u.get('input_tokens')} out={u.get('output_tokens')} stop={j.get('stop_reason')}", file=sys.stderr)
except urllib.error.HTTPError as e:
    print(f"HTTP {e.code}: {e.read()[:400].decode(errors='replace')}", file=sys.stderr); sys.exit(2)
