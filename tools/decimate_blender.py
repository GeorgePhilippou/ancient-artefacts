import bpy, sys, numpy as np
src,out,target=sys.argv[-3],sys.argv[-2],int(sys.argv[-1]); d=np.load(src); V,F=d['V'].astype('f4'),d['F'].astype('i4')
m=bpy.data.meshes.new('a'); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel())
m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype='i4')); m.update(calc_edges=True); m.validate()
o=bpy.data.objects.new('a',m); bpy.context.scene.collection.objects.link(o); k=o.modifiers.new('d','DECIMATE'); k.ratio=target/len(F); k.use_collapse_triangulate=True
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v=np.empty(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',v); e.calc_loop_triangles(); f=np.empty(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',f)
np.savez(out,V=v.reshape(-1,3),F=f.reshape(-1,3)); print('DECIMATED',len(v)//3,len(f)//3)
