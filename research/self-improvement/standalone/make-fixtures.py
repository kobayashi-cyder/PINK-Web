import json,hashlib
from fractions import Fraction
from pathlib import Path
MAX=2**53-1
def oracle(d,x):
 if d=='affine':
  z=x[0]*x[1]+x[2];return {'status':'OK','value':z} if abs(z)<=MAX else {'status':'HOLD'}
 if d=='range':
  v,l,h,li,hi=x
  if l>h:return {'status':'HOLD'}
  return {'status':'OK','value':(l<v or li and l==v) and (v<h or hi and v==h)}
 if d=='unit':
  n,f,t=x;sc={'mm':1,'cm':10,'m':1000}
  if f not in sc or t not in sc:return {'status':'HOLD'}
  r=Fraction(n*sc[f],sc[t]);return {'status':'OK','value':{'n':str(r.numerator),'d':str(r.denominator)}}
 if d=='aggregate':
  n=sum(x);return {'status':'OK','value':n} if abs(n)<=MAX else {'status':'HOLD'}
 if d=='order':
  a,dir=x;idx=sorted(range(len(a)),key=lambda i:int(a[i])*(1 if dir=='asc' else -1));return {'status':'OK','value':{'values':[a[i] for i in idx],'indices':idx}}
 if d=='structure':
  return {'status':'OK','value':x['active'] and x['count']<=x['limit']}
 raise ValueError(d)
data={
 'affine':{'train':[[3,4,5],[-2,3,1],[7,-2,4],[0,5,3],[5,0,-2],[MAX,2,0],[3,2,-7]],'verify':[[4,8,-3],[-3,-5,2],[1,0,6],[9,1,0],[MAX,1,-MAX],[MAX,2,-1]],'regression':[[2,2,8],[2,2,-4],[0,0,7]]},
 'range':{'train':[[3,3,8,False,True],[8,3,8,True,False],[4,3,8,False,False],[3,3,3,True,False],[3,3,3,True,True],[2,3,8,True,True],[9,3,8,True,True]],'verify':[[0,0,5,False,False],[5,0,5,True,False],[-1,-1,2,False,True],[2,-1,2,False,True],[4,4,4,False,False],[8,6,9,True,False]],'regression':[[1,0,2,True,True],[0,0,2,True,True],[2,0,2,True,True],[-1,0,2,True,False]]},
 'unit':{'train':[[3,'m','cm'],[16,'cm','m'],[17,'mm','m'],[-4,'m','mm'],[-3,'mm','cm']], 'verify':[[12,'m','mm'],[85,'mm','cm'],[-125,'cm','m'],[5,'cm','mm'],[9,'mm','m']], 'regression':[[0,'m','mm'],[5,'cm','cm'],[-2,'mm','mm']]},
 'aggregate':{'train':[[3,5,-2],[-4,2],[MAX,2,-MAX],[MAX,1],[2,3],[1],[2,2,2]],'verify':[[MAX,4,-MAX],[1,2,4],[-MAX,-2,MAX],[MAX,MAX],[-3,5,-1],[7,-2,6]],'regression':[[0],[2,-2],[],[MAX,-MAX]]},
 'order':{'train':[[['3','1','3'],'asc'],[['0','-0','0'],'asc'],[['2','2','1'],'desc'],[['7','2','4'],'desc'],[['-3','-3','1'],'asc']], 'verify':[[['4','4','1'],'asc'],[['-0','0','-0'],'desc'],[['8','2','8','2'],'desc'],[['-2','3','-2'],'asc'],[['1','2'],'desc']], 'regression':[[['3','2','1'],'asc'],[['-2','0','5'],'asc'],[['1'],'asc'],[[],'desc']]},
 'structure':{'train':[{'active':False,'count':1,'limit':8},{'active':True,'count':8,'limit':1},{'active':True,'count':5,'limit':5},{'active':False,'count':0,'limit':0},{'active':True,'count':0,'limit':1}], 'verify':[{'active':False,'count':2,'limit':6},{'active':True,'count':7,'limit':2},{'active':True,'count':9,'limit':9},{'active':False,'count':4,'limit':4},{'active':True,'count':3,'limit':9}], 'regression':[{'active':True,'count':1,'limit':2},{'active':False,'count':9,'limit':2},{'active':True,'count':2,'limit':2}]}
}
sets={k:[] for k in ['train','verify','regression']}
for domain,parts in data.items():
 seen=set()
 for part in ['regression','verify','train']:
  for i,x in enumerate(parts[part]):
   key=json.dumps(x,sort_keys=True,separators=(',',':'))
   assert key not in seen,(domain,part,x)
   seen.add(key);sets[part].append({'id':f'{part[:1]}-{domain}-{i+1:02}','domain':domain,'input':x,'expected':oracle(domain,x)})
# Ambiguity fixture is explicitly distinct; a constant false baseline fails true interior values but all endpoint variants agree.
sets['ambiguity']=[]
for part,values in [('train',[[15,10,20,True,True],[25,20,30,False,False]]),('verify',[[35,30,40,False,True],[45,40,50,True,False]]),('regression',[[5,10,20,True,True],[55,40,50,False,False]])]:
 for i,x in enumerate(values):sets['ambiguity'].append({'id':f'amb-{part}-{i+1}','partition':part,'domain':'range','input':x,'expected':oracle('range',x)})
# A diagnostic grammar omits role-dependent endpoint guards. Equal gains on different observations must not be chosen.
sets['mixed']=[]
for part,values in [('train',[[62,60,70,True,True],[60,60,70,True,True],[70,60,70,True,False]]),('verify',[[82,80,90,True,True],[80,80,90,True,True],[90,80,90,True,False]]),('regression',[[58,60,70,True,True],[92,80,90,True,True]])]:
 for i,x in enumerate(values):sets['mixed'].append({'id':f'mixed-{part}-{i+1}','partition':part,'domain':'range','input':x,'expected':oracle('range',x)})
for k,v in sets.items():
 p=Path(f'fixed-{k}.json');p.write_text(json.dumps(v,separators=(',',':'))+'\n')
 print(k,len(v),hashlib.sha256(p.read_bytes()).hexdigest())
