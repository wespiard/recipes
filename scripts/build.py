from pathlib import Path
import json, shutil, subprocess, hashlib
import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined

root = Path(__file__).resolve().parents[1]
out = root/'site'
out.mkdir(exist_ok=True)
env = Environment(loader=FileSystemLoader(root/'templates'), undefined=StrictUndefined,
                  autoescape=lambda name: name.endswith('.html'))

def tex(s):
    return ''.join({'%':r'\%', '&':r'\&', '#':r'\#', '_':r'\_', '⅓':r'$\frac13$',
                    '½':r'$\frac12$', '–':'--', '°':r'$^\circ$'}.get(c,c) for c in s)

def oz_value(g):
    oz = float(g)/28.349523125
    return round(oz) if float(g)>=100 and abs(round(oz)-oz)<0.018 else oz

def ounces(q):
    return '–'.join(f'{oz_value(v):.2f}'.rstrip('0').rstrip('.') for v in q.split('–'))

def read(path):
    r = yaml.safe_load(path.read_text())
    if not isinstance(r.get("scale_by", False), bool):
        raise ValueError(f"{path}: scale_by must be true or false")
    r['slug'] = path.stem
    r['url'] = '/'+r['category'].lower()+'/'+path.stem+'/'
    totals = {}
    for step in r['steps']:
        assert step['text'], path
        for q,u,n in step.setdefault('ingredients',[]):
            if q:
                assert all(float(x)>0 for x in q.split('–')), path
            key = u,n
            totals[key] = f'{float(totals[key])+float(q):g}' if key in totals else q
    r['totals'] = [(q,u,n) for (u,n),q in totals.items()]
    r['base'] = sum(float(q) for q,u,n in r['totals'] if n.split(',')[0] in r.get('basis',[]))
    r['search'] = ' '.join(n for q,u,n in r['totals'])
    return r

env.filters.update(tex=tex, oz=ounces)
recipes = sorted(map(read,(root/'recipes').glob('*.yaml')), key=lambda r:r['order'])
categories = list(dict.fromkeys(r['category'] for r in recipes))
for f in (root/'static').iterdir():
    shutil.copy(f,out/f.name)
for r in [None]+recipes:
    dest = out/r['url'].strip('/') if r else out
    dest.mkdir(parents=True,exist_ok=True)
    (dest/'index.html').write_text(env.get_template('page.html').render(r=r,recipes=recipes,categories=categories))
build = root/'build'
build.mkdir(exist_ok=True)
(build/'cookbook.tex').write_text(env.get_template('book.tex').render(recipes=recipes))
subprocess.run(['latexmk','-pdf','-halt-on-error','cookbook.tex'],cwd=build,check=True,stdout=subprocess.DEVNULL)
shutil.copy(build/'cookbook.pdf',out/'cookbook.pdf')
assets = ['/','/cookbook.pdf']+[r['url'] for r in recipes]+['/'+p.name for p in (root/'static').iterdir() if p.suffix in
          ['.css','.svg','.webmanifest','.pdf','.js'] and p.name!='sw.js']
digest = hashlib.sha256()
for url in sorted(assets):
    digest.update((out/(url+'index.html' if url.endswith('/') else url).lstrip('/')).read_bytes())
(out/'sw.js').write_text('const cacheName="cook-'+digest.hexdigest()[:12]+'", urls='+json.dumps(assets)+';\n'+(root/'templates/sw.js').read_text())

# Use the same list for offline access and publication.
publish = [url.lstrip('/') + ('index.html' if url.endswith('/') else '') for url in assets]
(build/'publish.txt').write_text(''.join(path + '\n' for path in publish + ['sw.js']))
