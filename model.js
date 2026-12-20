import * as T from 'three';
import {PLAN as P} from './plan.js';
import {makeMaterials} from './materials.js';
import {Reflector} from './vendor/Reflector.js';
export function buildHouse(scene){
 const M=makeMaterials(),ground=new T.Group(),upper=new T.Group(),outside=new T.Group(),ceilings=[],furniture=[],doors=[],colliders=[],screens=[];ground.name='Ground floor';upper.name='First floor';outside.name='Garden and exterior';scene.add(ground,upper,outside);
 // Rounded cuboids use continuous curved normals, including the depth edges.
 function roundedBox(w,h,d,r){const segments=7,g=new T.BoxGeometry(1,1,1,segments,segments,segments),pos=g.attributes.position,norm=g.attributes.normal,v=new T.Vector3(),n=new T.Vector3(),half=.5/segments;r=Math.min(r,w/2,h/2,d/2);for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);n.set(v.x-Math.max(-half,Math.min(half,v.x)),v.y-Math.max(-half,Math.min(half,v.y)),v.z-Math.max(-half,Math.min(half,v.z))).normalize();pos.setXYZ(i,Math.sign(v.x)*(w/2-r)+n.x*r,Math.sign(v.y)*(h/2-r)+n.y*r,Math.sign(v.z)*(d/2-r)+n.z*r);norm.setXYZ(i,n.x,n.y,n.z);}return g;}
 function box(p,w,h,d,x,y,z,mat='white',solid=false,round=0){const g=round?roundedBox(w,h,d,round):new T.BoxGeometry(w,h,d);const o=new T.Mesh(g,M[mat]||mat);o.position.set(x,y,z);o.castShadow=mat!=='glass'&&mat!=='light';o.receiveShadow=true;o.userData.solid=solid;p.add(o);return o;}
 // Soft architectural occlusion is scaled to each wall's physical dimensions.
 const wallAoCache=new Map();
 function wallAo(w,h){const key=w.toFixed(2)+','+h.toFixed(2);if(wallAoCache.has(key))return wallAoCache.get(key);const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,256,256);const edge=(vertical,reverse,size,strength)=>{const a=reverse?256:0,b=reverse?256-size:size,gr=ctx.createLinearGradient(vertical?0:a,vertical?a:0,vertical?0:b,vertical?b:0);gr.addColorStop(0,`rgba(0,0,0,${strength})`);gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);};edge(true,false,Math.min(90,256*.22/h),.24);edge(true,true,Math.min(90,256*.25/h),.30);edge(false,false,Math.min(90,256*.14/w),.16);edge(false,true,Math.min(90,256*.14/w),.16);const t=new T.CanvasTexture(c);wallAoCache.set(key,t);return t;}
 function cyl(p,r,h,x,y,z,mat='steel',r2=r,n=16){const o=new T.Mesh(new T.CylinderGeometry(r,r2,h,n),M[mat]);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function ball(p,rx,ry,rz,x,y,z,mat='white'){const o=new T.Mesh(new T.SphereGeometry(1,24,16),M[mat]);o.scale.set(rx,ry,rz);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function group(p,x,y,z,angle=0,furn=false){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=angle;p.add(g);if(furn)furniture.push(g);return g;}
 function line(p,a,b,r=.018,mat='steel'){const v=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(v);const o=cyl(p,r,dir.length(),...(v.add(end).multiplyScalar(.5).toArray()),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;}
 function shadow(p,x,z,w,d,y=.012){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(32,32,1,32,32,32);gr.addColorStop(0,'rgba(15,18,10,.4)');gr.addColorStop(1,'rgba(15,18,10,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,64,64);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);p.add(o);return o;}
 function wallX(p,x,z0,z1,h,open=[],mat='white',base=0,th=.12){wall(p,'x',x,z0,z1,h,open,mat,base,th);}
 function wallZ(p,z,x0,x1,h,open=[],mat='white',base=0,th=.12){wall(p,'z',z,x0,x1,h,open,mat,base,th);}
 function wall(p,axis,fixed,a,b,h,open,mat,base,th){let cursor=a;const part=(start,end,bot,top)=>{if(end-start<.002||top-bot<.002)return;box(p,axis==='x'?th:end-start,top-bot,axis==='x'?end-start:th,axis==='x'?fixed:(start+end)/2,base+(bot+top)/2,axis==='x'?(start+end)/2:fixed,mat,true);const mesh=p.children[p.children.length-1];if(mat==='white'||mat==='ivory'){mesh.material=M[mat].clone();mesh.material.aoMap=wallAo(end-start,top-bot);mesh.material.aoMapIntensity=.85;mesh.userData.architecturalOcclusion=true;}};for(const o of [...open].sort((a,b)=>a.a-b.a)){part(cursor,o.a,0,h);part(o.a,o.b,0,o.sill||0);part(o.a,o.b,o.top||2.08,h);cursor=o.b;}part(cursor,b,0,h);}
 function opening(p,axis,fix,a,b,sill,top,base=0,mat='whiteTrim',window=true){const mid=(a+b)/2,w=b-a,depth=.07,th=.045;const bar=(u,y,ww,hh)=>box(p,axis==='z'?ww:depth,hh,axis==='z'?depth:ww,axis==='z'?u:fix,base+y,axis==='z'?fix:u,mat);bar(a+th/2,(sill+top)/2,th,top-sill);bar(b-th/2,(sill+top)/2,th,top-sill);bar(mid,top-th/2,w,th);if(window){bar(mid,sill+th/2,w,th);bar(mid,top-.35,w,th*.7);box(p,axis==='z'?w-.08:.012,top-sill-.08,axis==='z'?.012:w-.08,axis==='z'?mid:fix,base+(top+sill)/2,axis==='z'?fix:mid,'glass');box(p,axis==='z'?w+.07:.18,.035,axis==='z'?.18:w+.07,axis==='z'?mid:fix,base+sill-.01,axis==='z'?fix:mid,'whiteTrim');}}
 function door(p,id,axis,fix,a,width,base=0,color='whiteTrim',sign=1,initial=0,glazed=false,reverse=false){const start=a+(reverse?width:0);const hinge=group(p,axis==='z'?start:fix,base,axis==='z'?fix:start,axis==='z'?(reverse?Math.PI:0):(reverse?Math.PI/2:-Math.PI/2));let leaf;
 if(glazed){leaf=new T.Group();hinge.add(leaf);const stile=.085,glassBottom=.94,glassTop=1.91;box(leaf,stile,2.02,.042,stile/2,1.01,0,color,false,.006);box(leaf,stile,2.02,.042,width-stile/2,1.01,0,color,false,.006);box(leaf,width-2*stile,glassBottom,.042,width/2,glassBottom/2,0,color);box(leaf,width-2*stile,2.02-glassTop,.042,width/2,(2.02+glassTop)/2,0,color);const glass=box(leaf,width-2*stile,glassTop-glassBottom,.012,width/2,(glassTop+glassBottom)/2,0,'glass');glass.name=id+' upper glazing';for(const yy of [.17,.36,.55,.74])box(leaf,width-.19,.012,.046,width/2,yy,0,color);leaf.userData.glazedOpening={bottom:glassBottom,top:glassTop,width:width-2*stile};
 }else{leaf=box(hinge,width,2.02,.042,width/2,1.01,0,color,false,.008);box(hinge,width-.13,.018,.048,width/2,1.58,0,color);box(hinge,width-.13,.018,.048,width/2,.42,0,color);}leaf.name=id;
 const handleX=width-(id==='Garden entrance'?.045:.12);for(const side of [-1,1]){const h=cyl(hinge,.023,.10,handleX,1.0,side*.046,'steel');h.rotation.x=Math.PI/2;box(hinge,.11,.018,.02,handleX+(id==='Garden entrance'?-.04:.04),1.0,side*.095,'steel',false,.005);}if(id!=='Garden entrance')opening(p,axis,fix,a-.025,a+width+.025,0,2.09,base,color==='cupboardGreen'?'trim':color,false);const d={id,x:hinge.position.x,z:hinge.position.z,y:base,width,base:hinge.rotation.y,angle:initial,target:initial,sign,hinge,leaf};hinge.rotation.y+=initial;doors.push(d);return d;}
 function radiator(p,x,y,z,w,angle=0){const g=group(p,x,y,z,angle);box(g,w,.48,.12,0,.24,0,'whiteTrim');for(let i=-w/2+.03;i<w/2;i+=.045)box(g,.007,.43,.01,i,.24,.067,'ceramic');line(g,[-w/2-.05,0,0],[-w/2-.05,.4,0],.014,'whiteTrim');}
 function cabinet(p,x,y,z,w,h,d,angle=0,mat='wood',drawers=0){const g=group(p,x,y,z,angle);box(g,w,h,d,0,h/2,0,mat,true,.012);const n=drawers||2;for(let i=0;i<n;i++){const fw=drawers?w-.035:(w-.05)/2,fh=drawers?(h-.1)/n:h-.1;const xx=drawers?0:(i-.5)*w/2;const yy=drawers?.05+(i+.5)*(h-.1)/n:h/2;box(g,fw,fh,d*.04,xx,yy,d/2+.012,mat,false,.006);box(g,drawers?.13:.018,drawers?.018:.11,.035,xx+(drawers?0:(i?-.12:.12)),yy,d/2+.045,'steel',false,.004);}box(g,w+.03,.035,d+.025,0,h+.016,0,mat,false,.01);return g;}
 function sofa(p,x,y,z,w,angle=0,mat='fabric'){const g=group(p,x,y,z,angle,true);box(g,w,.28,.8,0,.25,0,mat,true,.065);box(g,w,.66,.17,0,.62,-.35,mat,false,.06);for(const xx of [-w/2+.10,w/2-.10])box(g,.2,.44,.82,xx,.48,0,mat,false,.06);for(let i=0;i<2;i++){box(g,(w-.45)/2,.16,.61,(i-.5)*(w-.4)/2,.46,.06,mat,false,.05);const pillow=box(g,.34,.34,.13,(i-.5)*(w-.5),.72,-.16,i?'blueFabric':mat,false,.045);pillow.rotation.z=(i?1:-1)*.15;}for(const xx of [-w/2+.15,w/2-.15])for(const zz of [-.25,.25])cyl(g,.025,.17,xx,.085,zz,'darkWood');shadow(g,0,0,w*1.35,1.3);return g;}
 function armchair(p,x,y,z,angle){const g=group(p,x,y,z,angle,true);g.name='Upholstered living armchair';box(g,.73,.22,.73,0,.27,0,'chair',true,.085);const back=box(g,.68,.67,.19,0,.70,-.28,'chair',false,.09);back.rotation.x=-.10;box(g,.51,.15,.55,0,.46,.045,'chair',false,.065);const backCushion=box(g,.49,.42,.12,0,.74,-.145,'chair',false,.055);backCushion.rotation.x=-.10;for(const xx of [-.31,.31]){box(g,.14,.32,.68,xx,.48,.015,'chair',false,.068);for(const zz of [-.25,.25]){const leg=cyl(g,.023,.19,xx*.82,.095,zz,'darkWood',.029,20);leg.rotation.z=xx>0?-.10:.10;}}const pillow=box(g,.28,.27,.12,.08,.61,.03,'blueFabric',false,.06);pillow.rotation.z=-.20;pillow.rotation.x=-.13;shadow(g,0,0,1.18,1.12);return g;}
 function table(p,x,y,z,w,d,angle=0){const g=group(p,x,y,z,angle,true);box(g,w,.06,d,0,.46,0,'wood',true,.035);for(const xx of [-w/2+.1,w/2-.1])for(const zz of [-d/2+.1,d/2-.1])box(g,.065,.43,.065,xx,.215,zz,'wood',false,.008);shadow(g,0,0,w*1.4,d*1.5);return g;}
 function tv(p,x,y,z,w,angle=0,screenOff=true){const g=group(p,x,y,z,angle);box(g,w,w*.57,.045,0,0,0,'black',false,.012);const screen=box(g,w-.035,w*.57-.035,.008,0,0,.027,'screen');screen.userData.screenOff=screenOff;screens.push(screen);line(g,[-.17,-w*.31,.06],[0,-w*.27,0],.014,'black');line(g,[.17,-w*.31,.06],[0,-w*.27,0],.014,'black');return g;}
 function plant(p,x,y,z,size=.35){cyl(p,size*.25,size*.6,x,y+size*.3,z,'ceramic',size*.18);for(let i=0;i<7;i++){const a=i*2.4;line(p,[x,y+size*.5,z],[x+Math.cos(a)*size*.3,y+size*(1+rnd(i)*.6),z+Math.sin(a)*size*.3],.007,'green');const leaf=ball(p,size*.16,size*.35,size*.08,x+Math.cos(a)*size*.3,y+size*(1+rnd(i)*.6),z+Math.sin(a)*size*.3,'leaf');leaf.rotation.z=Math.cos(a)*.5;leaf.rotation.y=a;}}
 function rnd(i){return ((i*373+119)%821)/821;}
 function lamp(p,x,y,z){cyl(p,.16,.035,x,y+.035,z,'black');line(p,[x,y,z],[x,y+1.52,z],.013,'steel');cyl(p,.16,.24,x,y+1.5,z,'whiteTrim',.10);}
 function ceiling(p,x0,x1,z0,z1,y){const o=box(p,x1-x0,.065,z1-z0,(x0+x1)/2,y,(z0+z1)/2,'white');ceilings.push(o);return o;}
 // Main floor, photographic pale laminate. Texture pitch follows physical floor size.
 const gf=box(ground,P.width,.14,P.depth,P.width/2,-.07,P.depth/2,'floor');gf.material=gf.material.clone();gf.material.map=gf.material.map.clone();gf.material.map.repeat.set(P.width/1.7,P.depth/1.7);
 const frontWindows=[{a:1.12,b:2.03,sill:.64,top:2.58},{a:2.97,b:3.94,sill:.64,top:2.58}];wallZ(ground,-.10,-.18,4.81,P.groundHeight,frontWindows,'ivory',0,.22);for(const o of frontWindows)opening(ground,'z',-.04,o.a,o.b,o.sill,o.top);
 wallX(ground,-.10,0,P.depth,P.groundHeight,[],'white',0,.22);wallX(ground,4.73,0,P.depth,P.groundHeight,[],'white',0,.22);
 const rearOpen=[{a:.04,b:1.02,sill:1.91,top:2.48},{a:1.15,b:2.02,sill:0,top:2.12},{a:2.61,b:4.09,sill:.76,top:2.35}];wallZ(ground,9.92,-.2,4.83,2.75,rearOpen,'ivory',0,.20);opening(ground,'z',9.87,.04,1.02,1.91,2.48);opening(ground,'z',9.87,2.61,4.09,.76,2.35);const entranceDoor=door(ground,'Garden entrance','z',9.92,1.18,.81,0,'entranceWood',1,0,true);
 // Place the hinge axis on the inner leaf face and stop before the handle meets the hall wall.
 entranceDoor.openAngle=82*Math.PI/180;entranceDoor.leafOffset=.025;
 for(const child of entranceDoor.hinge.children)child.position.z+=entranceDoor.leafOffset;
 const entranceDetails=group(entranceDoor.hinge,0,0,.025);entranceDetails.name='Entrance door panels and hardware';
 for(const side of [-1,1]){for(const yy of [.17,.42,.67]){box(entranceDetails,.60,.19,.008,.405,yy,side*.025,'entranceInset',false,.008);box(entranceDetails,.56,.15,.008,.405,yy,side*.032,'entranceWood',false,.009);}box(entranceDetails,.038,.20,.008,.765,1.0,side*.027,'steel',false,.006);const key=cyl(entranceDetails,.009,.009,.765,.946,side*.035,'black',.009,16);key.rotation.x=Math.PI/2;for(const yy of [.925,1.925])box(entranceDetails,.65,.022,.012,.405,yy,side*.026,'entranceWood',false,.004);for(const xx of [.08,.73])box(entranceDetails,.018,1.0,.012,xx,1.425,side*.026,'entranceWood',false,.004);}
 for(const yy of [.23,1.02,1.80]){const pin=cyl(entranceDetails,.012,.085,.003,yy,-.024,'steel',.012,20);pin.name='Entrance hinge barrel';}
 const entranceFrame=group(ground,0,0,0);entranceFrame.name='Entrance recessed frame and threshold';
 for(const xx of [1.1625,2.0075])box(entranceFrame,.025,2.12,.20,xx,1.06,9.92,'entranceWood');
 box(entranceFrame,.87,.085,.20,1.585,2.0775,9.92,'entranceWood');
 for(const zz of [9.795,10.045]){for(const xx of [1.115,2.055])box(entranceFrame,.060,2.16,.025,xx,1.08,zz,'entranceWood',false,.004);box(entranceFrame,1.0,.060,.025,1.585,2.15,zz,'entranceWood',false,.004);}
 box(entranceFrame,.87,.025,.24,1.585,.0125,9.92,'ivory');box(entranceFrame,.81,.008,.035,1.585,.029,9.84,'steel');
 // Ground-floor partitions and exact room depths.
 wallZ(ground,3.47,0,3.82,2.75,[{a:2.28,b:3.11,top:2.09}]);opening(ground,'z',3.47,2.28,3.11,0,2.09,0,'trim',false);
 const fireplaceWall=group(ground,4.225,0,3.065,-Math.PI*3/4);fireplaceWall.name='Angled fireplace wall';const angledPanel=box(fireplaceWall,Math.hypot(.81,.81),2.75,.12,0,1.375,0,'white',true);angledPanel.userData.localSegment=[[-Math.hypot(.81,.81)/2,0,0],[Math.hypot(.81,.81)/2,0,0]];angledPanel.userData.segmentThickness=.12;
 wallX(ground,2.10,3.53,7.42,2.75,[{a:3.65,b:4.35,top:2.09},{a:5.80,b:6.62,top:2.09}]);door(ground,'Kitchen entrance','x',2.10,5.83,.76,0,'trim',1,1.62,true);
 wallX(ground,2.10,7.48,9.82,2.75);wallZ(ground,7.42,2.16,4.63,2.75,[{a:2.77,b:3.60,top:2.09}]);door(ground,'Downstairs bedroom','z',7.42,2.80,.77,0,'whiteTrim',-1,-1.62,false,true);
 wallX(ground,1.09,6.91,9.82,2.75,[{a:7.94,b:8.75,top:2.09}]);const bathDoor=door(ground,'Bathroom','x',1.09,7.97,.75,0,'whiteTrim',-1,0,false,true);bathDoor.openAngle=-Math.PI*.94;wallZ(ground,6.91,0,1.09,2.75);
 // Two existing cupboards below/next to stair (not the speculative new-house cupboard).
 wallZ(ground,4.43,0,1.35,2.75,[{a:.30,b:1.10,top:2.06}]);const greenDoor=door(ground,'Hall cupboard','z',4.43,.33,.74,0,'cupboardGreen',-1);
 const mirrorShape=new T.Shape();mirrorShape.moveTo(-.145,-.60);mirrorShape.lineTo(.145,-.60);mirrorShape.lineTo(.145,.48);mirrorShape.absarc(0,.48,.145,0,Math.PI,false);mirrorShape.lineTo(-.145,-.60);const mirror=new Reflector(new T.ShapeGeometry(mirrorShape,24),{textureWidth:256,textureHeight:512,color:0xe9e9df,clipBias:.003});mirror.position.set(.37,1.04,.032);mirror.name='Green door mirror';greenDoor.hinge.add(mirror);box(greenDoor.hinge,.325,1.24,.014,.37,1.04,.020,'brass');
wallX(ground,1.34,3.53,5.55,2.75);door(ground,'Under-stair cupboard','x',2.10,3.68,.64,0,'trim',1);wallZ(ground,3.47,1.36,2.05,2.75);
 const frontStorage=group(ground,0,0,0);frontStorage.name='Fixed brown front storage door';frontStorage.userData.fixed=true;
 box(frontStorage,1.00,2.60,.31,.50,1.30,.16,'white',true);
 for(const yy of [.40,.85,1.30,1.75])box(frontStorage,.70,.025,.22,.50,yy,.17,'wood');
 box(frontStorage,.34,.22,.13,.50,1.90,.20,'steel');box(frontStorage,.25,.018,.012,.50,1.94,.272,'black');
 box(frontStorage,.76,2.02,.042,.50,1.01,.35,'entranceWood',false,.008);
 opening(frontStorage,'z',.35,.095,.905,0,2.09,0,'entranceWood',false);
 for(const yy of [.42,1.58])box(frontStorage,.63,.018,.048,.50,yy,.35,'entranceWood');
 box(frontStorage,.025,.14,.035,.79,1.0,.39,'steel',false,.004);
 for(const [x0,x1,z0,z1] of [[0,1.33,0,9.82],[2.12,4.63,0,9.82],[1.33,2.12,0,3.70],[1.33,2.12,5.58,9.82]])ceiling(ground,x0,x1,z0,z1,2.78);
 // White skirting, dark exposed living-room beams.
 for(const x of [.02,4.61])box(ground,.025,.11,9.8,x,.055,4.91,'whiteTrim');for(const z of [.03,3.4])box(ground,4.58,.11,.025,2.31,.055,z,'whiteTrim');for(let x=.45;x<4.4;x+=.87){const beam=box(ground,.105,.13,3.42,x,2.66,1.72,'darkWood');beam.name='Living longitudinal beam';}for(let x=.20;x<4.5;x+=.29){const seam=box(ground,.006,.003,3.40,x,2.744,1.71,'ivory');seam.name='Living ceiling seam';}for(const z of [.10,3.38])box(ground,4.55,.14,.12,2.315,2.67,z,'darkWood');
 radiator(ground,2.52,0,.11,2.60);radiator(ground,3.38,0,9.69,1.36);const hallRadiator=group(ground,2.00,0,7.12);hallRadiator.name='Hall radiator on left wall';radiator(hallRadiator,0,0,0,.65,-Math.PI/2);
 // Upstairs floor with real stairwell opening. Upper exterior edges from upper plan.
 const y=P.rise;for(const [x0,x1,z0,z1] of [[-.025,1.31,0,7.06],[2.20,4.655,0,7.06],[1.31,2.20,0,3.70],[1.31,2.20,5.57,7.06]]){const f=box(upper,x1-x0,.22,z1-z0,(x0+x1)/2,y-.11,(z0+z1)/2,'upperFloor');f.material=f.material.clone();f.material.map=f.material.map.clone();f.material.map.repeat.set((x1-x0)/1.7,(z1-z0)/1.7);}
 wallX(upper,-.125,0,7.06,2.25,[],'white',y,.2);wallX(upper,4.755,0,7.06,2.25,[],'white',y,.2);
 const uw=[{a:1.28,b:2.25,sill:.60,top:1.67},{a:2.42,b:3.39,sill:.60,top:1.67}];wallZ(upper,-.10,-.225,4.85,2.25,uw,'ivory',y,.2);for(const o of uw)opening(upper,'z',-.04,o.a,o.b,o.sill,o.top,y);
 const rw=[{a:.30,b:1.77,sill:.80,top:1.94},{a:2.63,b:4.12,sill:.80,top:1.94}];wallZ(upper,7.16,-.225,4.85,2.25,rw,'white',y,.2);for(const o of rw)opening(upper,'z',7.10,o.a,o.b,o.sill,o.top,y);
 wallZ(upper,2.76,0,4.68,2.25,[{a:2.40,b:3.18,top:2.04}],'white',y);door(upper,'Main bedroom','z',2.76,2.42,.74,y,'whiteTrim',1,1.65,false,true);
 wallZ(upper,4.10,2.22,4.68,2.25,[{a:2.35,b:3.16,top:2.04}],'white',y);door(upper,'Rear bedroom','z',4.10,2.38,.75,y,'whiteTrim',1,1.65,false,true);wallX(upper,2.22,4.16,7.06,2.25,[],'white',y);
 ceiling(upper,-.025,4.655,1.05,7.06,y+2.28);
 // Closed attic access between the bedroom entrances, flush beneath the landing ceiling.
 const hatch=group(upper,2.775,y+2.211,3.43);hatch.name='Landing attic access hatch';ceilings.push(hatch);
 box(hatch,.70,.012,1.02,0,0,0,new T.MeshStandardMaterial({color:0xb5b3aa,roughness:.9}));box(hatch,.67,.014,.99,0,-.008,0,'whiteTrim');
 box(hatch,.625,.012,.945,0,-.016,0,'ivory');
 for(const xx of [-.19,.19])box(hatch,.07,.009,.025,xx,-.027,-.456,'whiteTrim');
 const hatchPull=new T.Mesh(new T.TorusGeometry(.018,.003,6,20),M.steel);hatchPull.rotation.x=Math.PI/2;hatchPull.position.set(0,-.025,.36);hatch.add(hatchPull);

 // Front bedroom ceiling drops toward the street windows (photo-guided profile).
 const frontCeiling=group(upper,0,0,0);frontCeiling.name='Main bedroom sloping ceiling';ceilings.push(frontCeiling);
 const frontProfile={lowHeight:1.78,highHeight:2.25,run:1.05,windowHead:1.67};frontCeiling.userData.profile=frontProfile;
 const pitch=Math.atan2(frontProfile.highHeight-frontProfile.lowHeight,frontProfile.run),slopeLength=Math.hypot(frontProfile.run,frontProfile.highHeight-frontProfile.lowHeight);
 const lining=box(frontCeiling,4.68,.065,slopeLength,2.315,y+(frontProfile.lowHeight+frontProfile.highHeight)/2+.033,frontProfile.run/2,'white');lining.rotation.x=-pitch;lining.name='Front bedroom sloped lining';
 for(let x=.12;x<4.64;x+=.52)line(frontCeiling,[x,y+frontProfile.lowHeight-.003,.01],[x,y+frontProfile.highHeight-.003,1.05],.0025,'ivory');
 const centreBeam=box(frontCeiling,.19,.16,1.71,2.335,y+2.17,1.905,'white');centreBeam.name='Main bedroom central ceiling beam';
 const slopeBeam=box(frontCeiling,.19,.16,slopeLength,2.335,y+(frontProfile.lowHeight+frontProfile.highHeight)/2-.06,.525,'white');slopeBeam.rotation.x=-pitch;
 // A leaning structural post divides the window/bed side from the desk side.
 const support=group(upper,0,y,0);support.name='Main bedroom central support';support.userData.estimated=true;
 const supportBase=new T.Vector3(2.335,.02,.22),supportTop=new T.Vector3(2.335,2.10,1.05),supportDirection=supportTop.clone().sub(supportBase);
 const post=box(support,.17,supportDirection.length(),.17,...supportBase.clone().add(supportTop).multiplyScalar(.5).toArray(),'white',true);post.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),supportDirection.normalize());post.name='Main bedroom leaning post';
 for(const z of [2.5])box(upper,4.66,.08,.08,2.31,y+2.20,z,'whiteTrim');const frontRadiators=group(upper,0,0,0);frontRadiators.name='Radiators beneath both main-bedroom windows';radiator(frontRadiators,1.765,y,.10,.86);radiator(frontRadiators,2.905,y,.10,.86);radiator(upper,3.37,y,7.0,1.1);
 // Steep photographed straight stair. Geometry/rise estimate documented separately.
 const s=P.stairs,run=s.z1-s.z0;for(let i=0;i<s.steps;i++){const yy=(i+1)*y/s.steps,zz=s.z1-(i+.5)*run/s.steps;const tread=box(ground,s.x1-s.x0,.045,run/s.steps+.018,(s.x0+s.x1)/2,yy-.022,zz,'carpet');tread.name='Carpeted stair tread';const riser=box(ground,s.x1-s.x0,y/s.steps,.025,(s.x0+s.x1)/2,yy-y/s.steps/2,s.z1-i*run/s.steps,'carpet');riser.name='Closed carpeted riser';box(ground,s.x1-s.x0,.012,.018,(s.x0+s.x1)/2,yy+.003,s.z1-i*run/s.steps,'steel');}
 for(const xx of [s.x0-.015,s.x1+.015])line(ground,[xx,.03,s.z1],[xx,y,s.z0],.035,'whiteTrim');const handrail=group(ground,0,0,0);handrail.name='Right stair handrail';const railX=s.x1-.06;line(handrail,[railX,.94,s.z1],[railX,y+.94,s.z0],.027,'wood');for(const t of [.12,.40,.82]){const yy=.94+y*t,zz=s.z1-run*t,wallFace=yy>y?2.16:2.04;line(handrail,[wallFace,yy-.06,zz],[railX,yy-.06,zz],.010,'steel');line(handrail,[railX,yy-.06,zz],[railX,yy,zz],.010,'steel');}
 // Right wall reaches the top stair nosing; the exit across the front stays open.
 const stairRightWall=group(upper,0,0,0);stairRightWall.name='Right stair wall extended to top';wallX(stairRightWall,2.22,P.stairs.z0,4.16,2.25,[],'white',y,.12);
 // Landing guard preserves the stair exit on the front side.
 const stairReturn=group(upper,0,0,0);stairReturn.name='Closed stairwell return wall';wallZ(stairReturn,5.58,1.30,2.21,2.25,[],'white',y,.10);
 // The owner-confirmed doorless third space opens beside the top of the stairs.
 const sideSpace=group(upper,0,0,0);sideSpace.name='Doorless upstairs side-space partition';
 wallX(sideSpace,1.30,3.74,5.58,2.25,[],'white',y,.10);
 // Fully open to the landing: no transverse wall, lintel or door surround.
 // Living room: sofa and armchair opposite TV/fireplace, coffee table and cabinet.
 sofa(ground,.46,0,1.58,1.84,Math.PI/2);armchair(ground,.63,0,2.86,Math.PI/2-.18);const coffee=table(ground,1.75,0,1.65,.73,1.20);plant(coffee,0,.5,0,.18);box(ground,2.0,.012,2.35,1.83,.014,1.71,'rug');
 const lc=group(ground,0,0,0,0,true);cabinet(lc,1.48,0,3.12,.90,.76,.43,Math.PI,'wood');const low=group(lc,4.30,0,3.47/2,-Math.PI/2);low.name='Low open TV cabinet';for(const yy of [.10,.34,.64])box(low,1.00,.035,.46,0,yy,0,'wood',false,.01);for(const xx of [-.48,.48])box(low,.035,.54,.46,xx,.37,0,'wood');box(low,1,.54,.02,0,.37,-.23,'wood');box(low,1,.64,.46,0,.32,0,new T.MeshBasicMaterial({visible:false}),true);box(low,.48,.12,.27,0,.23,0,'black');const livingTV=tv(lc,4.25,.955,3.47/2,.95,-Math.PI/2);livingTV.name='Living room TV';
 const display=group(lc,4.27,0,.36);display.name='Tall open shelving cabinet';cabinet(display,0,0,0,.64,.79,.38,0,'wood');for(const xx of [-.31,.31])box(display,.035,1.75,.38,xx,1.665,0,'wood');box(display,.64,1.75,.02,0,1.665,-.18,'wood');for(const yy of [.81,1.25,1.78,2.29,2.55])box(display,.64,.028,.38,0,yy,0,'wood');box(display,.48,.24,.25,0,1.00,.02,'black');for(const xx of [-.14,.14])box(display,.18,.24,.14,xx,1.39,.02,'darkWood');
 const fp=group(lc,4.14,0,2.98,-Math.PI*3/4);fp.name='Fireplace on diagonal wall';box(fp,1.02,1.12,.18,0,.56,0,'white',true);box(fp,.70,.70,.03,0,.49,.105,'black');box(fp,.48,.49,.035,0,.50,.13,'steel');box(fp,.38,.38,.039,0,.5,.155,'screen');box(fp,1.08,.12,.29,0,1.14,0,'darkWood',false,.025);
 box(lc,.04,.60,1.22,.055,1.49,1.72,'steel');box(lc,.045,.53,1.15,.08,1.49,1.72,'glass');lamp(lc,.22,0,2.85);plant(lc,1.55,.80,3.12,.25);
 for(const z of [.7,2.8]){box(lc,.08,2.3,.28,.82,1.53,z<1?.06:.06,'chair');}
 // Tall patterned curtains at both front windows; folds are actual geometry.
 for(const x of [1.07,2.10,2.90,4.03])for(let i=0;i<4;i++)cyl(lc,.026,2.15,x+(i-1.5)*.035,1.60,.13,'chair');
 // Kitchen furniture. Separate door fronts, toe kicks, worktop, cooker, sink and taps.
 const k=group(ground,0,0,0,0,true);
 function baseUnit(x,z,w,d,angle=0){const g=group(k,x,0,z,angle);box(g,w,.81,d,0,.48,0,'whiteTrim',true);box(g,w-.035,.68,.025,0,.49,d/2+.012,'whiteTrim',false,.006);box(g,.14,.018,.025,0,.76,d/2+.04,'steel',false,.004);box(g,w,.095,d-.06,0,.047,0,'darkWood');box(g,w+.02,.045,d+.035,0,.91,0,'wood',false,.008);return g;}
 for(const z of [4.50,5.10,5.70,6.30])baseUnit(4.31,z,.58,.60,-Math.PI/2);
 for(const z of [4.8,5.4])baseUnit(2.46,z,.58,.54,Math.PI/2);
 box(k,.02,.78,3.55,4.615,1.35,5.45,'tileBlack');
 for(const z of [4.98,5.56,6.14]){const g=cabinet(k,4.46,1.52,z,.58,.66,.31,-Math.PI/2,'whiteTrim');g.name='Kitchen tall wall unit';}const shortUnit=cabinet(k,4.46,1.91,4.43,.58,.27,.31,-Math.PI/2,'whiteTrim');shortUnit.name='Kitchen short wall unit';
 const alcove=box(k,.72,P.groundHeight,.10,4.27,P.groundHeight/2,4.16,'tileBlack',true);alcove.name='Cooker alcove separating wall';const cookerOtherWall=box(k,.72,P.groundHeight,.10,4.27,P.groundHeight/2,3.40,'tileBlack',true);cookerOtherWall.name='Cooker alcove second side wall';const hoodHousing=box(k,.72,.72,.66,4.27,2.39,3.78,'tileBlack',true);hoodHousing.name='Tiled extractor enclosure';
 // Oven/cooktop on the front end of the right-hand run.
 // Separate built-in oven and hob, fitted into a white base unit beneath the tiled ledge.
 const ovenBody=box(k,.60,.91,.60,4.31,.475,3.78,'whiteTrim',true,.008);ovenBody.name='Complete oven body';
 const ovenFrame=group(k,0,0,0);ovenFrame.name='Built-in oven white surround';
 for(const zz of [3.505,4.055])box(ovenFrame,.035,.82,.05,3.993,.48,zz,'whiteTrim');
 box(ovenFrame,.035,.12,.60,3.993,.08,3.78,'whiteTrim');
 box(k,.029,.70,.49,3.971,.52,3.78,'steel',false,.008);
 box(k,.032,.11,.49,3.950,.835,3.78,'steel');
 box(k,.034,.40,.41,3.947,.48,3.78,'screen');
 box(k,.045,.025,.35,3.920,.725,3.78,'steel',false,.005);
 for(const zz of [3.63,3.93]){const dial=cyl(k,.027,.023,3.923,.835,zz,'black',.027,24);dial.rotation.z=Math.PI/2;}
 const tiledLedge=box(k,.72,.055,.66,4.27,.950,3.78,'tileBlack');tiledLedge.name='Tiled inset hob ledge';
 box(k,.50,.014,.50,4.29,.984,3.78,'steel');
 for(const [dx,dz] of [[-.12,-.13],[.12,-.13],[-.12,.13],[.12,.13]]){cyl(k,.049,.012,4.29+dx,.997,3.78+dz,'black',.049,24);const ring=new T.Mesh(new T.TorusGeometry(.070,.007,8,24),M.black);ring.rotation.x=Math.PI/2;ring.position.set(4.29+dx,1.010,3.78+dz);k.add(ring);for(const off of [-.045,.045])box(k,.15,.012,.010,4.29+dx,1.024,3.78+dz+off,'black');}

 const cookerBack=box(k,.02,1.12,.66,4.615,1.50,3.78,'tileBlack');cookerBack.name='Cooker alcove tiled back';box(k,.56,.07,.58,4.28,1.995,3.78,'steel');box(k,.46,.012,.46,4.28,1.953,3.78,'black');for(let i=0;i<14;i++)box(k,.43,.005,.009,4.28,1.945,3.57+i*.032,'steel');box(k,.012,.045,.58,3.989,1.995,3.78,'steel');
 // Sink: inset dark basin, raised stainless rim and curved tap.
 box(k,.45,.022,.74,4.30,.946,5.76,'steel',false,.035);box(k,.34,.024,.57,4.30,.96,5.76,'black',false,.06);box(k,.28,.015,.48,4.30,.97,5.76,'steel',false,.06);cyl(k,.026,.33,4.53,1.12,5.80,'steel');line(k,[4.53,1.28,5.8],[4.30,1.28,5.8],.023,'steel');line(k,[4.30,1.28,5.8],[4.30,1.20,5.8],.023,'steel');
 const washing=group(k,4.31,0,7.02,-Math.PI/2);washing.name='Kitchen washing machine';
 box(washing,.59,.84,.59,0,.42,0,'whiteTrim',true,.012);
 box(washing,.55,.13,.025,0,.74,.31,'whiteTrim');box(washing,.16,.065,.028,.12,.75,.33,'screen');
 const washerRing=new T.Mesh(new T.TorusGeometry(.185,.025,8,36),M.steel);washerRing.position.set(0,.39,.315);washing.add(washerRing);
 const washerGlass=cyl(washing,.16,.012,0,.39,.325,'screen');washerGlass.rotation.x=Math.PI/2;
 const knob=cyl(washing,.033,.02,-.16,.75,.34,'steel');knob.rotation.x=Math.PI/2;
 const utility=group(k,4.42,0,7.03,-Math.PI/2);utility.name='Boiler utility niche';
 box(utility,.43,.78,.31,0,1.78,0,'ivory',false,.02);box(utility,.14,.12,.025,0,1.48,.17,'whiteTrim');box(utility,.06,.035,.03,0,1.51,.19,'screen');
 for(const xx of [-.14,-.05,.05,.14])line(utility,[xx,1.37,0],[xx,.92,0],.011,'steel');
 line(utility,[-.10,2.17,0],[-.10,2.58,0],.043,'whiteTrim');line(utility,[.10,2.17,0],[.10,2.58,0],.043,'black');
 const utilityPanel=box(k,.63,2.65,.025,4.31,1.325,6.66,'whiteTrim',true);utilityPanel.name='Thin painted wooden utility partition';box(k,.63,.025,.04,4.31,.91,6.66,'wood');
 const fridge=cabinet(k,2.48,0,6.86,.61,1.84,.61,Math.PI/2,'whiteTrim');box(fridge,.58,.02,.02,0,1.35,.34,'steel');
 const coffeeMachine=group(k,2.43,.9325,4.80,Math.PI/2);coffeeMachine.name='Coffee machine on opposite lower cabinet';box(coffeeMachine,.30,.40,.34,0,.20,0,'black',false,.02);box(coffeeMachine,.24,.20,.015,0,.20,.178,'screen');cyl(coffeeMachine,.052,.09,0,.045,.23,'ceramic');
 cyl(k,.09,.19,4.30,1.03,4.81,'steel');plant(k,2.47,.94,5.42,.19);
 for(const zz of [4.25,6.45]){cyl(ground,.07,.015,3.4,2.70,zz,'light');const l=new T.PointLight('#ffefd3',4.5,4,1.8);l.position.set(3.4,2.5,zz);ground.add(l);}
 // Entrance, downstairs bedroom and bathroom.
 const hall=group(ground,0,0,0,0,true);const shoes=cabinet(hall,.18,0,5.98,.75,.48,.30,Math.PI/2,'wood');shoes.name='Relocated shoe cabinet';const coatBoard=group(hall,.055,0,5.98,Math.PI/2);coatBoard.name='Coat board above shoe cabinet';for(let i=0;i<7;i++)box(coatBoard,.085,1.08,.025,(i-3)*.10,1.49,0,'wood',false,.004);box(coatBoard,.77,.035,.18,0,2.05,.065,'wood',false,.008);for(const xx of [-.25,0,.25]){line(coatBoard,[xx,1.77,.02],[xx,1.73,.085],.012,'steel');line(coatBoard,[xx,1.73,.085],[xx,1.79,.10],.012,'steel');}
 const small=group(ground,0,0,0,0,true);sofa(small,4.18,0,8.63,1.7,-Math.PI/2,'blueFabric');cabinet(small,2.48,0,8.75,.71,1.16,.38,Math.PI/2,'wood',1);lamp(small,2.4,0,9.45);
 const bath=group(ground,0,0,0,0,true);box(bath,1.01,.018,2.84,.515,.018,8.37,'tileBlack');box(bath,.012,2.43,2.83,.018,1.22,8.37,'tile');const bathRearTiles=group(bath,0,0,0);bathRearTiles.name='Bathroom tiles around window';box(bathRearTiles,1.0,1.90,.013,.51,.955,9.80,'tile');box(bath,.012,2.43,.97,1.022,1.22,9.30,'tile');
 // Compact white basin and cupboard at bathroom front.
 cabinet(bath,.52,0,7.15,.64,.65,.35,0,'whiteTrim');ball(bath,.32,.10,.23,.52,.78,7.13,'ceramic');ball(bath,.22,.025,.14,.52,.855,7.16,'steel');line(bath,[.52,.83,6.99],[.52,1.01,6.99],.018,'steel');box(bath,.65,.58,.025,.52,1.43,6.99,'steel');box(bath,.59,.52,.03,.52,1.43,7.01,'glass');
 const toilet=group(bath,.30,0,7.98,Math.PI/2);toilet.name='Bathroom toilet';toilet.userData.facingAuthored=[1,0];
 const tank=box(toilet,.38,.43,.14,0,.735,-.22,'ceramic',true,.025);tank.name='Centered toilet cistern';
 box(toilet,.40,.035,.16,0,.961,-.22,'ceramic',false,.014);cyl(toilet,.020,.008,0,.983,-.22,'steel',.020,24);
 ball(toilet,.13,.19,.16,0,.19,-.015,'ceramic');ball(toilet,.205,.135,.285,0,.335,.045,'ceramic');
 const bowl=ball(toilet,.135,.012,.205,0,.447,.072,'white');bowl.name='Toilet bowl recess';
 const seat=new T.Mesh(new T.TorusGeometry(.155,.025,12,40),M.ceramic);seat.scale.set(1,1.42,1);seat.rotation.x=-Math.PI/2;seat.position.set(0,.465,.06);toilet.add(seat);

 box(bath,.96,.035,.92,.52,.05,9.31,'tileBlack');cyl(bath,.035,.005,.55,.072,9.42,'steel');line(bath,[.08,1.0,9.15],[.08,2.05,9.15],.018,'steel');line(bath,[.08,2.05,9.15],[.30,2.05,9.15],.018,'steel');cyl(bath,.08,.015,.30,2.04,9.15,'steel');
 for(let i=0;i<7;i++)box(bath,.055,1.64,.025,.68+i*.046,.95,8.89,'blueFabric');line(bath,[.02,1.84,8.89],[1.02,1.84,8.89],.015,'steel');
 // First-floor furnishings: two beds, wardrobes and the office workstation.
 function bed(p,x,z,w,d,angle=0){const g=group(p,x,y,z,angle,true);box(g,w,.28,d,0,.22,0,'darkWood',true,.03);box(g,w-.04,.20,d-.04,0,.46,0,'bed',false,.07);box(g,w+.05,.82,.09,0,.58,-d/2,'black',false,.03);box(g,w-.05,.06,d*.57,0,.59,d*.19,'bed',false,.05);for(const xx of [-w*.23,w*.23])box(g,w*.40,.12,.42,xx,.64,-d*.29,'ceramic',false,.06);shadow(g,0,0,w*1.3,d*1.3);return g;}
 const mainBed=bed(upper,1.07,1.24,1.52,1.96,Math.PI/2);mainBed.name='Main bed across room';const office=group(upper,0,y,0,0,true);cabinet(office,4.39,0,1.70,.97,.72,.40,-Math.PI/2,'wood');tv(office,4.25,1.12,1.70,1.02,-Math.PI/2,true);
 // Desk beneath the office-side front window, with all displays off.
 const desk=group(office,3.45,0,.40,0);desk.name='Main bedroom window desk';box(desk,1.34,.04,.64,0,.76,0,'wood',true,.012);for(const xx of [-.56,.56])for(const zz of [-.23,.23])box(desk,.035,.74,.035,xx,.37,zz,'black');
 for(const xx of [-.34,.32]){const mon=tv(desk,xx,1.09,-.17,.54,0,true);box(desk,.15,.015,.12,xx,.80,-.13,'black');}box(desk,.30,.012,.20,.19,.80,.14,'black');box(desk,.025,.025,.06,.43,.80,.19,'black',false,.01);const laptop=group(desk,-.40,.79,.18,0);box(laptop,.24,.012,.17,0,0,0,'steel');box(laptop,.24,.16,.012,0,.08,-.075,'screen');
 const ch=group(office,3.45,0,1.10,Math.PI);cyl(ch,.27,.055,0,.43,0,'black');box(ch,.47,.57,.10,0,.79,-.22,'black',false,.04);cyl(ch,.025,.36,0,.22,0,'steel');for(let i=0;i<5;i++){const a=i*1.256;line(ch,[0,.09,0],[Math.cos(a)*.29,.07,Math.sin(a)*.29],.018,'black');ball(ch,.035,.035,.035,Math.cos(a)*.29,.04,Math.sin(a)*.29,'black');}box(office,.22,.44,.44,4.01,.22,.47,'black',true,.02);
 const bedroom=group(upper,0,y,0,0,true);const rearBed=bed(upper,3.68,5.90,.92,1.94,Math.PI);cabinet(bedroom,3.78,0,4.43,.75,.84,.40,0,'wood',3);tv(bedroom,3.78,1.12,4.45,.65,0,true);cabinet(bedroom,2.55,0,6.55,.48,1.85,.45,Math.PI/2,'whiteTrim');
 const landing=group(upper,0,y,0,0,true);cabinet(landing,1.65,0,6.77,.72,1.86,.48,Math.PI,'whiteTrim');
 // White boxed wall projections seen in the smaller upstairs bedroom.
 const boxing=group(upper,0,y,0);boxing.name='Rear bedroom boxed wall projections';
 const chimney=box(boxing,.25,2.25,.42,4.505,1.125,4.34,'white',true);chimney.name='Rear bedroom vertical boxed projection';
 const brace=group(boxing,4.51,0,0);brace.name='Rear bedroom diagonal wall boxing';
 // Extruded wedge meets the existing side wall; its sloping face runs toward the rear window.
 const wedge=new T.Shape();wedge.moveTo(5.15,.05);wedge.lineTo(7.06,2.10);wedge.lineTo(7.06,2.25);wedge.lineTo(6.78,2.25);wedge.lineTo(5.15,.36);wedge.closePath();
 const wg=new T.ExtrudeGeometry(wedge,{depth:.30,bevelEnabled:false});const wm=new T.Mesh(wg,M.white);wm.rotation.y=-Math.PI/2;wm.position.x=.15;wm.castShadow=wm.receiveShadow=true;brace.add(wm);
 // Collision stays at the wall projection footprint, away from the door and central aisle.
 box(boxing,.27,2.25,1.58,4.515,1.125,6.27,new T.MeshBasicMaterial({visible:false}),true);
 // Garden and shed. Surface/layout from site plan; legal boundaries not inferred.
 box(outside,5.23,.16,10.67,2.315,-.10,15.355,'paving');box(outside,6,.16,1.7,2.315,-.10,-.96,'paving');box(outside,.75,.12,14,5.05,-.08,16.9,'paving');
 for(const x of [-.25,4.91]){for(let z=10.05;z<20.5;z+=.14)box(outside,.035,1.72,.13,x,.86,z,'fence');for(let z=10.12;z<20.5;z+=1.75)box(outside,.09,1.86,.09,x,.93,z,'darkWood');for(const yy of [.40,1.32])box(outside,.07,.07,10.67,x,yy,15.35,'darkWood');}
 const gardenFurniture=group(outside,0,0,0,0,true);for(const [x,z] of [[.06,11.4],[.10,13.4],[4.52,18.3],[.08,19.7]])plant(gardenFurniture,x,0,z,.55);box(gardenFurniture,.45,.25,1.75,.08,.12,13.2,'soil');
 const shedZ=21.74;box(outside,4.43,.14,1.90,2.315,-.07,shedZ,'paving');const frontZ=shedZ-.95,rearZ=shedZ+.95;wallZ(outside,frontZ,.0,4.63,2.33,[{a:.38,b:1.26,sill:1.20,top:1.83},{a:1.81,b:2.65,sill:0,top:2.10},{a:3.12,b:3.99,sill:1.20,top:1.83}],'brick',0,.17);wallZ(outside,rearZ,.0,4.63,2.33,[{a:.72,b:1.58,sill:0,top:2.10}],'white',0,.17);wallX(outside,.0,frontZ,rearZ,2.33,[],'white',0,.17);wallX(outside,4.63,frontZ,rearZ,2.33,[],'white',0,.17);for(const [a,b] of [[.38,1.26],[3.12,3.99]])opening(outside,'z',frontZ-.08,a,b,1.20,1.83);door(outside,'Outer shed entrance','z',rearZ,.75,.80,0,'whiteTrim',1,1.50);door(outside,'Shed','z',frontZ,1.84,.78,0,'whiteTrim',-1,0,true,true);const sr=ceiling(outside,-.15,4.78,frontZ-.15,rearZ+.15,2.37);sr.material=M.roof;
 const shedStuff=group(outside,0,0,0,0,true);cabinet(shedStuff,.42,0,shedZ,.54,1.2,.40,Math.PI/2,'whiteTrim');const bikes=group(shedStuff,0,0,0);bikes.name='Bicycles on opposite shed side';for(const x of [3.30,3.95]){box(bikes,.35,.85,1.10,x,.425,shedZ,new T.MeshBasicMaterial({visible:false}),true);for(const z of [shedZ-.28,shedZ+.28]){const wheel=new T.Mesh(new T.TorusGeometry(.22,.025,8,24),M.black);wheel.rotation.y=Math.PI/2;wheel.position.set(x,.26,z);bikes.add(wheel);}line(bikes,[x,.28,shedZ-.27],[x,.60,shedZ+.08],.023,'steel');line(bikes,[x,.60,shedZ+.08],[x,.28,shedZ+.27],.023,'steel');}
 // Main roof is an external cap, hidden with ceiling toggle / dollhouse view.
 const roof=new T.Group();roof.name='Continuous pitched tent roof';upper.add(roof);
 const roofSpec={x0:-.25,x1:4.88,z0:-.24,z1:7.30,ridgeZ:3.53,eaveY:y+2.25,ridgeY:y+3.10};roof.userData.profile=roofSpec;
 function surface(parent,name,points,material,uv){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geometry.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3]);if(uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 const r=roofSpec;
 surface(roof,'Front roof slope',[[r.x0,r.eaveY,r.z0],[r.x0,r.ridgeY,r.ridgeZ],[r.x1,r.ridgeY,r.ridgeZ],[r.x1,r.eaveY,r.z0]],M.roofTiles,[0,0,0,1,1,1,1,0]);
 surface(roof,'Rear roof slope',[[r.x0,r.ridgeY,r.ridgeZ],[r.x0,r.eaveY,r.z1],[r.x1,r.eaveY,r.z1],[r.x1,r.ridgeY,r.ridgeZ]],M.roofTiles,[0,0,0,1,1,1,1,0]);
 for(const xx of [-.225,4.855])surface(roof,'Closed roof gable',[[xx,y+2.25,r.z0],[xx,r.ridgeY,r.ridgeZ],[xx,y+2.25,r.z1]],new T.MeshStandardMaterial({color:'#3b594a',roughness:.8,side:T.DoubleSide}));
 line(roof,[r.x0,r.ridgeY+.025,r.ridgeZ],[r.x1,r.ridgeY+.025,r.ridgeZ],.055,'roof');
 for(const zz of [r.z0,r.z1])box(roof,r.x1-r.x0,.09,.11,2.315,r.eaveY,zz,'whiteTrim');
 ceilings.push(roof);
 const cladding=group(upper,0,0,0);cladding.name='Green upper exterior cladding';
 wallZ(cladding,-.211,-.225,4.85,2.25,uw,'greenCladding',y,.018);
 wallZ(cladding,7.271,-.225,4.85,2.25,rw,'greenCladding',y,.018);
 wallX(cladding,-.236,0,7.06,2.25,[],'greenCladding',y,.018);wallX(cladding,4.866,0,7.06,2.25,[],'greenCladding',y,.018);
 cladding.traverse(o=>{if(o.isMesh)o.userData.solid=false;});
 // White window surrounds sit proud of the new exterior cladding.
 for(const o of uw)opening(cladding,'z',-.227,o.a,o.b,o.sill,o.top,y);
 for(const o of rw)opening(cladding,'z',7.285,o.a,o.b,o.sill,o.top,y);
 
 // Low street context outside front windows, kept simple and unobtrusive.
 box(outside,35,.05,4,2.3,-.08,-5.1,'black');box(outside,35,.06,1.2,2.3,-.04,-2.8,'paving');for(let i=-2;i<4;i++){const x=i*5.2;box(outside,5.1,4.1,3,x,1.95,-9.6,'ivory');for(const xx of [x-1.25,x+1.25])for(const yy of [1.1,2.9]){box(outside,.85,1.1,.05,xx,yy,-8.07,'whiteTrim');box(outside,.74,1.0,.06,xx,yy,-8.03,'screen');}}
 // Warm practical light fixtures, modest fill lights and garden sunlight.
 const hemi=new T.HemisphereLight('#e5efff','#847664',.78);scene.add(hemi);const sun=new T.DirectionalLight('#fff0d6',2.8);sun.position.set(-5,12,-7);sun.target.position.set(2,0,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:15,bottom:-10,near:.5,far:40});sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;sun.shadow.radius=3;scene.add(sun,sun.target);
 for(const [p,x,yy,z,power] of [[ground,2.2,2.5,1.8,13],[ground,1.55,2.4,8.9,8],[ground,.5,2.4,8.5,7],[upper,2,2.0,1.3,10],[upper,3.5,2,5.8,8]]){const l=new T.PointLight('#fff4e2',power,5,1.8);l.position.set(x,p===upper?y+yy:yy,z);p.add(l);}
 // Broad ceiling spots provide local shadow depth on the High graphics setting.
 const interiorShadowLights=[];for(const [parent,x,yy,z]of [[ground,2.2,2.56,1.7],[upper,2.15,y+2.10,1.4],[upper,3.5,y+2.10,5.8]]){const l=new T.SpotLight('#fff3de',15,7,1.25,1,2);l.position.set(x,yy,z);l.target.position.set(x,parent===upper?y:0,z);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.00015;l.shadow.normalBias=.018;l.shadow.camera.near=.1;l.shadow.camera.far=8;l.name='Soft interior shadow light';parent.add(l,l.target);interiorShadowLights.push(l);}
 // Build world-space collision bounds once; dynamic door leaves use segments.
 for(const root of [ground,upper,outside]){root.scale.x=-1;root.position.x=P.width;}for(const d of doors){d.mirrored=true;d.openAngle??=d.sign*Math.PI*.53;}scene.updateMatrixWorld(true);for(const parent of [ground,upper,outside])parent.traverse(o=>{if(o.userData.solid){const b=new T.Box3().setFromObject(o);const segment=o.userData.localSegment?.map(v=>new T.Vector3(...v).applyMatrix4(o.matrixWorld));colliders.push({minX:b.min.x,maxX:b.max.x,minY:b.min.y,maxY:b.max.y,minZ:b.min.z,maxZ:b.max.z,segment:segment?[segment[0].x,segment[0].z,segment[1].x,segment[1].z]:null,thickness:o.userData.segmentThickness||0,object:o});}});
 return {ground,upper,outside,ceilings,furniture,doors,colliders,screens,materials:M,sun,mirror,interiorShadowLights};
}

