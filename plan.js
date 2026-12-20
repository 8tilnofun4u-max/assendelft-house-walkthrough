// Metres. Front facade Z=0, rear garden Z positive. Dimensions from the four
// supplied FotoHuis plans. Unlabeled joinery and vertical connections estimated.
export const PLAN={width:4.63,depth:9.82,upperWidth:4.68,upperDepth:7.06,groundHeight:2.75,upperHeight:2.25,rise:2.97,slab:.22,gardenDepth:10.67,gardenWidth:5.23,shedWidth:4.43,shedDepth:1.9,shedHeight:2.33,stairs:{x0:1.36,x1:2.05,z0:3.72,z1:5.55,steps:14},provisional:['Floor-to-floor rise 2.97 m (2.75 m room + estimated 0.22 m structure)','Stair tread count/run and exact upper roof slopes','Unlabeled door/window heights and furniture dimensions','Fireplace corner cut, exterior roof pitch, side-space partitions and front-bedroom slope/support dimensions are photo-guided estimates']};
export const ROOMS=[
 {id:'living',name:'Living room',floor:0,tag:'Ceiling 2.75 m',position:[3.5,1.8],target:[.6,1.8],photos:[8,9,10,11,12]},
 {id:'kitchen',name:'Kitchen',floor:0,tag:'Galley kitchen',position:[3.45,4.0],target:[4.0,6.6],photos:[13,14,15,16,17]},
 {id:'hall',name:'Entrance & stairs',floor:0,tag:'Garden entrance',position:[1.65,7.2],target:[1.7,4.4],photos:[4,5,6,7]},
 {id:'small',name:'Downstairs bedroom',floor:0,tag:'2.47 × 2.35 m',position:[3.55,7.95],target:[3.3,9.5],photos:[18,19]},
 {id:'bath',name:'Bathroom',floor:0,tag:'1.03 × 2.87 m',position:[.65,7.60],target:[.55,9.6],photos:[37,38,39]},
 {id:'landing',name:'Landing',floor:1,tag:'First floor',position:[1.75,3.40],target:[1.7,5.8],photos:[27,28,33,34]},
 {id:'side-space',name:'Doorless side space',floor:1,tag:'Open entrance beside the stairs',position:[.62,4.6],target:[.62,6.6],photos:[31,32,33,34]},
 {id:'office',name:'Main bedroom & office',floor:1,tag:'Ceiling marked 2.25 m',position:[3.05,1.55],target:[3.45,.40],photos:[29,30]},
 {id:'bedroom',name:'Rear bedroom',floor:1,tag:'2.15 × 2.96 m at main section',position:[2.97,5.70],target:[3.35,6.5],photos:[35,36]},
 {id:'garden',name:'Back garden',floor:2,tag:'Plan depth 10.67 m',position:[2.6,11.8],target:[2.6,20],photos:[20,21,22,23]},
 {id:'shed',name:'Shed',floor:2,tag:'4.43 × 1.90 m · H 2.33 m',position:[2.5,21.65],target:[.7,21.4],photos:[24,25,26]}
];
// Owner orientation correction: x=0 is now the small-room side when viewed
// from the shed toward the house. Authored plan-space geometry is reflected once.
export const mirrorX=x=>PLAN.width-x;
for(const room of ROOMS){room.position[0]=mirrorX(room.position[0]);room.target[0]=mirrorX(room.target[0]);}
ROOMS.push({id:'arrival',name:'Outer shed entrance',floor:2,tag:'Start of the walkthrough',position:[mirrorX(1.15),23.04],target:[mirrorX(1.15),21.6],photos:[24,25,26]});
export function rampHeight(x,z,previousY=0){x=mirrorX(x);const s=PLAN.stairs;if(x>s.x0&&x<s.x1&&z>=s.z0&&z<=s.z1&&(previousY>.05||z>s.z1-.22))return PLAN.rise*(s.z1-z)/(s.z1-s.z0);return previousY>PLAN.rise/2?PLAN.rise:0;}
export function doorSegment(d){const a=d.base+d.angle,offset=d.leafOffset||0,x0=d.x+Math.sin(a)*offset,z0=d.z+Math.cos(a)*offset,x1=x0+Math.cos(a)*d.width,z1=z0-Math.sin(a)*d.width;return d.mirrored?[mirrorX(x0),z0,mirrorX(x1),z1]:[x0,z0,x1,z1];}
export function circleRect(x,z,r,b){const px=Math.max(b.minX,Math.min(x,b.maxX)),pz=Math.max(b.minZ,Math.min(z,b.maxZ));return (x-px)**2+(z-pz)**2<r*r;}
export function circleSegment(x,z,r,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)));return (x-ax-t*vx)**2+(z-az-t*vz)**2<r*r;}
export function blocked(x,z,y,colliders,doors,r=.20){if(x<-.95||x>5.45||z<-1.5||z>23.1)return true;for(const b of colliders)if(y+1.62>b.minY+.02&&y+.08<b.maxY&&(b.segment?circleSegment(x,z,r+b.thickness/2,...b.segment):circleRect(x,z,r,b)))return true;for(const d of doors){if(y>d.y+2.05||y+1.6<d.y)continue;if(circleSegment(x,z,r+.023,...doorSegment(d)))return true;}return false;}
