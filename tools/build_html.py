"""Inline data/model.json + viewer/*.js into viewer/shell.html -> dist/rofna-house.html"""
def rd(p): return open(p,encoding='utf-8').read()
s=rd('viewer/shell.html')
import os
SUR=rd('data/surroundings.json') if os.path.exists('data/surroundings.json') else 'null'
s=s.replace('__SURR__',SUR).replace('__MODEL__',rd('data/model.json')).replace('__DESIGN__',rd('viewer/design.js')).replace('__APP__',rd('viewer/app.js'))
open('dist/rofna-house.html','w',encoding='utf-8').write(s); print('dist/rofna-house.html',len(s),'chars')
