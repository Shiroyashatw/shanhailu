#!/usr/bin/env python3
"""和舊 commit 的 JSON 比欄位結構與數值。用法：python3 tools/diff_vs_commit.py [舊檔目錄，預設 review_8621010]
輸出 handoff/diff-vs-8621010.json（每個檔：新增鍵、刪除鍵、型別改變、數值改變的路徑）。列表項以 id／cell 對齊，沒有就用索引。"""
import json, os, sys
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OLD = os.path.join(H, sys.argv[1] if len(sys.argv) > 1 else 'review_8621010')
FILES = ['layout/huiyao-44x36-layout.json', 'interior/gd05-smith-interior.json', 'params/stage1-params.json', 'contrast-results.json']
def key_of(x, i):
    if isinstance(x, dict):
        for k in ('id', 'cell', 'name', 'kind'):
            if k in x: return '%s=%s' % (k, json.dumps(x[k], ensure_ascii=False))
    return '[%d]' % i
def tname(v): return 'list' if isinstance(v, list) else 'dict' if isinstance(v, dict) else 'num' if isinstance(v, (int, float)) and not isinstance(v, bool) else type(v).__name__
def walk(a, b, p, R):
    if tname(a) != tname(b): R['type'].append(dict(path=p, old=tname(a), new=tname(b))); return
    if isinstance(a, dict):
        for k in a:
            if k not in b: R['removed'].append(p + '.' + k)
            else: walk(a[k], b[k], p + '.' + k, R)
        for k in b:
            if k not in a: R['added'].append(p + '.' + k)
    elif isinstance(a, list):
        if a and all(isinstance(x, dict) for x in a) and b and all(isinstance(x, dict) for x in b):
            A = {key_of(x, i): x for i, x in enumerate(a)}; B = {key_of(x, i): x for i, x in enumerate(b)}
            for k in A:
                if k not in B: R['removed'].append(p + '[' + k + ']')
                else: walk(A[k], B[k], p + '[' + k + ']', R)
            for k in B:
                if k not in A: R['added'].append(p + '[' + k + ']')
        elif a != b: R['value'].append(dict(path=p, old=str(a)[:80], new=str(b)[:80]))
    elif a != b: R['value'].append(dict(path=p, old=str(a)[:80], new=str(b)[:80]))
out = {}
for f in FILES:
    a = json.load(open(os.path.join(OLD, f))); b = json.load(open(os.path.join(H, f)))
    R = dict(added=[], removed=[], type=[], value=[]); walk(a, b, '', R); out[f] = R
    print(f, {k: len(v) for k, v in R.items()})
os.makedirs(os.path.join(H, 'handoff'), exist_ok=True)
json.dump(out, open(os.path.join(H, 'handoff', 'diff-vs-8621010.json'), 'w'), ensure_ascii=False, indent=1)
