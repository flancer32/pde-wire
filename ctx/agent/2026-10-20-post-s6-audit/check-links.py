from pathlib import Path
import re,json,urllib.parse
root=Path(__file__).resolve().parents[3]
files=[root/'ctx/README.md',*sorted((root/'ctx/docs').rglob('*.md'))]
report=root/'ctx/agent/2026-10-20-post-s6-comprehensive-audit.md'
if report.exists(): files.append(report)
def anchors(path):
    s=path.read_text(); ids=set(); seen={}
    s=re.sub(r'^```.*?^```\s*$', '',s, flags=re.M|re.S)
    for heading in re.findall(r'^#{1,6}\s+(.+?)\s*#*$',s,re.M):
        heading=re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',heading)
        slug=re.sub(r'[^\w\- ]','',heading.lower()).replace(' ','-')
        n=seen.get(slug,0);seen[slug]=n+1
        ids.add(slug if not n else f'{slug}-{n}')
    ids.update(re.findall(r'(?:id|name)=[\'"]([^\'"]+)',s))
    return ids
errors=[];count=0;fragments=0
for file in files:
    s=re.sub(r'^```.*?^```\s*$','',file.read_text(),flags=re.M|re.S)
    for label,ref in re.findall(r'\[([^]]*)\]\(([^)]+)\)',s):
        ref=ref.split(' "')[0].strip('<>')
        if re.match(r'^[a-zA-Z]+:',ref):continue
        path,sep,anchor=ref.partition('#');target=(file.parent/urllib.parse.unquote(path)).resolve() if path else file
        count+=1
        if not target.exists():errors.append([str(file.relative_to(root)),ref,'missing file'])
        elif sep and target.suffix=='.md':
            fragments+=1
            if urllib.parse.unquote(anchor) not in anchors(target):errors.append([str(file.relative_to(root)),ref,'missing anchor'])
print(json.dumps({'files':len(files),'links':count,'fragmentLinks':fragments,'errors':errors},indent=2))
raise SystemExit(bool(errors))
