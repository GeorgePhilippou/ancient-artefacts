import sys,json,struct
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n])
print({k:(len(v) if isinstance(v,list) else v) for k,v in j.items() if k!='accessors'});print(j.get('nodes'));print(j['meshes'][:3]);[print(a) for a in j['accessors'][:12]];print(j.get('materials'),j.get('images'),j.get('asset'))
