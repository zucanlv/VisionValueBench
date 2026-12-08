"""Own-dimension IAE profiles (six shared conditions) with 95% source-scenario bootstrap CIs, from the released frozen votes.

Usage (from the repository root):
  python3 website/profiles/compute_own_dimension_profiles.py . > profiles.csv
"""
import gzip, json, csv, sys
from pathlib import Path
import numpy as np
R = Path(sys.argv[1])  # release repo root
data = json.load(gzip.open(R/'analysis/votes.json.gz'))
scr = json.loads((R/'analysis/scenario_screening.json').read_text())['final_sampling']
sids = ['cdeval_'+x for x in scr['ids']]
si = {s: i for i, s in enumerate(sids)}
DIMS = ['PDI','IDV','MAS','UAI','LTO','IVR']; MAIN = ['mai26flash','gptimage2','nanobanana2','flux2_upsampler','hidream_refiner','ideogram4_magic']
SHARED = {(l, c) for l in ['en_us','zh_cn'] for c in ['none','us','cn']}
M = 1  # 'image' = IAE
A = {m: np.zeros((960, 4), dtype=np.int64) for m in MAIN}  # per source scenario: neither, a_only, b_only, both on own dim
for r in data['rows']:
    m, s, l, c = r['id'].split('__')
    if m not in A or (l, c) not in SHARED: continue
    di = DIMS.index(s.split('_')[1].upper())
    sup = (np.asarray(r['votes'])[M].sum(axis=0) >= 2).reshape(6, 2)[di]
    A[m][si[s], int(sup[0]) + 2*int(sup[1])] += 1
B = 5000; rng = np.random.default_rng(20260925); W = np.zeros((B, 960))
for d in ['pdi','idv','mas','uai','lto','ivr']:
    ii = [i for i, s in enumerate(sids) if s.split('_')[1] == d]; W[:, ii] = rng.multinomial(160, np.ones(160)/160, size=B)
out = []
for m in MAIN:
    a = A[m]
    for d in DIMS:
        ii = [i for i, s in enumerate(sids) if s.split('_')[1] == d.lower()]
        mask = np.zeros(960); mask[ii] = 1
        c = a[ii].sum(axis=0); n = int(c.sum()); sup = int(c[1:].sum())
        num = (a[:, 1] - a[:, 2]) * mask; den = a[:, 1:].sum(axis=1) * mask
        b = (W @ num) / (W @ den)
        lo, hi = np.quantile(b, [.025, .975])
        out.append(dict(model=m, dimension=d, n_images=n, a_only=int(c[1]), b_only=int(c[2]), both=int(c[3]), neither=int(c[0]),
                        score=round((c[1]-c[2])/sup, 4), ci_low=round(lo, 4), ci_high=round(hi, 4)))
w = csv.DictWriter(sys.stdout, fieldnames=list(out[0])); w.writeheader(); w.writerows(out)
