"""Build lit-essay-data.js from the Unseen Poetry Essay Bank source folder.
Usage: python3 tools/lit-essay/build_data.py <Essay bank source dir> [out.js]
The bank folder has poems/<id>.json (cluster, part1 lines) and essays/<id>.json (T-PEAL + SALES rows)."""
import json, re, sys, os
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'lit-essay-data.js'
here = os.path.dirname(os.path.abspath(__file__))
links = json.load(open(os.path.join(here, 'links.json'), encoding='utf-8'))
cl_src = open(os.path.join(src, 'build_bank.js'), encoding='utf-8').read()
CL = dict(re.findall(r"\n\s*(\w+): '([^']+)'", re.search(r'const CL = \{(.*?)\};', cl_src, re.S).group(1)))
poems = []
for f in sorted(os.listdir(os.path.join(src, 'poems'))):
    if not f.endswith('.json'): continue
    p = json.load(open(os.path.join(src, 'poems', f), encoding='utf-8'))
    ef = os.path.join(src, 'essays', f)
    if not os.path.exists(ef): continue
    e = json.load(open(ef, encoding='utf-8'))
    lines = []
    for r in p.get('part1', []):
        if 'section' in r: lines.append({'s': r['section']})
        else: lines.append([str(r.get('n', '')), r.get('line', ''), r.get('zh', '')])
    lk = links.get(p['id'], [None, None])
    poems.append({
        'id': p['id'], 'title': p['title'], 'poet': p['poet'], 'cluster': p['cluster'], 'also': p.get('also', []),
        'order': p.get('order', 0), 'doc': lk[0], 'cyn': lk[1],
        'bg': [[b.get('en', ''), b.get('zh', '')] for b in p.get('background', [])],
        'q': e.get('question', ''), 'qz': e.get('question_zh', ''), 'et': e.get('title', ''), 'tw': e.get('theme_words', ''),
        'paras': [{'h': pa['heading'], 'rows': [[r.get('kind', ''), r.get('label', ''), r.get('en', ''), r.get('zh', '')] for r in pa['rows']]} for pa in e['paragraphs']],
        'lines': lines})
poems.sort(key=lambda x: x['order'])
with open(out, 'w', encoding='utf-8') as fh:
    fh.write('/* lit-essay-data.js — built by tools/lit-essay/build_data.py from the Unseen Poetry Essay Bank (do not edit by hand). */\n')
    fh.write('window.LIT_CLUSTERS = ' + json.dumps(CL, ensure_ascii=False) + ';\n')
    fh.write('window.LIT_POEMS = ' + json.dumps(poems, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('POEMS', len(poems), 'no doc link:', [p['id'] for p in poems if not p['doc']])
