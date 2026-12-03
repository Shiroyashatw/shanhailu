"""layout80c 1e：data/stage1 的 JSON 跟 TA 原版（docs/handoff/layout80c/ref/）只能差在列出的欄位，而且那幾欄要等於列出的值。
用法：python3 json-only-diff.py <TA 原版> <data 版> 路徑=值 ...（路徑用 / 分隔，陣列用索引；值能當 JSON 解析就照 JSON 比，否則當字串）
tafix：列出的路徑可以是 data 版新增的鍵（例如 parts/counter_v1_dark），值要整個等於列出的 JSON。"""
import json, sys

def val(v):
    try: return json.loads(v)
    except ValueError: return v
ref, cur, allow = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), {k: val(v) for k, v in (a.split('=', 1) for a in sys.argv[3:])}
bad, seen = [], set()

def walk(a, b, p):
    if p in allow:
        seen.add(p)
        if b != allow[p] or type(b) is not type(allow[p]): bad.append(p + ' 應為 ' + json.dumps(allow[p], ensure_ascii=False)[:80] + '，實際 ' + json.dumps(b, ensure_ascii=False)[:80])
        return
    if isinstance(a, dict) and isinstance(b, dict):
        for k in set(a) | set(b):
            q = (p + '/' if p else '') + k
            if q in allow: walk(a.get(k), b.get(k), q)
            elif k not in a or k not in b: bad.append(q + ' 只有一邊有')
            else: walk(a[k], b[k], q)
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)): walk(x, y, (p + '/' if p else '') + str(i))
    elif a != b or type(a) is not type(b): bad.append(p + ' 不同')

walk(ref, cur, '')
bad += [p + ' 找不到' for p in allow if p not in seen]
if bad: sys.exit(sys.argv[2] + ' 跟 ' + sys.argv[1] + ' 有未列出的差異：' + '；'.join(bad[:10]))
print(sys.argv[2] + '：跟 TA 原版只差 ' + '、'.join(allow))
