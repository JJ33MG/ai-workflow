var Ap=0,Du=1,Rp=2;var qf=1,ph=2,wi=3,ji=0,je=1,mn=2,$i=0,js=1,Uu=2,ku=3,Nu=4,Cp=5,_s=100,Ip=101,Pp=102,Lp=103,Dp=104,Up=200,kp=201,Np=202,Fp=203,jl=204,Ql=205,Op=206,Bp=207,zp=208,Hp=209,Vp=210,Gp=211,Wp=212,Xp=213,qp=214,tc=0,ec=1,nc=2,ir=3,ic=4,sc=5,rc=6,ac=7,mh=0,Yp=1,Zp=2,Ki=0,Jp=1,$p=2,Kp=3,jp=4,Qp=5,tm=6,em=7;var Yf=300,sr=301,rr=302,oc=303,lc=304,Go=306,Xr=1e3,ys=1001,cc=1002,sn=1003,nm=1004;var Oa=1005;var ci=1006,yl=1007;var Ti=1008;var Qn=1009,Zf=1010,Jf=1011,qr=1012,gh=1013,Ms=1014,hi=1015,ia=1016,xh=1017,_h=1018,ar=1020,$f=35902,Kf=1021,jf=1022,jn=1023,Qf=1024,td=1025,Qs=1026,or=1027,sa=1028,vh=1029,ed=1030,yh=1031;var Mh=1033,fo=33776,po=33777,mo=33778,go=33779,hc=35840,uc=35841,fc=35842,dc=35843,pc=36196,mc=37492,gc=37496,xc=37808,_c=37809,vc=37810,yc=37811,Mc=37812,bc=37813,Sc=37814,wc=37815,Ec=37816,Tc=37817,Ac=37818,Rc=37819,Cc=37820,Ic=37821,xo=36492,Pc=36494,Lc=36495,nd=36283,Dc=36284,Uc=36285,kc=36286;var _o=2300,Nc=2301,Ml=2302,Fu=2400,Ou=2401,Bu=2402;var im=3200,sm=3201;var id=0,rm=1,li="",dn="srgb",dr="srgb-linear",Wo="linear",Se="srgb";var ks=7680;var zu=519,am=512,om=513,lm=514,sd=515,cm=516,hm=517,um=518,fm=519,Hu=35044;var Vu="300 es",Ai=2e3,vo=2001,Qi=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;let i=this._listeners;return i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;let i=this._listeners[t.type];if(i!==void 0){t.target=this;let s=i.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},un=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Gu=1234567,tr=Math.PI/180,Yr=180/Math.PI;function pr(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(un[n&255]+un[n>>8&255]+un[n>>16&255]+un[n>>24&255]+"-"+un[t&255]+un[t>>8&255]+"-"+un[t>>16&15|64]+un[t>>24&255]+"-"+un[e&63|128]+un[e>>8&255]+"-"+un[e>>16&255]+un[e>>24&255]+un[i&255]+un[i>>8&255]+un[i>>16&255]+un[i>>24&255]).toLowerCase()}function yn(n,t,e){return Math.max(t,Math.min(e,n))}function bh(n,t){return(n%t+t)%t}function dm(n,t,e,i,s){return i+(n-t)*(s-i)/(e-t)}function pm(n,t,e){return n!==t?(e-n)/(t-n):0}function Gr(n,t,e){return(1-e)*n+e*t}function mm(n,t,e,i){return Gr(n,t,1-Math.exp(-e*i))}function gm(n,t=1){return t-Math.abs(bh(n,t*2)-t)}function xm(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*(3-2*n))}function _m(n,t,e){return n<=t?0:n>=e?1:(n=(n-t)/(e-t),n*n*n*(n*(n*6-15)+10))}function vm(n,t){return n+Math.floor(Math.random()*(t-n+1))}function ym(n,t){return n+Math.random()*(t-n)}function Mm(n){return n*(.5-Math.random())}function bm(n){n!==void 0&&(Gu=n);let t=Gu+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Sm(n){return n*tr}function wm(n){return n*Yr}function Em(n){return(n&n-1)===0&&n!==0}function Tm(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function Am(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function Rm(n,t,e,i,s){let r=Math.cos,a=Math.sin,o=r(e/2),l=a(e/2),c=r((t+i)/2),h=a((t+i)/2),u=r((t-i)/2),d=a((t-i)/2),p=r((i-t)/2),g=a((i-t)/2);switch(s){case"XYX":n.set(o*h,l*u,l*d,o*c);break;case"YZY":n.set(l*d,o*h,l*u,o*c);break;case"ZXZ":n.set(l*u,l*d,o*h,o*c);break;case"XZX":n.set(o*h,l*g,l*p,o*c);break;case"YXY":n.set(l*p,o*h,l*g,o*c);break;case"ZYZ":n.set(l*g,l*p,o*h,o*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function $s(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function _n(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}var ui={DEG2RAD:tr,RAD2DEG:Yr,generateUUID:pr,clamp:yn,euclideanModulo:bh,mapLinear:dm,inverseLerp:pm,lerp:Gr,damp:mm,pingpong:gm,smoothstep:xm,smootherstep:_m,randInt:vm,randFloat:ym,randFloatSpread:Mm,seededRandom:bm,degToRad:Sm,radToDeg:wm,isPowerOfTwo:Em,ceilPowerOfTwo:Tm,floorPowerOfTwo:Am,setQuaternionFromProperEuler:Rm,normalize:_n,denormalize:$s},se=class n{constructor(t=0,e=0){n.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(yn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*i-a*s+t.x,this.y=r*s+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Zt=class n{constructor(t,e,i,s,r,a,o,l,c){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c)}set(t,e,i,s,r,a,o,l,c){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=i,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[3],l=i[6],c=i[1],h=i[4],u=i[7],d=i[2],p=i[5],g=i[8],_=s[0],m=s[3],f=s[6],E=s[1],w=s[4],M=s[7],N=s[2],A=s[5],R=s[8];return r[0]=a*_+o*E+l*N,r[3]=a*m+o*w+l*A,r[6]=a*f+o*M+l*R,r[1]=c*_+h*E+u*N,r[4]=c*m+h*w+u*A,r[7]=c*f+h*M+u*R,r[2]=d*_+p*E+g*N,r[5]=d*m+p*w+g*A,r[8]=d*f+p*M+g*R,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-i*r*h+i*o*l+s*r*c-s*a*l}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=h*a-o*c,d=o*l-h*r,p=c*r-a*l,g=e*u+i*d+s*p;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/g;return t[0]=u*_,t[1]=(s*c-h*i)*_,t[2]=(o*i-s*a)*_,t[3]=d*_,t[4]=(h*e-s*l)*_,t[5]=(s*r-o*e)*_,t[6]=p*_,t[7]=(i*l-c*e)*_,t[8]=(a*e-i*r)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply(bl.makeScale(t,e)),this}rotate(t){return this.premultiply(bl.makeRotation(-t)),this}translate(t,e){return this.premultiply(bl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},bl=new Zt;function rd(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function yo(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Cm(){let n=yo("canvas");return n.style.display="block",n}var Wu={};function Hr(n){n in Wu||(Wu[n]=!0,console.warn(n))}function Im(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}function Pm(n){let t=n.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function Lm(n){let t=n.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}var de={enabled:!0,workingColorSpace:dr,spaces:{},convert:function(n,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===Se&&(n.r=Ri(n.r),n.g=Ri(n.g),n.b=Ri(n.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(n.applyMatrix3(this.spaces[t].toXYZ),n.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===Se&&(n.r=er(n.r),n.g=er(n.g),n.b=er(n.b))),n},fromWorkingColorSpace:function(n,t){return this.convert(n,this.workingColorSpace,t)},toWorkingColorSpace:function(n,t){return this.convert(n,t,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===li?Wo:this.spaces[n].transfer},getLuminanceCoefficients:function(n,t=this.workingColorSpace){return n.fromArray(this.spaces[t].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,t,e){return n.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}};function Ri(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function er(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var Xu=[.64,.33,.3,.6,.15,.06],qu=[.2126,.7152,.0722],Yu=[.3127,.329],Zu=new Zt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ju=new Zt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);de.define({[dr]:{primaries:Xu,whitePoint:Yu,transfer:Wo,toXYZ:Zu,fromXYZ:Ju,luminanceCoefficients:qu,workingColorSpaceConfig:{unpackColorSpace:dn},outputColorSpaceConfig:{drawingBufferColorSpace:dn}},[dn]:{primaries:Xu,whitePoint:Yu,transfer:Se,toXYZ:Zu,fromXYZ:Ju,luminanceCoefficients:qu,outputColorSpaceConfig:{drawingBufferColorSpace:dn}}});var Ns,Fc=class{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{Ns===void 0&&(Ns=yo("canvas")),Ns.width=t.width,Ns.height=t.height;let i=Ns.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),e=Ns}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=yo("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=Ri(r[a]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(Ri(e[i]/255)*255):e[i]=Ri(e[i]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Dm=0,Mo=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Dm++}),this.uuid=pr(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Sl(s[a].image)):r.push(Sl(s[a]))}else r=Sl(s);i.url=r}return e||(t.images[this.uuid]=i),i}};function Sl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Fc.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Um=0,Rn=class n extends Qi{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=ys,s=ys,r=ci,a=Ti,o=jn,l=Qn,c=n.DEFAULT_ANISOTROPY,h=li){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Um++}),this.uuid=pr(),this.name="",this.source=new Mo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new se(0,0),this.repeat=new se(1,1),this.center=new se(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Zt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Yf)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Xr:t.x=t.x-Math.floor(t.x);break;case ys:t.x=t.x<0?0:1;break;case cc:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Xr:t.y=t.y-Math.floor(t.y);break;case ys:t.y=t.y<0?0:1;break;case cc:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Rn.DEFAULT_IMAGE=null;Rn.DEFAULT_MAPPING=Yf;Rn.DEFAULT_ANISOTROPY=1;var ye=class n{constructor(t=0,e=0,i=0,s=1){n.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*i+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*i+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*i+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*i+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r,l=t.elements,c=l[0],h=l[4],u=l[8],d=l[1],p=l[5],g=l[9],_=l[2],m=l[6],f=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-_)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+_)<.1&&Math.abs(g+m)<.1&&Math.abs(c+p+f-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let w=(c+1)/2,M=(p+1)/2,N=(f+1)/2,A=(h+d)/4,R=(u+_)/4,U=(g+m)/4;return w>M&&w>N?w<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(w),s=A/i,r=R/i):M>N?M<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),i=A/s,r=U/s):N<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(N),i=R/r,s=U/r),this.set(i,s,r,e),this}let E=Math.sqrt((m-g)*(m-g)+(u-_)*(u-_)+(d-h)*(d-h));return Math.abs(E)<.001&&(E=1),this.x=(m-g)/E,this.y=(u-_)/E,this.z=(d-h)/E,this.w=Math.acos((c+p+f-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Oc=class extends Qi{constructor(t=1,e=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new ye(0,0,t,e),this.scissorTest=!1,this.viewport=new ye(0,0,t,e);let s={width:t,height:e,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ci,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);let r=new Rn(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];let a=i.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let i=0,s=t.textures.length;i<s;i++)this.textures[i]=t.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;let e=Object.assign({},t.texture.image);return this.texture.source=new Mo(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ci=class extends Oc{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}},bo=class extends Rn{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=sn,this.minFilter=sn,this.wrapR=ys,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Bc=class extends Rn{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=sn,this.minFilter=sn,this.wrapR=ys,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Cn=class{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,a,o){let l=i[s+0],c=i[s+1],h=i[s+2],u=i[s+3],d=r[a+0],p=r[a+1],g=r[a+2],_=r[a+3];if(o===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u;return}if(o===1){t[e+0]=d,t[e+1]=p,t[e+2]=g,t[e+3]=_;return}if(u!==_||l!==d||c!==p||h!==g){let m=1-o,f=l*d+c*p+h*g+u*_,E=f>=0?1:-1,w=1-f*f;if(w>Number.EPSILON){let N=Math.sqrt(w),A=Math.atan2(N,f*E);m=Math.sin(m*A)/N,o=Math.sin(o*A)/N}let M=o*E;if(l=l*m+d*M,c=c*m+p*M,h=h*m+g*M,u=u*m+_*M,m===1-o){let N=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=N,c*=N,h*=N,u*=N}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,i,s,r,a){let o=i[s],l=i[s+1],c=i[s+2],h=i[s+3],u=r[a],d=r[a+1],p=r[a+2],g=r[a+3];return t[e]=o*g+h*u+l*p-c*d,t[e+1]=l*g+h*d+c*u-o*p,t[e+2]=c*g+h*p+o*d-l*u,t[e+3]=h*g-o*u-l*d-c*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(i/2),h=o(s/2),u=o(r/2),d=l(i/2),p=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=d*h*u+c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u-d*p*g;break;case"YXZ":this._x=d*h*u+c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u+d*p*g;break;case"ZXY":this._x=d*h*u-c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u-d*p*g;break;case"ZYX":this._x=d*h*u-c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u+d*p*g;break;case"YZX":this._x=d*h*u+c*p*g,this._y=c*p*u+d*h*g,this._z=c*h*g-d*p*u,this._w=c*h*u-d*p*g;break;case"XZY":this._x=d*h*u-c*p*g,this._y=c*p*u-d*h*g,this._z=c*h*g+d*p*u,this._w=c*h*u+d*p*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],u=e[10],d=i+o+u;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(a-s)*p}else if(i>o&&i>u){let p=2*Math.sqrt(1+i-o-u);this._w=(h-l)/p,this._x=.25*p,this._y=(s+a)/p,this._z=(r+c)/p}else if(o>u){let p=2*Math.sqrt(1+o-i-u);this._w=(r-c)/p,this._x=(s+a)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+u-i-o);this._w=(a-s)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(yn(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=i*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-i*c,this._z=r*h+a*c+i*l-s*o,this._w=a*h-i*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let i=this._x,s=this._y,r=this._z,a=this._w,o=a*t._w+i*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=i,this._y=s,this._z=r,this;let l=1-o*o;if(l<=Number.EPSILON){let p=1-e;return this._w=p*a+e*this._w,this._x=p*i+e*this._x,this._y=p*s+e*this._y,this._z=p*r+e*this._z,this.normalize(),this}let c=Math.sqrt(l),h=Math.atan2(c,o),u=Math.sin((1-e)*h)/c,d=Math.sin(e*h)/c;return this._w=a*u+this._w*d,this._x=i*u+this._x*d,this._y=s*u+this._y*d,this._z=r*u+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},T=class n{constructor(t=0,e=0,i=0){n.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion($u.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion($u.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,i=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*i),h=2*(o*e-r*s),u=2*(r*i-a*e);return this.x=e+l*c+a*u-o*h,this.y=i+l*h+o*c-r*u,this.z=s+l*u+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(e,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-i*l,this.z=i*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return wl.copy(this).projectOnVector(t),this.sub(wl)}reflect(t){return this.sub(wl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(yn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},wl=new T,$u=new Cn,ti=class{constructor(t=new T(1/0,1/0,1/0),e=new T(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Jn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Jn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Jn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Jn):Jn.fromBufferAttribute(r,a),Jn.applyMatrix4(t.matrixWorld),this.expandByPoint(Jn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Ba.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Ba.copy(i.boundingBox)),Ba.applyMatrix4(t.matrixWorld),this.union(Ba)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Jn),Jn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Dr),za.subVectors(this.max,Dr),Fs.subVectors(t.a,Dr),Os.subVectors(t.b,Dr),Bs.subVectors(t.c,Dr),Gi.subVectors(Os,Fs),Wi.subVectors(Bs,Os),us.subVectors(Fs,Bs);let e=[0,-Gi.z,Gi.y,0,-Wi.z,Wi.y,0,-us.z,us.y,Gi.z,0,-Gi.x,Wi.z,0,-Wi.x,us.z,0,-us.x,-Gi.y,Gi.x,0,-Wi.y,Wi.x,0,-us.y,us.x,0];return!El(e,Fs,Os,Bs,za)||(e=[1,0,0,0,1,0,0,0,1],!El(e,Fs,Os,Bs,za))?!1:(Ha.crossVectors(Gi,Wi),e=[Ha.x,Ha.y,Ha.z],El(e,Fs,Os,Bs,za))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Jn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Jn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(vi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),vi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),vi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),vi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),vi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),vi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),vi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),vi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(vi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},vi=[new T,new T,new T,new T,new T,new T,new T,new T],Jn=new T,Ba=new ti,Fs=new T,Os=new T,Bs=new T,Gi=new T,Wi=new T,us=new T,Dr=new T,za=new T,Ha=new T,fs=new T;function El(n,t,e,i,s){for(let r=0,a=n.length-3;r<=a;r+=3){fs.fromArray(n,r);let o=s.x*Math.abs(fs.x)+s.y*Math.abs(fs.y)+s.z*Math.abs(fs.z),l=t.dot(fs),c=e.dot(fs),h=i.dot(fs);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var km=new ti,Ur=new T,Tl=new T,ts=class{constructor(t=new T,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):km.setFromPoints(t).getCenter(i);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ur.subVectors(t,this.center);let e=Ur.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(Ur,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Tl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ur.copy(t.center).add(Tl)),this.expandByPoint(Ur.copy(t.center).sub(Tl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}},yi=new T,Al=new T,Va=new T,Xi=new T,Rl=new T,Ga=new T,Cl=new T,Zr=class{constructor(t=new T,e=new T(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,yi)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=yi.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(yi.copy(this.origin).addScaledVector(this.direction,e),yi.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){Al.copy(t).add(e).multiplyScalar(.5),Va.copy(e).sub(t).normalize(),Xi.copy(this.origin).sub(Al);let r=t.distanceTo(e)*.5,a=-this.direction.dot(Va),o=Xi.dot(this.direction),l=-Xi.dot(Va),c=Xi.lengthSq(),h=Math.abs(1-a*a),u,d,p,g;if(h>0)if(u=a*l-o,d=a*o-l,g=r*h,u>=0)if(d>=-g)if(d<=g){let _=1/h;u*=_,d*=_,p=u*(u+a*d+2*o)+d*(a*u+d+2*l)+c}else d=r,u=Math.max(0,-(a*d+o)),p=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(a*d+o)),p=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-a*r+o)),d=u>0?-r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),p=d*(d+2*l)+c):(u=Math.max(0,-(a*r+o)),d=u>0?r:Math.min(Math.max(-r,-l),r),p=-u*u+d*(d+2*l)+c);else d=a>0?-r:r,u=Math.max(0,-(a*d+o)),p=-u*u+d*(d+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Al).addScaledVector(Va,d),p}intersectSphere(t,e){yi.subVectors(t.center,this.origin);let i=yi.dot(this.direction),s=yi.dot(yi)-i*i,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=i-a,l=i+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){let i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(i=(t.min.x-d.x)*c,s=(t.max.x-d.x)*c):(i=(t.max.x-d.x)*c,s=(t.min.x-d.x)*c),h>=0?(r=(t.min.y-d.y)*h,a=(t.max.y-d.y)*h):(r=(t.max.y-d.y)*h,a=(t.min.y-d.y)*h),i>a||r>s||((r>i||isNaN(i))&&(i=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(t.min.z-d.z)*u,l=(t.max.z-d.z)*u):(o=(t.max.z-d.z)*u,l=(t.min.z-d.z)*u),i>l||o>s)||((o>i||i!==i)&&(i=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,yi)!==null}intersectTriangle(t,e,i,s,r){Rl.subVectors(e,t),Ga.subVectors(i,t),Cl.crossVectors(Rl,Ga);let a=this.direction.dot(Cl),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;Xi.subVectors(this.origin,t);let l=o*this.direction.dot(Ga.crossVectors(Xi,Ga));if(l<0)return null;let c=o*this.direction.dot(Rl.cross(Xi));if(c<0||l+c>a)return null;let h=-o*Xi.dot(Cl);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},xe=class n{constructor(t,e,i,s,r,a,o,l,c,h,u,d,p,g,_,m){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,a,o,l,c,h,u,d,p,g,_,m)}set(t,e,i,s,r,a,o,l,c,h,u,d,p,g,_,m){let f=this.elements;return f[0]=t,f[4]=e,f[8]=i,f[12]=s,f[1]=r,f[5]=a,f[9]=o,f[13]=l,f[2]=c,f[6]=h,f[10]=u,f[14]=d,f[3]=p,f[7]=g,f[11]=_,f[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,i=t.elements,s=1/zs.setFromMatrixColumn(t,0).length(),r=1/zs.setFromMatrixColumn(t,1).length(),a=1/zs.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*a,e[9]=i[9]*a,e[10]=i[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,s=t.y,r=t.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let d=a*h,p=a*u,g=o*h,_=o*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=p+g*c,e[5]=d-_*c,e[9]=-o*l,e[2]=_-d*c,e[6]=g+p*c,e[10]=a*l}else if(t.order==="YXZ"){let d=l*h,p=l*u,g=c*h,_=c*u;e[0]=d+_*o,e[4]=g*o-p,e[8]=a*c,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=p*o-g,e[6]=_+d*o,e[10]=a*l}else if(t.order==="ZXY"){let d=l*h,p=l*u,g=c*h,_=c*u;e[0]=d-_*o,e[4]=-a*u,e[8]=g+p*o,e[1]=p+g*o,e[5]=a*h,e[9]=_-d*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let d=a*h,p=a*u,g=o*h,_=o*u;e[0]=l*h,e[4]=g*c-p,e[8]=d*c+_,e[1]=l*u,e[5]=_*c+d,e[9]=p*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let d=a*l,p=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=_-d*u,e[8]=g*u+p,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=p*u+g,e[10]=d-_*u}else if(t.order==="XZY"){let d=a*l,p=a*c,g=o*l,_=o*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=d*u+_,e[5]=a*h,e[9]=p*u-g,e[2]=g*u-p,e[6]=o*h,e[10]=_*u+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Nm,t,Fm)}lookAt(t,e,i){let s=this.elements;return kn.subVectors(t,e),kn.lengthSq()===0&&(kn.z=1),kn.normalize(),qi.crossVectors(i,kn),qi.lengthSq()===0&&(Math.abs(i.z)===1?kn.x+=1e-4:kn.z+=1e-4,kn.normalize(),qi.crossVectors(i,kn)),qi.normalize(),Wa.crossVectors(kn,qi),s[0]=qi.x,s[4]=Wa.x,s[8]=kn.x,s[1]=qi.y,s[5]=Wa.y,s[9]=kn.y,s[2]=qi.z,s[6]=Wa.z,s[10]=kn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,a=i[0],o=i[4],l=i[8],c=i[12],h=i[1],u=i[5],d=i[9],p=i[13],g=i[2],_=i[6],m=i[10],f=i[14],E=i[3],w=i[7],M=i[11],N=i[15],A=s[0],R=s[4],U=s[8],b=s[12],y=s[1],C=s[5],V=s[9],H=s[13],X=s[2],j=s[6],q=s[10],it=s[14],W=s[3],ot=s[7],pt=s[11],Pt=s[15];return r[0]=a*A+o*y+l*X+c*W,r[4]=a*R+o*C+l*j+c*ot,r[8]=a*U+o*V+l*q+c*pt,r[12]=a*b+o*H+l*it+c*Pt,r[1]=h*A+u*y+d*X+p*W,r[5]=h*R+u*C+d*j+p*ot,r[9]=h*U+u*V+d*q+p*pt,r[13]=h*b+u*H+d*it+p*Pt,r[2]=g*A+_*y+m*X+f*W,r[6]=g*R+_*C+m*j+f*ot,r[10]=g*U+_*V+m*q+f*pt,r[14]=g*b+_*H+m*it+f*Pt,r[3]=E*A+w*y+M*X+N*W,r[7]=E*R+w*C+M*j+N*ot,r[11]=E*U+w*V+M*q+N*pt,r[15]=E*b+w*H+M*it+N*Pt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],u=t[6],d=t[10],p=t[14],g=t[3],_=t[7],m=t[11],f=t[15];return g*(+r*l*u-s*c*u-r*o*d+i*c*d+s*o*p-i*l*p)+_*(+e*l*p-e*c*d+r*a*d-s*a*p+s*c*h-r*l*h)+m*(+e*c*u-e*o*p-r*a*u+i*a*p+r*o*h-i*c*h)+f*(-s*o*h-e*l*u+e*o*d+s*a*u-i*a*d+i*l*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=t[9],d=t[10],p=t[11],g=t[12],_=t[13],m=t[14],f=t[15],E=u*m*c-_*d*c+_*l*p-o*m*p-u*l*f+o*d*f,w=g*d*c-h*m*c-g*l*p+a*m*p+h*l*f-a*d*f,M=h*_*c-g*u*c+g*o*p-a*_*p-h*o*f+a*u*f,N=g*u*l-h*_*l-g*o*d+a*_*d+h*o*m-a*u*m,A=e*E+i*w+s*M+r*N;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/A;return t[0]=E*R,t[1]=(_*d*r-u*m*r-_*s*p+i*m*p+u*s*f-i*d*f)*R,t[2]=(o*m*r-_*l*r+_*s*c-i*m*c-o*s*f+i*l*f)*R,t[3]=(u*l*r-o*d*r-u*s*c+i*d*c+o*s*p-i*l*p)*R,t[4]=w*R,t[5]=(h*m*r-g*d*r+g*s*p-e*m*p-h*s*f+e*d*f)*R,t[6]=(g*l*r-a*m*r-g*s*c+e*m*c+a*s*f-e*l*f)*R,t[7]=(a*d*r-h*l*r+h*s*c-e*d*c-a*s*p+e*l*p)*R,t[8]=M*R,t[9]=(g*u*r-h*_*r-g*i*p+e*_*p+h*i*f-e*u*f)*R,t[10]=(a*_*r-g*o*r+g*i*c-e*_*c-a*i*f+e*o*f)*R,t[11]=(h*o*r-a*u*r-h*i*c+e*u*c+a*i*p-e*o*p)*R,t[12]=N*R,t[13]=(h*_*s-g*u*s+g*i*d-e*_*d-h*i*m+e*u*m)*R,t[14]=(g*o*s-a*_*s-g*i*l+e*_*l+a*i*m-e*o*m)*R,t[15]=(a*u*s-h*o*s+h*i*l-e*u*l-a*i*d+e*o*d)*R,this}scale(t){let e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),s=Math.sin(e),r=1-i,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+i,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+i,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,a){return this.set(1,i,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){let s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,u=o+o,d=r*c,p=r*h,g=r*u,_=a*h,m=a*u,f=o*u,E=l*c,w=l*h,M=l*u,N=i.x,A=i.y,R=i.z;return s[0]=(1-(_+f))*N,s[1]=(p+M)*N,s[2]=(g-w)*N,s[3]=0,s[4]=(p-M)*A,s[5]=(1-(d+f))*A,s[6]=(m+E)*A,s[7]=0,s[8]=(g+w)*R,s[9]=(m-E)*R,s[10]=(1-(d+_))*R,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){let s=this.elements,r=zs.set(s[0],s[1],s[2]).length(),a=zs.set(s[4],s[5],s[6]).length(),o=zs.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],$n.copy(this);let c=1/r,h=1/a,u=1/o;return $n.elements[0]*=c,$n.elements[1]*=c,$n.elements[2]*=c,$n.elements[4]*=h,$n.elements[5]*=h,$n.elements[6]*=h,$n.elements[8]*=u,$n.elements[9]*=u,$n.elements[10]*=u,e.setFromRotationMatrix($n),i.x=r,i.y=a,i.z=o,this}makePerspective(t,e,i,s,r,a,o=Ai){let l=this.elements,c=2*r/(e-t),h=2*r/(i-s),u=(e+t)/(e-t),d=(i+s)/(i-s),p,g;if(o===Ai)p=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===vo)p=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=c,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=h,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=p,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,i,s,r,a,o=Ai){let l=this.elements,c=1/(e-t),h=1/(i-s),u=1/(a-r),d=(e+t)*c,p=(i+s)*h,g,_;if(o===Ai)g=(a+r)*u,_=-2*u;else if(o===vo)g=r*u,_=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-d,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-p,l[2]=0,l[6]=0,l[10]=_,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},zs=new T,$n=new xe,Nm=new T(0,0,0),Fm=new T(1,1,1),qi=new T,Wa=new T,kn=new T,Ku=new xe,ju=new Cn,In=class n{constructor(t=0,e=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],p=s[10];switch(e){case"XYZ":this._y=Math.asin(yn(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-yn(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(yn(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-yn(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(yn(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-yn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Ku.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Ku,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return ju.setFromEuler(this),this.setFromQuaternion(ju,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};In.DEFAULT_ORDER="XYZ";var Jr=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Om=0,Qu=new T,Hs=new Cn,Mi=new xe,Xa=new T,kr=new T,Bm=new T,zm=new Cn,tf=new T(1,0,0),ef=new T(0,1,0),nf=new T(0,0,1),sf={type:"added"},Hm={type:"removed"},Vs={type:"childadded",child:null},Il={type:"childremoved",child:null},Qe=class n extends Qi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Om++}),this.uuid=pr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new T,e=new In,i=new Cn,s=new T(1,1,1);function r(){i.setFromEuler(e,!1)}function a(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new xe},normalMatrix:{value:new Zt}}),this.matrix=new xe,this.matrixWorld=new xe,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Jr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Hs.setFromAxisAngle(t,e),this.quaternion.multiply(Hs),this}rotateOnWorldAxis(t,e){return Hs.setFromAxisAngle(t,e),this.quaternion.premultiply(Hs),this}rotateX(t){return this.rotateOnAxis(tf,t)}rotateY(t){return this.rotateOnAxis(ef,t)}rotateZ(t){return this.rotateOnAxis(nf,t)}translateOnAxis(t,e){return Qu.copy(t).applyQuaternion(this.quaternion),this.position.add(Qu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(tf,t)}translateY(t){return this.translateOnAxis(ef,t)}translateZ(t){return this.translateOnAxis(nf,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Mi.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?Xa.copy(t):Xa.set(t,e,i);let s=this.parent;this.updateWorldMatrix(!0,!1),kr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Mi.lookAt(kr,Xa,this.up):Mi.lookAt(Xa,kr,this.up),this.quaternion.setFromRotationMatrix(Mi),s&&(Mi.extractRotation(s.matrixWorld),Hs.setFromRotationMatrix(Mi),this.quaternion.premultiply(Hs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(sf),Vs.child=t,this.dispatchEvent(Vs),Vs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Hm),Il.child=t,this.dispatchEvent(Il),Il.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Mi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Mi.multiply(t.parent.matrixWorld)),t.applyMatrix4(Mi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(sf),Vs.child=t,this.dispatchEvent(Vs),Vs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){let a=this.children[i].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(kr,t,Bm),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(kr,zm,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),u=a(t.shapes),d=a(t.skeletons),p=a(t.animations),g=a(t.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),d.length>0&&(i.skeletons=d),p.length>0&&(i.animations=p),g.length>0&&(i.nodes=g)}return i.object=s,i;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let s=t.children[i];this.add(s.clone())}return this}};Qe.DEFAULT_UP=new T(0,1,0);Qe.DEFAULT_MATRIX_AUTO_UPDATE=!0;Qe.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Kn=new T,bi=new T,Pl=new T,Si=new T,Gs=new T,Ws=new T,rf=new T,Ll=new T,Dl=new T,Ul=new T,kl=new ye,Nl=new ye,Fl=new ye,Ji=class n{constructor(t=new T,e=new T,i=new T){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),Kn.subVectors(t,e),s.cross(Kn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){Kn.subVectors(s,e),bi.subVectors(i,e),Pl.subVectors(t,e);let a=Kn.dot(Kn),o=Kn.dot(bi),l=Kn.dot(Pl),c=bi.dot(bi),h=bi.dot(Pl),u=a*c-o*o;if(u===0)return r.set(0,0,0),null;let d=1/u,p=(c*l-o*h)*d,g=(a*h-o*l)*d;return r.set(1-p-g,g,p)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,Si)===null?!1:Si.x>=0&&Si.y>=0&&Si.x+Si.y<=1}static getInterpolation(t,e,i,s,r,a,o,l){return this.getBarycoord(t,e,i,s,Si)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Si.x),l.addScaledVector(a,Si.y),l.addScaledVector(o,Si.z),l)}static getInterpolatedAttribute(t,e,i,s,r,a){return kl.setScalar(0),Nl.setScalar(0),Fl.setScalar(0),kl.fromBufferAttribute(t,e),Nl.fromBufferAttribute(t,i),Fl.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(kl,r.x),a.addScaledVector(Nl,r.y),a.addScaledVector(Fl,r.z),a}static isFrontFacing(t,e,i,s){return Kn.subVectors(i,e),bi.subVectors(t,e),Kn.cross(bi).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Kn.subVectors(this.c,this.b),bi.subVectors(this.a,this.b),Kn.cross(bi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return n.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,s=this.b,r=this.c,a,o;Gs.subVectors(s,i),Ws.subVectors(r,i),Ll.subVectors(t,i);let l=Gs.dot(Ll),c=Ws.dot(Ll);if(l<=0&&c<=0)return e.copy(i);Dl.subVectors(t,s);let h=Gs.dot(Dl),u=Ws.dot(Dl);if(h>=0&&u<=h)return e.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0)return a=l/(l-h),e.copy(i).addScaledVector(Gs,a);Ul.subVectors(t,r);let p=Gs.dot(Ul),g=Ws.dot(Ul);if(g>=0&&p<=g)return e.copy(r);let _=p*c-l*g;if(_<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(i).addScaledVector(Ws,o);let m=h*g-p*u;if(m<=0&&u-h>=0&&p-g>=0)return rf.subVectors(r,s),o=(u-h)/(u-h+(p-g)),e.copy(s).addScaledVector(rf,o);let f=1/(m+_+d);return a=_*f,o=d*f,e.copy(i).addScaledVector(Gs,a).addScaledVector(Ws,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},ad={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Yi={h:0,s:0,l:0},qa={h:0,s:0,l:0};function Ol(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var Lt=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=dn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,de.toWorkingColorSpace(this,e),this}setRGB(t,e,i,s=de.workingColorSpace){return this.r=t,this.g=e,this.b=i,de.toWorkingColorSpace(this,s),this}setHSL(t,e,i,s=de.workingColorSpace){if(t=bh(t,1),e=yn(e,0,1),i=yn(i,0,1),e===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+e):i+e-i*e,a=2*i-r;this.r=Ol(a,r,t+1/3),this.g=Ol(a,r,t),this.b=Ol(a,r,t-1/3)}return de.toWorkingColorSpace(this,s),this}setStyle(t,e=dn){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=dn){let i=ad[t.toLowerCase()];return i!==void 0?this.setHex(i,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Ri(t.r),this.g=Ri(t.g),this.b=Ri(t.b),this}copyLinearToSRGB(t){return this.r=er(t.r),this.g=er(t.g),this.b=er(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=dn){return de.fromWorkingColorSpace(fn.copy(this),t),Math.round(yn(fn.r*255,0,255))*65536+Math.round(yn(fn.g*255,0,255))*256+Math.round(yn(fn.b*255,0,255))}getHexString(t=dn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=de.workingColorSpace){de.fromWorkingColorSpace(fn.copy(this),e);let i=fn.r,s=fn.g,r=fn.b,a=Math.max(i,s,r),o=Math.min(i,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let u=a-o;switch(c=h<=.5?u/(a+o):u/(2-a-o),a){case i:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-i)/u+2;break;case r:l=(i-s)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=de.workingColorSpace){return de.fromWorkingColorSpace(fn.copy(this),e),t.r=fn.r,t.g=fn.g,t.b=fn.b,t}getStyle(t=dn){de.fromWorkingColorSpace(fn.copy(this),t);let e=fn.r,i=fn.g,s=fn.b;return t!==dn?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(Yi),this.setHSL(Yi.h+t,Yi.s+e,Yi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(Yi),t.getHSL(qa);let i=Gr(Yi.h,qa.h,e),s=Gr(Yi.s,qa.s,e),r=Gr(Yi.l,qa.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},fn=new Lt;Lt.NAMES=ad;var Vm=0,es=class extends Qi{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Vm++}),this.uuid=pr(),this.name="",this.blending=js,this.side=ji,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=jl,this.blendDst=Ql,this.blendEquation=_s,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Lt(0,0,0),this.blendAlpha=0,this.depthFunc=ir,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=zu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ks,this.stencilZFail=ks,this.stencilZPass=ks,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let i=t[e];if(i===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==js&&(i.blending=this.blending),this.side!==ji&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==jl&&(i.blendSrc=this.blendSrc),this.blendDst!==Ql&&(i.blendDst=this.blendDst),this.blendEquation!==_s&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==ir&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==zu&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ks&&(i.stencilFail=this.stencilFail),this.stencilZFail!==ks&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==ks&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(i.textures=r),a.length>0&&(i.images=a)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,i=null;if(e!==null){let s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},be=class extends es{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new In,this.combine=mh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var ze=new T,Ya=new se,Fn=class{constructor(t,e,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Hu,this.updateRanges=[],this.gpuType=hi,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)Ya.fromBufferAttribute(this,e),Ya.applyMatrix3(t),this.setXY(e,Ya.x,Ya.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)ze.fromBufferAttribute(this,e),ze.applyMatrix3(t),this.setXYZ(e,ze.x,ze.y,ze.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)ze.fromBufferAttribute(this,e),ze.applyMatrix4(t),this.setXYZ(e,ze.x,ze.y,ze.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)ze.fromBufferAttribute(this,e),ze.applyNormalMatrix(t),this.setXYZ(e,ze.x,ze.y,ze.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)ze.fromBufferAttribute(this,e),ze.transformDirection(t),this.setXYZ(e,ze.x,ze.y,ze.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=$s(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=_n(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=$s(e,this.array)),e}setX(t,e){return this.normalized&&(e=_n(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=$s(e,this.array)),e}setY(t,e){return this.normalized&&(e=_n(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=$s(e,this.array)),e}setZ(t,e){return this.normalized&&(e=_n(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=$s(e,this.array)),e}setW(t,e){return this.normalized&&(e=_n(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=_n(e,this.array),i=_n(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=_n(e,this.array),i=_n(i,this.array),s=_n(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=_n(e,this.array),i=_n(i,this.array),s=_n(s,this.array),r=_n(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Hu&&(t.usage=this.usage),t}};var So=class extends Fn{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var wo=class extends Fn{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var De=class extends Fn{constructor(t,e,i){super(new Float32Array(t),e,i)}},Gm=0,Wn=new xe,Bl=new Qe,Xs=new T,Nn=new ti,Nr=new ti,Ke=new T,Mn=class n extends Qi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Gm++}),this.uuid=pr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(rd(t)?wo:So)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new Zt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Wn.makeRotationFromQuaternion(t),this.applyMatrix4(Wn),this}rotateX(t){return Wn.makeRotationX(t),this.applyMatrix4(Wn),this}rotateY(t){return Wn.makeRotationY(t),this.applyMatrix4(Wn),this}rotateZ(t){return Wn.makeRotationZ(t),this.applyMatrix4(Wn),this}translate(t,e,i){return Wn.makeTranslation(t,e,i),this.applyMatrix4(Wn),this}scale(t,e,i){return Wn.makeScale(t,e,i),this.applyMatrix4(Wn),this}lookAt(t){return Bl.lookAt(t),Bl.updateMatrix(),this.applyMatrix4(Bl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Xs).negate(),this.translate(Xs.x,Xs.y,Xs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new De(i,3))}else{for(let i=0,s=e.count;i<s;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ti);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new T(-1/0,-1/0,-1/0),new T(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){let r=e[i];Nn.setFromBufferAttribute(r),this.morphTargetsRelative?(Ke.addVectors(this.boundingBox.min,Nn.min),this.boundingBox.expandByPoint(Ke),Ke.addVectors(this.boundingBox.max,Nn.max),this.boundingBox.expandByPoint(Ke)):(this.boundingBox.expandByPoint(Nn.min),this.boundingBox.expandByPoint(Nn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ts);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new T,1/0);return}if(t){let i=this.boundingSphere.center;if(Nn.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Nr.setFromBufferAttribute(o),this.morphTargetsRelative?(Ke.addVectors(Nn.min,Nr.min),Nn.expandByPoint(Ke),Ke.addVectors(Nn.max,Nr.max),Nn.expandByPoint(Ke)):(Nn.expandByPoint(Nr.min),Nn.expandByPoint(Nr.max))}Nn.getCenter(i);let s=0;for(let r=0,a=t.count;r<a;r++)Ke.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Ke));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Ke.fromBufferAttribute(o,c),l&&(Xs.fromBufferAttribute(t,c),Ke.add(Xs)),s=Math.max(s,i.distanceToSquared(Ke))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Fn(new Float32Array(4*i.count),4));let a=this.getAttribute("tangent"),o=[],l=[];for(let U=0;U<i.count;U++)o[U]=new T,l[U]=new T;let c=new T,h=new T,u=new T,d=new se,p=new se,g=new se,_=new T,m=new T;function f(U,b,y){c.fromBufferAttribute(i,U),h.fromBufferAttribute(i,b),u.fromBufferAttribute(i,y),d.fromBufferAttribute(r,U),p.fromBufferAttribute(r,b),g.fromBufferAttribute(r,y),h.sub(c),u.sub(c),p.sub(d),g.sub(d);let C=1/(p.x*g.y-g.x*p.y);isFinite(C)&&(_.copy(h).multiplyScalar(g.y).addScaledVector(u,-p.y).multiplyScalar(C),m.copy(u).multiplyScalar(p.x).addScaledVector(h,-g.x).multiplyScalar(C),o[U].add(_),o[b].add(_),o[y].add(_),l[U].add(m),l[b].add(m),l[y].add(m))}let E=this.groups;E.length===0&&(E=[{start:0,count:t.count}]);for(let U=0,b=E.length;U<b;++U){let y=E[U],C=y.start,V=y.count;for(let H=C,X=C+V;H<X;H+=3)f(t.getX(H+0),t.getX(H+1),t.getX(H+2))}let w=new T,M=new T,N=new T,A=new T;function R(U){N.fromBufferAttribute(s,U),A.copy(N);let b=o[U];w.copy(b),w.sub(N.multiplyScalar(N.dot(b))).normalize(),M.crossVectors(A,b);let C=M.dot(l[U])<0?-1:1;a.setXYZW(U,w.x,w.y,w.z,C)}for(let U=0,b=E.length;U<b;++U){let y=E[U],C=y.start,V=y.count;for(let H=C,X=C+V;H<X;H+=3)R(t.getX(H+0)),R(t.getX(H+1)),R(t.getX(H+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Fn(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let d=0,p=i.count;d<p;d++)i.setXYZ(d,0,0,0);let s=new T,r=new T,a=new T,o=new T,l=new T,c=new T,h=new T,u=new T;if(t)for(let d=0,p=t.count;d<p;d+=3){let g=t.getX(d+0),_=t.getX(d+1),m=t.getX(d+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,_),a.fromBufferAttribute(e,m),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(i,g),l.fromBufferAttribute(i,_),c.fromBufferAttribute(i,m),o.add(h),l.add(h),c.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(_,l.x,l.y,l.z),i.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,p=e.count;d<p;d+=3)s.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),a.fromBufferAttribute(e,d+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),i.setXYZ(d+0,h.x,h.y,h.z),i.setXYZ(d+1,h.x,h.y,h.z),i.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Ke.fromBufferAttribute(t,e),Ke.normalize(),t.setXYZ(e,Ke.x,Ke.y,Ke.z)}toNonIndexed(){function t(o,l){let c=o.array,h=o.itemSize,u=o.normalized,d=new c.constructor(l.length*h),p=0,g=0;for(let _=0,m=l.length;_<m;_++){o.isInterleavedBufferAttribute?p=l[_]*o.data.stride+o.offset:p=l[_]*h;for(let f=0;f<h;f++)d[g++]=c[p++]}return new Fn(d,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=t(l,i);e.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,u=c.length;h<u;h++){let d=c[h],p=t(d,i);l.push(p)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let c=i[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let p=c[u];h.push(p.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone(e));let s=t.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,p=u.length;d<p;d++)h.push(u[d].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let c=0,h=a.length;c<h;c++){let u=a[c];this.addGroup(u.start,u.count,u.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},af=new xe,ds=new Zr,Za=new ts,of=new T,Ja=new T,$a=new T,Ka=new T,zl=new T,ja=new T,lf=new T,Qa=new T,Ct=class extends Qe{constructor(t=new Mn,e=new be){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,a=i.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){ja.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],u=r[l];h!==0&&(zl.fromBufferAttribute(u,t),a?ja.addScaledVector(zl,h):ja.addScaledVector(zl.sub(e),h))}e.add(ja)}return e}raycast(t,e){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Za.copy(i.boundingSphere),Za.applyMatrix4(r),ds.copy(t.ray).recast(t.near),!(Za.containsPoint(ds.origin)===!1&&(ds.intersectSphere(Za,of)===null||ds.origin.distanceToSquared(of)>(t.far-t.near)**2))&&(af.copy(r).invert(),ds.copy(t.ray).applyMatrix4(af),!(i.boundingBox!==null&&ds.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,ds)))}_computeIntersections(t,e,i){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,p=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,_=d.length;g<_;g++){let m=d[g],f=a[m.materialIndex],E=Math.max(m.start,p.start),w=Math.min(o.count,Math.min(m.start+m.count,p.start+p.count));for(let M=E,N=w;M<N;M+=3){let A=o.getX(M),R=o.getX(M+1),U=o.getX(M+2);s=to(this,f,t,i,c,h,u,A,R,U),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,p.start),_=Math.min(o.count,p.start+p.count);for(let m=g,f=_;m<f;m+=3){let E=o.getX(m),w=o.getX(m+1),M=o.getX(m+2);s=to(this,a,t,i,c,h,u,E,w,M),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,_=d.length;g<_;g++){let m=d[g],f=a[m.materialIndex],E=Math.max(m.start,p.start),w=Math.min(l.count,Math.min(m.start+m.count,p.start+p.count));for(let M=E,N=w;M<N;M+=3){let A=M,R=M+1,U=M+2;s=to(this,f,t,i,c,h,u,A,R,U),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,p.start),_=Math.min(l.count,p.start+p.count);for(let m=g,f=_;m<f;m+=3){let E=m,w=m+1,M=m+2;s=to(this,a,t,i,c,h,u,E,w,M),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function Wm(n,t,e,i,s,r,a,o){let l;if(t.side===je?l=i.intersectTriangle(a,r,s,!0,o):l=i.intersectTriangle(s,r,a,t.side===ji,o),l===null)return null;Qa.copy(o),Qa.applyMatrix4(n.matrixWorld);let c=e.ray.origin.distanceTo(Qa);return c<e.near||c>e.far?null:{distance:c,point:Qa.clone(),object:n}}function to(n,t,e,i,s,r,a,o,l,c){n.getVertexPosition(o,Ja),n.getVertexPosition(l,$a),n.getVertexPosition(c,Ka);let h=Wm(n,t,e,i,Ja,$a,Ka,lf);if(h){let u=new T;Ji.getBarycoord(lf,Ja,$a,Ka,u),s&&(h.uv=Ji.getInterpolatedAttribute(s,o,l,c,u,new se)),r&&(h.uv1=Ji.getInterpolatedAttribute(r,o,l,c,u,new se)),a&&(h.normal=Ji.getInterpolatedAttribute(a,o,l,c,u,new T),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let d={a:o,b:l,c,normal:new T,materialIndex:0};Ji.getNormal(Ja,$a,Ka,d.normal),h.face=d,h.barycoord=u}return h}var te=class n extends Mn{constructor(t=1,e=1,i=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],u=[],d=0,p=0;g("z","y","x",-1,-1,i,e,t,a,r,0),g("z","y","x",1,-1,i,e,-t,a,r,1),g("x","z","y",1,1,t,i,e,s,a,2),g("x","z","y",1,-1,t,i,-e,s,a,3),g("x","y","z",1,-1,t,e,i,s,r,4),g("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new De(c,3)),this.setAttribute("normal",new De(h,3)),this.setAttribute("uv",new De(u,2));function g(_,m,f,E,w,M,N,A,R,U,b){let y=M/R,C=N/U,V=M/2,H=N/2,X=A/2,j=R+1,q=U+1,it=0,W=0,ot=new T;for(let pt=0;pt<q;pt++){let Pt=pt*C-H;for(let ee=0;ee<j;ee++){let we=ee*y-V;ot[_]=we*E,ot[m]=Pt*w,ot[f]=X,c.push(ot.x,ot.y,ot.z),ot[_]=0,ot[m]=0,ot[f]=A>0?1:-1,h.push(ot.x,ot.y,ot.z),u.push(ee/R),u.push(1-pt/U),it+=1}}for(let pt=0;pt<U;pt++)for(let Pt=0;Pt<R;Pt++){let ee=d+Pt+j*pt,we=d+Pt+j*(pt+1),J=d+(Pt+1)+j*(pt+1),st=d+(Pt+1)+j*pt;l.push(ee,we,st),l.push(we,J,st),W+=6}o.addGroup(p,W,b),p+=W,d+=it}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function lr(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let s=n[e][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone():Array.isArray(s)?t[e][i]=s.slice():t[e][i]=s}}return t}function vn(n){let t={};for(let e=0;e<n.length;e++){let i=lr(n[e]);for(let s in i)t[s]=i[s]}return t}function Xm(n){let t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function od(n){let t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:de.workingColorSpace}var qm={clone:lr,merge:vn},Ym=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Zm=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,On=class extends es{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ym,this.fragmentShader=Zm,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=lr(t.uniforms),this.uniformsGroups=Xm(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}},Eo=class extends Qe{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new xe,this.projectionMatrix=new xe,this.projectionMatrixInverse=new xe,this.coordinateSystem=Ai}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Zi=new T,cf=new se,hf=new se,pn=class extends Eo{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Yr*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(tr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Yr*2*Math.atan(Math.tan(tr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){Zi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Zi.x,Zi.y).multiplyScalar(-t/Zi.z),Zi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Zi.x,Zi.y).multiplyScalar(-t/Zi.z)}getViewSize(t,e){return this.getViewBounds(t,cf,hf),e.subVectors(hf,cf)}setViewOffset(t,e,i,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(tr*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*i/c,s*=a.width/l,i*=a.height/c}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},qs=-90,Ys=1,zc=class extends Qe{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new pn(qs,Ys,t,e);s.layers=this.layers,this.add(s);let r=new pn(qs,Ys,t,e);r.layers=this.layers,this.add(r);let a=new pn(qs,Ys,t,e);a.layers=this.layers,this.add(a);let o=new pn(qs,Ys,t,e);o.layers=this.layers,this.add(o);let l=new pn(qs,Ys,t,e);l.layers=this.layers,this.add(l);let c=new pn(qs,Ys,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[i,s,r,a,o,l]=e;for(let c of e)this.remove(c);if(t===Ai)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===vo)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,u=t.getRenderTarget(),d=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let _=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(e,r),t.setRenderTarget(i,1,s),t.render(e,a),t.setRenderTarget(i,2,s),t.render(e,o),t.setRenderTarget(i,3,s),t.render(e,l),t.setRenderTarget(i,4,s),t.render(e,c),i.texture.generateMipmaps=_,t.setRenderTarget(i,5,s),t.render(e,h),t.setRenderTarget(u,d,p),t.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},To=class extends Rn{constructor(t,e,i,s,r,a,o,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:sr,super(t,e,i,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Hc=class extends Ci{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new To(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:ci}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new te(5,5,5),r=new On({name:"CubemapFromEquirect",uniforms:lr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:je,blending:$i});r.uniforms.tEquirect.value=e;let a=new Ct(s,r),o=e.minFilter;return e.minFilter===Ti&&(e.minFilter=ci),new zc(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e,i,s){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,i,s);t.setRenderTarget(r)}},Hl=new T,Jm=new T,$m=new Zt,Ei=class{constructor(t=new T(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){let s=Hl.subVectors(i,e).cross(Jm.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let i=t.delta(Hl),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let i=e||$m.getNormalMatrix(t),s=this.coplanarPoint(Hl).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},ps=new ts,eo=new T,$r=class{constructor(t=new Ei,e=new Ei,i=new Ei,s=new Ei,r=new Ei,a=new Ei){this.planes=[t,e,i,s,r,a]}set(t,e,i,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(i),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=Ai){let i=this.planes,s=t.elements,r=s[0],a=s[1],o=s[2],l=s[3],c=s[4],h=s[5],u=s[6],d=s[7],p=s[8],g=s[9],_=s[10],m=s[11],f=s[12],E=s[13],w=s[14],M=s[15];if(i[0].setComponents(l-r,d-c,m-p,M-f).normalize(),i[1].setComponents(l+r,d+c,m+p,M+f).normalize(),i[2].setComponents(l+a,d+h,m+g,M+E).normalize(),i[3].setComponents(l-a,d-h,m-g,M-E).normalize(),i[4].setComponents(l-o,d-u,m-_,M-w).normalize(),e===Ai)i[5].setComponents(l+o,d+u,m+_,M+w).normalize();else if(e===vo)i[5].setComponents(o,u,_,w).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),ps.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),ps.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(ps)}intersectsSprite(t){return ps.center.set(0,0,0),ps.radius=.7071067811865476,ps.applyMatrix4(t.matrixWorld),this.intersectsSphere(ps)}intersectsSphere(t){let e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let i=0;i<6;i++){let s=e[i];if(eo.x=s.normal.x>0?t.max.x:t.min.x,eo.y=s.normal.y>0?t.max.y:t.min.y,eo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(eo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};function ld(){let n=null,t=!1,e=null,i=null;function s(r,a){e(r,a),i=n.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function Km(n){let t=new WeakMap;function e(o,l){let c=o.array,h=o.usage,u=c.byteLength,d=n.createBuffer();n.bindBuffer(l,d),n.bufferData(l,c,h),o.onUploadCallback();let p;if(c instanceof Float32Array)p=n.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?p=n.HALF_FLOAT:p=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=n.SHORT;else if(c instanceof Uint32Array)p=n.UNSIGNED_INT;else if(c instanceof Int32Array)p=n.INT;else if(c instanceof Int8Array)p=n.BYTE;else if(c instanceof Uint8Array)p=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:u}}function i(o,l,c){let h=l.array,u=l.updateRanges;if(n.bindBuffer(c,o),u.length===0)n.bufferSubData(c,0,h);else{u.sort((p,g)=>p.start-g.start);let d=0;for(let p=1;p<u.length;p++){let g=u[d],_=u[p];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++d,u[d]=_)}u.length=d+1;for(let p=0,g=u.length;p<g;p++){let _=u[p];n.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=t.get(o);l&&(n.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var Bn=class n extends Mn{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(i),l=Math.floor(s),c=o+1,h=l+1,u=t/o,d=e/l,p=[],g=[],_=[],m=[];for(let f=0;f<h;f++){let E=f*d-a;for(let w=0;w<c;w++){let M=w*u-r;g.push(M,-E,0),_.push(0,0,1),m.push(w/o),m.push(1-f/l)}}for(let f=0;f<l;f++)for(let E=0;E<o;E++){let w=E+c*f,M=E+c*(f+1),N=E+1+c*(f+1),A=E+1+c*f;p.push(w,M,A),p.push(M,N,A)}this.setIndex(p),this.setAttribute("position",new De(g,3)),this.setAttribute("normal",new De(_,3)),this.setAttribute("uv",new De(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.widthSegments,t.heightSegments)}},jm=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Qm=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,t0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,e0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,n0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,i0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,s0=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,r0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,a0=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,o0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,l0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,c0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,h0=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,u0=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,f0=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,d0=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,p0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,m0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,g0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,x0=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,_0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,v0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,y0=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,M0=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,b0=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,S0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,w0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,E0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,T0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,A0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,R0="gl_FragColor = linearToOutputTexel( gl_FragColor );",C0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,I0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,P0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,L0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,D0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,U0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,k0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,N0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,F0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,O0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,B0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,z0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,H0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,V0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,G0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,W0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,X0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,q0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Y0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Z0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,J0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,$0=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,K0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,j0=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Q0=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,tg=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,eg=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ng=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ig=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,sg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,rg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ag=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,og=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,lg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,cg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,hg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ug=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,fg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,dg=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,pg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,mg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,gg=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,xg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,_g=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,vg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,yg=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Mg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,bg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Sg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,wg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Eg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Tg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Ag=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Rg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Cg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ig=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Pg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Lg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Dg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Ug=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,kg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Ng=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Fg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Og=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Bg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,zg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Hg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Vg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Gg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Wg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Xg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,qg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Yg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Zg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Jg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,$g=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Kg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,jg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Qg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,tx=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ex=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,nx=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ix=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,sx=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,rx=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,ax=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,ox=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,lx=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cx=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,hx=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ux=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,fx=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,dx=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,px=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,mx=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,gx=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xx=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,_x=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,vx=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,yx=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Mx=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,bx=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Sx=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,wx=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ex=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Tx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Ax=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Rx=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Cx=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ix=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Qt={alphahash_fragment:jm,alphahash_pars_fragment:Qm,alphamap_fragment:t0,alphamap_pars_fragment:e0,alphatest_fragment:n0,alphatest_pars_fragment:i0,aomap_fragment:s0,aomap_pars_fragment:r0,batching_pars_vertex:a0,batching_vertex:o0,begin_vertex:l0,beginnormal_vertex:c0,bsdfs:h0,iridescence_fragment:u0,bumpmap_pars_fragment:f0,clipping_planes_fragment:d0,clipping_planes_pars_fragment:p0,clipping_planes_pars_vertex:m0,clipping_planes_vertex:g0,color_fragment:x0,color_pars_fragment:_0,color_pars_vertex:v0,color_vertex:y0,common:M0,cube_uv_reflection_fragment:b0,defaultnormal_vertex:S0,displacementmap_pars_vertex:w0,displacementmap_vertex:E0,emissivemap_fragment:T0,emissivemap_pars_fragment:A0,colorspace_fragment:R0,colorspace_pars_fragment:C0,envmap_fragment:I0,envmap_common_pars_fragment:P0,envmap_pars_fragment:L0,envmap_pars_vertex:D0,envmap_physical_pars_fragment:W0,envmap_vertex:U0,fog_vertex:k0,fog_pars_vertex:N0,fog_fragment:F0,fog_pars_fragment:O0,gradientmap_pars_fragment:B0,lightmap_pars_fragment:z0,lights_lambert_fragment:H0,lights_lambert_pars_fragment:V0,lights_pars_begin:G0,lights_toon_fragment:X0,lights_toon_pars_fragment:q0,lights_phong_fragment:Y0,lights_phong_pars_fragment:Z0,lights_physical_fragment:J0,lights_physical_pars_fragment:$0,lights_fragment_begin:K0,lights_fragment_maps:j0,lights_fragment_end:Q0,logdepthbuf_fragment:tg,logdepthbuf_pars_fragment:eg,logdepthbuf_pars_vertex:ng,logdepthbuf_vertex:ig,map_fragment:sg,map_pars_fragment:rg,map_particle_fragment:ag,map_particle_pars_fragment:og,metalnessmap_fragment:lg,metalnessmap_pars_fragment:cg,morphinstance_vertex:hg,morphcolor_vertex:ug,morphnormal_vertex:fg,morphtarget_pars_vertex:dg,morphtarget_vertex:pg,normal_fragment_begin:mg,normal_fragment_maps:gg,normal_pars_fragment:xg,normal_pars_vertex:_g,normal_vertex:vg,normalmap_pars_fragment:yg,clearcoat_normal_fragment_begin:Mg,clearcoat_normal_fragment_maps:bg,clearcoat_pars_fragment:Sg,iridescence_pars_fragment:wg,opaque_fragment:Eg,packing:Tg,premultiplied_alpha_fragment:Ag,project_vertex:Rg,dithering_fragment:Cg,dithering_pars_fragment:Ig,roughnessmap_fragment:Pg,roughnessmap_pars_fragment:Lg,shadowmap_pars_fragment:Dg,shadowmap_pars_vertex:Ug,shadowmap_vertex:kg,shadowmask_pars_fragment:Ng,skinbase_vertex:Fg,skinning_pars_vertex:Og,skinning_vertex:Bg,skinnormal_vertex:zg,specularmap_fragment:Hg,specularmap_pars_fragment:Vg,tonemapping_fragment:Gg,tonemapping_pars_fragment:Wg,transmission_fragment:Xg,transmission_pars_fragment:qg,uv_pars_fragment:Yg,uv_pars_vertex:Zg,uv_vertex:Jg,worldpos_vertex:$g,background_vert:Kg,background_frag:jg,backgroundCube_vert:Qg,backgroundCube_frag:tx,cube_vert:ex,cube_frag:nx,depth_vert:ix,depth_frag:sx,distanceRGBA_vert:rx,distanceRGBA_frag:ax,equirect_vert:ox,equirect_frag:lx,linedashed_vert:cx,linedashed_frag:hx,meshbasic_vert:ux,meshbasic_frag:fx,meshlambert_vert:dx,meshlambert_frag:px,meshmatcap_vert:mx,meshmatcap_frag:gx,meshnormal_vert:xx,meshnormal_frag:_x,meshphong_vert:vx,meshphong_frag:yx,meshphysical_vert:Mx,meshphysical_frag:bx,meshtoon_vert:Sx,meshtoon_frag:wx,points_vert:Ex,points_frag:Tx,shadow_vert:Ax,shadow_frag:Rx,sprite_vert:Cx,sprite_frag:Ix},rt={common:{diffuse:{value:new Lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Zt},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Zt}},envmap:{envMap:{value:null},envMapRotation:{value:new Zt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Zt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Zt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Zt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Zt},normalScale:{value:new se(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Zt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Zt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Zt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Zt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0},uvTransform:{value:new Zt}},sprite:{diffuse:{value:new Lt(16777215)},opacity:{value:1},center:{value:new se(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Zt},alphaMap:{value:null},alphaMapTransform:{value:new Zt},alphaTest:{value:0}}},oi={basic:{uniforms:vn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.fog]),vertexShader:Qt.meshbasic_vert,fragmentShader:Qt.meshbasic_frag},lambert:{uniforms:vn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Lt(0)}}]),vertexShader:Qt.meshlambert_vert,fragmentShader:Qt.meshlambert_frag},phong:{uniforms:vn([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Lt(0)},specular:{value:new Lt(1118481)},shininess:{value:30}}]),vertexShader:Qt.meshphong_vert,fragmentShader:Qt.meshphong_frag},standard:{uniforms:vn([rt.common,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.roughnessmap,rt.metalnessmap,rt.fog,rt.lights,{emissive:{value:new Lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Qt.meshphysical_vert,fragmentShader:Qt.meshphysical_frag},toon:{uniforms:vn([rt.common,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.gradientmap,rt.fog,rt.lights,{emissive:{value:new Lt(0)}}]),vertexShader:Qt.meshtoon_vert,fragmentShader:Qt.meshtoon_frag},matcap:{uniforms:vn([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,{matcap:{value:null}}]),vertexShader:Qt.meshmatcap_vert,fragmentShader:Qt.meshmatcap_frag},points:{uniforms:vn([rt.points,rt.fog]),vertexShader:Qt.points_vert,fragmentShader:Qt.points_frag},dashed:{uniforms:vn([rt.common,rt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Qt.linedashed_vert,fragmentShader:Qt.linedashed_frag},depth:{uniforms:vn([rt.common,rt.displacementmap]),vertexShader:Qt.depth_vert,fragmentShader:Qt.depth_frag},normal:{uniforms:vn([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,{opacity:{value:1}}]),vertexShader:Qt.meshnormal_vert,fragmentShader:Qt.meshnormal_frag},sprite:{uniforms:vn([rt.sprite,rt.fog]),vertexShader:Qt.sprite_vert,fragmentShader:Qt.sprite_frag},background:{uniforms:{uvTransform:{value:new Zt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Qt.background_vert,fragmentShader:Qt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Zt}},vertexShader:Qt.backgroundCube_vert,fragmentShader:Qt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Qt.cube_vert,fragmentShader:Qt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Qt.equirect_vert,fragmentShader:Qt.equirect_frag},distanceRGBA:{uniforms:vn([rt.common,rt.displacementmap,{referencePosition:{value:new T},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Qt.distanceRGBA_vert,fragmentShader:Qt.distanceRGBA_frag},shadow:{uniforms:vn([rt.lights,rt.fog,{color:{value:new Lt(0)},opacity:{value:1}}]),vertexShader:Qt.shadow_vert,fragmentShader:Qt.shadow_frag}};oi.physical={uniforms:vn([oi.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Zt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Zt},clearcoatNormalScale:{value:new se(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Zt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Zt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Zt},sheen:{value:0},sheenColor:{value:new Lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Zt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Zt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Zt},transmissionSamplerSize:{value:new se},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Zt},attenuationDistance:{value:0},attenuationColor:{value:new Lt(0)},specularColor:{value:new Lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Zt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Zt},anisotropyVector:{value:new se},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Zt}}]),vertexShader:Qt.meshphysical_vert,fragmentShader:Qt.meshphysical_frag};var no={r:0,b:0,g:0},ms=new In,Px=new xe;function Lx(n,t,e,i,s,r,a){let o=new Lt(0),l=r===!0?0:1,c,h,u=null,d=0,p=null;function g(E){let w=E.isScene===!0?E.background:null;return w&&w.isTexture&&(w=(E.backgroundBlurriness>0?e:t).get(w)),w}function _(E){let w=!1,M=g(E);M===null?f(o,l):M&&M.isColor&&(f(M,1),w=!0);let N=n.xr.getEnvironmentBlendMode();N==="additive"?i.buffers.color.setClear(0,0,0,1,a):N==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,a),(n.autoClear||w)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function m(E,w){let M=g(w);M&&(M.isCubeTexture||M.mapping===Go)?(h===void 0&&(h=new Ct(new te(1,1,1),new On({name:"BackgroundCubeMaterial",uniforms:lr(oi.backgroundCube.uniforms),vertexShader:oi.backgroundCube.vertexShader,fragmentShader:oi.backgroundCube.fragmentShader,side:je,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(N,A,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),ms.copy(w.backgroundRotation),ms.x*=-1,ms.y*=-1,ms.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(ms.y*=-1,ms.z*=-1),h.material.uniforms.envMap.value=M,h.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(Px.makeRotationFromEuler(ms)),h.material.toneMapped=de.getTransfer(M.colorSpace)!==Se,(u!==M||d!==M.version||p!==n.toneMapping)&&(h.material.needsUpdate=!0,u=M,d=M.version,p=n.toneMapping),h.layers.enableAll(),E.unshift(h,h.geometry,h.material,0,0,null)):M&&M.isTexture&&(c===void 0&&(c=new Ct(new Bn(2,2),new On({name:"BackgroundMaterial",uniforms:lr(oi.background.uniforms),vertexShader:oi.background.vertexShader,fragmentShader:oi.background.fragmentShader,side:ji,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=M,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.toneMapped=de.getTransfer(M.colorSpace)!==Se,M.matrixAutoUpdate===!0&&M.updateMatrix(),c.material.uniforms.uvTransform.value.copy(M.matrix),(u!==M||d!==M.version||p!==n.toneMapping)&&(c.material.needsUpdate=!0,u=M,d=M.version,p=n.toneMapping),c.layers.enableAll(),E.unshift(c,c.geometry,c.material,0,0,null))}function f(E,w){E.getRGB(no,od(n)),i.buffers.color.setClear(no.r,no.g,no.b,w,a)}return{getClearColor:function(){return o},setClearColor:function(E,w=1){o.set(E),l=w,f(o,l)},getClearAlpha:function(){return l},setClearAlpha:function(E){l=E,f(o,l)},render:_,addToRenderList:m}}function Dx(n,t){let e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=d(null),r=s,a=!1;function o(y,C,V,H,X){let j=!1,q=u(H,V,C);r!==q&&(r=q,c(r.object)),j=p(y,H,V,X),j&&g(y,H,V,X),X!==null&&t.update(X,n.ELEMENT_ARRAY_BUFFER),(j||a)&&(a=!1,M(y,C,V,H),X!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(X).buffer))}function l(){return n.createVertexArray()}function c(y){return n.bindVertexArray(y)}function h(y){return n.deleteVertexArray(y)}function u(y,C,V){let H=V.wireframe===!0,X=i[y.id];X===void 0&&(X={},i[y.id]=X);let j=X[C.id];j===void 0&&(j={},X[C.id]=j);let q=j[H];return q===void 0&&(q=d(l()),j[H]=q),q}function d(y){let C=[],V=[],H=[];for(let X=0;X<e;X++)C[X]=0,V[X]=0,H[X]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:V,attributeDivisors:H,object:y,attributes:{},index:null}}function p(y,C,V,H){let X=r.attributes,j=C.attributes,q=0,it=V.getAttributes();for(let W in it)if(it[W].location>=0){let pt=X[W],Pt=j[W];if(Pt===void 0&&(W==="instanceMatrix"&&y.instanceMatrix&&(Pt=y.instanceMatrix),W==="instanceColor"&&y.instanceColor&&(Pt=y.instanceColor)),pt===void 0||pt.attribute!==Pt||Pt&&pt.data!==Pt.data)return!0;q++}return r.attributesNum!==q||r.index!==H}function g(y,C,V,H){let X={},j=C.attributes,q=0,it=V.getAttributes();for(let W in it)if(it[W].location>=0){let pt=j[W];pt===void 0&&(W==="instanceMatrix"&&y.instanceMatrix&&(pt=y.instanceMatrix),W==="instanceColor"&&y.instanceColor&&(pt=y.instanceColor));let Pt={};Pt.attribute=pt,pt&&pt.data&&(Pt.data=pt.data),X[W]=Pt,q++}r.attributes=X,r.attributesNum=q,r.index=H}function _(){let y=r.newAttributes;for(let C=0,V=y.length;C<V;C++)y[C]=0}function m(y){f(y,0)}function f(y,C){let V=r.newAttributes,H=r.enabledAttributes,X=r.attributeDivisors;V[y]=1,H[y]===0&&(n.enableVertexAttribArray(y),H[y]=1),X[y]!==C&&(n.vertexAttribDivisor(y,C),X[y]=C)}function E(){let y=r.newAttributes,C=r.enabledAttributes;for(let V=0,H=C.length;V<H;V++)C[V]!==y[V]&&(n.disableVertexAttribArray(V),C[V]=0)}function w(y,C,V,H,X,j,q){q===!0?n.vertexAttribIPointer(y,C,V,X,j):n.vertexAttribPointer(y,C,V,H,X,j)}function M(y,C,V,H){_();let X=H.attributes,j=V.getAttributes(),q=C.defaultAttributeValues;for(let it in j){let W=j[it];if(W.location>=0){let ot=X[it];if(ot===void 0&&(it==="instanceMatrix"&&y.instanceMatrix&&(ot=y.instanceMatrix),it==="instanceColor"&&y.instanceColor&&(ot=y.instanceColor)),ot!==void 0){let pt=ot.normalized,Pt=ot.itemSize,ee=t.get(ot);if(ee===void 0)continue;let we=ee.buffer,J=ee.type,st=ee.bytesPerElement,wt=J===n.INT||J===n.UNSIGNED_INT||ot.gpuType===gh;if(ot.isInterleavedBufferAttribute){let lt=ot.data,Ot=lt.stride,Yt=ot.offset;if(lt.isInstancedInterleavedBuffer){for(let ne=0;ne<W.locationSize;ne++)f(W.location+ne,lt.meshPerAttribute);y.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=lt.meshPerAttribute*lt.count)}else for(let ne=0;ne<W.locationSize;ne++)m(W.location+ne);n.bindBuffer(n.ARRAY_BUFFER,we);for(let ne=0;ne<W.locationSize;ne++)w(W.location+ne,Pt/W.locationSize,J,pt,Ot*st,(Yt+Pt/W.locationSize*ne)*st,wt)}else{if(ot.isInstancedBufferAttribute){for(let lt=0;lt<W.locationSize;lt++)f(W.location+lt,ot.meshPerAttribute);y.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let lt=0;lt<W.locationSize;lt++)m(W.location+lt);n.bindBuffer(n.ARRAY_BUFFER,we);for(let lt=0;lt<W.locationSize;lt++)w(W.location+lt,Pt/W.locationSize,J,pt,Pt*st,Pt/W.locationSize*lt*st,wt)}}else if(q!==void 0){let pt=q[it];if(pt!==void 0)switch(pt.length){case 2:n.vertexAttrib2fv(W.location,pt);break;case 3:n.vertexAttrib3fv(W.location,pt);break;case 4:n.vertexAttrib4fv(W.location,pt);break;default:n.vertexAttrib1fv(W.location,pt)}}}}E()}function N(){U();for(let y in i){let C=i[y];for(let V in C){let H=C[V];for(let X in H)h(H[X].object),delete H[X];delete C[V]}delete i[y]}}function A(y){if(i[y.id]===void 0)return;let C=i[y.id];for(let V in C){let H=C[V];for(let X in H)h(H[X].object),delete H[X];delete C[V]}delete i[y.id]}function R(y){for(let C in i){let V=i[C];if(V[y.id]===void 0)continue;let H=V[y.id];for(let X in H)h(H[X].object),delete H[X];delete V[y.id]}}function U(){b(),a=!0,r!==s&&(r=s,c(r.object))}function b(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:U,resetDefaultState:b,dispose:N,releaseStatesOfGeometry:A,releaseStatesOfProgram:R,initAttributes:_,enableAttribute:m,disableUnusedAttributes:E}}function Ux(n,t,e){let i;function s(c){i=c}function r(c,h){n.drawArrays(i,c,h),e.update(h,i,1)}function a(c,h,u){u!==0&&(n.drawArraysInstanced(i,c,h,u),e.update(h,i,u))}function o(c,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,h,0,u);let p=0;for(let g=0;g<u;g++)p+=h[g];e.update(p,i,1)}function l(c,h,u,d){if(u===0)return;let p=t.get("WEBGL_multi_draw");if(p===null)for(let g=0;g<c.length;g++)a(c[g],h[g],d[g]);else{p.multiDrawArraysInstancedWEBGL(i,c,0,h,0,d,0,u);let g=0;for(let _=0;_<u;_++)g+=h[_]*d[_];e.update(g,i,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function kx(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let R=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(R){return!(R!==jn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(R){let U=R===ia&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(R!==Qn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==hi&&!U)}function l(R){if(R==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=e.logarithmicDepthBuffer===!0,d=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),p=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),g=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=n.getParameter(n.MAX_TEXTURE_SIZE),m=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),f=n.getParameter(n.MAX_VERTEX_ATTRIBS),E=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),w=n.getParameter(n.MAX_VARYING_VECTORS),M=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),N=g>0,A=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reverseDepthBuffer:d,maxTextures:p,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:m,maxAttributes:f,maxVertexUniforms:E,maxVaryings:w,maxFragmentUniforms:M,vertexTextures:N,maxSamples:A}}function Nx(n){let t=this,e=null,i=0,s=!1,r=!1,a=new Ei,o=new Zt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let p=u.length!==0||d||i!==0||s;return s=d,i=u.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){e=h(u,d,0)},this.setState=function(u,d,p){let g=u.clippingPlanes,_=u.clipIntersection,m=u.clipShadows,f=n.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let E=r?0:i,w=E*4,M=f.clippingState||null;l.value=M,M=h(g,d,w,p);for(let N=0;N!==w;++N)M[N]=e[N];f.clippingState=M,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=E}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(u,d,p,g){let _=u!==null?u.length:0,m=null;if(_!==0){if(m=l.value,g!==!0||m===null){let f=p+_*4,E=d.matrixWorldInverse;o.getNormalMatrix(E),(m===null||m.length<f)&&(m=new Float32Array(f));for(let w=0,M=p;w!==_;++w,M+=4)a.copy(u[w]).applyMatrix4(E,o),a.normal.toArray(m,M),m[M+3]=a.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,m}}function Fx(n){let t=new WeakMap;function e(a,o){return o===oc?a.mapping=sr:o===lc&&(a.mapping=rr),a}function i(a){if(a&&a.isTexture){let o=a.mapping;if(o===oc||o===lc)if(t.has(a)){let l=t.get(a).texture;return e(l,a.mapping)}else{let l=a.image;if(l&&l.height>0){let c=new Hc(l.height);return c.fromEquirectangularTexture(n,a),t.set(a,c),a.addEventListener("dispose",s),e(c.texture,a.mapping)}else return null}}return a}function s(a){let o=a.target;o.removeEventListener("dispose",s);let l=t.get(o);l!==void 0&&(t.delete(o),l.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}var Ao=class extends Eo{constructor(t=-1,e=1,i=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-t,a=i+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},Ks=4,uf=[.125,.215,.35,.446,.526,.582],vs=20,Vl=new Ao,ff=new Lt,Gl=null,Wl=0,Xl=0,ql=!1,xs=(1+Math.sqrt(5))/2,Zs=1/xs,df=[new T(-xs,Zs,0),new T(xs,Zs,0),new T(-Zs,0,xs),new T(Zs,0,xs),new T(0,xs,-Zs),new T(0,xs,Zs),new T(-1,1,-1),new T(1,1,-1),new T(-1,1,1),new T(1,1,1)],Ro=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,i=.1,s=100){Gl=this._renderer.getRenderTarget(),Wl=this._renderer.getActiveCubeFace(),Xl=this._renderer.getActiveMipmapLevel(),ql=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,i,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=gf(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=mf(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Gl,Wl,Xl),this._renderer.xr.enabled=ql,t.scissorTest=!1,io(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===sr||t.mapping===rr?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Gl=this._renderer.getRenderTarget(),Wl=this._renderer.getActiveCubeFace(),Xl=this._renderer.getActiveMipmapLevel(),ql=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=e||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,i={magFilter:ci,minFilter:ci,generateMipmaps:!1,type:ia,format:jn,colorSpace:dr,depthBuffer:!1},s=pf(t,e,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=pf(t,e,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Ox(r)),this._blurMaterial=Bx(r,t,e)}return s}_compileMaterial(t){let e=new Ct(this._lodPlanes[0],t);this._renderer.compile(e,Vl)}_sceneToCubeUV(t,e,i,s){let o=new pn(90,1,e,i),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,d=h.toneMapping;h.getClearColor(ff),h.toneMapping=Ki,h.autoClear=!1;let p=new be({name:"PMREM.Background",side:je,depthWrite:!1,depthTest:!1}),g=new Ct(new te,p),_=!1,m=t.background;m?m.isColor&&(p.color.copy(m),t.background=null,_=!0):(p.color.copy(ff),_=!0);for(let f=0;f<6;f++){let E=f%3;E===0?(o.up.set(0,l[f],0),o.lookAt(c[f],0,0)):E===1?(o.up.set(0,0,l[f]),o.lookAt(0,c[f],0)):(o.up.set(0,l[f],0),o.lookAt(0,0,c[f]));let w=this._cubeSize;io(s,E*w,f>2?w:0,w,w),h.setRenderTarget(s),_&&h.render(g,o),h.render(t,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=d,h.autoClear=u,t.background=m}_textureToCubeUV(t,e){let i=this._renderer,s=t.mapping===sr||t.mapping===rr;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=gf()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=mf());let r=s?this._cubemapMaterial:this._equirectMaterial,a=new Ct(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;let l=this._cubeSize;io(e,0,0,3*l,2*l),i.setRenderTarget(e),i.render(a,Vl)}_applyPMREM(t){let e=this._renderer,i=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=df[(s-r-1)%df.length];this._blur(t,r-1,r,a,o)}e.autoClear=i}_blur(t,e,i,s,r){let a=this._pingPongRenderTarget;this._halfBlur(t,a,e,i,s,"latitudinal",r),this._halfBlur(a,t,i,i,s,"longitudinal",r)}_halfBlur(t,e,i,s,r,a,o){let l=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new Ct(this._lodPlanes[s],c),d=c.uniforms,p=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*vs-1),_=r/g,m=isFinite(r)?1+Math.floor(h*_):vs;m>vs&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${vs}`);let f=[],E=0;for(let R=0;R<vs;++R){let U=R/_,b=Math.exp(-U*U/2);f.push(b),R===0?E+=b:R<m&&(E+=2*b)}for(let R=0;R<f.length;R++)f[R]=f[R]/E;d.envMap.value=t.texture,d.samples.value=m,d.weights.value=f,d.latitudinal.value=a==="latitudinal",o&&(d.poleAxis.value=o);let{_lodMax:w}=this;d.dTheta.value=g,d.mipInt.value=w-i;let M=this._sizeLods[s],N=3*M*(s>w-Ks?s-w+Ks:0),A=4*(this._cubeSize-M);io(e,N,A,3*M,2*M),l.setRenderTarget(e),l.render(u,Vl)}};function Ox(n){let t=[],e=[],i=[],s=n,r=n-Ks+1+uf.length;for(let a=0;a<r;a++){let o=Math.pow(2,s);e.push(o);let l=1/o;a>n-Ks?l=uf[a-n+Ks-1]:a===0&&(l=0),i.push(l);let c=1/(o-2),h=-c,u=1+c,d=[h,h,u,h,u,u,h,h,u,u,h,u],p=6,g=6,_=3,m=2,f=1,E=new Float32Array(_*g*p),w=new Float32Array(m*g*p),M=new Float32Array(f*g*p);for(let A=0;A<p;A++){let R=A%3*2/3-1,U=A>2?0:-1,b=[R,U,0,R+2/3,U,0,R+2/3,U+1,0,R,U,0,R+2/3,U+1,0,R,U+1,0];E.set(b,_*g*A),w.set(d,m*g*A);let y=[A,A,A,A,A,A];M.set(y,f*g*A)}let N=new Mn;N.setAttribute("position",new Fn(E,_)),N.setAttribute("uv",new Fn(w,m)),N.setAttribute("faceIndex",new Fn(M,f)),t.push(N),s>Ks&&s--}return{lodPlanes:t,sizeLods:e,sigmas:i}}function pf(n,t,e){let i=new Ci(n,t,e);return i.texture.mapping=Go,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function io(n,t,e,i,s){n.viewport.set(t,e,i,s),n.scissor.set(t,e,i,s)}function Bx(n,t,e){let i=new Float32Array(vs),s=new T(0,1,0);return new On({name:"SphericalGaussianBlur",defines:{n:vs,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:$i,depthTest:!1,depthWrite:!1})}function mf(){return new On({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:$i,depthTest:!1,depthWrite:!1})}function gf(){return new On({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:$i,depthTest:!1,depthWrite:!1})}function Sh(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function zx(n){let t=new WeakMap,e=null;function i(o){if(o&&o.isTexture){let l=o.mapping,c=l===oc||l===lc,h=l===sr||l===rr;if(c||h){let u=t.get(o),d=u!==void 0?u.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==d)return e===null&&(e=new Ro(n)),u=c?e.fromEquirectangular(o,u):e.fromCubemap(o,u),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),u.texture;if(u!==void 0)return u.texture;{let p=o.image;return c&&p&&p.height>0||h&&p&&s(p)?(e===null&&(e=new Ro(n)),u=c?e.fromEquirectangular(o):e.fromCubemap(o),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),o.addEventListener("dispose",r),u.texture):null}}}return o}function s(o){let l=0,c=6;for(let h=0;h<c;h++)o[h]!==void 0&&l++;return l===c}function r(o){let l=o.target;l.removeEventListener("dispose",r);let c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:i,dispose:a}}function Hx(n){let t={};function e(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){let s=e(i);return s===null&&Hr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Vx(n,t,e,i){let s={},r=new WeakMap;function a(u){let d=u.target;d.index!==null&&t.remove(d.index);for(let g in d.attributes)t.remove(d.attributes[g]);for(let g in d.morphAttributes){let _=d.morphAttributes[g];for(let m=0,f=_.length;m<f;m++)t.remove(_[m])}d.removeEventListener("dispose",a),delete s[d.id];let p=r.get(d);p&&(t.remove(p),r.delete(d)),i.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,e.memory.geometries--}function o(u,d){return s[d.id]===!0||(d.addEventListener("dispose",a),s[d.id]=!0,e.memory.geometries++),d}function l(u){let d=u.attributes;for(let g in d)t.update(d[g],n.ARRAY_BUFFER);let p=u.morphAttributes;for(let g in p){let _=p[g];for(let m=0,f=_.length;m<f;m++)t.update(_[m],n.ARRAY_BUFFER)}}function c(u){let d=[],p=u.index,g=u.attributes.position,_=0;if(p!==null){let E=p.array;_=p.version;for(let w=0,M=E.length;w<M;w+=3){let N=E[w+0],A=E[w+1],R=E[w+2];d.push(N,A,A,R,R,N)}}else if(g!==void 0){let E=g.array;_=g.version;for(let w=0,M=E.length/3-1;w<M;w+=3){let N=w+0,A=w+1,R=w+2;d.push(N,A,A,R,R,N)}}else return;let m=new(rd(d)?wo:So)(d,1);m.version=_;let f=r.get(u);f&&t.remove(f),r.set(u,m)}function h(u){let d=r.get(u);if(d){let p=u.index;p!==null&&d.version<p.version&&c(u)}else c(u);return r.get(u)}return{get:o,update:l,getWireframeAttribute:h}}function Gx(n,t,e){let i;function s(d){i=d}let r,a;function o(d){r=d.type,a=d.bytesPerElement}function l(d,p){n.drawElements(i,p,r,d*a),e.update(p,i,1)}function c(d,p,g){g!==0&&(n.drawElementsInstanced(i,p,r,d*a,g),e.update(p,i,g))}function h(d,p,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,p,0,r,d,0,g);let m=0;for(let f=0;f<g;f++)m+=p[f];e.update(m,i,1)}function u(d,p,g,_){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let f=0;f<d.length;f++)c(d[f]/a,p[f],_[f]);else{m.multiDrawElementsInstancedWEBGL(i,p,0,r,d,0,_,0,g);let f=0;for(let E=0;E<g;E++)f+=p[E]*_[E];e.update(f,i,1)}}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function Wx(n){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,a,o){switch(e.calls++,a){case n.TRIANGLES:e.triangles+=o*(r/3);break;case n.LINES:e.lines+=o*(r/2);break;case n.LINE_STRIP:e.lines+=o*(r-1);break;case n.LINE_LOOP:e.lines+=o*r;break;case n.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function Xx(n,t,e){let i=new WeakMap,s=new ye;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,d=i.get(o);if(d===void 0||d.count!==u){let b=function(){R.dispose(),i.delete(o),o.removeEventListener("dispose",b)};d!==void 0&&d.texture.dispose();let p=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],f=o.morphAttributes.normal||[],E=o.morphAttributes.color||[],w=0;p===!0&&(w=1),g===!0&&(w=2),_===!0&&(w=3);let M=o.attributes.position.count*w,N=1;M>t.maxTextureSize&&(N=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);let A=new Float32Array(M*N*4*u),R=new bo(A,M,N,u);R.type=hi,R.needsUpdate=!0;let U=w*4;for(let y=0;y<u;y++){let C=m[y],V=f[y],H=E[y],X=M*N*4*y;for(let j=0;j<C.count;j++){let q=j*U;p===!0&&(s.fromBufferAttribute(C,j),A[X+q+0]=s.x,A[X+q+1]=s.y,A[X+q+2]=s.z,A[X+q+3]=0),g===!0&&(s.fromBufferAttribute(V,j),A[X+q+4]=s.x,A[X+q+5]=s.y,A[X+q+6]=s.z,A[X+q+7]=0),_===!0&&(s.fromBufferAttribute(H,j),A[X+q+8]=s.x,A[X+q+9]=s.y,A[X+q+10]=s.z,A[X+q+11]=H.itemSize===4?s.w:1)}}d={count:u,texture:R,size:new se(M,N)},i.set(o,d),o.addEventListener("dispose",b)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",a.morphTexture,e);else{let p=0;for(let _=0;_<c.length;_++)p+=c[_];let g=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(n,"morphTargetBaseInfluence",g),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(n,"morphTargetsTextureSize",d.size)}return{update:r}}function qx(n,t,e,i){let s=new WeakMap;function r(l){let c=i.render.frame,h=l.geometry,u=t.get(l,h);if(s.get(u)!==c&&(t.update(u),s.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",o)===!1&&l.addEventListener("dispose",o),s.get(l)!==c&&(e.update(l.instanceMatrix,n.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,n.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let d=l.skeleton;s.get(d)!==c&&(d.update(),s.set(d,c))}return u}function a(){s=new WeakMap}function o(l){let c=l.target;c.removeEventListener("dispose",o),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:a}}var Co=class extends Rn{constructor(t,e,i,s,r,a,o,l,c,h=Qs){if(h!==Qs&&h!==or)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&h===Qs&&(i=Ms),i===void 0&&h===or&&(i=ar),super(null,s,r,a,o,l,h,i,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=o!==void 0?o:sn,this.minFilter=l!==void 0?l:sn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},cd=new Rn,xf=new Co(1,1),hd=new bo,ud=new Bc,fd=new To,_f=[],vf=[],yf=new Float32Array(16),Mf=new Float32Array(9),bf=new Float32Array(4);function mr(n,t,e){let i=n[0];if(i<=0||i>0)return n;let s=t*e,r=_f[s];if(r===void 0&&(r=new Float32Array(s),_f[s]=r),t!==0){i.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,n[a].toArray(r,o)}return r}function qe(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Ye(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function Xo(n,t){let e=vf[t];e===void 0&&(e=new Int32Array(t),vf[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function Yx(n,t){let e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function Zx(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(qe(e,t))return;n.uniform2fv(this.addr,t),Ye(e,t)}}function Jx(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(qe(e,t))return;n.uniform3fv(this.addr,t),Ye(e,t)}}function $x(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(qe(e,t))return;n.uniform4fv(this.addr,t),Ye(e,t)}}function Kx(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(qe(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),Ye(e,t)}else{if(qe(e,i))return;bf.set(i),n.uniformMatrix2fv(this.addr,!1,bf),Ye(e,i)}}function jx(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(qe(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),Ye(e,t)}else{if(qe(e,i))return;Mf.set(i),n.uniformMatrix3fv(this.addr,!1,Mf),Ye(e,i)}}function Qx(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(qe(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),Ye(e,t)}else{if(qe(e,i))return;yf.set(i),n.uniformMatrix4fv(this.addr,!1,yf),Ye(e,i)}}function t_(n,t){let e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function e_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(qe(e,t))return;n.uniform2iv(this.addr,t),Ye(e,t)}}function n_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(qe(e,t))return;n.uniform3iv(this.addr,t),Ye(e,t)}}function i_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(qe(e,t))return;n.uniform4iv(this.addr,t),Ye(e,t)}}function s_(n,t){let e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function r_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(qe(e,t))return;n.uniform2uiv(this.addr,t),Ye(e,t)}}function a_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(qe(e,t))return;n.uniform3uiv(this.addr,t),Ye(e,t)}}function o_(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(qe(e,t))return;n.uniform4uiv(this.addr,t),Ye(e,t)}}function l_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(xf.compareFunction=sd,r=xf):r=cd,e.setTexture2D(t||r,s)}function c_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||ud,s)}function h_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTextureCube(t||fd,s)}function u_(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||hd,s)}function f_(n){switch(n){case 5126:return Yx;case 35664:return Zx;case 35665:return Jx;case 35666:return $x;case 35674:return Kx;case 35675:return jx;case 35676:return Qx;case 5124:case 35670:return t_;case 35667:case 35671:return e_;case 35668:case 35672:return n_;case 35669:case 35673:return i_;case 5125:return s_;case 36294:return r_;case 36295:return a_;case 36296:return o_;case 35678:case 36198:case 36298:case 36306:case 35682:return l_;case 35679:case 36299:case 36307:return c_;case 35680:case 36300:case 36308:case 36293:return h_;case 36289:case 36303:case 36311:case 36292:return u_}}function d_(n,t){n.uniform1fv(this.addr,t)}function p_(n,t){let e=mr(t,this.size,2);n.uniform2fv(this.addr,e)}function m_(n,t){let e=mr(t,this.size,3);n.uniform3fv(this.addr,e)}function g_(n,t){let e=mr(t,this.size,4);n.uniform4fv(this.addr,e)}function x_(n,t){let e=mr(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function __(n,t){let e=mr(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function v_(n,t){let e=mr(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function y_(n,t){n.uniform1iv(this.addr,t)}function M_(n,t){n.uniform2iv(this.addr,t)}function b_(n,t){n.uniform3iv(this.addr,t)}function S_(n,t){n.uniform4iv(this.addr,t)}function w_(n,t){n.uniform1uiv(this.addr,t)}function E_(n,t){n.uniform2uiv(this.addr,t)}function T_(n,t){n.uniform3uiv(this.addr,t)}function A_(n,t){n.uniform4uiv(this.addr,t)}function R_(n,t,e){let i=this.cache,s=t.length,r=Xo(e,s);qe(i,r)||(n.uniform1iv(this.addr,r),Ye(i,r));for(let a=0;a!==s;++a)e.setTexture2D(t[a]||cd,r[a])}function C_(n,t,e){let i=this.cache,s=t.length,r=Xo(e,s);qe(i,r)||(n.uniform1iv(this.addr,r),Ye(i,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||ud,r[a])}function I_(n,t,e){let i=this.cache,s=t.length,r=Xo(e,s);qe(i,r)||(n.uniform1iv(this.addr,r),Ye(i,r));for(let a=0;a!==s;++a)e.setTextureCube(t[a]||fd,r[a])}function P_(n,t,e){let i=this.cache,s=t.length,r=Xo(e,s);qe(i,r)||(n.uniform1iv(this.addr,r),Ye(i,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||hd,r[a])}function L_(n){switch(n){case 5126:return d_;case 35664:return p_;case 35665:return m_;case 35666:return g_;case 35674:return x_;case 35675:return __;case 35676:return v_;case 5124:case 35670:return y_;case 35667:case 35671:return M_;case 35668:case 35672:return b_;case 35669:case 35673:return S_;case 5125:return w_;case 36294:return E_;case 36295:return T_;case 36296:return A_;case 35678:case 36198:case 36298:case 36306:case 35682:return R_;case 35679:case 36299:case 36307:return C_;case 35680:case 36300:case 36308:case 36293:return I_;case 36289:case 36303:case 36311:case 36292:return P_}}var Vc=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=f_(e.type)}},Gc=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=L_(e.type)}},Wc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],i)}}},Yl=/(\w+)(\])?(\[|\.)?/g;function Sf(n,t){n.seq.push(t),n.map[t.id]=t}function D_(n,t,e){let i=n.name,s=i.length;for(Yl.lastIndex=0;;){let r=Yl.exec(i),a=Yl.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Sf(e,c===void 0?new Vc(o,n,t):new Gc(o,n,t));break}else{let u=e.map[o];u===void 0&&(u=new Wc(o),Sf(e,u)),e=u}}}var nr=class{constructor(t,e){this.seq=[],this.map={};let i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=t.getActiveUniform(e,s),a=t.getUniformLocation(e,r.name);D_(r,a,this)}}setValue(t,e,i,s){let r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){let s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],l=i[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){let i=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&i.push(a)}return i}};function wf(n,t,e){let i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}var U_=37297,k_=0;function N_(n,t){let e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;i.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return i.join(`
`)}var Ef=new Zt;function F_(n){de._getMatrix(Ef,de.workingColorSpace,n);let t=`mat3( ${Ef.elements.map(e=>e.toFixed(4))} )`;switch(de.getTransfer(n)){case Wo:return[t,"LinearTransferOETF"];case Se:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function Tf(n,t,e){let i=n.getShaderParameter(t,n.COMPILE_STATUS),s=n.getShaderInfoLog(t).trim();if(i&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let a=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+N_(n.getShaderSource(t),a)}else return s}function O_(n,t){let e=F_(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function B_(n,t){let e;switch(t){case Jp:e="Linear";break;case $p:e="Reinhard";break;case Kp:e="Cineon";break;case jp:e="ACESFilmic";break;case tm:e="AgX";break;case em:e="Neutral";break;case Qp:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var so=new T;function z_(){de.getLuminanceCoefficients(so);let n=so.x.toFixed(4),t=so.y.toFixed(4),e=so.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function H_(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Vr).join(`
`)}function V_(n){let t=[];for(let e in n){let i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function G_(n,t){let e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(t,s),a=r.name,o=1;r.type===n.FLOAT_MAT2&&(o=2),r.type===n.FLOAT_MAT3&&(o=3),r.type===n.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:n.getAttribLocation(t,a),locationSize:o}}return e}function Vr(n){return n!==""}function Af(n,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Rf(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var W_=/^[ \t]*#include +<([\w\d./]+)>/gm;function Xc(n){return n.replace(W_,q_)}var X_=new Map;function q_(n,t){let e=Qt[t];if(e===void 0){let i=X_.get(t);if(i!==void 0)e=Qt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Xc(e)}var Y_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Cf(n){return n.replace(Y_,Z_)}function Z_(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function If(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function J_(n){let t="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===qf?t="SHADOWMAP_TYPE_PCF":n.shadowMapType===ph?t="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===wi&&(t="SHADOWMAP_TYPE_VSM"),t}function $_(n){let t="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case sr:case rr:t="ENVMAP_TYPE_CUBE";break;case Go:t="ENVMAP_TYPE_CUBE_UV";break}return t}function K_(n){let t="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case rr:t="ENVMAP_MODE_REFRACTION";break}return t}function j_(n){let t="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case mh:t="ENVMAP_BLENDING_MULTIPLY";break;case Yp:t="ENVMAP_BLENDING_MIX";break;case Zp:t="ENVMAP_BLENDING_ADD";break}return t}function Q_(n){let t=n.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:i,maxMip:e}}function tv(n,t,e,i){let s=n.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,l=J_(e),c=$_(e),h=K_(e),u=j_(e),d=Q_(e),p=H_(e),g=V_(r),_=s.createProgram(),m,f,E=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Vr).join(`
`),m.length>0&&(m+=`
`),f=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Vr).join(`
`),f.length>0&&(f+=`
`)):(m=[If(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Vr).join(`
`),f=[If(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Ki?"#define TONE_MAPPING":"",e.toneMapping!==Ki?Qt.tonemapping_pars_fragment:"",e.toneMapping!==Ki?B_("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Qt.colorspace_pars_fragment,O_("linearToOutputTexel",e.outputColorSpace),z_(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Vr).join(`
`)),a=Xc(a),a=Af(a,e),a=Rf(a,e),o=Xc(o),o=Af(o,e),o=Rf(o,e),a=Cf(a),o=Cf(o),e.isRawShaderMaterial!==!0&&(E=`#version 300 es
`,m=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,f=["#define varying in",e.glslVersion===Vu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Vu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);let w=E+m+a,M=E+f+o,N=wf(s,s.VERTEX_SHADER,w),A=wf(s,s.FRAGMENT_SHADER,M);s.attachShader(_,N),s.attachShader(_,A),e.index0AttributeName!==void 0?s.bindAttribLocation(_,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(_,0,"position"),s.linkProgram(_);function R(C){if(n.debug.checkShaderErrors){let V=s.getProgramInfoLog(_).trim(),H=s.getShaderInfoLog(N).trim(),X=s.getShaderInfoLog(A).trim(),j=!0,q=!0;if(s.getProgramParameter(_,s.LINK_STATUS)===!1)if(j=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,_,N,A);else{let it=Tf(s,N,"vertex"),W=Tf(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(_,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+V+`
`+it+`
`+W)}else V!==""?console.warn("THREE.WebGLProgram: Program Info Log:",V):(H===""||X==="")&&(q=!1);q&&(C.diagnostics={runnable:j,programLog:V,vertexShader:{log:H,prefix:m},fragmentShader:{log:X,prefix:f}})}s.deleteShader(N),s.deleteShader(A),U=new nr(s,_),b=G_(s,_)}let U;this.getUniforms=function(){return U===void 0&&R(this),U};let b;this.getAttributes=function(){return b===void 0&&R(this),b};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(_,U_)),y},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(_),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=k_++,this.cacheKey=t,this.usedTimes=1,this.program=_,this.vertexShader=N,this.fragmentShader=A,this}var ev=0,qc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(i),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){let e=this.shaderCache,i=e.get(t);return i===void 0&&(i=new Yc(t),e.set(t,i)),i}},Yc=class{constructor(t){this.id=ev++,this.code=t,this.usedTimes=0}};function nv(n,t,e,i,s,r,a){let o=new Jr,l=new qc,c=new Set,h=[],u=s.logarithmicDepthBuffer,d=s.vertexTextures,p=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(b){return c.add(b),b===0?"uv":`uv${b}`}function m(b,y,C,V,H){let X=V.fog,j=H.geometry,q=b.isMeshStandardMaterial?V.environment:null,it=(b.isMeshStandardMaterial?e:t).get(b.envMap||q),W=it&&it.mapping===Go?it.image.height:null,ot=g[b.type];b.precision!==null&&(p=s.getMaxPrecision(b.precision),p!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",p,"instead."));let pt=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Pt=pt!==void 0?pt.length:0,ee=0;j.morphAttributes.position!==void 0&&(ee=1),j.morphAttributes.normal!==void 0&&(ee=2),j.morphAttributes.color!==void 0&&(ee=3);let we,J,st,wt;if(ot){let Me=oi[ot];we=Me.vertexShader,J=Me.fragmentShader}else we=b.vertexShader,J=b.fragmentShader,l.update(b),st=l.getVertexShaderID(b),wt=l.getFragmentShaderID(b);let lt=n.getRenderTarget(),Ot=n.state.buffers.depth.getReversed(),Yt=H.isInstancedMesh===!0,ne=H.isBatchedMesh===!0,ke=!!b.map,ue=!!b.matcap,Oe=!!it,D=!!b.aoMap,Vn=!!b.lightMap,oe=!!b.bumpMap,le=!!b.normalMap,kt=!!b.displacementMap,Re=!!b.emissiveMap,Ut=!!b.metalnessMap,S=!!b.roughnessMap,x=b.anisotropy>0,F=b.clearcoat>0,$=b.dispersion>0,tt=b.iridescence>0,Y=b.sheen>0,Et=b.transmission>0,ct=x&&!!b.anisotropyMap,mt=F&&!!b.clearcoatMap,fe=F&&!!b.clearcoatNormalMap,et=F&&!!b.clearcoatRoughnessMap,gt=tt&&!!b.iridescenceMap,Nt=tt&&!!b.iridescenceThicknessMap,Vt=Y&&!!b.sheenColorMap,xt=Y&&!!b.sheenRoughnessMap,ce=!!b.specularMap,jt=!!b.specularColorMap,Te=!!b.specularIntensityMap,I=Et&&!!b.transmissionMap,at=Et&&!!b.thicknessMap,G=!!b.gradientMap,K=!!b.alphaMap,ft=b.alphaTest>0,ht=!!b.alphaHash,$t=!!b.extensions,Fe=Ki;b.toneMapped&&(lt===null||lt.isXRRenderTarget===!0)&&(Fe=n.toneMapping);let hn={shaderID:ot,shaderType:b.type,shaderName:b.name,vertexShader:we,fragmentShader:J,defines:b.defines,customVertexShaderID:st,customFragmentShaderID:wt,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:p,batching:ne,batchingColor:ne&&H._colorsTexture!==null,instancing:Yt,instancingColor:Yt&&H.instanceColor!==null,instancingMorph:Yt&&H.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:lt===null?n.outputColorSpace:lt.isXRRenderTarget===!0?lt.texture.colorSpace:dr,alphaToCoverage:!!b.alphaToCoverage,map:ke,matcap:ue,envMap:Oe,envMapMode:Oe&&it.mapping,envMapCubeUVHeight:W,aoMap:D,lightMap:Vn,bumpMap:oe,normalMap:le,displacementMap:d&&kt,emissiveMap:Re,normalMapObjectSpace:le&&b.normalMapType===rm,normalMapTangentSpace:le&&b.normalMapType===id,metalnessMap:Ut,roughnessMap:S,anisotropy:x,anisotropyMap:ct,clearcoat:F,clearcoatMap:mt,clearcoatNormalMap:fe,clearcoatRoughnessMap:et,dispersion:$,iridescence:tt,iridescenceMap:gt,iridescenceThicknessMap:Nt,sheen:Y,sheenColorMap:Vt,sheenRoughnessMap:xt,specularMap:ce,specularColorMap:jt,specularIntensityMap:Te,transmission:Et,transmissionMap:I,thicknessMap:at,gradientMap:G,opaque:b.transparent===!1&&b.blending===js&&b.alphaToCoverage===!1,alphaMap:K,alphaTest:ft,alphaHash:ht,combine:b.combine,mapUv:ke&&_(b.map.channel),aoMapUv:D&&_(b.aoMap.channel),lightMapUv:Vn&&_(b.lightMap.channel),bumpMapUv:oe&&_(b.bumpMap.channel),normalMapUv:le&&_(b.normalMap.channel),displacementMapUv:kt&&_(b.displacementMap.channel),emissiveMapUv:Re&&_(b.emissiveMap.channel),metalnessMapUv:Ut&&_(b.metalnessMap.channel),roughnessMapUv:S&&_(b.roughnessMap.channel),anisotropyMapUv:ct&&_(b.anisotropyMap.channel),clearcoatMapUv:mt&&_(b.clearcoatMap.channel),clearcoatNormalMapUv:fe&&_(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:et&&_(b.clearcoatRoughnessMap.channel),iridescenceMapUv:gt&&_(b.iridescenceMap.channel),iridescenceThicknessMapUv:Nt&&_(b.iridescenceThicknessMap.channel),sheenColorMapUv:Vt&&_(b.sheenColorMap.channel),sheenRoughnessMapUv:xt&&_(b.sheenRoughnessMap.channel),specularMapUv:ce&&_(b.specularMap.channel),specularColorMapUv:jt&&_(b.specularColorMap.channel),specularIntensityMapUv:Te&&_(b.specularIntensityMap.channel),transmissionMapUv:I&&_(b.transmissionMap.channel),thicknessMapUv:at&&_(b.thicknessMap.channel),alphaMapUv:K&&_(b.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(le||x),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:H.isPoints===!0&&!!j.attributes.uv&&(ke||K),fog:!!X,useFog:b.fog===!0,fogExp2:!!X&&X.isFogExp2,flatShading:b.flatShading===!0,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:Ot,skinning:H.isSkinnedMesh===!0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:Pt,morphTextureStride:ee,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:b.dithering,shadowMapEnabled:n.shadowMap.enabled&&C.length>0,shadowMapType:n.shadowMap.type,toneMapping:Fe,decodeVideoTexture:ke&&b.map.isVideoTexture===!0&&de.getTransfer(b.map.colorSpace)===Se,decodeVideoTextureEmissive:Re&&b.emissiveMap.isVideoTexture===!0&&de.getTransfer(b.emissiveMap.colorSpace)===Se,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===mn,flipSided:b.side===je,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionClipCullDistance:$t&&b.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:($t&&b.extensions.multiDraw===!0||ne)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return hn.vertexUv1s=c.has(1),hn.vertexUv2s=c.has(2),hn.vertexUv3s=c.has(3),c.clear(),hn}function f(b){let y=[];if(b.shaderID?y.push(b.shaderID):(y.push(b.customVertexShaderID),y.push(b.customFragmentShaderID)),b.defines!==void 0)for(let C in b.defines)y.push(C),y.push(b.defines[C]);return b.isRawShaderMaterial===!1&&(E(y,b),w(y,b),y.push(n.outputColorSpace)),y.push(b.customProgramCacheKey),y.join()}function E(b,y){b.push(y.precision),b.push(y.outputColorSpace),b.push(y.envMapMode),b.push(y.envMapCubeUVHeight),b.push(y.mapUv),b.push(y.alphaMapUv),b.push(y.lightMapUv),b.push(y.aoMapUv),b.push(y.bumpMapUv),b.push(y.normalMapUv),b.push(y.displacementMapUv),b.push(y.emissiveMapUv),b.push(y.metalnessMapUv),b.push(y.roughnessMapUv),b.push(y.anisotropyMapUv),b.push(y.clearcoatMapUv),b.push(y.clearcoatNormalMapUv),b.push(y.clearcoatRoughnessMapUv),b.push(y.iridescenceMapUv),b.push(y.iridescenceThicknessMapUv),b.push(y.sheenColorMapUv),b.push(y.sheenRoughnessMapUv),b.push(y.specularMapUv),b.push(y.specularColorMapUv),b.push(y.specularIntensityMapUv),b.push(y.transmissionMapUv),b.push(y.thicknessMapUv),b.push(y.combine),b.push(y.fogExp2),b.push(y.sizeAttenuation),b.push(y.morphTargetsCount),b.push(y.morphAttributeCount),b.push(y.numDirLights),b.push(y.numPointLights),b.push(y.numSpotLights),b.push(y.numSpotLightMaps),b.push(y.numHemiLights),b.push(y.numRectAreaLights),b.push(y.numDirLightShadows),b.push(y.numPointLightShadows),b.push(y.numSpotLightShadows),b.push(y.numSpotLightShadowsWithMaps),b.push(y.numLightProbes),b.push(y.shadowMapType),b.push(y.toneMapping),b.push(y.numClippingPlanes),b.push(y.numClipIntersection),b.push(y.depthPacking)}function w(b,y){o.disableAll(),y.supportsVertexTextures&&o.enable(0),y.instancing&&o.enable(1),y.instancingColor&&o.enable(2),y.instancingMorph&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),y.dispersion&&o.enable(20),y.batchingColor&&o.enable(21),b.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reverseDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),b.push(o.mask)}function M(b){let y=g[b.type],C;if(y){let V=oi[y];C=qm.clone(V.uniforms)}else C=b.uniforms;return C}function N(b,y){let C;for(let V=0,H=h.length;V<H;V++){let X=h[V];if(X.cacheKey===y){C=X,++C.usedTimes;break}}return C===void 0&&(C=new tv(n,y,b,r),h.push(C)),C}function A(b){if(--b.usedTimes===0){let y=h.indexOf(b);h[y]=h[h.length-1],h.pop(),b.destroy()}}function R(b){l.remove(b)}function U(){l.dispose()}return{getParameters:m,getProgramCacheKey:f,getUniforms:M,acquireProgram:N,releaseProgram:A,releaseShaderCache:R,programs:h,dispose:U}}function iv(){let n=new WeakMap;function t(a){return n.has(a)}function e(a){let o=n.get(a);return o===void 0&&(o={},n.set(a,o)),o}function i(a){n.delete(a)}function s(a,o,l){n.get(a)[o]=l}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function sv(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.z!==t.z?n.z-t.z:n.id-t.id}function Pf(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function Lf(){let n=[],t=0,e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function a(u,d,p,g,_,m){let f=n[t];return f===void 0?(f={id:u.id,object:u,geometry:d,material:p,groupOrder:g,renderOrder:u.renderOrder,z:_,group:m},n[t]=f):(f.id=u.id,f.object=u,f.geometry=d,f.material=p,f.groupOrder=g,f.renderOrder=u.renderOrder,f.z=_,f.group=m),t++,f}function o(u,d,p,g,_,m){let f=a(u,d,p,g,_,m);p.transmission>0?i.push(f):p.transparent===!0?s.push(f):e.push(f)}function l(u,d,p,g,_,m){let f=a(u,d,p,g,_,m);p.transmission>0?i.unshift(f):p.transparent===!0?s.unshift(f):e.unshift(f)}function c(u,d){e.length>1&&e.sort(u||sv),i.length>1&&i.sort(d||Pf),s.length>1&&s.sort(d||Pf)}function h(){for(let u=t,d=n.length;u<d;u++){let p=n[u];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:o,unshift:l,finish:h,sort:c}}function rv(){let n=new WeakMap;function t(i,s){let r=n.get(i),a;return r===void 0?(a=new Lf,n.set(i,[a])):s>=r.length?(a=new Lf,r.push(a)):a=r[s],a}function e(){n=new WeakMap}return{get:t,dispose:e}}function av(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new T,color:new Lt};break;case"SpotLight":e={position:new T,direction:new T,color:new Lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new T,color:new Lt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new T,skyColor:new Lt,groundColor:new Lt};break;case"RectAreaLight":e={color:new Lt,position:new T,halfWidth:new T,halfHeight:new T};break}return n[t.id]=e,e}}}function ov(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new se,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}var lv=0;function cv(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function hv(n){let t=new av,e=ov(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new T);let s=new T,r=new xe,a=new xe;function o(c){let h=0,u=0,d=0;for(let b=0;b<9;b++)i.probe[b].set(0,0,0);let p=0,g=0,_=0,m=0,f=0,E=0,w=0,M=0,N=0,A=0,R=0;c.sort(cv);for(let b=0,y=c.length;b<y;b++){let C=c[b],V=C.color,H=C.intensity,X=C.distance,j=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)h+=V.r*H,u+=V.g*H,d+=V.b*H;else if(C.isLightProbe){for(let q=0;q<9;q++)i.probe[q].addScaledVector(C.sh.coefficients[q],H);R++}else if(C.isDirectionalLight){let q=t.get(C);if(q.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let it=C.shadow,W=e.get(C);W.shadowIntensity=it.intensity,W.shadowBias=it.bias,W.shadowNormalBias=it.normalBias,W.shadowRadius=it.radius,W.shadowMapSize=it.mapSize,i.directionalShadow[p]=W,i.directionalShadowMap[p]=j,i.directionalShadowMatrix[p]=C.shadow.matrix,E++}i.directional[p]=q,p++}else if(C.isSpotLight){let q=t.get(C);q.position.setFromMatrixPosition(C.matrixWorld),q.color.copy(V).multiplyScalar(H),q.distance=X,q.coneCos=Math.cos(C.angle),q.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),q.decay=C.decay,i.spot[_]=q;let it=C.shadow;if(C.map&&(i.spotLightMap[N]=C.map,N++,it.updateMatrices(C),C.castShadow&&A++),i.spotLightMatrix[_]=it.matrix,C.castShadow){let W=e.get(C);W.shadowIntensity=it.intensity,W.shadowBias=it.bias,W.shadowNormalBias=it.normalBias,W.shadowRadius=it.radius,W.shadowMapSize=it.mapSize,i.spotShadow[_]=W,i.spotShadowMap[_]=j,M++}_++}else if(C.isRectAreaLight){let q=t.get(C);q.color.copy(V).multiplyScalar(H),q.halfWidth.set(C.width*.5,0,0),q.halfHeight.set(0,C.height*.5,0),i.rectArea[m]=q,m++}else if(C.isPointLight){let q=t.get(C);if(q.color.copy(C.color).multiplyScalar(C.intensity),q.distance=C.distance,q.decay=C.decay,C.castShadow){let it=C.shadow,W=e.get(C);W.shadowIntensity=it.intensity,W.shadowBias=it.bias,W.shadowNormalBias=it.normalBias,W.shadowRadius=it.radius,W.shadowMapSize=it.mapSize,W.shadowCameraNear=it.camera.near,W.shadowCameraFar=it.camera.far,i.pointShadow[g]=W,i.pointShadowMap[g]=j,i.pointShadowMatrix[g]=C.shadow.matrix,w++}i.point[g]=q,g++}else if(C.isHemisphereLight){let q=t.get(C);q.skyColor.copy(C.color).multiplyScalar(H),q.groundColor.copy(C.groundColor).multiplyScalar(H),i.hemi[f]=q,f++}}m>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=rt.LTC_FLOAT_1,i.rectAreaLTC2=rt.LTC_FLOAT_2):(i.rectAreaLTC1=rt.LTC_HALF_1,i.rectAreaLTC2=rt.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=u,i.ambient[2]=d;let U=i.hash;(U.directionalLength!==p||U.pointLength!==g||U.spotLength!==_||U.rectAreaLength!==m||U.hemiLength!==f||U.numDirectionalShadows!==E||U.numPointShadows!==w||U.numSpotShadows!==M||U.numSpotMaps!==N||U.numLightProbes!==R)&&(i.directional.length=p,i.spot.length=_,i.rectArea.length=m,i.point.length=g,i.hemi.length=f,i.directionalShadow.length=E,i.directionalShadowMap.length=E,i.pointShadow.length=w,i.pointShadowMap.length=w,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=E,i.pointShadowMatrix.length=w,i.spotLightMatrix.length=M+N-A,i.spotLightMap.length=N,i.numSpotLightShadowsWithMaps=A,i.numLightProbes=R,U.directionalLength=p,U.pointLength=g,U.spotLength=_,U.rectAreaLength=m,U.hemiLength=f,U.numDirectionalShadows=E,U.numPointShadows=w,U.numSpotShadows=M,U.numSpotMaps=N,U.numLightProbes=R,i.version=lv++)}function l(c,h){let u=0,d=0,p=0,g=0,_=0,m=h.matrixWorldInverse;for(let f=0,E=c.length;f<E;f++){let w=c[f];if(w.isDirectionalLight){let M=i.directional[u];M.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),u++}else if(w.isSpotLight){let M=i.spot[p];M.position.setFromMatrixPosition(w.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),p++}else if(w.isRectAreaLight){let M=i.rectArea[g];M.position.setFromMatrixPosition(w.matrixWorld),M.position.applyMatrix4(m),a.identity(),r.copy(w.matrixWorld),r.premultiply(m),a.extractRotation(r),M.halfWidth.set(w.width*.5,0,0),M.halfHeight.set(0,w.height*.5,0),M.halfWidth.applyMatrix4(a),M.halfHeight.applyMatrix4(a),g++}else if(w.isPointLight){let M=i.point[d];M.position.setFromMatrixPosition(w.matrixWorld),M.position.applyMatrix4(m),d++}else if(w.isHemisphereLight){let M=i.hemi[_];M.direction.setFromMatrixPosition(w.matrixWorld),M.direction.transformDirection(m),_++}}}return{setup:o,setupView:l,state:i}}function Df(n){let t=new hv(n),e=[],i=[];function s(h){c.camera=h,e.length=0,i.length=0}function r(h){e.push(h)}function a(h){i.push(h)}function o(){t.setup(e)}function l(h){t.setupView(e,h)}let c={lightsArray:e,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:o,setupLightsView:l,pushLight:r,pushShadow:a}}function uv(n){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new Df(n),t.set(s,[o])):r>=a.length?(o=new Df(n),a.push(o)):o=a[r],o}function i(){t=new WeakMap}return{get:e,dispose:i}}var Zc=class extends es{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=im,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Jc=class extends es{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},fv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,dv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function pv(n,t,e){let i=new $r,s=new se,r=new se,a=new ye,o=new Zc({depthPacking:sm}),l=new Jc,c={},h=e.maxTextureSize,u={[ji]:je,[je]:ji,[mn]:mn},d=new On({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new se},radius:{value:4}},vertexShader:fv,fragmentShader:dv}),p=d.clone();p.defines.HORIZONTAL_PASS=1;let g=new Mn;g.setAttribute("position",new Fn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new Ct(g,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=qf;let f=this.type;this.render=function(A,R,U){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||A.length===0)return;let b=n.getRenderTarget(),y=n.getActiveCubeFace(),C=n.getActiveMipmapLevel(),V=n.state;V.setBlending($i),V.buffers.color.setClear(1,1,1,1),V.buffers.depth.setTest(!0),V.setScissorTest(!1);let H=f!==wi&&this.type===wi,X=f===wi&&this.type!==wi;for(let j=0,q=A.length;j<q;j++){let it=A[j],W=it.shadow;if(W===void 0){console.warn("THREE.WebGLShadowMap:",it,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;s.copy(W.mapSize);let ot=W.getFrameExtents();if(s.multiply(ot),r.copy(W.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ot.x),s.x=r.x*ot.x,W.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ot.y),s.y=r.y*ot.y,W.mapSize.y=r.y)),W.map===null||H===!0||X===!0){let Pt=this.type!==wi?{minFilter:sn,magFilter:sn}:{};W.map!==null&&W.map.dispose(),W.map=new Ci(s.x,s.y,Pt),W.map.texture.name=it.name+".shadowMap",W.camera.updateProjectionMatrix()}n.setRenderTarget(W.map),n.clear();let pt=W.getViewportCount();for(let Pt=0;Pt<pt;Pt++){let ee=W.getViewport(Pt);a.set(r.x*ee.x,r.y*ee.y,r.x*ee.z,r.y*ee.w),V.viewport(a),W.updateMatrices(it,Pt),i=W.getFrustum(),M(R,U,W.camera,it,this.type)}W.isPointLightShadow!==!0&&this.type===wi&&E(W,U),W.needsUpdate=!1}f=this.type,m.needsUpdate=!1,n.setRenderTarget(b,y,C)};function E(A,R){let U=t.update(_);d.defines.VSM_SAMPLES!==A.blurSamples&&(d.defines.VSM_SAMPLES=A.blurSamples,p.defines.VSM_SAMPLES=A.blurSamples,d.needsUpdate=!0,p.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new Ci(s.x,s.y)),d.uniforms.shadow_pass.value=A.map.texture,d.uniforms.resolution.value=A.mapSize,d.uniforms.radius.value=A.radius,n.setRenderTarget(A.mapPass),n.clear(),n.renderBufferDirect(R,null,U,d,_,null),p.uniforms.shadow_pass.value=A.mapPass.texture,p.uniforms.resolution.value=A.mapSize,p.uniforms.radius.value=A.radius,n.setRenderTarget(A.map),n.clear(),n.renderBufferDirect(R,null,U,p,_,null)}function w(A,R,U,b){let y=null,C=U.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(C!==void 0)y=C;else if(y=U.isPointLight===!0?l:o,n.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let V=y.uuid,H=R.uuid,X=c[V];X===void 0&&(X={},c[V]=X);let j=X[H];j===void 0&&(j=y.clone(),X[H]=j,R.addEventListener("dispose",N)),y=j}if(y.visible=R.visible,y.wireframe=R.wireframe,b===wi?y.side=R.shadowSide!==null?R.shadowSide:R.side:y.side=R.shadowSide!==null?R.shadowSide:u[R.side],y.alphaMap=R.alphaMap,y.alphaTest=R.alphaTest,y.map=R.map,y.clipShadows=R.clipShadows,y.clippingPlanes=R.clippingPlanes,y.clipIntersection=R.clipIntersection,y.displacementMap=R.displacementMap,y.displacementScale=R.displacementScale,y.displacementBias=R.displacementBias,y.wireframeLinewidth=R.wireframeLinewidth,y.linewidth=R.linewidth,U.isPointLight===!0&&y.isMeshDistanceMaterial===!0){let V=n.properties.get(y);V.light=U}return y}function M(A,R,U,b,y){if(A.visible===!1)return;if(A.layers.test(R.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&y===wi)&&(!A.frustumCulled||i.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(U.matrixWorldInverse,A.matrixWorld);let H=t.update(A),X=A.material;if(Array.isArray(X)){let j=H.groups;for(let q=0,it=j.length;q<it;q++){let W=j[q],ot=X[W.materialIndex];if(ot&&ot.visible){let pt=w(A,ot,b,y);A.onBeforeShadow(n,A,R,U,H,pt,W),n.renderBufferDirect(U,null,H,pt,A,W),A.onAfterShadow(n,A,R,U,H,pt,W)}}}else if(X.visible){let j=w(A,X,b,y);A.onBeforeShadow(n,A,R,U,H,j,null),n.renderBufferDirect(U,null,H,j,A,null),A.onAfterShadow(n,A,R,U,H,j,null)}}let V=A.children;for(let H=0,X=V.length;H<X;H++)M(V[H],R,U,b,y)}function N(A){A.target.removeEventListener("dispose",N);for(let U in c){let b=c[U],y=A.target.uuid;y in b&&(b[y].dispose(),delete b[y])}}}var mv={[tc]:ec,[nc]:rc,[ic]:ac,[ir]:sc,[ec]:tc,[rc]:nc,[ac]:ic,[sc]:ir};function gv(n,t){function e(){let I=!1,at=new ye,G=null,K=new ye(0,0,0,0);return{setMask:function(ft){G!==ft&&!I&&(n.colorMask(ft,ft,ft,ft),G=ft)},setLocked:function(ft){I=ft},setClear:function(ft,ht,$t,Fe,hn){hn===!0&&(ft*=Fe,ht*=Fe,$t*=Fe),at.set(ft,ht,$t,Fe),K.equals(at)===!1&&(n.clearColor(ft,ht,$t,Fe),K.copy(at))},reset:function(){I=!1,G=null,K.set(-1,0,0,0)}}}function i(){let I=!1,at=!1,G=null,K=null,ft=null;return{setReversed:function(ht){if(at!==ht){let $t=t.get("EXT_clip_control");at?$t.clipControlEXT($t.LOWER_LEFT_EXT,$t.ZERO_TO_ONE_EXT):$t.clipControlEXT($t.LOWER_LEFT_EXT,$t.NEGATIVE_ONE_TO_ONE_EXT);let Fe=ft;ft=null,this.setClear(Fe)}at=ht},getReversed:function(){return at},setTest:function(ht){ht?lt(n.DEPTH_TEST):Ot(n.DEPTH_TEST)},setMask:function(ht){G!==ht&&!I&&(n.depthMask(ht),G=ht)},setFunc:function(ht){if(at&&(ht=mv[ht]),K!==ht){switch(ht){case tc:n.depthFunc(n.NEVER);break;case ec:n.depthFunc(n.ALWAYS);break;case nc:n.depthFunc(n.LESS);break;case ir:n.depthFunc(n.LEQUAL);break;case ic:n.depthFunc(n.EQUAL);break;case sc:n.depthFunc(n.GEQUAL);break;case rc:n.depthFunc(n.GREATER);break;case ac:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}K=ht}},setLocked:function(ht){I=ht},setClear:function(ht){ft!==ht&&(at&&(ht=1-ht),n.clearDepth(ht),ft=ht)},reset:function(){I=!1,G=null,K=null,ft=null,at=!1}}}function s(){let I=!1,at=null,G=null,K=null,ft=null,ht=null,$t=null,Fe=null,hn=null;return{setTest:function(Me){I||(Me?lt(n.STENCIL_TEST):Ot(n.STENCIL_TEST))},setMask:function(Me){at!==Me&&!I&&(n.stencilMask(Me),at=Me)},setFunc:function(Me,Yn,xi){(G!==Me||K!==Yn||ft!==xi)&&(n.stencilFunc(Me,Yn,xi),G=Me,K=Yn,ft=xi)},setOp:function(Me,Yn,xi){(ht!==Me||$t!==Yn||Fe!==xi)&&(n.stencilOp(Me,Yn,xi),ht=Me,$t=Yn,Fe=xi)},setLocked:function(Me){I=Me},setClear:function(Me){hn!==Me&&(n.clearStencil(Me),hn=Me)},reset:function(){I=!1,at=null,G=null,K=null,ft=null,ht=null,$t=null,Fe=null,hn=null}}}let r=new e,a=new i,o=new s,l=new WeakMap,c=new WeakMap,h={},u={},d=new WeakMap,p=[],g=null,_=!1,m=null,f=null,E=null,w=null,M=null,N=null,A=null,R=new Lt(0,0,0),U=0,b=!1,y=null,C=null,V=null,H=null,X=null,j=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),q=!1,it=0,W=n.getParameter(n.VERSION);W.indexOf("WebGL")!==-1?(it=parseFloat(/^WebGL (\d)/.exec(W)[1]),q=it>=1):W.indexOf("OpenGL ES")!==-1&&(it=parseFloat(/^OpenGL ES (\d)/.exec(W)[1]),q=it>=2);let ot=null,pt={},Pt=n.getParameter(n.SCISSOR_BOX),ee=n.getParameter(n.VIEWPORT),we=new ye().fromArray(Pt),J=new ye().fromArray(ee);function st(I,at,G,K){let ft=new Uint8Array(4),ht=n.createTexture();n.bindTexture(I,ht),n.texParameteri(I,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(I,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let $t=0;$t<G;$t++)I===n.TEXTURE_3D||I===n.TEXTURE_2D_ARRAY?n.texImage3D(at,0,n.RGBA,1,1,K,0,n.RGBA,n.UNSIGNED_BYTE,ft):n.texImage2D(at+$t,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,ft);return ht}let wt={};wt[n.TEXTURE_2D]=st(n.TEXTURE_2D,n.TEXTURE_2D,1),wt[n.TEXTURE_CUBE_MAP]=st(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),wt[n.TEXTURE_2D_ARRAY]=st(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),wt[n.TEXTURE_3D]=st(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),lt(n.DEPTH_TEST),a.setFunc(ir),oe(!1),le(Du),lt(n.CULL_FACE),D($i);function lt(I){h[I]!==!0&&(n.enable(I),h[I]=!0)}function Ot(I){h[I]!==!1&&(n.disable(I),h[I]=!1)}function Yt(I,at){return u[I]!==at?(n.bindFramebuffer(I,at),u[I]=at,I===n.DRAW_FRAMEBUFFER&&(u[n.FRAMEBUFFER]=at),I===n.FRAMEBUFFER&&(u[n.DRAW_FRAMEBUFFER]=at),!0):!1}function ne(I,at){let G=p,K=!1;if(I){G=d.get(at),G===void 0&&(G=[],d.set(at,G));let ft=I.textures;if(G.length!==ft.length||G[0]!==n.COLOR_ATTACHMENT0){for(let ht=0,$t=ft.length;ht<$t;ht++)G[ht]=n.COLOR_ATTACHMENT0+ht;G.length=ft.length,K=!0}}else G[0]!==n.BACK&&(G[0]=n.BACK,K=!0);K&&n.drawBuffers(G)}function ke(I){return g!==I?(n.useProgram(I),g=I,!0):!1}let ue={[_s]:n.FUNC_ADD,[Ip]:n.FUNC_SUBTRACT,[Pp]:n.FUNC_REVERSE_SUBTRACT};ue[Lp]=n.MIN,ue[Dp]=n.MAX;let Oe={[Up]:n.ZERO,[kp]:n.ONE,[Np]:n.SRC_COLOR,[jl]:n.SRC_ALPHA,[Vp]:n.SRC_ALPHA_SATURATE,[zp]:n.DST_COLOR,[Op]:n.DST_ALPHA,[Fp]:n.ONE_MINUS_SRC_COLOR,[Ql]:n.ONE_MINUS_SRC_ALPHA,[Hp]:n.ONE_MINUS_DST_COLOR,[Bp]:n.ONE_MINUS_DST_ALPHA,[Gp]:n.CONSTANT_COLOR,[Wp]:n.ONE_MINUS_CONSTANT_COLOR,[Xp]:n.CONSTANT_ALPHA,[qp]:n.ONE_MINUS_CONSTANT_ALPHA};function D(I,at,G,K,ft,ht,$t,Fe,hn,Me){if(I===$i){_===!0&&(Ot(n.BLEND),_=!1);return}if(_===!1&&(lt(n.BLEND),_=!0),I!==Cp){if(I!==m||Me!==b){if((f!==_s||M!==_s)&&(n.blendEquation(n.FUNC_ADD),f=_s,M=_s),Me)switch(I){case js:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Uu:n.blendFunc(n.ONE,n.ONE);break;case ku:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Nu:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}else switch(I){case js:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Uu:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case ku:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Nu:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",I);break}E=null,w=null,N=null,A=null,R.set(0,0,0),U=0,m=I,b=Me}return}ft=ft||at,ht=ht||G,$t=$t||K,(at!==f||ft!==M)&&(n.blendEquationSeparate(ue[at],ue[ft]),f=at,M=ft),(G!==E||K!==w||ht!==N||$t!==A)&&(n.blendFuncSeparate(Oe[G],Oe[K],Oe[ht],Oe[$t]),E=G,w=K,N=ht,A=$t),(Fe.equals(R)===!1||hn!==U)&&(n.blendColor(Fe.r,Fe.g,Fe.b,hn),R.copy(Fe),U=hn),m=I,b=!1}function Vn(I,at){I.side===mn?Ot(n.CULL_FACE):lt(n.CULL_FACE);let G=I.side===je;at&&(G=!G),oe(G),I.blending===js&&I.transparent===!1?D($i):D(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),a.setFunc(I.depthFunc),a.setTest(I.depthTest),a.setMask(I.depthWrite),r.setMask(I.colorWrite);let K=I.stencilWrite;o.setTest(K),K&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),Re(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?lt(n.SAMPLE_ALPHA_TO_COVERAGE):Ot(n.SAMPLE_ALPHA_TO_COVERAGE)}function oe(I){y!==I&&(I?n.frontFace(n.CW):n.frontFace(n.CCW),y=I)}function le(I){I!==Ap?(lt(n.CULL_FACE),I!==C&&(I===Du?n.cullFace(n.BACK):I===Rp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):Ot(n.CULL_FACE),C=I}function kt(I){I!==V&&(q&&n.lineWidth(I),V=I)}function Re(I,at,G){I?(lt(n.POLYGON_OFFSET_FILL),(H!==at||X!==G)&&(n.polygonOffset(at,G),H=at,X=G)):Ot(n.POLYGON_OFFSET_FILL)}function Ut(I){I?lt(n.SCISSOR_TEST):Ot(n.SCISSOR_TEST)}function S(I){I===void 0&&(I=n.TEXTURE0+j-1),ot!==I&&(n.activeTexture(I),ot=I)}function x(I,at,G){G===void 0&&(ot===null?G=n.TEXTURE0+j-1:G=ot);let K=pt[G];K===void 0&&(K={type:void 0,texture:void 0},pt[G]=K),(K.type!==I||K.texture!==at)&&(ot!==G&&(n.activeTexture(G),ot=G),n.bindTexture(I,at||wt[I]),K.type=I,K.texture=at)}function F(){let I=pt[ot];I!==void 0&&I.type!==void 0&&(n.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function $(){try{n.compressedTexImage2D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function tt(){try{n.compressedTexImage3D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Y(){try{n.texSubImage2D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Et(){try{n.texSubImage3D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function ct(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function mt(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function fe(){try{n.texStorage2D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function et(){try{n.texStorage3D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function gt(){try{n.texImage2D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Nt(){try{n.texImage3D.apply(n,arguments)}catch(I){console.error("THREE.WebGLState:",I)}}function Vt(I){we.equals(I)===!1&&(n.scissor(I.x,I.y,I.z,I.w),we.copy(I))}function xt(I){J.equals(I)===!1&&(n.viewport(I.x,I.y,I.z,I.w),J.copy(I))}function ce(I,at){let G=c.get(at);G===void 0&&(G=new WeakMap,c.set(at,G));let K=G.get(I);K===void 0&&(K=n.getUniformBlockIndex(at,I.name),G.set(I,K))}function jt(I,at){let K=c.get(at).get(I);l.get(at)!==K&&(n.uniformBlockBinding(at,K,I.__bindingPointIndex),l.set(at,K))}function Te(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),a.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},ot=null,pt={},u={},d=new WeakMap,p=[],g=null,_=!1,m=null,f=null,E=null,w=null,M=null,N=null,A=null,R=new Lt(0,0,0),U=0,b=!1,y=null,C=null,V=null,H=null,X=null,we.set(0,0,n.canvas.width,n.canvas.height),J.set(0,0,n.canvas.width,n.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:lt,disable:Ot,bindFramebuffer:Yt,drawBuffers:ne,useProgram:ke,setBlending:D,setMaterial:Vn,setFlipSided:oe,setCullFace:le,setLineWidth:kt,setPolygonOffset:Re,setScissorTest:Ut,activeTexture:S,bindTexture:x,unbindTexture:F,compressedTexImage2D:$,compressedTexImage3D:tt,texImage2D:gt,texImage3D:Nt,updateUBOMapping:ce,uniformBlockBinding:jt,texStorage2D:fe,texStorage3D:et,texSubImage2D:Y,texSubImage3D:Et,compressedTexSubImage2D:ct,compressedTexSubImage3D:mt,scissor:Vt,viewport:xt,reset:Te}}function Uf(n,t,e,i){let s=xv(i);switch(e){case Kf:return n*t;case Qf:return n*t;case td:return n*t*2;case sa:return n*t/s.components*s.byteLength;case vh:return n*t/s.components*s.byteLength;case ed:return n*t*2/s.components*s.byteLength;case yh:return n*t*2/s.components*s.byteLength;case jf:return n*t*3/s.components*s.byteLength;case jn:return n*t*4/s.components*s.byteLength;case Mh:return n*t*4/s.components*s.byteLength;case fo:case po:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case mo:case go:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case uc:case dc:return Math.max(n,16)*Math.max(t,8)/4;case hc:case fc:return Math.max(n,8)*Math.max(t,8)/2;case pc:case mc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case gc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case xc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case _c:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case vc:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case yc:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case Mc:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case bc:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case Sc:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case wc:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case Ec:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case Tc:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case Ac:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case Rc:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case Cc:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case Ic:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case xo:case Pc:case Lc:return Math.ceil(n/4)*Math.ceil(t/4)*16;case nd:case Dc:return Math.ceil(n/4)*Math.ceil(t/4)*8;case Uc:case kc:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function xv(n){switch(n){case Qn:case Zf:return{byteLength:1,components:1};case qr:case Jf:case ia:return{byteLength:2,components:1};case xh:case _h:return{byteLength:2,components:4};case Ms:case gh:case hi:return{byteLength:4,components:1};case $f:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}function _v(n,t,e,i,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new se,h=new WeakMap,u,d=new WeakMap,p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(S,x){return p?new OffscreenCanvas(S,x):yo("canvas")}function _(S,x,F){let $=1,tt=Ut(S);if((tt.width>F||tt.height>F)&&($=F/Math.max(tt.width,tt.height)),$<1)if(typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&S instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&S instanceof ImageBitmap||typeof VideoFrame<"u"&&S instanceof VideoFrame){let Y=Math.floor($*tt.width),Et=Math.floor($*tt.height);u===void 0&&(u=g(Y,Et));let ct=x?g(Y,Et):u;return ct.width=Y,ct.height=Et,ct.getContext("2d").drawImage(S,0,0,Y,Et),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+tt.width+"x"+tt.height+") to ("+Y+"x"+Et+")."),ct}else return"data"in S&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+tt.width+"x"+tt.height+")."),S;return S}function m(S){return S.generateMipmaps}function f(S){n.generateMipmap(S)}function E(S){return S.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:S.isWebGL3DRenderTarget?n.TEXTURE_3D:S.isWebGLArrayRenderTarget||S.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function w(S,x,F,$,tt=!1){if(S!==null){if(n[S]!==void 0)return n[S];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+S+"'")}let Y=x;if(x===n.RED&&(F===n.FLOAT&&(Y=n.R32F),F===n.HALF_FLOAT&&(Y=n.R16F),F===n.UNSIGNED_BYTE&&(Y=n.R8)),x===n.RED_INTEGER&&(F===n.UNSIGNED_BYTE&&(Y=n.R8UI),F===n.UNSIGNED_SHORT&&(Y=n.R16UI),F===n.UNSIGNED_INT&&(Y=n.R32UI),F===n.BYTE&&(Y=n.R8I),F===n.SHORT&&(Y=n.R16I),F===n.INT&&(Y=n.R32I)),x===n.RG&&(F===n.FLOAT&&(Y=n.RG32F),F===n.HALF_FLOAT&&(Y=n.RG16F),F===n.UNSIGNED_BYTE&&(Y=n.RG8)),x===n.RG_INTEGER&&(F===n.UNSIGNED_BYTE&&(Y=n.RG8UI),F===n.UNSIGNED_SHORT&&(Y=n.RG16UI),F===n.UNSIGNED_INT&&(Y=n.RG32UI),F===n.BYTE&&(Y=n.RG8I),F===n.SHORT&&(Y=n.RG16I),F===n.INT&&(Y=n.RG32I)),x===n.RGB_INTEGER&&(F===n.UNSIGNED_BYTE&&(Y=n.RGB8UI),F===n.UNSIGNED_SHORT&&(Y=n.RGB16UI),F===n.UNSIGNED_INT&&(Y=n.RGB32UI),F===n.BYTE&&(Y=n.RGB8I),F===n.SHORT&&(Y=n.RGB16I),F===n.INT&&(Y=n.RGB32I)),x===n.RGBA_INTEGER&&(F===n.UNSIGNED_BYTE&&(Y=n.RGBA8UI),F===n.UNSIGNED_SHORT&&(Y=n.RGBA16UI),F===n.UNSIGNED_INT&&(Y=n.RGBA32UI),F===n.BYTE&&(Y=n.RGBA8I),F===n.SHORT&&(Y=n.RGBA16I),F===n.INT&&(Y=n.RGBA32I)),x===n.RGB&&F===n.UNSIGNED_INT_5_9_9_9_REV&&(Y=n.RGB9_E5),x===n.RGBA){let Et=tt?Wo:de.getTransfer($);F===n.FLOAT&&(Y=n.RGBA32F),F===n.HALF_FLOAT&&(Y=n.RGBA16F),F===n.UNSIGNED_BYTE&&(Y=Et===Se?n.SRGB8_ALPHA8:n.RGBA8),F===n.UNSIGNED_SHORT_4_4_4_4&&(Y=n.RGBA4),F===n.UNSIGNED_SHORT_5_5_5_1&&(Y=n.RGB5_A1)}return(Y===n.R16F||Y===n.R32F||Y===n.RG16F||Y===n.RG32F||Y===n.RGBA16F||Y===n.RGBA32F)&&t.get("EXT_color_buffer_float"),Y}function M(S,x){let F;return S?x===null||x===Ms||x===ar?F=n.DEPTH24_STENCIL8:x===hi?F=n.DEPTH32F_STENCIL8:x===qr&&(F=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):x===null||x===Ms||x===ar?F=n.DEPTH_COMPONENT24:x===hi?F=n.DEPTH_COMPONENT32F:x===qr&&(F=n.DEPTH_COMPONENT16),F}function N(S,x){return m(S)===!0||S.isFramebufferTexture&&S.minFilter!==sn&&S.minFilter!==ci?Math.log2(Math.max(x.width,x.height))+1:S.mipmaps!==void 0&&S.mipmaps.length>0?S.mipmaps.length:S.isCompressedTexture&&Array.isArray(S.image)?x.mipmaps.length:1}function A(S){let x=S.target;x.removeEventListener("dispose",A),U(x),x.isVideoTexture&&h.delete(x)}function R(S){let x=S.target;x.removeEventListener("dispose",R),y(x)}function U(S){let x=i.get(S);if(x.__webglInit===void 0)return;let F=S.source,$=d.get(F);if($){let tt=$[x.__cacheKey];tt.usedTimes--,tt.usedTimes===0&&b(S),Object.keys($).length===0&&d.delete(F)}i.remove(S)}function b(S){let x=i.get(S);n.deleteTexture(x.__webglTexture);let F=S.source,$=d.get(F);delete $[x.__cacheKey],a.memory.textures--}function y(S){let x=i.get(S);if(S.depthTexture&&(S.depthTexture.dispose(),i.remove(S.depthTexture)),S.isWebGLCubeRenderTarget)for(let $=0;$<6;$++){if(Array.isArray(x.__webglFramebuffer[$]))for(let tt=0;tt<x.__webglFramebuffer[$].length;tt++)n.deleteFramebuffer(x.__webglFramebuffer[$][tt]);else n.deleteFramebuffer(x.__webglFramebuffer[$]);x.__webglDepthbuffer&&n.deleteRenderbuffer(x.__webglDepthbuffer[$])}else{if(Array.isArray(x.__webglFramebuffer))for(let $=0;$<x.__webglFramebuffer.length;$++)n.deleteFramebuffer(x.__webglFramebuffer[$]);else n.deleteFramebuffer(x.__webglFramebuffer);if(x.__webglDepthbuffer&&n.deleteRenderbuffer(x.__webglDepthbuffer),x.__webglMultisampledFramebuffer&&n.deleteFramebuffer(x.__webglMultisampledFramebuffer),x.__webglColorRenderbuffer)for(let $=0;$<x.__webglColorRenderbuffer.length;$++)x.__webglColorRenderbuffer[$]&&n.deleteRenderbuffer(x.__webglColorRenderbuffer[$]);x.__webglDepthRenderbuffer&&n.deleteRenderbuffer(x.__webglDepthRenderbuffer)}let F=S.textures;for(let $=0,tt=F.length;$<tt;$++){let Y=i.get(F[$]);Y.__webglTexture&&(n.deleteTexture(Y.__webglTexture),a.memory.textures--),i.remove(F[$])}i.remove(S)}let C=0;function V(){C=0}function H(){let S=C;return S>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+S+" texture units while this GPU supports only "+s.maxTextures),C+=1,S}function X(S){let x=[];return x.push(S.wrapS),x.push(S.wrapT),x.push(S.wrapR||0),x.push(S.magFilter),x.push(S.minFilter),x.push(S.anisotropy),x.push(S.internalFormat),x.push(S.format),x.push(S.type),x.push(S.generateMipmaps),x.push(S.premultiplyAlpha),x.push(S.flipY),x.push(S.unpackAlignment),x.push(S.colorSpace),x.join()}function j(S,x){let F=i.get(S);if(S.isVideoTexture&&kt(S),S.isRenderTargetTexture===!1&&S.version>0&&F.__version!==S.version){let $=S.image;if($===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if($.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{J(F,S,x);return}}e.bindTexture(n.TEXTURE_2D,F.__webglTexture,n.TEXTURE0+x)}function q(S,x){let F=i.get(S);if(S.version>0&&F.__version!==S.version){J(F,S,x);return}e.bindTexture(n.TEXTURE_2D_ARRAY,F.__webglTexture,n.TEXTURE0+x)}function it(S,x){let F=i.get(S);if(S.version>0&&F.__version!==S.version){J(F,S,x);return}e.bindTexture(n.TEXTURE_3D,F.__webglTexture,n.TEXTURE0+x)}function W(S,x){let F=i.get(S);if(S.version>0&&F.__version!==S.version){st(F,S,x);return}e.bindTexture(n.TEXTURE_CUBE_MAP,F.__webglTexture,n.TEXTURE0+x)}let ot={[Xr]:n.REPEAT,[ys]:n.CLAMP_TO_EDGE,[cc]:n.MIRRORED_REPEAT},pt={[sn]:n.NEAREST,[nm]:n.NEAREST_MIPMAP_NEAREST,[Oa]:n.NEAREST_MIPMAP_LINEAR,[ci]:n.LINEAR,[yl]:n.LINEAR_MIPMAP_NEAREST,[Ti]:n.LINEAR_MIPMAP_LINEAR},Pt={[am]:n.NEVER,[fm]:n.ALWAYS,[om]:n.LESS,[sd]:n.LEQUAL,[lm]:n.EQUAL,[um]:n.GEQUAL,[cm]:n.GREATER,[hm]:n.NOTEQUAL};function ee(S,x){if(x.type===hi&&t.has("OES_texture_float_linear")===!1&&(x.magFilter===ci||x.magFilter===yl||x.magFilter===Oa||x.magFilter===Ti||x.minFilter===ci||x.minFilter===yl||x.minFilter===Oa||x.minFilter===Ti)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(S,n.TEXTURE_WRAP_S,ot[x.wrapS]),n.texParameteri(S,n.TEXTURE_WRAP_T,ot[x.wrapT]),(S===n.TEXTURE_3D||S===n.TEXTURE_2D_ARRAY)&&n.texParameteri(S,n.TEXTURE_WRAP_R,ot[x.wrapR]),n.texParameteri(S,n.TEXTURE_MAG_FILTER,pt[x.magFilter]),n.texParameteri(S,n.TEXTURE_MIN_FILTER,pt[x.minFilter]),x.compareFunction&&(n.texParameteri(S,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(S,n.TEXTURE_COMPARE_FUNC,Pt[x.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(x.magFilter===sn||x.minFilter!==Oa&&x.minFilter!==Ti||x.type===hi&&t.has("OES_texture_float_linear")===!1)return;if(x.anisotropy>1||i.get(x).__currentAnisotropy){let F=t.get("EXT_texture_filter_anisotropic");n.texParameterf(S,F.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(x.anisotropy,s.getMaxAnisotropy())),i.get(x).__currentAnisotropy=x.anisotropy}}}function we(S,x){let F=!1;S.__webglInit===void 0&&(S.__webglInit=!0,x.addEventListener("dispose",A));let $=x.source,tt=d.get($);tt===void 0&&(tt={},d.set($,tt));let Y=X(x);if(Y!==S.__cacheKey){tt[Y]===void 0&&(tt[Y]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,F=!0),tt[Y].usedTimes++;let Et=tt[S.__cacheKey];Et!==void 0&&(tt[S.__cacheKey].usedTimes--,Et.usedTimes===0&&b(x)),S.__cacheKey=Y,S.__webglTexture=tt[Y].texture}return F}function J(S,x,F){let $=n.TEXTURE_2D;(x.isDataArrayTexture||x.isCompressedArrayTexture)&&($=n.TEXTURE_2D_ARRAY),x.isData3DTexture&&($=n.TEXTURE_3D);let tt=we(S,x),Y=x.source;e.bindTexture($,S.__webglTexture,n.TEXTURE0+F);let Et=i.get(Y);if(Y.version!==Et.__version||tt===!0){e.activeTexture(n.TEXTURE0+F);let ct=de.getPrimaries(de.workingColorSpace),mt=x.colorSpace===li?null:de.getPrimaries(x.colorSpace),fe=x.colorSpace===li||ct===mt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,x.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,x.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,fe);let et=_(x.image,!1,s.maxTextureSize);et=Re(x,et);let gt=r.convert(x.format,x.colorSpace),Nt=r.convert(x.type),Vt=w(x.internalFormat,gt,Nt,x.colorSpace,x.isVideoTexture);ee($,x);let xt,ce=x.mipmaps,jt=x.isVideoTexture!==!0,Te=Et.__version===void 0||tt===!0,I=Y.dataReady,at=N(x,et);if(x.isDepthTexture)Vt=M(x.format===or,x.type),Te&&(jt?e.texStorage2D(n.TEXTURE_2D,1,Vt,et.width,et.height):e.texImage2D(n.TEXTURE_2D,0,Vt,et.width,et.height,0,gt,Nt,null));else if(x.isDataTexture)if(ce.length>0){jt&&Te&&e.texStorage2D(n.TEXTURE_2D,at,Vt,ce[0].width,ce[0].height);for(let G=0,K=ce.length;G<K;G++)xt=ce[G],jt?I&&e.texSubImage2D(n.TEXTURE_2D,G,0,0,xt.width,xt.height,gt,Nt,xt.data):e.texImage2D(n.TEXTURE_2D,G,Vt,xt.width,xt.height,0,gt,Nt,xt.data);x.generateMipmaps=!1}else jt?(Te&&e.texStorage2D(n.TEXTURE_2D,at,Vt,et.width,et.height),I&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,et.width,et.height,gt,Nt,et.data)):e.texImage2D(n.TEXTURE_2D,0,Vt,et.width,et.height,0,gt,Nt,et.data);else if(x.isCompressedTexture)if(x.isCompressedArrayTexture){jt&&Te&&e.texStorage3D(n.TEXTURE_2D_ARRAY,at,Vt,ce[0].width,ce[0].height,et.depth);for(let G=0,K=ce.length;G<K;G++)if(xt=ce[G],x.format!==jn)if(gt!==null)if(jt){if(I)if(x.layerUpdates.size>0){let ft=Uf(xt.width,xt.height,x.format,x.type);for(let ht of x.layerUpdates){let $t=xt.data.subarray(ht*ft/xt.data.BYTES_PER_ELEMENT,(ht+1)*ft/xt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,G,0,0,ht,xt.width,xt.height,1,gt,$t)}x.clearLayerUpdates()}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,G,0,0,0,xt.width,xt.height,et.depth,gt,xt.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,G,Vt,xt.width,xt.height,et.depth,0,xt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else jt?I&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,G,0,0,0,xt.width,xt.height,et.depth,gt,Nt,xt.data):e.texImage3D(n.TEXTURE_2D_ARRAY,G,Vt,xt.width,xt.height,et.depth,0,gt,Nt,xt.data)}else{jt&&Te&&e.texStorage2D(n.TEXTURE_2D,at,Vt,ce[0].width,ce[0].height);for(let G=0,K=ce.length;G<K;G++)xt=ce[G],x.format!==jn?gt!==null?jt?I&&e.compressedTexSubImage2D(n.TEXTURE_2D,G,0,0,xt.width,xt.height,gt,xt.data):e.compressedTexImage2D(n.TEXTURE_2D,G,Vt,xt.width,xt.height,0,xt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):jt?I&&e.texSubImage2D(n.TEXTURE_2D,G,0,0,xt.width,xt.height,gt,Nt,xt.data):e.texImage2D(n.TEXTURE_2D,G,Vt,xt.width,xt.height,0,gt,Nt,xt.data)}else if(x.isDataArrayTexture)if(jt){if(Te&&e.texStorage3D(n.TEXTURE_2D_ARRAY,at,Vt,et.width,et.height,et.depth),I)if(x.layerUpdates.size>0){let G=Uf(et.width,et.height,x.format,x.type);for(let K of x.layerUpdates){let ft=et.data.subarray(K*G/et.data.BYTES_PER_ELEMENT,(K+1)*G/et.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,K,et.width,et.height,1,gt,Nt,ft)}x.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,et.width,et.height,et.depth,gt,Nt,et.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,Vt,et.width,et.height,et.depth,0,gt,Nt,et.data);else if(x.isData3DTexture)jt?(Te&&e.texStorage3D(n.TEXTURE_3D,at,Vt,et.width,et.height,et.depth),I&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,et.width,et.height,et.depth,gt,Nt,et.data)):e.texImage3D(n.TEXTURE_3D,0,Vt,et.width,et.height,et.depth,0,gt,Nt,et.data);else if(x.isFramebufferTexture){if(Te)if(jt)e.texStorage2D(n.TEXTURE_2D,at,Vt,et.width,et.height);else{let G=et.width,K=et.height;for(let ft=0;ft<at;ft++)e.texImage2D(n.TEXTURE_2D,ft,Vt,G,K,0,gt,Nt,null),G>>=1,K>>=1}}else if(ce.length>0){if(jt&&Te){let G=Ut(ce[0]);e.texStorage2D(n.TEXTURE_2D,at,Vt,G.width,G.height)}for(let G=0,K=ce.length;G<K;G++)xt=ce[G],jt?I&&e.texSubImage2D(n.TEXTURE_2D,G,0,0,gt,Nt,xt):e.texImage2D(n.TEXTURE_2D,G,Vt,gt,Nt,xt);x.generateMipmaps=!1}else if(jt){if(Te){let G=Ut(et);e.texStorage2D(n.TEXTURE_2D,at,Vt,G.width,G.height)}I&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,gt,Nt,et)}else e.texImage2D(n.TEXTURE_2D,0,Vt,gt,Nt,et);m(x)&&f($),Et.__version=Y.version,x.onUpdate&&x.onUpdate(x)}S.__version=x.version}function st(S,x,F){if(x.image.length!==6)return;let $=we(S,x),tt=x.source;e.bindTexture(n.TEXTURE_CUBE_MAP,S.__webglTexture,n.TEXTURE0+F);let Y=i.get(tt);if(tt.version!==Y.__version||$===!0){e.activeTexture(n.TEXTURE0+F);let Et=de.getPrimaries(de.workingColorSpace),ct=x.colorSpace===li?null:de.getPrimaries(x.colorSpace),mt=x.colorSpace===li||Et===ct?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,x.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,x.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,mt);let fe=x.isCompressedTexture||x.image[0].isCompressedTexture,et=x.image[0]&&x.image[0].isDataTexture,gt=[];for(let K=0;K<6;K++)!fe&&!et?gt[K]=_(x.image[K],!0,s.maxCubemapSize):gt[K]=et?x.image[K].image:x.image[K],gt[K]=Re(x,gt[K]);let Nt=gt[0],Vt=r.convert(x.format,x.colorSpace),xt=r.convert(x.type),ce=w(x.internalFormat,Vt,xt,x.colorSpace),jt=x.isVideoTexture!==!0,Te=Y.__version===void 0||$===!0,I=tt.dataReady,at=N(x,Nt);ee(n.TEXTURE_CUBE_MAP,x);let G;if(fe){jt&&Te&&e.texStorage2D(n.TEXTURE_CUBE_MAP,at,ce,Nt.width,Nt.height);for(let K=0;K<6;K++){G=gt[K].mipmaps;for(let ft=0;ft<G.length;ft++){let ht=G[ft];x.format!==jn?Vt!==null?jt?I&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft,0,0,ht.width,ht.height,Vt,ht.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft,ce,ht.width,ht.height,0,ht.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):jt?I&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft,0,0,ht.width,ht.height,Vt,xt,ht.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft,ce,ht.width,ht.height,0,Vt,xt,ht.data)}}}else{if(G=x.mipmaps,jt&&Te){G.length>0&&at++;let K=Ut(gt[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,at,ce,K.width,K.height)}for(let K=0;K<6;K++)if(et){jt?I&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,gt[K].width,gt[K].height,Vt,xt,gt[K].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,ce,gt[K].width,gt[K].height,0,Vt,xt,gt[K].data);for(let ft=0;ft<G.length;ft++){let $t=G[ft].image[K].image;jt?I&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft+1,0,0,$t.width,$t.height,Vt,xt,$t.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft+1,ce,$t.width,$t.height,0,Vt,xt,$t.data)}}else{jt?I&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,Vt,xt,gt[K]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,ce,Vt,xt,gt[K]);for(let ft=0;ft<G.length;ft++){let ht=G[ft];jt?I&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft+1,0,0,Vt,xt,ht.image[K]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,ft+1,ce,Vt,xt,ht.image[K])}}}m(x)&&f(n.TEXTURE_CUBE_MAP),Y.__version=tt.version,x.onUpdate&&x.onUpdate(x)}S.__version=x.version}function wt(S,x,F,$,tt,Y){let Et=r.convert(F.format,F.colorSpace),ct=r.convert(F.type),mt=w(F.internalFormat,Et,ct,F.colorSpace),fe=i.get(x),et=i.get(F);if(et.__renderTarget=x,!fe.__hasExternalTextures){let gt=Math.max(1,x.width>>Y),Nt=Math.max(1,x.height>>Y);tt===n.TEXTURE_3D||tt===n.TEXTURE_2D_ARRAY?e.texImage3D(tt,Y,mt,gt,Nt,x.depth,0,Et,ct,null):e.texImage2D(tt,Y,mt,gt,Nt,0,Et,ct,null)}e.bindFramebuffer(n.FRAMEBUFFER,S),le(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,$,tt,et.__webglTexture,0,oe(x)):(tt===n.TEXTURE_2D||tt>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&tt<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,$,tt,et.__webglTexture,Y),e.bindFramebuffer(n.FRAMEBUFFER,null)}function lt(S,x,F){if(n.bindRenderbuffer(n.RENDERBUFFER,S),x.depthBuffer){let $=x.depthTexture,tt=$&&$.isDepthTexture?$.type:null,Y=M(x.stencilBuffer,tt),Et=x.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ct=oe(x);le(x)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ct,Y,x.width,x.height):F?n.renderbufferStorageMultisample(n.RENDERBUFFER,ct,Y,x.width,x.height):n.renderbufferStorage(n.RENDERBUFFER,Y,x.width,x.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Et,n.RENDERBUFFER,S)}else{let $=x.textures;for(let tt=0;tt<$.length;tt++){let Y=$[tt],Et=r.convert(Y.format,Y.colorSpace),ct=r.convert(Y.type),mt=w(Y.internalFormat,Et,ct,Y.colorSpace),fe=oe(x);F&&le(x)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,fe,mt,x.width,x.height):le(x)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,fe,mt,x.width,x.height):n.renderbufferStorage(n.RENDERBUFFER,mt,x.width,x.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function Ot(S,x){if(x&&x.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(n.FRAMEBUFFER,S),!(x.depthTexture&&x.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let $=i.get(x.depthTexture);$.__renderTarget=x,(!$.__webglTexture||x.depthTexture.image.width!==x.width||x.depthTexture.image.height!==x.height)&&(x.depthTexture.image.width=x.width,x.depthTexture.image.height=x.height,x.depthTexture.needsUpdate=!0),j(x.depthTexture,0);let tt=$.__webglTexture,Y=oe(x);if(x.depthTexture.format===Qs)le(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,tt,0,Y):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,tt,0);else if(x.depthTexture.format===or)le(x)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,tt,0,Y):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,tt,0);else throw new Error("Unknown depthTexture format")}function Yt(S){let x=i.get(S),F=S.isWebGLCubeRenderTarget===!0;if(x.__boundDepthTexture!==S.depthTexture){let $=S.depthTexture;if(x.__depthDisposeCallback&&x.__depthDisposeCallback(),$){let tt=()=>{delete x.__boundDepthTexture,delete x.__depthDisposeCallback,$.removeEventListener("dispose",tt)};$.addEventListener("dispose",tt),x.__depthDisposeCallback=tt}x.__boundDepthTexture=$}if(S.depthTexture&&!x.__autoAllocateDepthBuffer){if(F)throw new Error("target.depthTexture not supported in Cube render targets");Ot(x.__webglFramebuffer,S)}else if(F){x.__webglDepthbuffer=[];for(let $=0;$<6;$++)if(e.bindFramebuffer(n.FRAMEBUFFER,x.__webglFramebuffer[$]),x.__webglDepthbuffer[$]===void 0)x.__webglDepthbuffer[$]=n.createRenderbuffer(),lt(x.__webglDepthbuffer[$],S,!1);else{let tt=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Y=x.__webglDepthbuffer[$];n.bindRenderbuffer(n.RENDERBUFFER,Y),n.framebufferRenderbuffer(n.FRAMEBUFFER,tt,n.RENDERBUFFER,Y)}}else if(e.bindFramebuffer(n.FRAMEBUFFER,x.__webglFramebuffer),x.__webglDepthbuffer===void 0)x.__webglDepthbuffer=n.createRenderbuffer(),lt(x.__webglDepthbuffer,S,!1);else{let $=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,tt=x.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,tt),n.framebufferRenderbuffer(n.FRAMEBUFFER,$,n.RENDERBUFFER,tt)}e.bindFramebuffer(n.FRAMEBUFFER,null)}function ne(S,x,F){let $=i.get(S);x!==void 0&&wt($.__webglFramebuffer,S,S.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),F!==void 0&&Yt(S)}function ke(S){let x=S.texture,F=i.get(S),$=i.get(x);S.addEventListener("dispose",R);let tt=S.textures,Y=S.isWebGLCubeRenderTarget===!0,Et=tt.length>1;if(Et||($.__webglTexture===void 0&&($.__webglTexture=n.createTexture()),$.__version=x.version,a.memory.textures++),Y){F.__webglFramebuffer=[];for(let ct=0;ct<6;ct++)if(x.mipmaps&&x.mipmaps.length>0){F.__webglFramebuffer[ct]=[];for(let mt=0;mt<x.mipmaps.length;mt++)F.__webglFramebuffer[ct][mt]=n.createFramebuffer()}else F.__webglFramebuffer[ct]=n.createFramebuffer()}else{if(x.mipmaps&&x.mipmaps.length>0){F.__webglFramebuffer=[];for(let ct=0;ct<x.mipmaps.length;ct++)F.__webglFramebuffer[ct]=n.createFramebuffer()}else F.__webglFramebuffer=n.createFramebuffer();if(Et)for(let ct=0,mt=tt.length;ct<mt;ct++){let fe=i.get(tt[ct]);fe.__webglTexture===void 0&&(fe.__webglTexture=n.createTexture(),a.memory.textures++)}if(S.samples>0&&le(S)===!1){F.__webglMultisampledFramebuffer=n.createFramebuffer(),F.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,F.__webglMultisampledFramebuffer);for(let ct=0;ct<tt.length;ct++){let mt=tt[ct];F.__webglColorRenderbuffer[ct]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,F.__webglColorRenderbuffer[ct]);let fe=r.convert(mt.format,mt.colorSpace),et=r.convert(mt.type),gt=w(mt.internalFormat,fe,et,mt.colorSpace,S.isXRRenderTarget===!0),Nt=oe(S);n.renderbufferStorageMultisample(n.RENDERBUFFER,Nt,gt,S.width,S.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ct,n.RENDERBUFFER,F.__webglColorRenderbuffer[ct])}n.bindRenderbuffer(n.RENDERBUFFER,null),S.depthBuffer&&(F.__webglDepthRenderbuffer=n.createRenderbuffer(),lt(F.__webglDepthRenderbuffer,S,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(Y){e.bindTexture(n.TEXTURE_CUBE_MAP,$.__webglTexture),ee(n.TEXTURE_CUBE_MAP,x);for(let ct=0;ct<6;ct++)if(x.mipmaps&&x.mipmaps.length>0)for(let mt=0;mt<x.mipmaps.length;mt++)wt(F.__webglFramebuffer[ct][mt],S,x,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,mt);else wt(F.__webglFramebuffer[ct],S,x,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0);m(x)&&f(n.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Et){for(let ct=0,mt=tt.length;ct<mt;ct++){let fe=tt[ct],et=i.get(fe);e.bindTexture(n.TEXTURE_2D,et.__webglTexture),ee(n.TEXTURE_2D,fe),wt(F.__webglFramebuffer,S,fe,n.COLOR_ATTACHMENT0+ct,n.TEXTURE_2D,0),m(fe)&&f(n.TEXTURE_2D)}e.unbindTexture()}else{let ct=n.TEXTURE_2D;if((S.isWebGL3DRenderTarget||S.isWebGLArrayRenderTarget)&&(ct=S.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(ct,$.__webglTexture),ee(ct,x),x.mipmaps&&x.mipmaps.length>0)for(let mt=0;mt<x.mipmaps.length;mt++)wt(F.__webglFramebuffer[mt],S,x,n.COLOR_ATTACHMENT0,ct,mt);else wt(F.__webglFramebuffer,S,x,n.COLOR_ATTACHMENT0,ct,0);m(x)&&f(ct),e.unbindTexture()}S.depthBuffer&&Yt(S)}function ue(S){let x=S.textures;for(let F=0,$=x.length;F<$;F++){let tt=x[F];if(m(tt)){let Y=E(S),Et=i.get(tt).__webglTexture;e.bindTexture(Y,Et),f(Y),e.unbindTexture()}}}let Oe=[],D=[];function Vn(S){if(S.samples>0){if(le(S)===!1){let x=S.textures,F=S.width,$=S.height,tt=n.COLOR_BUFFER_BIT,Y=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Et=i.get(S),ct=x.length>1;if(ct)for(let mt=0;mt<x.length;mt++)e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+mt,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+mt,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,Et.__webglMultisampledFramebuffer),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Et.__webglFramebuffer);for(let mt=0;mt<x.length;mt++){if(S.resolveDepthBuffer&&(S.depthBuffer&&(tt|=n.DEPTH_BUFFER_BIT),S.stencilBuffer&&S.resolveStencilBuffer&&(tt|=n.STENCIL_BUFFER_BIT)),ct){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Et.__webglColorRenderbuffer[mt]);let fe=i.get(x[mt]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,fe,0)}n.blitFramebuffer(0,0,F,$,0,0,F,$,tt,n.NEAREST),l===!0&&(Oe.length=0,D.length=0,Oe.push(n.COLOR_ATTACHMENT0+mt),S.depthBuffer&&S.resolveDepthBuffer===!1&&(Oe.push(Y),D.push(Y),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,D)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Oe))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),ct)for(let mt=0;mt<x.length;mt++){e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+mt,n.RENDERBUFFER,Et.__webglColorRenderbuffer[mt]);let fe=i.get(x[mt]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,Et.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+mt,n.TEXTURE_2D,fe,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Et.__webglMultisampledFramebuffer)}else if(S.depthBuffer&&S.resolveDepthBuffer===!1&&l){let x=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[x])}}}function oe(S){return Math.min(s.maxSamples,S.samples)}function le(S){let x=i.get(S);return S.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&x.__useRenderToTexture!==!1}function kt(S){let x=a.render.frame;h.get(S)!==x&&(h.set(S,x),S.update())}function Re(S,x){let F=S.colorSpace,$=S.format,tt=S.type;return S.isCompressedTexture===!0||S.isVideoTexture===!0||F!==dr&&F!==li&&(de.getTransfer(F)===Se?($!==jn||tt!==Qn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",F)),x}function Ut(S){return typeof HTMLImageElement<"u"&&S instanceof HTMLImageElement?(c.width=S.naturalWidth||S.width,c.height=S.naturalHeight||S.height):typeof VideoFrame<"u"&&S instanceof VideoFrame?(c.width=S.displayWidth,c.height=S.displayHeight):(c.width=S.width,c.height=S.height),c}this.allocateTextureUnit=H,this.resetTextureUnits=V,this.setTexture2D=j,this.setTexture2DArray=q,this.setTexture3D=it,this.setTextureCube=W,this.rebindTextures=ne,this.setupRenderTarget=ke,this.updateRenderTargetMipmap=ue,this.updateMultisampleRenderTarget=Vn,this.setupDepthRenderbuffer=Yt,this.setupFrameBufferTexture=wt,this.useMultisampledRTT=le}function vv(n,t){function e(i,s=li){let r,a=de.getTransfer(s);if(i===Qn)return n.UNSIGNED_BYTE;if(i===xh)return n.UNSIGNED_SHORT_4_4_4_4;if(i===_h)return n.UNSIGNED_SHORT_5_5_5_1;if(i===$f)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Zf)return n.BYTE;if(i===Jf)return n.SHORT;if(i===qr)return n.UNSIGNED_SHORT;if(i===gh)return n.INT;if(i===Ms)return n.UNSIGNED_INT;if(i===hi)return n.FLOAT;if(i===ia)return n.HALF_FLOAT;if(i===Kf)return n.ALPHA;if(i===jf)return n.RGB;if(i===jn)return n.RGBA;if(i===Qf)return n.LUMINANCE;if(i===td)return n.LUMINANCE_ALPHA;if(i===Qs)return n.DEPTH_COMPONENT;if(i===or)return n.DEPTH_STENCIL;if(i===sa)return n.RED;if(i===vh)return n.RED_INTEGER;if(i===ed)return n.RG;if(i===yh)return n.RG_INTEGER;if(i===Mh)return n.RGBA_INTEGER;if(i===fo||i===po||i===mo||i===go)if(a===Se)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===fo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===po)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===mo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===go)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===fo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===po)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===mo)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===go)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===hc||i===uc||i===fc||i===dc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===hc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===uc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===fc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===dc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===pc||i===mc||i===gc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===pc||i===mc)return a===Se?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===gc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===xc||i===_c||i===vc||i===yc||i===Mc||i===bc||i===Sc||i===wc||i===Ec||i===Tc||i===Ac||i===Rc||i===Cc||i===Ic)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===xc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===_c)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===vc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===yc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Mc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===bc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Sc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===wc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Ec)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Tc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===Ac)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Rc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Cc)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===Ic)return a===Se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===xo||i===Pc||i===Lc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===xo)return a===Se?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Pc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Lc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===nd||i===Dc||i===Uc||i===kc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===xo)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Dc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Uc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===kc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===ar?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}var $c=class extends pn{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}},Xt=class extends Qe{constructor(){super(),this.isGroup=!0,this.type="Group"}},yv={type:"move"},Wr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Xt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Xt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new T,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new T),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Xt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new T,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new T),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(let _ of t.hand.values()){let m=e.getJointPose(_,i),f=this._getHandJoint(c,_);m!==null&&(f.matrix.fromArray(m.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=m.radius),f.visible=m!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),p=.02,g=.005;c.inputState.pinching&&d>p+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&d<=p-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(yv)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let i=new Xt;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}},Mv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,bv=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Kc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,i){if(this.texture===null){let s=new Rn,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=i.depthNear||e.depthFar!=i.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,i=new On({vertexShader:Mv,fragmentShader:bv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Ct(new Bn(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},jc=class extends Qi{constructor(t,e){super();let i=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,u=null,d=null,p=null,g=null,_=new Kc,m=e.getContextAttributes(),f=null,E=null,w=[],M=[],N=new se,A=null,R=new pn;R.viewport=new ye;let U=new pn;U.viewport=new ye;let b=[R,U],y=new $c,C=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(J){let st=w[J];return st===void 0&&(st=new Wr,w[J]=st),st.getTargetRaySpace()},this.getControllerGrip=function(J){let st=w[J];return st===void 0&&(st=new Wr,w[J]=st),st.getGripSpace()},this.getHand=function(J){let st=w[J];return st===void 0&&(st=new Wr,w[J]=st),st.getHandSpace()};function H(J){let st=M.indexOf(J.inputSource);if(st===-1)return;let wt=w[st];wt!==void 0&&(wt.update(J.inputSource,J.frame,c||a),wt.dispatchEvent({type:J.type,data:J.inputSource}))}function X(){s.removeEventListener("select",H),s.removeEventListener("selectstart",H),s.removeEventListener("selectend",H),s.removeEventListener("squeeze",H),s.removeEventListener("squeezestart",H),s.removeEventListener("squeezeend",H),s.removeEventListener("end",X),s.removeEventListener("inputsourceschange",j);for(let J=0;J<w.length;J++){let st=M[J];st!==null&&(M[J]=null,w[J].disconnect(st))}C=null,V=null,_.reset(),t.setRenderTarget(f),p=null,d=null,u=null,s=null,E=null,we.stop(),i.isPresenting=!1,t.setPixelRatio(A),t.setSize(N.width,N.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(J){r=J,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(J){o=J,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(J){c=J},this.getBaseLayer=function(){return d!==null?d:p},this.getBinding=function(){return u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(J){if(s=J,s!==null){if(f=t.getRenderTarget(),s.addEventListener("select",H),s.addEventListener("selectstart",H),s.addEventListener("selectend",H),s.addEventListener("squeeze",H),s.addEventListener("squeezestart",H),s.addEventListener("squeezeend",H),s.addEventListener("end",X),s.addEventListener("inputsourceschange",j),m.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(N),s.renderState.layers===void 0){let st={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,e,st),s.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),E=new Ci(p.framebufferWidth,p.framebufferHeight,{format:jn,type:Qn,colorSpace:t.outputColorSpace,stencilBuffer:m.stencil})}else{let st=null,wt=null,lt=null;m.depth&&(lt=m.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,st=m.stencil?or:Qs,wt=m.stencil?ar:Ms);let Ot={colorFormat:e.RGBA8,depthFormat:lt,scaleFactor:r};u=new XRWebGLBinding(s,e),d=u.createProjectionLayer(Ot),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),E=new Ci(d.textureWidth,d.textureHeight,{format:jn,type:Qn,depthTexture:new Co(d.textureWidth,d.textureHeight,wt,void 0,void 0,void 0,void 0,void 0,void 0,st),stencilBuffer:m.stencil,colorSpace:t.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1})}E.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),we.setContext(s),we.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function j(J){for(let st=0;st<J.removed.length;st++){let wt=J.removed[st],lt=M.indexOf(wt);lt>=0&&(M[lt]=null,w[lt].disconnect(wt))}for(let st=0;st<J.added.length;st++){let wt=J.added[st],lt=M.indexOf(wt);if(lt===-1){for(let Yt=0;Yt<w.length;Yt++)if(Yt>=M.length){M.push(wt),lt=Yt;break}else if(M[Yt]===null){M[Yt]=wt,lt=Yt;break}if(lt===-1)break}let Ot=w[lt];Ot&&Ot.connect(wt)}}let q=new T,it=new T;function W(J,st,wt){q.setFromMatrixPosition(st.matrixWorld),it.setFromMatrixPosition(wt.matrixWorld);let lt=q.distanceTo(it),Ot=st.projectionMatrix.elements,Yt=wt.projectionMatrix.elements,ne=Ot[14]/(Ot[10]-1),ke=Ot[14]/(Ot[10]+1),ue=(Ot[9]+1)/Ot[5],Oe=(Ot[9]-1)/Ot[5],D=(Ot[8]-1)/Ot[0],Vn=(Yt[8]+1)/Yt[0],oe=ne*D,le=ne*Vn,kt=lt/(-D+Vn),Re=kt*-D;if(st.matrixWorld.decompose(J.position,J.quaternion,J.scale),J.translateX(Re),J.translateZ(kt),J.matrixWorld.compose(J.position,J.quaternion,J.scale),J.matrixWorldInverse.copy(J.matrixWorld).invert(),Ot[10]===-1)J.projectionMatrix.copy(st.projectionMatrix),J.projectionMatrixInverse.copy(st.projectionMatrixInverse);else{let Ut=ne+kt,S=ke+kt,x=oe-Re,F=le+(lt-Re),$=ue*ke/S*Ut,tt=Oe*ke/S*Ut;J.projectionMatrix.makePerspective(x,F,$,tt,Ut,S),J.projectionMatrixInverse.copy(J.projectionMatrix).invert()}}function ot(J,st){st===null?J.matrixWorld.copy(J.matrix):J.matrixWorld.multiplyMatrices(st.matrixWorld,J.matrix),J.matrixWorldInverse.copy(J.matrixWorld).invert()}this.updateCamera=function(J){if(s===null)return;let st=J.near,wt=J.far;_.texture!==null&&(_.depthNear>0&&(st=_.depthNear),_.depthFar>0&&(wt=_.depthFar)),y.near=U.near=R.near=st,y.far=U.far=R.far=wt,(C!==y.near||V!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),C=y.near,V=y.far),R.layers.mask=J.layers.mask|2,U.layers.mask=J.layers.mask|4,y.layers.mask=R.layers.mask|U.layers.mask;let lt=J.parent,Ot=y.cameras;ot(y,lt);for(let Yt=0;Yt<Ot.length;Yt++)ot(Ot[Yt],lt);Ot.length===2?W(y,R,U):y.projectionMatrix.copy(R.projectionMatrix),pt(J,y,lt)};function pt(J,st,wt){wt===null?J.matrix.copy(st.matrixWorld):(J.matrix.copy(wt.matrixWorld),J.matrix.invert(),J.matrix.multiply(st.matrixWorld)),J.matrix.decompose(J.position,J.quaternion,J.scale),J.updateMatrixWorld(!0),J.projectionMatrix.copy(st.projectionMatrix),J.projectionMatrixInverse.copy(st.projectionMatrixInverse),J.isPerspectiveCamera&&(J.fov=Yr*2*Math.atan(1/J.projectionMatrix.elements[5]),J.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(d===null&&p===null))return l},this.setFoveation=function(J){l=J,d!==null&&(d.fixedFoveation=J),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=J)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(y)};let Pt=null;function ee(J,st){if(h=st.getViewerPose(c||a),g=st,h!==null){let wt=h.views;p!==null&&(t.setRenderTargetFramebuffer(E,p.framebuffer),t.setRenderTarget(E));let lt=!1;wt.length!==y.cameras.length&&(y.cameras.length=0,lt=!0);for(let Yt=0;Yt<wt.length;Yt++){let ne=wt[Yt],ke=null;if(p!==null)ke=p.getViewport(ne);else{let Oe=u.getViewSubImage(d,ne);ke=Oe.viewport,Yt===0&&(t.setRenderTargetTextures(E,Oe.colorTexture,d.ignoreDepthValues?void 0:Oe.depthStencilTexture),t.setRenderTarget(E))}let ue=b[Yt];ue===void 0&&(ue=new pn,ue.layers.enable(Yt),ue.viewport=new ye,b[Yt]=ue),ue.matrix.fromArray(ne.transform.matrix),ue.matrix.decompose(ue.position,ue.quaternion,ue.scale),ue.projectionMatrix.fromArray(ne.projectionMatrix),ue.projectionMatrixInverse.copy(ue.projectionMatrix).invert(),ue.viewport.set(ke.x,ke.y,ke.width,ke.height),Yt===0&&(y.matrix.copy(ue.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),lt===!0&&y.cameras.push(ue)}let Ot=s.enabledFeatures;if(Ot&&Ot.includes("depth-sensing")){let Yt=u.getDepthInformation(wt[0]);Yt&&Yt.isValid&&Yt.texture&&_.init(t,Yt,s.renderState)}}for(let wt=0;wt<w.length;wt++){let lt=M[wt],Ot=w[wt];lt!==null&&Ot!==void 0&&Ot.update(lt,st,c||a)}Pt&&Pt(J,st),st.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:st}),g=null}let we=new ld;we.setAnimationLoop(ee),this.setAnimationLoop=function(J){Pt=J},this.dispose=function(){}}},gs=new In,Sv=new xe;function wv(n,t){function e(m,f){m.matrixAutoUpdate===!0&&m.updateMatrix(),f.value.copy(m.matrix)}function i(m,f){f.color.getRGB(m.fogColor.value,od(n)),f.isFog?(m.fogNear.value=f.near,m.fogFar.value=f.far):f.isFogExp2&&(m.fogDensity.value=f.density)}function s(m,f,E,w,M){f.isMeshBasicMaterial||f.isMeshLambertMaterial?r(m,f):f.isMeshToonMaterial?(r(m,f),u(m,f)):f.isMeshPhongMaterial?(r(m,f),h(m,f)):f.isMeshStandardMaterial?(r(m,f),d(m,f),f.isMeshPhysicalMaterial&&p(m,f,M)):f.isMeshMatcapMaterial?(r(m,f),g(m,f)):f.isMeshDepthMaterial?r(m,f):f.isMeshDistanceMaterial?(r(m,f),_(m,f)):f.isMeshNormalMaterial?r(m,f):f.isLineBasicMaterial?(a(m,f),f.isLineDashedMaterial&&o(m,f)):f.isPointsMaterial?l(m,f,E,w):f.isSpriteMaterial?c(m,f):f.isShadowMaterial?(m.color.value.copy(f.color),m.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(m,f){m.opacity.value=f.opacity,f.color&&m.diffuse.value.copy(f.color),f.emissive&&m.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.bumpMap&&(m.bumpMap.value=f.bumpMap,e(f.bumpMap,m.bumpMapTransform),m.bumpScale.value=f.bumpScale,f.side===je&&(m.bumpScale.value*=-1)),f.normalMap&&(m.normalMap.value=f.normalMap,e(f.normalMap,m.normalMapTransform),m.normalScale.value.copy(f.normalScale),f.side===je&&m.normalScale.value.negate()),f.displacementMap&&(m.displacementMap.value=f.displacementMap,e(f.displacementMap,m.displacementMapTransform),m.displacementScale.value=f.displacementScale,m.displacementBias.value=f.displacementBias),f.emissiveMap&&(m.emissiveMap.value=f.emissiveMap,e(f.emissiveMap,m.emissiveMapTransform)),f.specularMap&&(m.specularMap.value=f.specularMap,e(f.specularMap,m.specularMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest);let E=t.get(f),w=E.envMap,M=E.envMapRotation;w&&(m.envMap.value=w,gs.copy(M),gs.x*=-1,gs.y*=-1,gs.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(gs.y*=-1,gs.z*=-1),m.envMapRotation.value.setFromMatrix4(Sv.makeRotationFromEuler(gs)),m.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=f.reflectivity,m.ior.value=f.ior,m.refractionRatio.value=f.refractionRatio),f.lightMap&&(m.lightMap.value=f.lightMap,m.lightMapIntensity.value=f.lightMapIntensity,e(f.lightMap,m.lightMapTransform)),f.aoMap&&(m.aoMap.value=f.aoMap,m.aoMapIntensity.value=f.aoMapIntensity,e(f.aoMap,m.aoMapTransform))}function a(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform))}function o(m,f){m.dashSize.value=f.dashSize,m.totalSize.value=f.dashSize+f.gapSize,m.scale.value=f.scale}function l(m,f,E,w){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.size.value=f.size*E,m.scale.value=w*.5,f.map&&(m.map.value=f.map,e(f.map,m.uvTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function c(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.rotation.value=f.rotation,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function h(m,f){m.specular.value.copy(f.specular),m.shininess.value=Math.max(f.shininess,1e-4)}function u(m,f){f.gradientMap&&(m.gradientMap.value=f.gradientMap)}function d(m,f){m.metalness.value=f.metalness,f.metalnessMap&&(m.metalnessMap.value=f.metalnessMap,e(f.metalnessMap,m.metalnessMapTransform)),m.roughness.value=f.roughness,f.roughnessMap&&(m.roughnessMap.value=f.roughnessMap,e(f.roughnessMap,m.roughnessMapTransform)),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)}function p(m,f,E){m.ior.value=f.ior,f.sheen>0&&(m.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),m.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(m.sheenColorMap.value=f.sheenColorMap,e(f.sheenColorMap,m.sheenColorMapTransform)),f.sheenRoughnessMap&&(m.sheenRoughnessMap.value=f.sheenRoughnessMap,e(f.sheenRoughnessMap,m.sheenRoughnessMapTransform))),f.clearcoat>0&&(m.clearcoat.value=f.clearcoat,m.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(m.clearcoatMap.value=f.clearcoatMap,e(f.clearcoatMap,m.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,e(f.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(m.clearcoatNormalMap.value=f.clearcoatNormalMap,e(f.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===je&&m.clearcoatNormalScale.value.negate())),f.dispersion>0&&(m.dispersion.value=f.dispersion),f.iridescence>0&&(m.iridescence.value=f.iridescence,m.iridescenceIOR.value=f.iridescenceIOR,m.iridescenceThicknessMinimum.value=f.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=f.iridescenceThicknessRange[1],f.iridescenceMap&&(m.iridescenceMap.value=f.iridescenceMap,e(f.iridescenceMap,m.iridescenceMapTransform)),f.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=f.iridescenceThicknessMap,e(f.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),f.transmission>0&&(m.transmission.value=f.transmission,m.transmissionSamplerMap.value=E.texture,m.transmissionSamplerSize.value.set(E.width,E.height),f.transmissionMap&&(m.transmissionMap.value=f.transmissionMap,e(f.transmissionMap,m.transmissionMapTransform)),m.thickness.value=f.thickness,f.thicknessMap&&(m.thicknessMap.value=f.thicknessMap,e(f.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=f.attenuationDistance,m.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(m.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(m.anisotropyMap.value=f.anisotropyMap,e(f.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=f.specularIntensity,m.specularColor.value.copy(f.specularColor),f.specularColorMap&&(m.specularColorMap.value=f.specularColorMap,e(f.specularColorMap,m.specularColorMapTransform)),f.specularIntensityMap&&(m.specularIntensityMap.value=f.specularIntensityMap,e(f.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,f){f.matcap&&(m.matcap.value=f.matcap)}function _(m,f){let E=t.get(f).light;m.referencePosition.value.setFromMatrixPosition(E.matrixWorld),m.nearDistance.value=E.shadow.camera.near,m.farDistance.value=E.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function Ev(n,t,e,i){let s={},r={},a=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function l(E,w){let M=w.program;i.uniformBlockBinding(E,M)}function c(E,w){let M=s[E.id];M===void 0&&(g(E),M=h(E),s[E.id]=M,E.addEventListener("dispose",m));let N=w.program;i.updateUBOMapping(E,N);let A=t.render.frame;r[E.id]!==A&&(d(E),r[E.id]=A)}function h(E){let w=u();E.__bindingPointIndex=w;let M=n.createBuffer(),N=E.__size,A=E.usage;return n.bindBuffer(n.UNIFORM_BUFFER,M),n.bufferData(n.UNIFORM_BUFFER,N,A),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,w,M),M}function u(){for(let E=0;E<o;E++)if(a.indexOf(E)===-1)return a.push(E),E;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(E){let w=s[E.id],M=E.uniforms,N=E.__cache;n.bindBuffer(n.UNIFORM_BUFFER,w);for(let A=0,R=M.length;A<R;A++){let U=Array.isArray(M[A])?M[A]:[M[A]];for(let b=0,y=U.length;b<y;b++){let C=U[b];if(p(C,A,b,N)===!0){let V=C.__offset,H=Array.isArray(C.value)?C.value:[C.value],X=0;for(let j=0;j<H.length;j++){let q=H[j],it=_(q);typeof q=="number"||typeof q=="boolean"?(C.__data[0]=q,n.bufferSubData(n.UNIFORM_BUFFER,V+X,C.__data)):q.isMatrix3?(C.__data[0]=q.elements[0],C.__data[1]=q.elements[1],C.__data[2]=q.elements[2],C.__data[3]=0,C.__data[4]=q.elements[3],C.__data[5]=q.elements[4],C.__data[6]=q.elements[5],C.__data[7]=0,C.__data[8]=q.elements[6],C.__data[9]=q.elements[7],C.__data[10]=q.elements[8],C.__data[11]=0):(q.toArray(C.__data,X),X+=it.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,V,C.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function p(E,w,M,N){let A=E.value,R=w+"_"+M;if(N[R]===void 0)return typeof A=="number"||typeof A=="boolean"?N[R]=A:N[R]=A.clone(),!0;{let U=N[R];if(typeof A=="number"||typeof A=="boolean"){if(U!==A)return N[R]=A,!0}else if(U.equals(A)===!1)return U.copy(A),!0}return!1}function g(E){let w=E.uniforms,M=0,N=16;for(let R=0,U=w.length;R<U;R++){let b=Array.isArray(w[R])?w[R]:[w[R]];for(let y=0,C=b.length;y<C;y++){let V=b[y],H=Array.isArray(V.value)?V.value:[V.value];for(let X=0,j=H.length;X<j;X++){let q=H[X],it=_(q),W=M%N,ot=W%it.boundary,pt=W+ot;M+=ot,pt!==0&&N-pt<it.storage&&(M+=N-pt),V.__data=new Float32Array(it.storage/Float32Array.BYTES_PER_ELEMENT),V.__offset=M,M+=it.storage}}}let A=M%N;return A>0&&(M+=N-A),E.__size=M,E.__cache={},this}function _(E){let w={boundary:0,storage:0};return typeof E=="number"||typeof E=="boolean"?(w.boundary=4,w.storage=4):E.isVector2?(w.boundary=8,w.storage=8):E.isVector3||E.isColor?(w.boundary=16,w.storage=12):E.isVector4?(w.boundary=16,w.storage=16):E.isMatrix3?(w.boundary=48,w.storage=48):E.isMatrix4?(w.boundary=64,w.storage=64):E.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",E),w}function m(E){let w=E.target;w.removeEventListener("dispose",m);let M=a.indexOf(w.__bindingPointIndex);a.splice(M,1),n.deleteBuffer(s[w.id]),delete s[w.id],delete r[w.id]}function f(){for(let E in s)n.deleteBuffer(s[E]);a=[],s={},r={}}return{bind:l,update:c,dispose:f}}var Io=class{constructor(t={}){let{canvas:e=Cm(),context:i=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reverseDepthBuffer:d=!1}=t;this.isWebGLRenderer=!0;let p;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=i.getContextAttributes().alpha}else p=a;let g=new Uint32Array(4),_=new Int32Array(4),m=null,f=null,E=[],w=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=dn,this.toneMapping=Ki,this.toneMappingExposure=1;let M=this,N=!1,A=0,R=0,U=null,b=-1,y=null,C=new ye,V=new ye,H=null,X=new Lt(0),j=0,q=e.width,it=e.height,W=1,ot=null,pt=null,Pt=new ye(0,0,q,it),ee=new ye(0,0,q,it),we=!1,J=new $r,st=!1,wt=!1,lt=new xe,Ot=new xe,Yt=new T,ne=new ye,ke={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ue=!1;function Oe(){return U===null?W:1}let D=i;function Vn(v,P){return e.getContext(v,P)}try{let v={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine","three.js r170"),e.addEventListener("webglcontextlost",K,!1),e.addEventListener("webglcontextrestored",ft,!1),e.addEventListener("webglcontextcreationerror",ht,!1),D===null){let P="webgl2";if(D=Vn(P,v),D===null)throw Vn(P)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(v){throw console.error("THREE.WebGLRenderer: "+v.message),v}let oe,le,kt,Re,Ut,S,x,F,$,tt,Y,Et,ct,mt,fe,et,gt,Nt,Vt,xt,ce,jt,Te,I;function at(){oe=new Hx(D),oe.init(),jt=new vv(D,oe),le=new kx(D,oe,t,jt),kt=new gv(D,oe),le.reverseDepthBuffer&&d&&kt.buffers.depth.setReversed(!0),Re=new Wx(D),Ut=new iv,S=new _v(D,oe,kt,Ut,le,jt,Re),x=new Fx(M),F=new zx(M),$=new Km(D),Te=new Dx(D,$),tt=new Vx(D,$,Re,Te),Y=new qx(D,tt,$,Re),Vt=new Xx(D,le,S),et=new Nx(Ut),Et=new nv(M,x,F,oe,le,Te,et),ct=new wv(M,Ut),mt=new rv,fe=new uv(oe),Nt=new Lx(M,x,F,kt,Y,p,l),gt=new pv(M,Y,le),I=new Ev(D,Re,le,kt),xt=new Ux(D,oe,Re),ce=new Gx(D,oe,Re),Re.programs=Et.programs,M.capabilities=le,M.extensions=oe,M.properties=Ut,M.renderLists=mt,M.shadowMap=gt,M.state=kt,M.info=Re}at();let G=new jc(M,D);this.xr=G,this.getContext=function(){return D},this.getContextAttributes=function(){return D.getContextAttributes()},this.forceContextLoss=function(){let v=oe.get("WEBGL_lose_context");v&&v.loseContext()},this.forceContextRestore=function(){let v=oe.get("WEBGL_lose_context");v&&v.restoreContext()},this.getPixelRatio=function(){return W},this.setPixelRatio=function(v){v!==void 0&&(W=v,this.setSize(q,it,!1))},this.getSize=function(v){return v.set(q,it)},this.setSize=function(v,P,O=!0){if(G.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}q=v,it=P,e.width=Math.floor(v*W),e.height=Math.floor(P*W),O===!0&&(e.style.width=v+"px",e.style.height=P+"px"),this.setViewport(0,0,v,P)},this.getDrawingBufferSize=function(v){return v.set(q*W,it*W).floor()},this.setDrawingBufferSize=function(v,P,O){q=v,it=P,W=O,e.width=Math.floor(v*O),e.height=Math.floor(P*O),this.setViewport(0,0,v,P)},this.getCurrentViewport=function(v){return v.copy(C)},this.getViewport=function(v){return v.copy(Pt)},this.setViewport=function(v,P,O,B){v.isVector4?Pt.set(v.x,v.y,v.z,v.w):Pt.set(v,P,O,B),kt.viewport(C.copy(Pt).multiplyScalar(W).round())},this.getScissor=function(v){return v.copy(ee)},this.setScissor=function(v,P,O,B){v.isVector4?ee.set(v.x,v.y,v.z,v.w):ee.set(v,P,O,B),kt.scissor(V.copy(ee).multiplyScalar(W).round())},this.getScissorTest=function(){return we},this.setScissorTest=function(v){kt.setScissorTest(we=v)},this.setOpaqueSort=function(v){ot=v},this.setTransparentSort=function(v){pt=v},this.getClearColor=function(v){return v.copy(Nt.getClearColor())},this.setClearColor=function(){Nt.setClearColor.apply(Nt,arguments)},this.getClearAlpha=function(){return Nt.getClearAlpha()},this.setClearAlpha=function(){Nt.setClearAlpha.apply(Nt,arguments)},this.clear=function(v=!0,P=!0,O=!0){let B=0;if(v){let L=!1;if(U!==null){let nt=U.texture.format;L=nt===Mh||nt===yh||nt===vh}if(L){let nt=U.texture.type,ut=nt===Qn||nt===Ms||nt===qr||nt===ar||nt===xh||nt===_h,Mt=Nt.getClearColor(),bt=Nt.getClearAlpha(),Wt=Mt.r,Kt=Mt.g,St=Mt.b;ut?(g[0]=Wt,g[1]=Kt,g[2]=St,g[3]=bt,D.clearBufferuiv(D.COLOR,0,g)):(_[0]=Wt,_[1]=Kt,_[2]=St,_[3]=bt,D.clearBufferiv(D.COLOR,0,_))}else B|=D.COLOR_BUFFER_BIT}P&&(B|=D.DEPTH_BUFFER_BIT),O&&(B|=D.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),D.clear(B)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",K,!1),e.removeEventListener("webglcontextrestored",ft,!1),e.removeEventListener("webglcontextcreationerror",ht,!1),mt.dispose(),fe.dispose(),Ut.dispose(),x.dispose(),F.dispose(),Y.dispose(),Te.dispose(),I.dispose(),Et.dispose(),G.dispose(),G.removeEventListener("sessionstart",Eu),G.removeEventListener("sessionend",Tu),hs.stop()};function K(v){v.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),N=!0}function ft(){console.log("THREE.WebGLRenderer: Context Restored."),N=!1;let v=Re.autoReset,P=gt.enabled,O=gt.autoUpdate,B=gt.needsUpdate,L=gt.type;at(),Re.autoReset=v,gt.enabled=P,gt.autoUpdate=O,gt.needsUpdate=B,gt.type=L}function ht(v){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",v.statusMessage)}function $t(v){let P=v.target;P.removeEventListener("dispose",$t),Fe(P)}function Fe(v){hn(v),Ut.remove(v)}function hn(v){let P=Ut.get(v).programs;P!==void 0&&(P.forEach(function(O){Et.releaseProgram(O)}),v.isShaderMaterial&&Et.releaseShaderCache(v))}this.renderBufferDirect=function(v,P,O,B,L,nt){P===null&&(P=ke);let ut=L.isMesh&&L.matrixWorld.determinant()<0,Mt=wp(v,P,O,B,L);kt.setMaterial(B,ut);let bt=O.index,Wt=1;if(B.wireframe===!0){if(bt=tt.getWireframeAttribute(O),bt===void 0)return;Wt=2}let Kt=O.drawRange,St=O.attributes.position,ge=Kt.start*Wt,Ae=(Kt.start+Kt.count)*Wt;nt!==null&&(ge=Math.max(ge,nt.start*Wt),Ae=Math.min(Ae,(nt.start+nt.count)*Wt)),bt!==null?(ge=Math.max(ge,0),Ae=Math.min(Ae,bt.count)):St!=null&&(ge=Math.max(ge,0),Ae=Math.min(Ae,St.count));let Ce=Ae-ge;if(Ce<0||Ce===1/0)return;Te.setup(L,B,Mt,O,bt);let An,_e=xt;if(bt!==null&&(An=$.get(bt),_e=ce,_e.setIndex(An)),L.isMesh)B.wireframe===!0?(kt.setLineWidth(B.wireframeLinewidth*Oe()),_e.setMode(D.LINES)):_e.setMode(D.TRIANGLES);else if(L.isLine){let Tt=B.linewidth;Tt===void 0&&(Tt=1),kt.setLineWidth(Tt*Oe()),L.isLineSegments?_e.setMode(D.LINES):L.isLineLoop?_e.setMode(D.LINE_LOOP):_e.setMode(D.LINE_STRIP)}else L.isPoints?_e.setMode(D.POINTS):L.isSprite&&_e.setMode(D.TRIANGLES);if(L.isBatchedMesh)if(L._multiDrawInstances!==null)_e.renderMultiDrawInstances(L._multiDrawStarts,L._multiDrawCounts,L._multiDrawCount,L._multiDrawInstances);else if(oe.get("WEBGL_multi_draw"))_e.renderMultiDraw(L._multiDrawStarts,L._multiDrawCounts,L._multiDrawCount);else{let Tt=L._multiDrawStarts,_i=L._multiDrawCounts,ve=L._multiDrawCount,Zn=bt?$.get(bt).bytesPerElement:1,Us=Ut.get(B).currentProgram.getUniforms();for(let Un=0;Un<ve;Un++)Us.setValue(D,"_gl_DrawID",Un),_e.render(Tt[Un]/Zn,_i[Un])}else if(L.isInstancedMesh)_e.renderInstances(ge,Ce,L.count);else if(O.isInstancedBufferGeometry){let Tt=O._maxInstanceCount!==void 0?O._maxInstanceCount:1/0,_i=Math.min(O.instanceCount,Tt);_e.renderInstances(ge,Ce,_i)}else _e.render(ge,Ce)};function Me(v,P,O){v.transparent===!0&&v.side===mn&&v.forceSinglePass===!1?(v.side=je,v.needsUpdate=!0,Fa(v,P,O),v.side=ji,v.needsUpdate=!0,Fa(v,P,O),v.side=mn):Fa(v,P,O)}this.compile=function(v,P,O=null){O===null&&(O=v),f=fe.get(O),f.init(P),w.push(f),O.traverseVisible(function(L){L.isLight&&L.layers.test(P.layers)&&(f.pushLight(L),L.castShadow&&f.pushShadow(L))}),v!==O&&v.traverseVisible(function(L){L.isLight&&L.layers.test(P.layers)&&(f.pushLight(L),L.castShadow&&f.pushShadow(L))}),f.setupLights();let B=new Set;return v.traverse(function(L){if(!(L.isMesh||L.isPoints||L.isLine||L.isSprite))return;let nt=L.material;if(nt)if(Array.isArray(nt))for(let ut=0;ut<nt.length;ut++){let Mt=nt[ut];Me(Mt,O,L),B.add(Mt)}else Me(nt,O,L),B.add(nt)}),w.pop(),f=null,B},this.compileAsync=function(v,P,O=null){let B=this.compile(v,P,O);return new Promise(L=>{function nt(){if(B.forEach(function(ut){Ut.get(ut).currentProgram.isReady()&&B.delete(ut)}),B.size===0){L(v);return}setTimeout(nt,10)}oe.get("KHR_parallel_shader_compile")!==null?nt():setTimeout(nt,10)})};let Yn=null;function xi(v){Yn&&Yn(v)}function Eu(){hs.stop()}function Tu(){hs.start()}let hs=new ld;hs.setAnimationLoop(xi),typeof self<"u"&&hs.setContext(self),this.setAnimationLoop=function(v){Yn=v,G.setAnimationLoop(v),v===null?hs.stop():hs.start()},G.addEventListener("sessionstart",Eu),G.addEventListener("sessionend",Tu),this.render=function(v,P){if(P!==void 0&&P.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(N===!0)return;if(v.matrixWorldAutoUpdate===!0&&v.updateMatrixWorld(),P.parent===null&&P.matrixWorldAutoUpdate===!0&&P.updateMatrixWorld(),G.enabled===!0&&G.isPresenting===!0&&(G.cameraAutoUpdate===!0&&G.updateCamera(P),P=G.getCamera()),v.isScene===!0&&v.onBeforeRender(M,v,P,U),f=fe.get(v,w.length),f.init(P),w.push(f),Ot.multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse),J.setFromProjectionMatrix(Ot),wt=this.localClippingEnabled,st=et.init(this.clippingPlanes,wt),m=mt.get(v,E.length),m.init(),E.push(m),G.enabled===!0&&G.isPresenting===!0){let nt=M.xr.getDepthSensingMesh();nt!==null&&vl(nt,P,-1/0,M.sortObjects)}vl(v,P,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(ot,pt),ue=G.enabled===!1||G.isPresenting===!1||G.hasDepthSensing()===!1,ue&&Nt.addToRenderList(m,v),this.info.render.frame++,st===!0&&et.beginShadows();let O=f.state.shadowsArray;gt.render(O,v,P),st===!0&&et.endShadows(),this.info.autoReset===!0&&this.info.reset();let B=m.opaque,L=m.transmissive;if(f.setupLights(),P.isArrayCamera){let nt=P.cameras;if(L.length>0)for(let ut=0,Mt=nt.length;ut<Mt;ut++){let bt=nt[ut];Ru(B,L,v,bt)}ue&&Nt.render(v);for(let ut=0,Mt=nt.length;ut<Mt;ut++){let bt=nt[ut];Au(m,v,bt,bt.viewport)}}else L.length>0&&Ru(B,L,v,P),ue&&Nt.render(v),Au(m,v,P);U!==null&&(S.updateMultisampleRenderTarget(U),S.updateRenderTargetMipmap(U)),v.isScene===!0&&v.onAfterRender(M,v,P),Te.resetDefaultState(),b=-1,y=null,w.pop(),w.length>0?(f=w[w.length-1],st===!0&&et.setGlobalState(M.clippingPlanes,f.state.camera)):f=null,E.pop(),E.length>0?m=E[E.length-1]:m=null};function vl(v,P,O,B){if(v.visible===!1)return;if(v.layers.test(P.layers)){if(v.isGroup)O=v.renderOrder;else if(v.isLOD)v.autoUpdate===!0&&v.update(P);else if(v.isLight)f.pushLight(v),v.castShadow&&f.pushShadow(v);else if(v.isSprite){if(!v.frustumCulled||J.intersectsSprite(v)){B&&ne.setFromMatrixPosition(v.matrixWorld).applyMatrix4(Ot);let ut=Y.update(v),Mt=v.material;Mt.visible&&m.push(v,ut,Mt,O,ne.z,null)}}else if((v.isMesh||v.isLine||v.isPoints)&&(!v.frustumCulled||J.intersectsObject(v))){let ut=Y.update(v),Mt=v.material;if(B&&(v.boundingSphere!==void 0?(v.boundingSphere===null&&v.computeBoundingSphere(),ne.copy(v.boundingSphere.center)):(ut.boundingSphere===null&&ut.computeBoundingSphere(),ne.copy(ut.boundingSphere.center)),ne.applyMatrix4(v.matrixWorld).applyMatrix4(Ot)),Array.isArray(Mt)){let bt=ut.groups;for(let Wt=0,Kt=bt.length;Wt<Kt;Wt++){let St=bt[Wt],ge=Mt[St.materialIndex];ge&&ge.visible&&m.push(v,ut,ge,O,ne.z,St)}}else Mt.visible&&m.push(v,ut,Mt,O,ne.z,null)}}let nt=v.children;for(let ut=0,Mt=nt.length;ut<Mt;ut++)vl(nt[ut],P,O,B)}function Au(v,P,O,B){let L=v.opaque,nt=v.transmissive,ut=v.transparent;f.setupLightsView(O),st===!0&&et.setGlobalState(M.clippingPlanes,O),B&&kt.viewport(C.copy(B)),L.length>0&&Na(L,P,O),nt.length>0&&Na(nt,P,O),ut.length>0&&Na(ut,P,O),kt.buffers.depth.setTest(!0),kt.buffers.depth.setMask(!0),kt.buffers.color.setMask(!0),kt.setPolygonOffset(!1)}function Ru(v,P,O,B){if((O.isScene===!0?O.overrideMaterial:null)!==null)return;f.state.transmissionRenderTarget[B.id]===void 0&&(f.state.transmissionRenderTarget[B.id]=new Ci(1,1,{generateMipmaps:!0,type:oe.has("EXT_color_buffer_half_float")||oe.has("EXT_color_buffer_float")?ia:Qn,minFilter:Ti,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:de.workingColorSpace}));let nt=f.state.transmissionRenderTarget[B.id],ut=B.viewport||C;nt.setSize(ut.z,ut.w);let Mt=M.getRenderTarget();M.setRenderTarget(nt),M.getClearColor(X),j=M.getClearAlpha(),j<1&&M.setClearColor(16777215,.5),M.clear(),ue&&Nt.render(O);let bt=M.toneMapping;M.toneMapping=Ki;let Wt=B.viewport;if(B.viewport!==void 0&&(B.viewport=void 0),f.setupLightsView(B),st===!0&&et.setGlobalState(M.clippingPlanes,B),Na(v,O,B),S.updateMultisampleRenderTarget(nt),S.updateRenderTargetMipmap(nt),oe.has("WEBGL_multisampled_render_to_texture")===!1){let Kt=!1;for(let St=0,ge=P.length;St<ge;St++){let Ae=P[St],Ce=Ae.object,An=Ae.geometry,_e=Ae.material,Tt=Ae.group;if(_e.side===mn&&Ce.layers.test(B.layers)){let _i=_e.side;_e.side=je,_e.needsUpdate=!0,Cu(Ce,O,B,An,_e,Tt),_e.side=_i,_e.needsUpdate=!0,Kt=!0}}Kt===!0&&(S.updateMultisampleRenderTarget(nt),S.updateRenderTargetMipmap(nt))}M.setRenderTarget(Mt),M.setClearColor(X,j),Wt!==void 0&&(B.viewport=Wt),M.toneMapping=bt}function Na(v,P,O){let B=P.isScene===!0?P.overrideMaterial:null;for(let L=0,nt=v.length;L<nt;L++){let ut=v[L],Mt=ut.object,bt=ut.geometry,Wt=B===null?ut.material:B,Kt=ut.group;Mt.layers.test(O.layers)&&Cu(Mt,P,O,bt,Wt,Kt)}}function Cu(v,P,O,B,L,nt){v.onBeforeRender(M,P,O,B,L,nt),v.modelViewMatrix.multiplyMatrices(O.matrixWorldInverse,v.matrixWorld),v.normalMatrix.getNormalMatrix(v.modelViewMatrix),L.onBeforeRender(M,P,O,B,v,nt),L.transparent===!0&&L.side===mn&&L.forceSinglePass===!1?(L.side=je,L.needsUpdate=!0,M.renderBufferDirect(O,P,B,L,v,nt),L.side=ji,L.needsUpdate=!0,M.renderBufferDirect(O,P,B,L,v,nt),L.side=mn):M.renderBufferDirect(O,P,B,L,v,nt),v.onAfterRender(M,P,O,B,L,nt)}function Fa(v,P,O){P.isScene!==!0&&(P=ke);let B=Ut.get(v),L=f.state.lights,nt=f.state.shadowsArray,ut=L.state.version,Mt=Et.getParameters(v,L.state,nt,P,O),bt=Et.getProgramCacheKey(Mt),Wt=B.programs;B.environment=v.isMeshStandardMaterial?P.environment:null,B.fog=P.fog,B.envMap=(v.isMeshStandardMaterial?F:x).get(v.envMap||B.environment),B.envMapRotation=B.environment!==null&&v.envMap===null?P.environmentRotation:v.envMapRotation,Wt===void 0&&(v.addEventListener("dispose",$t),Wt=new Map,B.programs=Wt);let Kt=Wt.get(bt);if(Kt!==void 0){if(B.currentProgram===Kt&&B.lightsStateVersion===ut)return Pu(v,Mt),Kt}else Mt.uniforms=Et.getUniforms(v),v.onBeforeCompile(Mt,M),Kt=Et.acquireProgram(Mt,bt),Wt.set(bt,Kt),B.uniforms=Mt.uniforms;let St=B.uniforms;return(!v.isShaderMaterial&&!v.isRawShaderMaterial||v.clipping===!0)&&(St.clippingPlanes=et.uniform),Pu(v,Mt),B.needsLights=Tp(v),B.lightsStateVersion=ut,B.needsLights&&(St.ambientLightColor.value=L.state.ambient,St.lightProbe.value=L.state.probe,St.directionalLights.value=L.state.directional,St.directionalLightShadows.value=L.state.directionalShadow,St.spotLights.value=L.state.spot,St.spotLightShadows.value=L.state.spotShadow,St.rectAreaLights.value=L.state.rectArea,St.ltc_1.value=L.state.rectAreaLTC1,St.ltc_2.value=L.state.rectAreaLTC2,St.pointLights.value=L.state.point,St.pointLightShadows.value=L.state.pointShadow,St.hemisphereLights.value=L.state.hemi,St.directionalShadowMap.value=L.state.directionalShadowMap,St.directionalShadowMatrix.value=L.state.directionalShadowMatrix,St.spotShadowMap.value=L.state.spotShadowMap,St.spotLightMatrix.value=L.state.spotLightMatrix,St.spotLightMap.value=L.state.spotLightMap,St.pointShadowMap.value=L.state.pointShadowMap,St.pointShadowMatrix.value=L.state.pointShadowMatrix),B.currentProgram=Kt,B.uniformsList=null,Kt}function Iu(v){if(v.uniformsList===null){let P=v.currentProgram.getUniforms();v.uniformsList=nr.seqWithValue(P.seq,v.uniforms)}return v.uniformsList}function Pu(v,P){let O=Ut.get(v);O.outputColorSpace=P.outputColorSpace,O.batching=P.batching,O.batchingColor=P.batchingColor,O.instancing=P.instancing,O.instancingColor=P.instancingColor,O.instancingMorph=P.instancingMorph,O.skinning=P.skinning,O.morphTargets=P.morphTargets,O.morphNormals=P.morphNormals,O.morphColors=P.morphColors,O.morphTargetsCount=P.morphTargetsCount,O.numClippingPlanes=P.numClippingPlanes,O.numIntersection=P.numClipIntersection,O.vertexAlphas=P.vertexAlphas,O.vertexTangents=P.vertexTangents,O.toneMapping=P.toneMapping}function wp(v,P,O,B,L){P.isScene!==!0&&(P=ke),S.resetTextureUnits();let nt=P.fog,ut=B.isMeshStandardMaterial?P.environment:null,Mt=U===null?M.outputColorSpace:U.isXRRenderTarget===!0?U.texture.colorSpace:dr,bt=(B.isMeshStandardMaterial?F:x).get(B.envMap||ut),Wt=B.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,Kt=!!O.attributes.tangent&&(!!B.normalMap||B.anisotropy>0),St=!!O.morphAttributes.position,ge=!!O.morphAttributes.normal,Ae=!!O.morphAttributes.color,Ce=Ki;B.toneMapped&&(U===null||U.isXRRenderTarget===!0)&&(Ce=M.toneMapping);let An=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,_e=An!==void 0?An.length:0,Tt=Ut.get(B),_i=f.state.lights;if(st===!0&&(wt===!0||v!==y)){let Gn=v===y&&B.id===b;et.setState(B,v,Gn)}let ve=!1;B.version===Tt.__version?(Tt.needsLights&&Tt.lightsStateVersion!==_i.state.version||Tt.outputColorSpace!==Mt||L.isBatchedMesh&&Tt.batching===!1||!L.isBatchedMesh&&Tt.batching===!0||L.isBatchedMesh&&Tt.batchingColor===!0&&L.colorTexture===null||L.isBatchedMesh&&Tt.batchingColor===!1&&L.colorTexture!==null||L.isInstancedMesh&&Tt.instancing===!1||!L.isInstancedMesh&&Tt.instancing===!0||L.isSkinnedMesh&&Tt.skinning===!1||!L.isSkinnedMesh&&Tt.skinning===!0||L.isInstancedMesh&&Tt.instancingColor===!0&&L.instanceColor===null||L.isInstancedMesh&&Tt.instancingColor===!1&&L.instanceColor!==null||L.isInstancedMesh&&Tt.instancingMorph===!0&&L.morphTexture===null||L.isInstancedMesh&&Tt.instancingMorph===!1&&L.morphTexture!==null||Tt.envMap!==bt||B.fog===!0&&Tt.fog!==nt||Tt.numClippingPlanes!==void 0&&(Tt.numClippingPlanes!==et.numPlanes||Tt.numIntersection!==et.numIntersection)||Tt.vertexAlphas!==Wt||Tt.vertexTangents!==Kt||Tt.morphTargets!==St||Tt.morphNormals!==ge||Tt.morphColors!==Ae||Tt.toneMapping!==Ce||Tt.morphTargetsCount!==_e)&&(ve=!0):(ve=!0,Tt.__version=B.version);let Zn=Tt.currentProgram;ve===!0&&(Zn=Fa(B,P,L));let Us=!1,Un=!1,Pr=!1,Ie=Zn.getUniforms(),ai=Tt.uniforms;if(kt.useProgram(Zn.program)&&(Us=!0,Un=!0,Pr=!0),B.id!==b&&(b=B.id,Un=!0),Us||y!==v){kt.buffers.depth.getReversed()?(lt.copy(v.projectionMatrix),Pm(lt),Lm(lt),Ie.setValue(D,"projectionMatrix",lt)):Ie.setValue(D,"projectionMatrix",v.projectionMatrix),Ie.setValue(D,"viewMatrix",v.matrixWorldInverse);let Hi=Ie.map.cameraPosition;Hi!==void 0&&Hi.setValue(D,Yt.setFromMatrixPosition(v.matrixWorld)),le.logarithmicDepthBuffer&&Ie.setValue(D,"logDepthBufFC",2/(Math.log(v.far+1)/Math.LN2)),(B.isMeshPhongMaterial||B.isMeshToonMaterial||B.isMeshLambertMaterial||B.isMeshBasicMaterial||B.isMeshStandardMaterial||B.isShaderMaterial)&&Ie.setValue(D,"isOrthographic",v.isOrthographicCamera===!0),y!==v&&(y=v,Un=!0,Pr=!0)}if(L.isSkinnedMesh){Ie.setOptional(D,L,"bindMatrix"),Ie.setOptional(D,L,"bindMatrixInverse");let Gn=L.skeleton;Gn&&(Gn.boneTexture===null&&Gn.computeBoneTexture(),Ie.setValue(D,"boneTexture",Gn.boneTexture,S))}L.isBatchedMesh&&(Ie.setOptional(D,L,"batchingTexture"),Ie.setValue(D,"batchingTexture",L._matricesTexture,S),Ie.setOptional(D,L,"batchingIdTexture"),Ie.setValue(D,"batchingIdTexture",L._indirectTexture,S),Ie.setOptional(D,L,"batchingColorTexture"),L._colorsTexture!==null&&Ie.setValue(D,"batchingColorTexture",L._colorsTexture,S));let Lr=O.morphAttributes;if((Lr.position!==void 0||Lr.normal!==void 0||Lr.color!==void 0)&&Vt.update(L,O,Zn),(Un||Tt.receiveShadow!==L.receiveShadow)&&(Tt.receiveShadow=L.receiveShadow,Ie.setValue(D,"receiveShadow",L.receiveShadow)),B.isMeshGouraudMaterial&&B.envMap!==null&&(ai.envMap.value=bt,ai.flipEnvMap.value=bt.isCubeTexture&&bt.isRenderTargetTexture===!1?-1:1),B.isMeshStandardMaterial&&B.envMap===null&&P.environment!==null&&(ai.envMapIntensity.value=P.environmentIntensity),Un&&(Ie.setValue(D,"toneMappingExposure",M.toneMappingExposure),Tt.needsLights&&Ep(ai,Pr),nt&&B.fog===!0&&ct.refreshFogUniforms(ai,nt),ct.refreshMaterialUniforms(ai,B,W,it,f.state.transmissionRenderTarget[v.id]),nr.upload(D,Iu(Tt),ai,S)),B.isShaderMaterial&&B.uniformsNeedUpdate===!0&&(nr.upload(D,Iu(Tt),ai,S),B.uniformsNeedUpdate=!1),B.isSpriteMaterial&&Ie.setValue(D,"center",L.center),Ie.setValue(D,"modelViewMatrix",L.modelViewMatrix),Ie.setValue(D,"normalMatrix",L.normalMatrix),Ie.setValue(D,"modelMatrix",L.matrixWorld),B.isShaderMaterial||B.isRawShaderMaterial){let Gn=B.uniformsGroups;for(let Hi=0,Vi=Gn.length;Hi<Vi;Hi++){let Lu=Gn[Hi];I.update(Lu,Zn),I.bind(Lu,Zn)}}return Zn}function Ep(v,P){v.ambientLightColor.needsUpdate=P,v.lightProbe.needsUpdate=P,v.directionalLights.needsUpdate=P,v.directionalLightShadows.needsUpdate=P,v.pointLights.needsUpdate=P,v.pointLightShadows.needsUpdate=P,v.spotLights.needsUpdate=P,v.spotLightShadows.needsUpdate=P,v.rectAreaLights.needsUpdate=P,v.hemisphereLights.needsUpdate=P}function Tp(v){return v.isMeshLambertMaterial||v.isMeshToonMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isShadowMaterial||v.isShaderMaterial&&v.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return U},this.setRenderTargetTextures=function(v,P,O){Ut.get(v.texture).__webglTexture=P,Ut.get(v.depthTexture).__webglTexture=O;let B=Ut.get(v);B.__hasExternalTextures=!0,B.__autoAllocateDepthBuffer=O===void 0,B.__autoAllocateDepthBuffer||oe.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),B.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(v,P){let O=Ut.get(v);O.__webglFramebuffer=P,O.__useDefaultFramebuffer=P===void 0},this.setRenderTarget=function(v,P=0,O=0){U=v,A=P,R=O;let B=!0,L=null,nt=!1,ut=!1;if(v){let bt=Ut.get(v);if(bt.__useDefaultFramebuffer!==void 0)kt.bindFramebuffer(D.FRAMEBUFFER,null),B=!1;else if(bt.__webglFramebuffer===void 0)S.setupRenderTarget(v);else if(bt.__hasExternalTextures)S.rebindTextures(v,Ut.get(v.texture).__webglTexture,Ut.get(v.depthTexture).__webglTexture);else if(v.depthBuffer){let St=v.depthTexture;if(bt.__boundDepthTexture!==St){if(St!==null&&Ut.has(St)&&(v.width!==St.image.width||v.height!==St.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");S.setupDepthRenderbuffer(v)}}let Wt=v.texture;(Wt.isData3DTexture||Wt.isDataArrayTexture||Wt.isCompressedArrayTexture)&&(ut=!0);let Kt=Ut.get(v).__webglFramebuffer;v.isWebGLCubeRenderTarget?(Array.isArray(Kt[P])?L=Kt[P][O]:L=Kt[P],nt=!0):v.samples>0&&S.useMultisampledRTT(v)===!1?L=Ut.get(v).__webglMultisampledFramebuffer:Array.isArray(Kt)?L=Kt[O]:L=Kt,C.copy(v.viewport),V.copy(v.scissor),H=v.scissorTest}else C.copy(Pt).multiplyScalar(W).floor(),V.copy(ee).multiplyScalar(W).floor(),H=we;if(kt.bindFramebuffer(D.FRAMEBUFFER,L)&&B&&kt.drawBuffers(v,L),kt.viewport(C),kt.scissor(V),kt.setScissorTest(H),nt){let bt=Ut.get(v.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_CUBE_MAP_POSITIVE_X+P,bt.__webglTexture,O)}else if(ut){let bt=Ut.get(v.texture),Wt=P||0;D.framebufferTextureLayer(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,bt.__webglTexture,O||0,Wt)}b=-1},this.readRenderTargetPixels=function(v,P,O,B,L,nt,ut){if(!(v&&v.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Mt=Ut.get(v).__webglFramebuffer;if(v.isWebGLCubeRenderTarget&&ut!==void 0&&(Mt=Mt[ut]),Mt){kt.bindFramebuffer(D.FRAMEBUFFER,Mt);try{let bt=v.texture,Wt=bt.format,Kt=bt.type;if(!le.textureFormatReadable(Wt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!le.textureTypeReadable(Kt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}P>=0&&P<=v.width-B&&O>=0&&O<=v.height-L&&D.readPixels(P,O,B,L,jt.convert(Wt),jt.convert(Kt),nt)}finally{let bt=U!==null?Ut.get(U).__webglFramebuffer:null;kt.bindFramebuffer(D.FRAMEBUFFER,bt)}}},this.readRenderTargetPixelsAsync=async function(v,P,O,B,L,nt,ut){if(!(v&&v.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Mt=Ut.get(v).__webglFramebuffer;if(v.isWebGLCubeRenderTarget&&ut!==void 0&&(Mt=Mt[ut]),Mt){let bt=v.texture,Wt=bt.format,Kt=bt.type;if(!le.textureFormatReadable(Wt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!le.textureTypeReadable(Kt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(P>=0&&P<=v.width-B&&O>=0&&O<=v.height-L){kt.bindFramebuffer(D.FRAMEBUFFER,Mt);let St=D.createBuffer();D.bindBuffer(D.PIXEL_PACK_BUFFER,St),D.bufferData(D.PIXEL_PACK_BUFFER,nt.byteLength,D.STREAM_READ),D.readPixels(P,O,B,L,jt.convert(Wt),jt.convert(Kt),0);let ge=U!==null?Ut.get(U).__webglFramebuffer:null;kt.bindFramebuffer(D.FRAMEBUFFER,ge);let Ae=D.fenceSync(D.SYNC_GPU_COMMANDS_COMPLETE,0);return D.flush(),await Im(D,Ae,4),D.bindBuffer(D.PIXEL_PACK_BUFFER,St),D.getBufferSubData(D.PIXEL_PACK_BUFFER,0,nt),D.deleteBuffer(St),D.deleteSync(Ae),nt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(v,P=null,O=0){v.isTexture!==!0&&(Hr("WebGLRenderer: copyFramebufferToTexture function signature has changed."),P=arguments[0]||null,v=arguments[1]);let B=Math.pow(2,-O),L=Math.floor(v.image.width*B),nt=Math.floor(v.image.height*B),ut=P!==null?P.x:0,Mt=P!==null?P.y:0;S.setTexture2D(v,0),D.copyTexSubImage2D(D.TEXTURE_2D,O,0,0,ut,Mt,L,nt),kt.unbindTexture()},this.copyTextureToTexture=function(v,P,O=null,B=null,L=0){v.isTexture!==!0&&(Hr("WebGLRenderer: copyTextureToTexture function signature has changed."),B=arguments[0]||null,v=arguments[1],P=arguments[2],L=arguments[3]||0,O=null);let nt,ut,Mt,bt,Wt,Kt,St,ge,Ae,Ce=v.isCompressedTexture?v.mipmaps[L]:v.image;O!==null?(nt=O.max.x-O.min.x,ut=O.max.y-O.min.y,Mt=O.isBox3?O.max.z-O.min.z:1,bt=O.min.x,Wt=O.min.y,Kt=O.isBox3?O.min.z:0):(nt=Ce.width,ut=Ce.height,Mt=Ce.depth||1,bt=0,Wt=0,Kt=0),B!==null?(St=B.x,ge=B.y,Ae=B.z):(St=0,ge=0,Ae=0);let An=jt.convert(P.format),_e=jt.convert(P.type),Tt;P.isData3DTexture?(S.setTexture3D(P,0),Tt=D.TEXTURE_3D):P.isDataArrayTexture||P.isCompressedArrayTexture?(S.setTexture2DArray(P,0),Tt=D.TEXTURE_2D_ARRAY):(S.setTexture2D(P,0),Tt=D.TEXTURE_2D),D.pixelStorei(D.UNPACK_FLIP_Y_WEBGL,P.flipY),D.pixelStorei(D.UNPACK_PREMULTIPLY_ALPHA_WEBGL,P.premultiplyAlpha),D.pixelStorei(D.UNPACK_ALIGNMENT,P.unpackAlignment);let _i=D.getParameter(D.UNPACK_ROW_LENGTH),ve=D.getParameter(D.UNPACK_IMAGE_HEIGHT),Zn=D.getParameter(D.UNPACK_SKIP_PIXELS),Us=D.getParameter(D.UNPACK_SKIP_ROWS),Un=D.getParameter(D.UNPACK_SKIP_IMAGES);D.pixelStorei(D.UNPACK_ROW_LENGTH,Ce.width),D.pixelStorei(D.UNPACK_IMAGE_HEIGHT,Ce.height),D.pixelStorei(D.UNPACK_SKIP_PIXELS,bt),D.pixelStorei(D.UNPACK_SKIP_ROWS,Wt),D.pixelStorei(D.UNPACK_SKIP_IMAGES,Kt);let Pr=v.isDataArrayTexture||v.isData3DTexture,Ie=P.isDataArrayTexture||P.isData3DTexture;if(v.isRenderTargetTexture||v.isDepthTexture){let ai=Ut.get(v),Lr=Ut.get(P),Gn=Ut.get(ai.__renderTarget),Hi=Ut.get(Lr.__renderTarget);kt.bindFramebuffer(D.READ_FRAMEBUFFER,Gn.__webglFramebuffer),kt.bindFramebuffer(D.DRAW_FRAMEBUFFER,Hi.__webglFramebuffer);for(let Vi=0;Vi<Mt;Vi++)Pr&&D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Ut.get(v).__webglTexture,L,Kt+Vi),v.isDepthTexture?(Ie&&D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Ut.get(P).__webglTexture,L,Ae+Vi),D.blitFramebuffer(bt,Wt,nt,ut,St,ge,nt,ut,D.DEPTH_BUFFER_BIT,D.NEAREST)):Ie?D.copyTexSubImage3D(Tt,L,St,ge,Ae+Vi,bt,Wt,nt,ut):D.copyTexSubImage2D(Tt,L,St,ge,Ae+Vi,bt,Wt,nt,ut);kt.bindFramebuffer(D.READ_FRAMEBUFFER,null),kt.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else Ie?v.isDataTexture||v.isData3DTexture?D.texSubImage3D(Tt,L,St,ge,Ae,nt,ut,Mt,An,_e,Ce.data):P.isCompressedArrayTexture?D.compressedTexSubImage3D(Tt,L,St,ge,Ae,nt,ut,Mt,An,Ce.data):D.texSubImage3D(Tt,L,St,ge,Ae,nt,ut,Mt,An,_e,Ce):v.isDataTexture?D.texSubImage2D(D.TEXTURE_2D,L,St,ge,nt,ut,An,_e,Ce.data):v.isCompressedTexture?D.compressedTexSubImage2D(D.TEXTURE_2D,L,St,ge,Ce.width,Ce.height,An,Ce.data):D.texSubImage2D(D.TEXTURE_2D,L,St,ge,nt,ut,An,_e,Ce);D.pixelStorei(D.UNPACK_ROW_LENGTH,_i),D.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ve),D.pixelStorei(D.UNPACK_SKIP_PIXELS,Zn),D.pixelStorei(D.UNPACK_SKIP_ROWS,Us),D.pixelStorei(D.UNPACK_SKIP_IMAGES,Un),L===0&&P.generateMipmaps&&D.generateMipmap(Tt),kt.unbindTexture()},this.copyTextureToTexture3D=function(v,P,O=null,B=null,L=0){return v.isTexture!==!0&&(Hr("WebGLRenderer: copyTextureToTexture3D function signature has changed."),O=arguments[0]||null,B=arguments[1]||null,v=arguments[2],P=arguments[3],L=arguments[4]||0),Hr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(v,P,O,B,L)},this.initRenderTarget=function(v){Ut.get(v).__webglFramebuffer===void 0&&S.setupRenderTarget(v)},this.initTexture=function(v){v.isCubeTexture?S.setTextureCube(v,0):v.isData3DTexture?S.setTexture3D(v,0):v.isDataArrayTexture||v.isCompressedArrayTexture?S.setTexture2DArray(v,0):S.setTexture2D(v,0),kt.unbindTexture()},this.resetState=function(){A=0,R=0,U=null,kt.reset(),Te.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ai}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorspace=de._getDrawingBufferColorSpace(t),e.unpackColorSpace=de._getUnpackColorSpace()}};var Po=class n{constructor(t,e=1,i=1e3){this.isFog=!0,this.name="",this.color=new Lt(t),this.near=e,this.far=i}clone(){return new n(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Lo=class extends Qe{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new In,this.environmentIntensity=1,this.environmentRotation=new In,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Kr=class extends Rn{constructor(t=null,e=1,i=1,s,r,a,o,l,c=sn,h=sn,u,d){super(null,a,o,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:t,width:e,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Do=class extends Fn{constructor(t,e,i,s=1){super(t,e,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},Js=new xe,kf=new xe,ro=[],Nf=new ti,Tv=new xe,Fr=new Ct,Or=new ts,cr=class extends Ct{constructor(t,e,i){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new Do(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<i;s++)this.setMatrixAt(s,Tv)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new ti),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,Js),Nf.copy(t.boundingBox).applyMatrix4(Js),this.boundingBox.union(Nf)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new ts),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<e;i++)this.getMatrixAt(i,Js),Or.copy(t.boundingSphere).applyMatrix4(Js),this.boundingSphere.union(Or)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let i=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=i.length+1,a=t*r+1;for(let o=0;o<i.length;o++)i[o]=s[a+o]}raycast(t,e){let i=this.matrixWorld,s=this.count;if(Fr.geometry=this.geometry,Fr.material=this.material,Fr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Or.copy(this.boundingSphere),Or.applyMatrix4(i),t.ray.intersectsSphere(Or)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Js),kf.multiplyMatrices(i,Js),Fr.matrixWorld=kf,Fr.raycast(t,ro);for(let a=0,o=ro.length;a<o;a++){let l=ro[a];l.instanceId=r,l.object=this,e.push(l)}ro.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new Do(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let i=e.morphTargetInfluences,s=i.length+1;this.morphTexture===null&&(this.morphTexture=new Kr(new Float32Array(s*this.count),s,this.count,sa,hi));let r=this.morphTexture.source.data.data,a=0;for(let c=0;c<i.length;c++)a+=i[c];let o=this.geometry.morphTargetsRelative?1:1-a,l=s*t;r[l]=o,r.set(i,l+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}};var hr=class extends es{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Lt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},Uo=new T,ko=new T,Ff=new xe,Br=new Zr,ao=new ts,Zl=new T,Of=new T,Qc=class extends Qe{constructor(t=new Mn,e=new hr){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[0];for(let s=1,r=e.count;s<r;s++)Uo.fromBufferAttribute(e,s-1),ko.fromBufferAttribute(e,s),i[s]=i[s-1],i[s]+=Uo.distanceTo(ko);t.setAttribute("lineDistance",new De(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){let i=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),ao.copy(i.boundingSphere),ao.applyMatrix4(s),ao.radius+=r,t.ray.intersectsSphere(ao)===!1)return;Ff.copy(s).invert(),Br.copy(t.ray).applyMatrix4(Ff);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=i.index,d=i.attributes.position;if(h!==null){let p=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let _=p,m=g-1;_<m;_+=c){let f=h.getX(_),E=h.getX(_+1),w=oo(this,t,Br,l,f,E);w&&e.push(w)}if(this.isLineLoop){let _=h.getX(g-1),m=h.getX(p),f=oo(this,t,Br,l,_,m);f&&e.push(f)}}else{let p=Math.max(0,a.start),g=Math.min(d.count,a.start+a.count);for(let _=p,m=g-1;_<m;_+=c){let f=oo(this,t,Br,l,_,_+1);f&&e.push(f)}if(this.isLineLoop){let _=oo(this,t,Br,l,g-1,p);_&&e.push(_)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function oo(n,t,e,i,s,r){let a=n.geometry.attributes.position;if(Uo.fromBufferAttribute(a,s),ko.fromBufferAttribute(a,r),e.distanceSqToSegment(Uo,ko,Zl,Of)>i)return;Zl.applyMatrix4(n.matrixWorld);let l=t.ray.origin.distanceTo(Zl);if(!(l<t.near||l>t.far))return{distance:l,point:Of.clone().applyMatrix4(n.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:n}}var Bf=new T,zf=new T,jr=class extends Qc{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,i=[];for(let s=0,r=e.count;s<r;s+=2)Bf.fromBufferAttribute(e,s),zf.fromBufferAttribute(e,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+Bf.distanceTo(zf);t.setAttribute("lineDistance",new De(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var ur=class extends Rn{constructor(t,e,i,s,r,a,o,l,c){super(t,e,i,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var th=class n extends Mn{constructor(t=1,e=1,i=1,s=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:i,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],p=[],g=0,_=[],m=i/2,f=0;E(),a===!1&&(t>0&&w(!0),e>0&&w(!1)),this.setIndex(h),this.setAttribute("position",new De(u,3)),this.setAttribute("normal",new De(d,3)),this.setAttribute("uv",new De(p,2));function E(){let M=new T,N=new T,A=0,R=(e-t)/i;for(let U=0;U<=r;U++){let b=[],y=U/r,C=y*(e-t)+t;for(let V=0;V<=s;V++){let H=V/s,X=H*l+o,j=Math.sin(X),q=Math.cos(X);N.x=C*j,N.y=-y*i+m,N.z=C*q,u.push(N.x,N.y,N.z),M.set(j,R,q).normalize(),d.push(M.x,M.y,M.z),p.push(H,1-y),b.push(g++)}_.push(b)}for(let U=0;U<s;U++)for(let b=0;b<r;b++){let y=_[b][U],C=_[b+1][U],V=_[b+1][U+1],H=_[b][U+1];(t>0||b!==0)&&(h.push(y,C,H),A+=3),(e>0||b!==r-1)&&(h.push(C,V,H),A+=3)}c.addGroup(f,A,0),f+=A}function w(M){let N=g,A=new se,R=new T,U=0,b=M===!0?t:e,y=M===!0?1:-1;for(let V=1;V<=s;V++)u.push(0,m*y,0),d.push(0,y,0),p.push(.5,.5),g++;let C=g;for(let V=0;V<=s;V++){let X=V/s*l+o,j=Math.cos(X),q=Math.sin(X);R.x=b*q,R.y=m*y,R.z=b*j,u.push(R.x,R.y,R.z),d.push(0,y,0),A.x=j*.5+.5,A.y=q*.5*y+.5,p.push(A.x,A.y),g++}for(let V=0;V<s;V++){let H=N+V,X=C+V;M===!0?h.push(X,X+1,H):h.push(X+1,X,H),U+=3}c.addGroup(f,U,M===!0?1:2),f+=U}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Qr=class n extends th{constructor(t=1,e=1,i=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,t,e,i,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:i,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(t){return new n(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var lo=new T,co=new T,Jl=new T,ho=new Ji,ta=class extends Mn{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let s=Math.pow(10,4),r=Math.cos(tr*e),a=t.getIndex(),o=t.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],u=new Array(3),d={},p=[];for(let g=0;g<l;g+=3){a?(c[0]=a.getX(g),c[1]=a.getX(g+1),c[2]=a.getX(g+2)):(c[0]=g,c[1]=g+1,c[2]=g+2);let{a:_,b:m,c:f}=ho;if(_.fromBufferAttribute(o,c[0]),m.fromBufferAttribute(o,c[1]),f.fromBufferAttribute(o,c[2]),ho.getNormal(Jl),u[0]=`${Math.round(_.x*s)},${Math.round(_.y*s)},${Math.round(_.z*s)}`,u[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,u[2]=`${Math.round(f.x*s)},${Math.round(f.y*s)},${Math.round(f.z*s)}`,!(u[0]===u[1]||u[1]===u[2]||u[2]===u[0]))for(let E=0;E<3;E++){let w=(E+1)%3,M=u[E],N=u[w],A=ho[h[E]],R=ho[h[w]],U=`${M}_${N}`,b=`${N}_${M}`;b in d&&d[b]?(Jl.dot(d[b].normal)<=r&&(p.push(A.x,A.y,A.z),p.push(R.x,R.y,R.z)),d[b]=null):U in d||(d[U]={index0:c[E],index1:c[w],normal:Jl.clone()})}}for(let g in d)if(d[g]){let{index0:_,index1:m}=d[g];lo.fromBufferAttribute(o,_),co.fromBufferAttribute(o,m),p.push(lo.x,lo.y,lo.z),p.push(co.x,co.y,co.z)}this.setAttribute("position",new De(p,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};var ea=class n extends Mn{constructor(t=.5,e=1,i=32,s=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:i,phiSegments:s,thetaStart:r,thetaLength:a},i=Math.max(3,i),s=Math.max(1,s);let o=[],l=[],c=[],h=[],u=t,d=(e-t)/s,p=new T,g=new se;for(let _=0;_<=s;_++){for(let m=0;m<=i;m++){let f=r+m/i*a;p.x=u*Math.cos(f),p.y=u*Math.sin(f),l.push(p.x,p.y,p.z),c.push(0,0,1),g.x=(p.x/e+1)/2,g.y=(p.y/e+1)/2,h.push(g.x,g.y)}u+=d}for(let _=0;_<s;_++){let m=_*(i+1);for(let f=0;f<i;f++){let E=f+m,w=E,M=E+i+1,N=E+i+2,A=E+1;o.push(w,M,A),o.push(M,N,A)}}this.setIndex(o),this.setAttribute("position",new De(l,3)),this.setAttribute("normal",new De(c,3)),this.setAttribute("uv",new De(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}};var No=class n extends Mn{constructor(t=1,e=32,i=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:i,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},e=Math.max(3,Math.floor(e)),i=Math.max(2,Math.floor(i));let l=Math.min(a+o,Math.PI),c=0,h=[],u=new T,d=new T,p=[],g=[],_=[],m=[];for(let f=0;f<=i;f++){let E=[],w=f/i,M=0;f===0&&a===0?M=.5/e:f===i&&l===Math.PI&&(M=-.5/e);for(let N=0;N<=e;N++){let A=N/e;u.x=-t*Math.cos(s+A*r)*Math.sin(a+w*o),u.y=t*Math.cos(a+w*o),u.z=t*Math.sin(s+A*r)*Math.sin(a+w*o),g.push(u.x,u.y,u.z),d.copy(u).normalize(),_.push(d.x,d.y,d.z),m.push(A+M,1-w),E.push(c++)}h.push(E)}for(let f=0;f<i;f++)for(let E=0;E<e;E++){let w=h[f][E+1],M=h[f][E],N=h[f+1][E],A=h[f+1][E+1];(f!==0||a>0)&&p.push(w,M,A),(f!==i-1||l<Math.PI)&&p.push(M,N,A)}this.setIndex(p),this.setAttribute("position",new De(g,3)),this.setAttribute("normal",new De(_,3)),this.setAttribute("uv",new De(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var rn=class extends es{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=id,this.normalScale=new se(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new In,this.combine=mh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};function uo(n,t,e){return!n||!e&&n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function Av(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}var fr=class{constructor(t,e,i,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,s=e[i],r=e[i-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=i+2;;){if(s===void 0){if(t<r)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(r=s,s=e[++i],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(i=2,r=o);for(let l=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(s=r,r=e[--i-1],t>=r)break t}a=i,i=0;break e}break n}for(;i<a;){let o=i+a>>>1;t<e[o]?a=o:i=o+1}if(s=e[i],r=e[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=i[r+a];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},eh=class extends fr{constructor(t,e,i,s){super(t,e,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Fu,endingEnd:Fu}}intervalChanged_(t,e,i){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Ou:r=t,o=2*e-i;break;case Bu:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=i}if(l===void 0)switch(this.getSettings_().endingEnd){case Ou:a=t,l=2*i-e;break;case Bu:a=1,l=i+s[1]-s[0];break;default:a=t-1,l=e}let c=(i-e)*.5,h=this.valueSize;this._weightPrev=c/(e-o),this._weightNext=c/(l-i),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,p=this._weightNext,g=(i-e)/(s-e),_=g*g,m=_*g,f=-d*m+2*d*_-d*g,E=(1+d)*m+(-1.5-2*d)*_+(-.5+d)*g+1,w=(-1-p)*m+(1.5+p)*_+.5*g,M=p*m-p*_;for(let N=0;N!==o;++N)r[N]=f*a[h+N]+E*a[c+N]+w*a[l+N]+M*a[u+N];return r}},nh=class extends fr{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=(i-e)/(s-e),u=1-h;for(let d=0;d!==o;++d)r[d]=a[c+d]*u+a[l+d]*h;return r}},ih=class extends fr{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t){return this.copySampleValue_(t-1)}},ei=class{constructor(t,e,i,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=uo(e,this.TimeBufferType),this.values=uo(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:uo(t.times,Array),values:uo(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(i.interpolation=s)}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new ih(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new nh(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new eh(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case _o:e=this.InterpolantFactoryMethodDiscrete;break;case Nc:e=this.InterpolantFactoryMethodLinear;break;case Ml:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return _o;case this.InterpolantFactoryMethodLinear:return Nc;case this.InterpolantFactoryMethodSmooth:return Ml}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]*=t}return this}trim(t,e){let i=this.times,s=i.length,r=0,a=s-1;for(;r!==s&&i[r]<t;)++r;for(;a!==-1&&i[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=i.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let l=i[o];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(s!==void 0&&Av(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,o,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===Ml,r=t.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=t[o],h=t[o+1];if(c!==h&&(o!==1||c!==t[0]))if(s)l=!0;else{let u=o*i,d=u-i,p=u+i;for(let g=0;g!==i;++g){let _=e[u+g];if(_!==e[d+g]||_!==e[p+g]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let u=o*i,d=a*i;for(let p=0;p!==i;++p)e[d+p]=e[u+p]}++a}}if(r>0){t[a]=t[r];for(let o=r*i,l=a*i,c=0;c!==i;++c)e[l+c]=e[o+c];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,s=new i(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};ei.prototype.TimeBufferType=Float32Array;ei.prototype.ValueBufferType=Float32Array;ei.prototype.DefaultInterpolation=Nc;var bs=class extends ei{constructor(t,e,i){super(t,e,i)}};bs.prototype.ValueTypeName="bool";bs.prototype.ValueBufferType=Array;bs.prototype.DefaultInterpolation=_o;bs.prototype.InterpolantFactoryMethodLinear=void 0;bs.prototype.InterpolantFactoryMethodSmooth=void 0;var sh=class extends ei{};sh.prototype.ValueTypeName="color";var rh=class extends ei{};rh.prototype.ValueTypeName="number";var ah=class extends fr{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(i-e)/(s-e),c=t*o;for(let h=c+o;c!==h;c+=4)Cn.slerpFlat(r,0,a,c-o,a,c,l);return r}},Fo=class extends ei{InterpolantFactoryMethodLinear(t){return new ah(this.times,this.values,this.getValueSize(),t)}};Fo.prototype.ValueTypeName="quaternion";Fo.prototype.InterpolantFactoryMethodSmooth=void 0;var Ss=class extends ei{constructor(t,e,i){super(t,e,i)}};Ss.prototype.ValueTypeName="string";Ss.prototype.ValueBufferType=Array;Ss.prototype.DefaultInterpolation=_o;Ss.prototype.InterpolantFactoryMethodLinear=void 0;Ss.prototype.InterpolantFactoryMethodSmooth=void 0;var oh=class extends ei{};oh.prototype.ValueTypeName="vector";var lh=class{constructor(t,e,i){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let p=c[u],g=c[u+1];if(p.global&&(p.lastIndex=0),p.test(h))return g}return null}}},Rv=new lh,ch=class{constructor(t){this.manager=t!==void 0?t:Rv,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let i=this;return new Promise(function(s,r){i.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}};ch.DEFAULT_MATERIAL_NAME="__DEFAULT";var na=class extends Qe{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Lt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},Oo=class extends na{constructor(t,e,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Qe.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Lt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},$l=new xe,Hf=new T,Vf=new T,Bo=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new se(512,512),this.map=null,this.mapPass=null,this.matrix=new xe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new $r,this._frameExtents=new se(1,1),this._viewportCount=1,this._viewports=[new ye(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,i=this.matrix;Hf.setFromMatrixPosition(t.matrixWorld),e.position.copy(Hf),Vf.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Vf),e.updateMatrixWorld(),$l.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix($l),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply($l)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var Gf=new xe,zr=new T,Kl=new T,hh=class extends Bo{constructor(){super(new pn(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new se(4,2),this._viewportCount=6,this._viewports=[new ye(2,1,1,1),new ye(0,1,1,1),new ye(3,1,1,1),new ye(1,1,1,1),new ye(3,0,1,1),new ye(1,0,1,1)],this._cubeDirections=[new T(1,0,0),new T(-1,0,0),new T(0,0,1),new T(0,0,-1),new T(0,1,0),new T(0,-1,0)],this._cubeUps=[new T(0,1,0),new T(0,1,0),new T(0,1,0),new T(0,1,0),new T(0,0,1),new T(0,0,-1)]}updateMatrices(t,e=0){let i=this.camera,s=this.matrix,r=t.distance||i.far;r!==i.far&&(i.far=r,i.updateProjectionMatrix()),zr.setFromMatrixPosition(t.matrixWorld),i.position.copy(zr),Kl.copy(i.position),Kl.add(this._cubeDirections[e]),i.up.copy(this._cubeUps[e]),i.lookAt(Kl),i.updateMatrixWorld(),s.makeTranslation(-zr.x,-zr.y,-zr.z),Gf.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Gf)}},zo=class extends na{constructor(t,e,i=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=s,this.shadow=new hh}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}},uh=class extends Bo{constructor(){super(new Ao(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ho=class extends na{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Qe.DEFAULT_UP),this.updateMatrix(),this.target=new Qe,this.shadow=new uh}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var wh="\\[\\]\\.:\\/",Cv=new RegExp("["+wh+"]","g"),Eh="[^"+wh+"]",Iv="[^"+wh.replace("\\.","")+"]",Pv=/((?:WC+[\/:])*)/.source.replace("WC",Eh),Lv=/(WCOD+)?/.source.replace("WCOD",Iv),Dv=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Eh),Uv=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Eh),kv=new RegExp("^"+Pv+Lv+Dv+Uv+"$"),Nv=["material","materials","bones","map"],fh=class{constructor(t,e,i){let s=i||Le.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Le=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Cv,"")}static parseTrackName(t){let e=kv.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);Nv.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let l=i(o.children);if(l)return l}return null},s=i(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)t[e++]=i[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let c=e.objectIndex;switch(i){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(c!==void 0){if(t[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let a=t[s];if(a===void 0){let c=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?o=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Le.Composite=fh;Le.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Le.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Le.prototype.GetterByBindingType=[Le.prototype._getValue_direct,Le.prototype._getValue_array,Le.prototype._getValue_arrayElement,Le.prototype._getValue_toArray];Le.prototype.SetterByBindingTypeAndVersioning=[[Le.prototype._setValue_direct,Le.prototype._setValue_direct_setNeedsUpdate,Le.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_array,Le.prototype._setValue_array_setNeedsUpdate,Le.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_arrayElement,Le.prototype._setValue_arrayElement_setNeedsUpdate,Le.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_fromArray,Le.prototype._setValue_fromArray_setNeedsUpdate,Le.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var wM=new Float32Array(1);var Wf=new xe,Vo=class{constructor(t,e,i=0,s=1/0){this.ray=new Zr(t,e),this.near=i,this.far=s,this.camera=null,this.layers=new Jr,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,(e.near+e.far)/(e.near-e.far)).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):console.error("THREE.Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return Wf.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Wf),this}intersectObject(t,e=!0,i=[]){return dh(t,this,i,e),i.sort(Xf),i}intersectObjects(t,e=!0,i=[]){for(let s=0,r=t.length;s<r;s++)dh(t[s],this,i,e);return i.sort(Xf),i}};function Xf(n,t){return n.distance-t.distance}function dh(n,t,e,i){let s=!0;if(n.layers.test(t.layers)&&n.raycast(t,e)===!1&&(s=!1),s===!0&&i===!0){let r=n.children;for(let a=0,o=r.length;a<o;a++)dh(r[a],t,e,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"170"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="170");var At={wood:["#e3b77c","#cf9b5c","#b9834a","#9a6838","#7a4f29","#5a3a1f"],rope:["#ead29a","#d1b375","#a98a50","#7d6437"],metal:["#d8dde0","#a9b2b7","#7d878d","#555e64","#3b4247"],leaf:["#9bdc5c","#6fc046","#4f9e35","#367a2a","#25591f"],sand:["#fbe9b7","#f3d99a","#e6c682","#d3ae6a"],grass:["#8fd65a","#6dbd45","#529d36"],log:["#a27a4c","#8a643b","#6e4d2c","#523820"],skin:["#f2c39b","#e2a982","#c98d68"],sleeve:["#4f9fc9","#3a84ad","#2b6a8f"],stone:["#b8b6ad","#9a988f","#7b7a73"],dirt:["#b98a5c","#a0744b","#865d3b","#6b482d"],drift:["#c9b9a0","#ad9c84","#8f7f69","#6f6150","#524739"],palm:["#a6e05e","#7ccb45","#5aac36","#3f8a2b","#2c6a22"],bush:["#79b944","#5c9c35","#46802b","#336322"],coconut:["#8a5a32","#6f4526","#56341c"],cloth:["#f4ecd6","#e4d8b8","#cbbd98"],shark:["#8597a6","#66798a","#4f6172","#3a4a59"],fish:["#f2f7f6","#b9d6dc","#6fa6bd","#4a86a3"],cooked:["#f0c27a","#c98a45","#93592b","#5e351a"]};function Fv(n){let t=n>>>0;return()=>(t=t*1664525+1013904223>>>0)/4294967296}function Ov(){let n=document.createElement("canvas");return n.width=n.height=16,n}function pe(n,t){let e=Ov(),i=e.getContext("2d"),s=Fv(n);return t((a,o,l)=>{i.fillStyle=l,i.fillRect(a,o,1,1)},s,i),e}var dd=(n,t)=>t[Math.floor(n()*t.length)],xr={planks:pe(11,(n,t)=>{let e=At.wood;for(let i=0;i<4;i++){let s=[1,2,1,2][i],r=[5,11,2,13][i];for(let a=i*4;a<i*4+4;a++)for(let o=0;o<16;o++){let l=e[s],c=t();c<.18?l=e[s+1]:c>.9&&(l=e[s-1]),a===i*4&&(l=e[0]),a===i*4+3&&(l=e[4]),o===r&&a!==i*4+3&&(l=e[4]),n(o,a,l)}n((r+2)%16,i*4+1,e[5]),n((r+14)%16,i*4+1,e[5])}}),crate:pe(23,(n,t)=>{let e=At.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t()<.2?e[2]:e[1];i%5===0&&(r=e[3]),(s<2||s>13||i<2||i>13)&&(r=t()<.25?e[4]:e[3]),(s===0||s===15||i===0||i===15)&&(r=e[5]),Math.abs(s-i)<1.5&&s>1&&s<14&&(r=t()<.3?e[4]:e[3]),n(s,i,r)}for(let[i,s]of[[1,1],[14,1],[1,14],[14,14]])n(i,s,At.metal[2])}),barrel:pe(37,(n,t)=>{let e=At.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=Math.floor(s/3),a=e[1+r%2];s%3===2&&(a=e[4]),t()<.12&&(a=e[3]),(i===2||i===3||i===12||i===13)&&(a=i===2||i===12?At.metal[3]:At.metal[4]),n(s,i,a)}}),barrelTop:pe(41,(n,t)=>{let e=At.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=Math.hypot(s-7.5,i-7.5),a=r>7?At.metal[4]:r>6?At.metal[3]:Math.floor(s/4)%2?e[1]:e[2];r<6&&t()<.12&&(a=e[3]),n(s,i,a)}n(5,7,At.wood[5])}),rope:pe(53,(n,t)=>{let e=At.rope;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=(s+i)%4,a=r===0?e[3]:r===1?e[1]:r===2?e[0]:e[2];t()<.08&&(a=e[2]),n(s,i,a)}}),leaf:pe(67,(n,t)=>{let e=At.leaf;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.15?e[3]:r<.45?e[2]:r<.85?e[1]:e[0];r<.04&&(a=e[4]),n(s,i,a)}}),frond:pe(71,(n,t)=>{let e=At.leaf;for(let i=1;i<15;i++){n(7,i,e[3]),n(8,i,e[2]);let s=Math.round(Math.sin(i/15*Math.PI)*6);for(let r=1;r<=s;r++)(i+r)%3===0&&r>2||(n(7-r,i+(r>3?1:0)>15?15:i+(r>3?1:0),r===s?e[3]:dd(t,[e[1],e[2],e[0]])),n(8+r,i+(r>3?1:0)>15?15:i+(r>3?1:0),r===s?e[3]:dd(t,[e[1],e[2],e[2]])))}}),sand:pe(79,(n,t)=>{let e=At.sand;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.1?e[3]:r<.35?e[2]:r<.9?e[1]:e[0])}}),grassTop:pe(83,(n,t)=>{let e=At.grass;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.2?e[2]:r<.85?e[1]:e[0])}}),grassSide:pe(89,(n,t)=>{let e=At.grass,i=At.dirt;for(let s=0;s<16;s++){let r=6+Math.floor(t()*4);for(let a=0;a<16;a++){let o=t();n(s,a,a<r?a===0&&o<.4?e[0]:o<.3?e[2]:e[1]:a===r?e[2]:o<.15?i[3]:o<.55?i[1]:o<.9?i[0]:i[2])}}}),dirt:pe(91,(n,t)=>{let e=At.dirt;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.12?e[3]:r<.5?e[1]:r<.9?e[0]:e[2])}for(let i=0;i<5;i++)n(Math.floor(t()*16),Math.floor(t()*16),At.stone[1])}),meadow:pe(93,(n,t)=>{let e=At.grass;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.2?e[2]:r<.86?e[1]:e[0])}for(let[i,s,r]of[[3,4,"#fff6d6"],[11,9,"#ffd25e"],[7,13,"#fff6d6"],[13,2,"#ff9db0"]])n(i,s,r),n(i,s+1,e[2])}),palmLeaf:pe(131,(n,t)=>{let e=At.palm;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=(s+Math.abs(i-7.5)*1.2)%4<1,a=t(),o=r?e[3]:a<.3?e[2]:a<.85?e[1]:e[0];(i===7||i===8)&&(o=i===7?e[0]:"#c9ec8a"),(i===0||i===15)&&(o=e[4]),n(s,i,o)}}),bush:pe(137,(n,t)=>{let e=At.bush;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.18?e[3]:r<.5?e[2]:r<.9?e[1]:e[0])}for(let[i,s]of[[4,5],[10,11],[12,4]])n(i,s,"#e8484f"),n(i+1,s,"#b8323a")}),coconut:pe(139,(n,t)=>{let e=At.coconut;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.25?e[2]:r<.75?e[1]:e[0])}n(5,5,e[2]),n(10,5,e[2]),n(7,9,e[2])}),driftPlanks:pe(149,(n,t)=>{let e=At.drift;for(let i=0;i<4;i++){let s=[1,2,1,1][i],r=[6,12,3,9][i];for(let a=i*4;a<i*4+4;a++)for(let o=0;o<16;o++){let l=t(),c=l<.2?e[s+1]:l>.92?e[s-1]:e[s];a===i*4+3&&(c=e[4]),o===r&&a!==i*4+3&&(c=e[3]),l<.03&&(c="#6f8f7a"),n(o,a,c)}}}),cloth:pe(151,(n,t)=>{let e=At.cloth;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.2?e[1]:e[0];s%8===0&&(a=e[2]),s>9&&s<14&&i>3&&i<8&&(a=r<.5?"#d9b48a":"#cfa57a"),n(s,i,a)}}),rock:pe(157,(n,t)=>{let e=At.stone;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.22?e[2]:r<.82?e[1]:e[0];(s*3+i*5)%17===0&&(a=e[2]),n(s,i,a)}}),log:pe(97,(n,t)=>{let e=At.log;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i%4===0?e[3]:i%4===1?e[0]:e[1];t()<.15&&(r=e[2]),(s===3||s===11)&&i%4!==0&&(r=e[2]),n(s,i,r)}}),metal:pe(101,(n,t)=>{let e=At.metal;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.2?e[2]:r<.8?e[1]:e[0];(s===0||i===15)&&(a=e[3]),(s===15||i===0)&&(a=e[0]),n(s,i,a)}}),stick:pe(103,(n,t)=>{let e=At.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=s%5===0?e[4]:e[3];t()<.2&&(r=e[2]),t()<.05&&(r=e[5]),n(s,i,r)}}),skin:pe(107,(n,t)=>{let e=At.skin;for(let i=0;i<16;i++)for(let s=0;s<16;s++)n(s,i,t()<.15?e[1]:e[0])}),sleeve:pe(109,(n,t)=>{let e=At.sleeve;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t()<.2?e[1]:e[0];i>12&&(r=e[2]),i===12&&(r="#f3efe2"),n(s,i,r)}}),stone:pe(113,(n,t)=>{let e=At.stone;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t();n(s,i,r<.2?e[2]:r<.8?e[1]:e[0])}}),sharkTop:pe(211,(n,t)=>{let e=At.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.18?e[2]:r<.85?e[1]:e[0];i<3&&(a=r<.5?e[2]:e[3]),n(s,i,a)}}),sharkBelly:pe(213,(n,t)=>{let e=At.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t(),a=r<.2?"#d6dfe3":"#eef3f4";i<3&&(a=r<.5?e[0]:"#c8d3d8"),n(s,i,a)}}),sharkGill:pe(217,(n,t)=>{let e=At.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t()<.2?e[2]:e[1];(s===3||s===7||s===11)&&i>3&&i<13&&(r=e[3]),n(s,i,r)}}),fishRaw:pe(223,(n,t)=>{let e=At.fish;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i<6?e[2]:i<11?e[1]:e[0];(s+i*2)%5===0&&i>3&&i<12&&(r=e[3]),t()<.08&&(r=e[0]),n(s,i,r)}}),fishCooked:pe(227,(n,t)=>{let e=At.cooked;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i<6?e[2]:i<11?e[1]:e[0];(s+i)%6===0&&(r=e[3]),t()<.1&&(r=e[2]),n(s,i,r)}}),chest:pe(229,(n,t)=>{let e=At.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=t()<.2?e[3]:e[2];i%4===3&&(r=e[4]),(s===0||s===15||i===0||i===15)&&(r=e[5]),(s===2||s===13)&&(r=At.metal[3]),(i===6||i===7)&&(r=At.metal[i===6?2:3]),n(s,i,r)}for(let[i,s]of[[7,8],[8,8],[7,9],[8,9]])n(i,s,"#e6c35a")}),planePaint:pe(231,(n,t)=>{for(let e=0;e<16;e++)for(let i=0;i<16;i++){let s=t()<.15?"#dfe4e6":"#f1f3f2";e>=9&&e<=11&&(s=t()<.2?"#1f8f8a":"#25a69e"),e===12&&(s="#f2b544"),i%5===0&&(e===2||e===14)&&(s="#a9b2b7"),t()<.04&&(s="#c4cacc"),n(i,e,s)}}),crack:pe(233,(n,t,e)=>{e.clearRect(0,0,16,16);let i="#2b1a0c",s=8,r=0;for(let a=0;a<18&&(n(s,r,i),r++,s+=Math.floor(t()*3)-1,s=Math.max(1,Math.min(14,s)),!(r>15));a++);s=3,r=4;for(let a=0;a<9;a++)n(s,r,i),s++,r+=t()<.5?1:0;s=13,r=10;for(let a=0;a<7;a++)n(s,r,i),s--,r+=t()<.4?1:0}),foam:pe(127,(n,t,e)=>{e.fillStyle="#000",e.fillRect(0,0,16,16);for(let i=0;i<70;i++){let s=Math.floor(80+t()*175);n(Math.floor(t()*16),Math.floor(t()*16),`rgb(${s},${s},${s})`)}})},Th={};function _r(n){if(Th[n])return Th[n];let t=new ur(xr[n]);return t.magFilter=sn,t.minFilter=Ti,t.colorSpace=n==="foam"?li:dn,t.wrapS=t.wrapT=Xr,t.generateMipmaps=!0,Th[n]=t}function re(n,t={}){return new rn({map:_r(n),...t})}var Ah=new T(-31,0,-71),ni=32;function qo(n,t){let e=Math.sin(n*127.1+t*311.7)*43758.5453;return e-Math.floor(e)}function ra(n,t){let e=Math.floor(n),i=Math.floor(t),s=n-e,r=t-i,a=s*s*(3-2*s),o=r*r*(3-2*r),l=qo(e,i),c=qo(e+1,i),h=qo(e,i+1),u=qo(e+1,i+1);return l+(c-l)*a+(h-l)*o+(l-c-h+u)*a*o}var Bv=18.5,zv=13.5;function Hv(n,t){let e=Math.atan2(t,n);return Math.hypot(n/Bv,t/zv)*(1+.09*Math.sin(e*3+.7)+.06*Math.sin(e*5+2.1)+(ra(n*.17+5,t*.17-3)-.5)*.2)}function pd(n,t){let e=Hv(n,t),i=n+2.2*Math.sin(t*.37+1.3),s=t+2*Math.cos(n*.33-.4);if(e>=1)return-(e-1)*7.5;let a=6.2*(.75+.5*ra(i*.23+11,s*.23-4))*Math.exp(-((i+3)**2+(s+4)**2)/(2*4.2**2))+2.6*Math.exp(-((i-6)**2+(s+3)**2)/(2*3.2**2))+1.3*Math.exp(-((i+11)**2+(s+1)**2)/(2*2.6**2));return(1-e)*2.6+a+(ra(i*.3,s*.3)-.5)*1.6*(1-e)*(1-e)}var md=new Map,Vv=(n,t)=>`${n},${t}`;for(let n=-ni;n<ni;n++)for(let t=-ni;t<ni;t++){let e=pd(n,t);e>0&&md.set(Vv(n,t),{x:n,z:t,e,top:Math.floor(e)})}var Gv=new Map,Wv=(n,t,e)=>`${n},${t},${e}`;for(let n of md.values()){let t=n.top>=1&&n.e>=1.55,e=n.top>=5&&ra(n.x*.5+9,n.z*.5)>.62;for(let i=-1;i<=n.top;i++){let s=n.e<.4&&i===n.top?"slab":"sand";i===n.top?s=e?"rock":t?"grass":"sand":t&&i>=1&&(s=n.top-i>2&&ra(n.x*.6,i*.8+n.z*.6)>.6?"rock":"dirt"),Gv.set(Wv(n.x,i,n.z),s)}}var gd=(()=>{let n=ni*2,t=new Uint8Array(n*n);for(let i=0;i<n;i++)for(let s=0;s<n;s++){let r=s-ni,a=i-ni,o=pd(r,a),l=(o>0,Math.floor(o)+.5);t[i*n+s]=Math.max(0,Math.min(255,Math.round((Math.max(l,-9.5)+10)*10)))}let e=new Kr(t,n,n,sa,Qn);return e.magFilter=e.minFilter=sn,e.needsUpdate=!0,e})();var AM=new Cn,RM=new In,CM=new T,IM=new T(1,1,1);var He={minX:-1.5,maxX:1.5,minZ:-1.5,maxZ:1.5};function Xv(n,t){let e=Math.max(He.minX-n,0,n-He.maxX),i=Math.max(He.minZ-t,0,t-He.maxZ);return Math.hypot(e,i)}function Pe(n,t,e){let i=.13*Math.sin(.33*n+.85*e)+.09*Math.sin(.47*t-1.05*e+1.3)+.05*Math.sin(.83*(n+t)+1.6*e)+.03*Math.sin(1.6*n-1.25*t+2.2*e),s=Xv(n,t),r=.35+.65*Math.min(1,Math.max(0,s/3));return i*r}var xd=`
uniform float uTime; uniform vec4 uRaft;
float rectDist(vec2 p){ vec2 d = max(max(uRaft.xy - p, vec2(0.0)), p - uRaft.zw); return length(d); }
float waveH(vec2 p){
  float t = uTime;
  float h = 0.13*sin(0.33*p.x + 0.85*t) + 0.09*sin(0.47*p.y - 1.05*t + 1.3)
    + 0.05*sin(0.83*(p.x+p.y) + 1.6*t) + 0.03*sin(1.6*p.x - 1.25*p.y + 2.2*t);
  float damp = 0.35 + 0.65*clamp(rectDist(p)/3.0, 0.0, 1.0);
  return h*damp;
}`,dt={zenith:new Lt,horizon:new Lt,sun:new Lt,deep:new Lt,shallow:new Lt,sunDir:new T,glow:0,fogNear:70,fogFar:520,light:1,hemiSky:new Lt,hemiGround:new Lt,hemi:1,sunPos:new T,moonPos:new T,sunUp:1,moonUp:0,night:0,rain:0},Rh={dawn:{zenith:4878254,horizon:16106650,sun:16765600,deep:1920888,shallow:3904424,glow:.8,light:1.5,hemiSky:15780016,hemiGround:3828362,hemi:.85,night:0},day:{zenith:3114710,horizon:12904179,sun:16774360,deep:678534,shallow:2865352,glow:.35,light:2.4,hemiSky:13625855,hemiGround:3842224,hemi:1.15,night:0},sunset:{zenith:2768252,horizon:16229482,sun:16757862,deep:1456738,shallow:4163232,glow:1,light:1.7,hemiSky:15904906,hemiGround:3824256,hemi:.75,night:0},night:{zenith:660528,horizon:2373471,sun:11058672,deep:532539,shallow:1919595,glow:.12,light:.75,hemiSky:5927088,hemiGround:1258058,hemi:.7,night:1},rain:{zenith:6123392,horizon:10135730,sun:14673642,deep:2181731,shallow:4161423,glow:0,light:1.1,hemiSky:12109004,hemiGround:3828344,hemi:1,night:0}},aa=.7,Yo=[[0,"dawn"],[.07,"day"],[.55,"day"],[.655,"sunset"],[.735,"night"],[.955,"night"],[1,"dawn"]],qv=["zenith","horizon","sun","deep","shallow","hemiSky","hemiGround"],Yv=["glow","light","hemi","night"],Zv=new Lt,Jv=new Lt,$v=new Lt,Kv=n=>n*n*(3-2*n);function Zo(n,t,e){let i=Math.sin(Math.PI*n)*ui.degToRad(t)-(n<0||n>1?.3:0),s=ui.degToRad(100+160*n);return e.set(Math.cos(i)*Math.sin(s),Math.sin(i),Math.cos(i)*Math.cos(s)).normalize()}function Ch(n,t=0){n=(n%1+1)%1;let e=0;for(;e<Yo.length-2&&n>=Yo[e+1][0];)e++;let[i,s]=Yo[e],[r,a]=Yo[e+1],o=Kv(Math.min(1,Math.max(0,(n-i)/(r-i)))),l=Rh[s],c=Rh[a],h=Rh.rain,u=t*(1-.6*(l.night+(c.night-l.night)*o));for(let d of qv)dt[d].copy(Zv.setHex(l[d])).lerp(Jv.setHex(c[d]),o).lerp($v.setHex(h[d]),u*.75);for(let d of Yv)dt[d]=l[d]+(c[d]-l[d])*o;dt.glow*=1-t,dt.light*=1-.4*t,dt.rain=t,Zo(n/aa,62,dt.sunPos),Zo((n-aa)/(1-aa),48,dt.moonPos),n>=aa?Zo(1.02,62,dt.sunPos):Zo(-.02,48,dt.moonPos),dt.sunUp=Math.min(1,Math.max(0,dt.sunPos.y*12+.4)),dt.moonUp=Math.min(1,Math.max(0,dt.moonPos.y*12+.2))*(1-t*.7),dt.sunDir.copy(n<aa?dt.sunPos:dt.moonPos),dt.sunDir.y<.12&&(dt.sunDir.y=.12,dt.sunDir.normalize()),dt.fogNear=70-40*t,dt.fogFar=520-330*t-120*dt.night}Ch(.3);function _d(){let e=[],i=[],s=c=>Math.sign(c)*Math.pow(Math.abs(c),2.2)*700;for(let c=0;c<=140;c++)for(let h=0;h<=140;h++)e.push(s(h/140*2-1),0,s(c/140*2-1));for(let c=0;c<140;c++)for(let h=0;h<140;h++){let u=c*141+h,d=u+1,p=u+140+1,g=p+1;(h+c)%2?i.push(u,p,d,d,p,g):i.push(u,p,g,u,g,d)}let r=new Mn;r.setAttribute("position",new De(e,3)),r.setIndex(i);let a={uTime:{value:0},uRaft:{value:new ye},uDeep:{value:dt.deep},uShallow:{value:dt.shallow},uHorizon:{value:dt.horizon},uZenith:{value:dt.zenith},uSun:{value:dt.sun},uSunDir:{value:dt.sunDir},uFogNear:{value:70},uFogFar:{value:520},uFogColor:{value:new Lt},uFoam:{value:_r("foam")},uUnder:{value:0},uLight:{value:1},uBed:{value:gd},uSand:{value:_r("sand")},uIsleMin:{value:new se(Ah.x-ni-.5,Ah.z-ni-.5)},uIsleSize:{value:ni*2},uLagoon:{value:new Lt(5431506)}},o=new On({uniforms:a,side:mn,extensions:{},vertexShader:`${xd}
      varying vec3 vW;
uniform sampler2D uBed; uniform vec2 uIsleMin; uniform float uIsleSize;
float seabed(vec2 p){ // height of the stepped sand floor around the island (-20 = open sea)
  vec2 uv = (p - uIsleMin) / uIsleSize;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return -20.0;
  return texture2D(uBed, uv).r * 25.5 - 10.0;
}
      void main(){
        vec3 p = position; p.y = waveH(p.xz);
        float bedV = seabed(p.xz);
        if (bedV > -19.0) p.y *= mix(0.3, 1.0, smoothstep(0.0, 4.0, -bedV)); // calmer water in the lagoon
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,fragmentShader:`${xd}
      uniform vec3 uDeep, uShallow, uHorizon, uZenith, uSun, uSunDir, uFogColor, uLagoon;
      uniform float uFogNear, uFogFar, uUnder, uLight; uniform sampler2D uFoam, uSand;
      varying vec3 vW;
uniform sampler2D uBed; uniform vec2 uIsleMin; uniform float uIsleSize;
float seabed(vec2 p){ // height of the stepped sand floor around the island (-20 = open sea)
  vec2 uv = (p - uIsleMin) / uIsleSize;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return -20.0;
  return texture2D(uBed, uv).r * 25.5 - 10.0;
}
      void main(){
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        if (N.y < 0.0) N = -N;
        vec3 V = normalize(cameraPosition - vW);
        float dist = length(cameraPosition.xz - vW.xz);
        float h = vW.y;
        // body colour: crests lighter, troughs deeper
        vec3 col = mix(uDeep, uShallow, smoothstep(-0.18, 0.22, h) * 0.85 + 0.1);
        // lagoon around the island: the stepped sand floor shines through turquoise shallow water
        float bed = seabed(vW.xz), depth = h - bed;
        float shallowK = 1.0 - smoothstep(1.5, 6.0, depth);
        if (bed > -19.0) {
          vec3 sandC = texture2D(uSand, vW.xz).rgb * vec3(0.86, 1.0, 0.98);
          vec3 lag = mix(sandC, uLagoon * (0.75 + 0.25 * uLight), smoothstep(0.1, 2.6, depth));
          col = mix(col, lag * (0.55 + 0.45 * uLight), shallowK);
        }
        // sun diffuse on facets gives the low-poly look
        float diff = max(dot(N, uSunDir), 0.0);
        col *= 0.72 + 0.4 * diff;
        // sky reflection (fresnel)
        float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 sky = mix(uHorizon, uZenith, 0.35);
        col = mix(col, sky, clamp(fr * 0.85, 0.0, 0.75) * (1.0 - 0.6 * shallowK));
        // sun glints
        vec3 Hh = normalize(uSunDir + V);
        float spec = pow(max(dot(N, Hh), 0.0), 220.0);
        col += uSun * spec * 2.2;
        // crisp pixel foam: crests + a ring around the raft, sampled from a 16x16 texture in world space
        float f = texture2D(uFoam, vW.xz * 0.5).r;
        float raftD = rectDist(vW.xz);
        float foamAmt = smoothstep(0.17, 0.25, h) * 0.32 + (1.0 - smoothstep(0.0, 0.9, raftD)) * 0.95;
        float foam = step(1.0 - foamAmt, f) * (1.0 - smoothstep(25.0, 60.0, dist));
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.8);
        // surf line where the water meets the beach (visible from far away)
        if (bed > -19.0) {
          float surf = 1.0 - smoothstep(0.15, 0.9 + 0.25 * sin(uTime * 1.3 + vW.x * 0.4), depth);
          float sf = texture2D(uFoam, vW.xz * 0.5 + vec2(uTime * 0.05, 0.0)).r;
          col = mix(col, vec3(0.96, 0.99, 1.0), clamp(surf * 0.55 + step(1.0 - surf, sf) * surf, 0.0, 0.9));
        }
        // tiny sparkle pixels
        vec2 cell = floor(vW.xz * 4.0);
        float r = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float sp = step(0.9975, r) * step(0.5, sin(uTime * 2.0 + r * 60.0)) * (1.0 - smoothstep(15.0, 40.0, dist));
        col += sp * 0.5 * uSun;
        // fog to the horizon
        float fog = clamp((length(cameraPosition - vW) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fog);
        if (uUnder > 0.5) col = mix(uShallow * 0.7, col, 0.35);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`}),l=new Ct(r,o);return l.frustumCulled=!1,l}function vd(){let n={uZenith:{value:dt.zenith},uHorizon:{value:dt.horizon},uSun:{value:dt.sun},uSunDir:{value:dt.sunPos},uGlow:{value:0},uNight:{value:0}},t=new On({uniforms:n,side:je,depthWrite:!1,fog:!1,vertexShader:"varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:`
      uniform vec3 uZenith, uHorizon, uSun, uSunDir; uniform float uGlow, uNight; varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float y = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.55, y), 0.7));
        float s = max(dot(d, uSunDir), 0.0);
        col += uSun * (pow(s, 6.0) * 0.25 * uGlow + pow(s, 60.0) * 0.35);
        // warm band near the horizon around the sun at sunset
        col = mix(col, uSun, uGlow * 0.35 * pow(1.0 - y, 10.0) * pow(s, 1.5));
        // blocky stars at night: the sky direction is cut into little squares, a few of them light up
        vec3 q = floor(d * 160.0);
        float r = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        col += vec3(0.85, 0.9, 1.0) * step(0.9972, r) * uNight * smoothstep(0.02, 0.25, d.y) * (0.6 + 0.4 * fract(r * 91.0));
        if (d.y < 0.0) col = uHorizon;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`}),e=new Ct(new No(900,32,16),t);return e.frustumCulled=!1,e.renderOrder=-10,e}function yd(){let n=new Xt,t=new Ct(new Bn(46,46),new be({color:16777215,fog:!1,depthWrite:!1})),e=new Ct(new Bn(80,80),new be({color:16777215,transparent:!0,opacity:.22,fog:!1,depthWrite:!1}));return e.position.z=-1,n.add(e,t),n.userData={core:t,halo:e},n.renderOrder=-9,n}function Md(){let n=new Xt,t=new rn({color:16777215,emissive:12372178,emissiveIntensity:.7}),e=new te(1,1,1),i=5,s=()=>(i=i*16807%2147483647)/2147483647;for(let r=0;r<18;r++){let a=new Xt,o=3+Math.floor(s()*4);for(let h=0;h<o;h++){let u=new Ct(e,t);u.scale.set(10+s()*16,3+s()*2,8+s()*12),u.position.set((s()-.5)*22,Math.floor(s()*2)*2.5,(s()-.5)*14),a.add(u)}let l=s()*Math.PI*2,c=90+s()*300;a.position.set(Math.cos(l)*c,70+s()*30,Math.sin(l)*c),n.add(a)}return n}function bd(){let n=new Xt,t=new Ct(new Bn(70,70),new be({color:11059455,transparent:!0,opacity:.12,fog:!1,depthWrite:!1}));t.position.z=-1;let e=new Ct(new Bn(30,30),new be({color:15856895,fog:!1,depthWrite:!1,transparent:!0}));n.add(t,e);for(let[i,s,r]of[[-6,5,7],[7,-4,5],[-2,-8,4],[8,8,3]]){let a=new Ct(new Bn(r,r),new be({color:13226214,fog:!1,depthWrite:!1,transparent:!0}));a.position.set(i,s,.5),n.add(a)}return n.renderOrder=-9,n}function Sd(n=700){let t=new te(.025,.7,.025),e=new be({color:14215412,transparent:!0,opacity:0,depthWrite:!1}),i=new cr(t,e,n);i.frustumCulled=!1;let s=[];for(let c=0;c<n;c++)s.push({x:(Math.random()-.5)*36,y:Math.random()*16,z:(Math.random()-.5)*36,v:15+Math.random()*5});let r=new xe,a=new Cn().setFromEuler(new In(.12,0,.08)),o=new T(1,1,1),l=new T;return i.userData.update=(c,h,u)=>{if(i.visible=u>.02,e.opacity=.55*u,!i.visible)return;let d=Math.floor(n*u);for(let p=0;p<n;p++){let g=s[p];g.y-=g.v*c,g.x+=1.2*c,g.y<-1&&(g.y+=16,g.x=(Math.random()-.5)*36,g.z=(Math.random()-.5)*36),r.compose(l.set(h.x+g.x,h.y-4+g.y,h.z+g.z),a,o.setScalar(p<d?1:0)),i.setMatrixAt(p,r)}i.instanceMatrix.needsUpdate=!0},i}var Q=null,Ve=null,la=null,Jo=null,oa=null,jv=.32;function ca(){if(Q){Q.state==="suspended"&&Q.resume();return}let n=window.AudioContext||window.webkitAudioContext;if(!n)return;Q=new n,Ve=Q.createGain(),Ve.gain.value=.9,Ve.connect(Q.destination),la=Q.createBuffer(1,Q.sampleRate*2,Q.sampleRate);let t=la.getChannelData(0),e=0;for(let i=0;i<t.length;i++){let s=Math.random()*2-1;e=.97*e+.03*s,t[i]=s*.6+e*2.5}Qv(),ty(),Jo=new Audio("audio/music_ocean.mp3"),Jo.loop=!0,Jo.volume=jv,Jo.play().catch(()=>{})}function vr(n){let t=Q.createBufferSource();return t.buffer=la,t.loop=!0,t.loopStart=Math.random(),t.start(Q.currentTime,Math.random(),n+.1),t}function Qv(){let n=Q.createBufferSource();n.buffer=la,n.loop=!0;let t=Q.createBiquadFilter();t.type="lowpass",t.frequency.value=520;let e=Q.createGain();e.gain.value=.05;let i=Q.createOscillator();i.frequency.value=.16;let s=Q.createGain();s.gain.value=.035,i.connect(s).connect(e.gain),n.connect(t).connect(e).connect(Ve),n.start(),i.start()}function ty(){let n=Q.createBufferSource();n.buffer=la,n.loop=!0;let t=Q.createBiquadFilter();t.type="highpass",t.frequency.value=900;let e=Q.createBiquadFilter();e.type="lowpass",e.frequency.value=6e3,oa=Q.createGain(),oa.gain.value=0,n.connect(t).connect(e).connect(oa).connect(Ve),n.start()}function wd(n){oa&&oa.gain.setTargetAtTime(.07*n,Q.currentTime,.4)}function Ii(n,t,e,i,s="triangle",r=900){let a=Q.createOscillator(),o=Q.createGain(),l=Q.createBiquadFilter();return l.type="lowpass",l.frequency.value=r,a.type=s,a.frequency.setValueAtTime(n,t),bn(o,t,.02,i,e),a.connect(l).connect(o).connect(Ve),a.start(t),a.stop(t+e+.1),a}function Pn(n,t,e,i,s,r=1){let a=vr(t),o=Q.createBiquadFilter();o.type=i,o.frequency.value=s,o.Q.value=r;let l=Q.createGain();return bn(l,n,.004,e,t),a.connect(o).connect(l).connect(Ve),o}function bn(n,t,e,i,s){n.gain.setValueAtTime(1e-4,t),n.gain.exponentialRampToValueAtTime(i,t+e),n.gain.exponentialRampToValueAtTime(1e-4,t+e+s)}var It={whoosh(n=1){if(!Q)return;let t=Q.currentTime,e=vr(.45),i=Q.createBiquadFilter();i.type="bandpass",i.Q.value=1.2,i.frequency.setValueAtTime(400,t),i.frequency.exponentialRampToValueAtTime(1600+800*n,t+.25);let s=Q.createGain();bn(s,t,.06,.16*(.6+n*.4),.35),e.connect(i).connect(s).connect(Ve)},splash(n=1){if(!Q)return;let t=Q.currentTime,e=vr(.7),i=Q.createBiquadFilter();i.type="lowpass",i.frequency.setValueAtTime(2400,t),i.frequency.exponentialRampToValueAtTime(300,t+.6);let s=Q.createGain();bn(s,t,.01,.22*n,.6),e.connect(i).connect(s).connect(Ve);for(let r=0;r<3;r++){let a=Q.createOscillator(),o=Q.createGain(),l=t+.08+r*.07+Math.random()*.05;a.type="sine",a.frequency.setValueAtTime(500+Math.random()*300,l),a.frequency.exponentialRampToValueAtTime(900,l+.06),bn(o,l,.005,.025*n,.06),a.connect(o).connect(Ve),a.start(l),a.stop(l+.12)}},pop(){if(!Q)return;let n=Q.currentTime,t=Q.createOscillator(),e=Q.createGain(),i=Q.createBiquadFilter();i.type="lowpass",i.frequency.value=1400,t.type="triangle",t.frequency.setValueAtTime(620,n),t.frequency.exponentialRampToValueAtTime(260,n+.09),bn(e,n,.005,.12,.12),t.connect(i).connect(e).connect(Ve),t.start(n),t.stop(n+.2)},knock(){if(!Q)return;let n=Q.currentTime,t=vr(.15),e=Q.createBiquadFilter();e.type="bandpass",e.frequency.value=700,e.Q.value=3;let i=Q.createGain();bn(i,n,.003,.3,.1),t.connect(e).connect(i).connect(Ve);let s=Q.createOscillator(),r=Q.createGain();s.type="sine",s.frequency.setValueAtTime(190,n),s.frequency.exponentialRampToValueAtTime(120,n+.1),bn(r,n,.003,.14,.12),s.connect(r).connect(Ve),s.start(n),s.stop(n+.2)},reel(){if(!Q)return;let n=Q.currentTime,t=vr(.12),e=Q.createBiquadFilter();e.type="bandpass",e.frequency.value=2200,e.Q.value=2;let i=Q.createGain();bn(i,n,.02,.035,.09),t.connect(e).connect(i).connect(Ve)},step(){if(!Q)return;let n=Q.currentTime,t=vr(.1),e=Q.createBiquadFilter();e.type="bandpass",e.frequency.value=420+Math.random()*120,e.Q.value=2.5;let i=Q.createGain();bn(i,n,.004,.07,.07),t.connect(e).connect(i).connect(Ve)},sharkPulse(n=2){if(!Q)return;let t=Q.currentTime;for(let e=0;e<n;e++)Ii(55,t+e*.42,.34,.22,"sawtooth",180),Ii(58,t+e*.42+.21,.3,.17,"sawtooth",160)},chomp(){if(!Q)return;let n=Q.currentTime;Pn(n,.18,.32,"bandpass",1100,1.5),Pn(n+.05,.12,.18,"bandpass",2400,3);let t=Q.createOscillator(),e=Q.createGain();t.type="sine",t.frequency.setValueAtTime(140,n),t.frequency.exponentialRampToValueAtTime(60,n+.2),bn(e,n,.004,.25,.22),t.connect(e).connect(Ve),t.start(n),t.stop(n+.3)},crack(){if(!Q)return;let n=Q.currentTime;for(let t=0;t<4;t++)Pn(n+t*.035+Math.random()*.02,.05,.22,"bandpass",1800+Math.random()*1500,4);Pn(n,.35,.12,"lowpass",600)},hurt(){if(!Q)return;let n=Q.currentTime;Pn(n,.25,.3,"lowpass",500);let t=Q.createOscillator(),e=Q.createGain();t.type="sine",t.frequency.setValueAtTime(110,n),t.frequency.exponentialRampToValueAtTime(45,n+.25),bn(e,n,.004,.3,.28),t.connect(e).connect(Ve),t.start(n),t.stop(n+.35)},heartbeat(){if(!Q)return;let n=Q.currentTime;for(let t of[0,.22]){let e=Q.createOscillator(),i=Q.createGain();e.type="sine",e.frequency.setValueAtTime(62,n+t),e.frequency.exponentialRampToValueAtTime(40,n+t+.12),bn(i,n+t,.01,t?.12:.18,.13),e.connect(i).connect(Ve),e.start(n+t),e.stop(n+t+.2)}},eat(){if(!Q)return;let n=Q.currentTime;for(let t=0;t<3;t++)Pn(n+t*.16,.08,.14,"bandpass",1500+Math.random()*600,2)},drink(){if(!Q)return;let n=Q.currentTime;for(let t=0;t<3;t++){let e=Q.createOscillator(),i=Q.createGain(),s=n+t*.22;e.type="sine",e.frequency.setValueAtTime(260,s),e.frequency.exponentialRampToValueAtTime(420,s+.08),bn(i,s,.01,.09,.1),e.connect(i).connect(Ve),e.start(s),e.stop(s+.16)}},craft(){if(!Q)return;this.knock(),setTimeout(()=>this.knock(),140);let n=Q.currentTime+.3;Ii(523,n,.25,.06),Ii(784,n+.09,.3,.05)},stab(){if(!Q)return;let n=Q.currentTime,t=Pn(n,.18,.14,"bandpass",900,1.4);t.frequency.setValueAtTime(700,n),t.frequency.exponentialRampToValueAtTime(2600,n+.15)},sharkHit(){if(!Q)return;this.splash(1.4);let n=Q.currentTime,t=Q.createOscillator(),e=Q.createGain();t.type="sine",t.frequency.setValueAtTime(180,n),t.frequency.exponentialRampToValueAtTime(70,n+.25),bn(e,n,.004,.3,.3),t.connect(e).connect(Ve),t.start(n),t.stop(n+.4)},crackle(){Q&&Pn(Q.currentTime,.03,.05+Math.random()*.05,"highpass",2500+Math.random()*2e3,1)},sizzle(){Q&&Pn(Q.currentTime,.6,.05,"highpass",4e3,.8)},radio(){if(!Q)return;let n=Q.currentTime;Pn(n,.5,.09,"bandpass",1800,.9),Pn(n+.55,.25,.06,"bandpass",2600,1.2)},rumble(){if(!Q)return;let n=Q.currentTime;Pn(n,2.2,.35,"lowpass",220),Pn(n+.15,1,.2,"lowpass",900),setTimeout(()=>this.splash(2),1600)},jingle(){if(!Q)return;let n=Q.currentTime;[392,494,587,784].forEach((t,e)=>Ii(t,n+e*.13,.5,.08,"triangle",2200)),Ii(392,n+.55,1.2,.05,"triangle",1200),Ii(587,n+.55,1.2,.04,"triangle",1400)},goal(){if(!Q)return;let n=Q.currentTime;Ii(659,n,.3,.07,"triangle",2e3),Ii(988,n+.1,.4,.06,"triangle",2200)},denied(){Q&&Pn(Q.currentTime,.1,.1,"bandpass",300,2)}};var gn=(n,t,e)=>new te(n,t,e),ws=re("sharkTop"),Ph=re("sharkBelly"),Ad=re("sharkGill"),Ed=new rn({color:16513778,emissive:3815988}),Td=new rn({color:8003366,emissive:2753800}),ey=new be({color:461067}),ny=new be({color:16777215}),iy=[ws,Ph,Ad];function Sn(n,t,e,i,s,r){let a=new Ct(t,e);return a.position.set(i,s,r),a.castShadow=!0,n.add(a),a}function ha(n,t,e,i,s,r=0){Sn(n,gn(t,e*.62,i),ws,0,r+e*.19,s),Sn(n,gn(t*.9,e*.42,i*.96),Ph,0,r-e*.27,s)}function sy(){let n=new Xt,t=new Xt,e=new Xt,i=new Xt;n.add(t),ha(t,.42,.34,.45,1.62,-.02),ha(t,.72,.62,.7,1.08),ha(t,.92,.82,1.05,.22);for(let s of[-1,1])for(let r=0;r<3;r++)Sn(t,gn(.02,.26,.04),Ad,s*.37,.02,.72-r*.1);for(let s of[-1,1])Sn(t,gn(.06,.09,.11),ey,s*.34,.13,1.28),Sn(t,gn(.065,.03,.03),ny,s*.345,.16,1.31);for(let s=0;s<7;s++){let r=(s/6-.5)*2.2,a=Math.sin(r)*.27,o=1.42+Math.cos(r)*.2-.12;Sn(t,gn(.065,.11,.06),Ed,a,-.22,o)}Sn(t,gn(.46,.04,.5),Td,0,-.17,1.28),i.position.set(0,-.21,1.02),t.add(i),Sn(i,gn(.46,.1,.56),Ph,0,-.05,.3),Sn(i,gn(.4,.03,.46),Td,0,.01,.28);for(let s=0;s<6;s++){let r=(s/5-.5)*2,a=Math.sin(r)*.2,o=.32+Math.cos(r)*.2;Sn(i,gn(.06,.1,.055),Ed,a,.05,o)}for(let s=0;s<7;s++){let r=.08+.78*(1-s/7),a=.13-s*.008;Sn(t,gn(a,.13,r),ws,0,.47+s*.13,-.12+r/2)}for(let s of[-1,1]){let r=Sn(t,gn(.62,.05,.32),ws,s*.62,-.26,.55);r.rotation.z=s*-.35,r.rotation.y=s*.35}e.position.z=-.3,t.add(e),ha(e,.66,.56,.8,-.42),ha(e,.36,.32,.6,-1.1);for(let[s,r,a,o]of[[.28,.3,.26,-1.42],[.26,.24,.48,-1.56],[.2,.18,.66,-1.68]])Sn(e,gn(.09,s,r),ws,0,a,o);for(let[s,r,a,o]of[[.24,.26,-.26,-1.45],[.2,.18,-.46,-1.58]])Sn(e,gn(.09,s,r),ws,0,a,o);return Sn(e,gn(.07,.22,.3),ws,0,-.32,-.62),n.userData={body:t,tail:e,jaw:i},n}var ry=2.2,Ih=(n,t)=>{let e=(t-n)%(Math.PI*2);return e>Math.PI&&(e-=Math.PI*2),e<-Math.PI&&(e+=Math.PI*2),e},$o=class{constructor(t){this.mesh=sy(),t.add(this.mesh),this.pos=new T(-9,0,4),this.heading=0,this.speed=3,this.state="circle",this.timer=0,this.circleA=2.6,this.biteT=75,this.flash=0,this.target=null,this.chomp=0,this.chomps=0,this.atkT=0,this.lunge=0,this.y=-.55,this.pitch=0,this.jawOpen=0,this.wake=[],this.wakeT=0;let e=new be({color:16055295,transparent:!0,opacity:.8,depthWrite:!1});for(let i=0;i<18;i++){let s=new Ct(gn(.13,.03,.13),e.clone());s.visible=!1,s.userData.age=9,t.add(s),this.wake.push(s)}}head(t=new T){return t.set(this.pos.x+Math.sin(this.heading)*1.2,this.mesh.position.y+.1,this.pos.z+Math.cos(this.heading)*1.2)}get visibleFin(){return this.y>-.9}hit(){return this.state==="flee"?!1:(this.state="flee",this.timer=40+Math.random()*15,this.flash=.6,this.target=null,!0)}steer(t,e,i,s){let r=Math.atan2(t-this.pos.x,e-this.pos.z),a=Math.hypot(t-this.pos.x,e-this.pos.z),o=Math.abs(Ih(this.heading,r)),l=ry*(a<4?2.2:1);return a<5&&(i=Math.min(i,1+a*.8)*(o>1.2?.45:1)),this.heading+=Math.max(-l*s,Math.min(l*s,Ih(this.heading,r))),this.speed+=(i-this.speed)*Math.min(1,s*2),this.pos.x+=Math.sin(this.heading)*this.speed*s,this.pos.z+=Math.cos(this.heading)*this.speed*s,Math.hypot(t-this.pos.x,e-this.pos.z)}update(t,e){this.flash=Math.max(0,this.flash-t),this.atkT-=t,this.lunge=Math.max(0,this.lunge-t);let i=-.55,s=0,r=0,a=3,o=e.center.x,l=e.center.z;switch(e.swimmer&&this.state!=="flee"&&this.state!=="bite"&&(this.state="hunt",this.target=null),this.state){case"circle":{let p=e.radius+4.5;if(this.circleA+=t*(this.speed/p),this.steer(o+Math.cos(this.circleA+.5)*p,l+Math.sin(this.circleA+.5)*p,3.2,t),this.biteT-=t,this.biteT<=0){let g=e.pickBlock(this.pos);g?(this.state="approach",this.target=g,e.onApproach(g)):this.biteT=8}break}case"approach":{let p=this.target;if(!e.blockAt(p.x,p.z)){this.state="circle",this.biteT=10;break}let g=this.steer(p.x+p.nx*2.4,p.z+p.nz*2.4,4.6,t);i=-.4,r=.15,g<.9&&(this.state="bite",this.chomp=0,this.chomps=0);break}case"bite":{let p=this.target;if(!e.blockAt(p.x,p.z)){this.state="circle",this.biteT=40+Math.random()*25;break}let g=Math.atan2(-p.nx,-p.nz);this.heading+=Ih(this.heading,g)*Math.min(1,t*6),this.pos.x+=(p.x+p.nx*2.4-this.pos.x)*Math.min(1,t*4),this.pos.z+=(p.z+p.nz*2.4-this.pos.z)*Math.min(1,t*4),this.speed=.5,this.chomp+=t;let _=this.chomp%1.6/1.6;i=.02,s=-.5,r=_<.72?1:0,this.chomp>=(this.chomps+1)*1.6-.65&&(this.chomps++,e.onChomp(p,this.chomps),this.chomps>=3&&(e.onBreak(p),this.state="circle",this.biteT=45+Math.random()*30,this.target=null));break}case"hunt":{if(!e.swimmer){this.state="circle",this.biteT=Math.max(this.biteT,20);break}let p=e.swimmer,g=this.steer(p.x,p.z,this.atkT>.6?3.5:6.8,t);i=g<6?-.3:-.5,r=g<6?.35:0,g<2.1&&this.atkT<=0&&(this.lunge=.55,this.atkT=1.7,e.onLunge()),this.lunge>0?(i=.05,s=-.45,r=this.lunge>.3?.9:0,this.lunge<.3&&!this.bitThis&&(this.bitThis=!0,g<2.6&&e.onBitePlayer())):this.bitThis=!1,a=6;break}case"flee":{this.timer-=t;let p=this.pos.x-o,g=this.pos.z-l,_=Math.hypot(p,g)||1;this.steer(o+p/_*34,l+g/_*34,this.timer>30?7.5:2.5,t),i=this.timer>3?-1.7:-.6,this.timer<=0&&(this.state="circle",this.biteT=Math.max(this.biteT,25+Math.random()*20),this.circleA=Math.atan2(g,p)-.5);break}}this.y+=(i-this.y)*Math.min(1,t*3),this.pitch+=(s-this.pitch)*Math.min(1,t*5),this.jawOpen+=(r-this.jawOpen)*Math.min(1,t*12);let c=Pe(this.pos.x,this.pos.z,e.t),h=this.mesh,u=h.userData;h.position.set(this.pos.x,c+this.y,this.pos.z),h.rotation.y=this.heading,u.body.rotation.x=this.pitch,u.body.rotation.y=Math.sin(e.t*(2+this.speed*.6))*.05,u.tail.rotation.y=Math.sin(e.t*(2+this.speed*.6)-.8)*(.25+this.speed*.03),u.jaw.rotation.x=this.jawOpen*.85;let d=this.flash>0?Math.min(1,this.flash*3):0;for(let p of iy)p.emissive.setRGB(d*.8,0,0);if(this.wakeT-=t,this.wakeT<=0&&this.visibleFin&&this.speed>1){this.wakeT=.09;let p=this.wake.find(g=>g.userData.age>1.3);p&&(p.userData.age=0,p.position.set(this.pos.x-Math.sin(this.heading)*.1+(Math.random()-.5)*.3,0,this.pos.z-Math.cos(this.heading)*.1+(Math.random()-.5)*.3))}for(let p of this.wake){p.userData.age+=t;let g=p.userData.age;p.visible=g<1.3,p.visible&&(p.position.y=Pe(p.position.x,p.position.z,e.t)+.03,p.scale.setScalar(1+g*1.5),p.material.opacity=.6*(1-g/1.3))}}};var Bt=(n,t,e)=>new te(n,t,e);function Gt(n,t,e,i,s,r){let a=new Ct(n,t);return a.position.set(e,i,s),a.castShadow=!0,a.receiveShadow=!0,r&&r.add(a),a}var he={planks:re("planks"),log:re("log"),stone:re("rock"),metal:re("metal"),leaf:re("palmLeaf"),rope:re("rope"),chest:re("chest"),fishRaw:re("fishRaw"),fishCooked:re("fishCooked"),stick:re("stick"),paint:re("planePaint")},Ko=(n,t={})=>new rn({color:n,...t});function ua(n=!1,t=1){let e=new Xt,i=n?he.fishCooked:he.fishRaw;Gt(Bt(.34*t,.15*t,.09*t),i,0,0,0,e),Gt(Bt(.12*t,.11*t,.07*t),i,.2*t,-.005*t,0,e);let s=new Xt;s.position.x=-.17*t,e.add(s),Gt(Bt(.08*t,.07*t,.05*t),i,-.04*t,0,0,s),Gt(Bt(.06*t,.2*t,.03*t),i,-.1*t,0,0,s),Gt(Bt(.12*t,.05*t,.03*t),i,.02*t,.1*t,0,e);let r=Ko(n?15984592:1054748);return Gt(Bt(.025*t,.025*t,.1*t),r,.24*t,.025*t,0,e),e.userData.tail=s,e}function Rd(){let n=new Xt;return Gt(Bt(.035,.035,1.5),he.stick,0,0,0,n),Gt(Bt(.05,.05,.08),he.rope,0,0,-.68,n),Gt(Bt(.03,.06,.16),he.metal,0,0,-.8,n),Gt(Bt(.02,.03,.08),he.metal,0,0,-.91,n),n}function Cd(){let n=new Xt;return Gt(Bt(.04,.045,.13),he.rope,0,0,.02,n),Gt(Bt(.012,.05,.17),he.metal,0,.005,-.13,n),Gt(Bt(.012,.03,.04),he.metal,0,0,-.23,n),n}function Lh(n=!1){let t=new Xt,e=.16,i=.16,s=.022;Gt(Bt(e,s,e),he.metal,0,-i/2,0,t),Gt(Bt(e,i,s),he.metal,0,0,e/2,t),Gt(Bt(e,i,s),he.metal,0,0,-e/2,t),Gt(Bt(s,i,e),he.metal,e/2,0,0,t),Gt(Bt(s,i,e),he.metal,-e/2,0,0,t),Gt(Bt(.03,.08,.02),he.metal,e/2+.03,.01,0,t);let r=Gt(Bt(e-s,.01,e-s),new rn({color:5945560,emissive:1788506}),0,.03,0,t);return r.visible=n,t.userData.water=r,t}function Id(){let n=new Xt;return Gt(Bt(.11,.24,.11),new rn({color:10475758,transparent:!0,opacity:.75}),0,0,0,n),Gt(Bt(.06,.05,.06),new rn({color:10475758,transparent:!0,opacity:.8}),0,.14,0,n),Gt(Bt(.065,.03,.065),Ko(3047376),0,.18,0,n),Gt(Bt(.115,.07,.115),Ko(15921898),0,0,0,n),n}function Pd(){let n=new Xt;return Gt(Bt(.8,.06,.55),Math.random()<.5?he.paint:he.metal,0,0,0,n),Gt(Bt(.3,.05,.25),he.metal,.22,.04,.1,n),n}function Dh(){let n=new Xt,t=Bt(.16,.12,.16);for(let l=0;l<9;l++){let c=l/9*Math.PI*2,h=Gt(t,he.stone,Math.cos(c)*.33,.06,Math.sin(c)*.33,n);h.rotation.y=c}let e=Bt(.56,.09,.09);for(let l of[.3,-.5,1.4]){let c=Gt(e,he.log,0,.07,0,n);c.rotation.y=l}let i=[],s=[16765786,16751162,16738858].map(l=>new be({color:l}));for(let[l,c,h,u]of[[0,0,.24,1],[0,.01,.15,0],[.09,.05,.16,2],[-.09,-.04,.15,1],[.03,-.09,.12,2],[-.05,.09,.11,0]]){let d=new Ct(Bt(h,h,h),s[u]);d.position.set(l,.14+h/2,c),n.add(d),i.push({m:d,base:d.position.y,s:h,ph:Math.random()*6})}for(let l of[-.34,.34])Gt(Bt(.04,.62,.04),he.metal,l,.31,0,n);for(let l of[-.07,.07])Gt(Bt(.72,.025,.025),he.metal,0,.62,l,n);let r=[new Xt,new Xt];r[0].position.set(-.16,.67,0),r[1].position.set(.16,.67,0),n.add(...r);let a=[],o=new be({color:14278112,transparent:!0,opacity:.2,depthWrite:!1});for(let l=0;l<6;l++){let c=new Ct(Bt(.08,.08,.08),o.clone());c.userData.t=l/6,n.add(c),a.push(c)}return n.userData={flames:i,slots:r,smoke:a},n}function Ld(n,t,e){for(let i of n.userData.flames){let s=.75+.35*Math.sin(t*9+i.ph)+.15*Math.sin(t*23+i.ph*2);i.m.scale.set(s,.8+.5*Math.abs(Math.sin(t*7+i.ph)),s),i.m.position.y=i.base+.03*Math.sin(t*11+i.ph)}for(let i of n.userData.smoke){i.userData.t=(i.userData.t+e*.35)%1;let s=i.userData.t;i.position.set(Math.sin(s*6+t)*.1,.75+s*.95,Math.cos(s*5)*.08),i.scale.setScalar(.6+s*1.4),i.material.opacity=.22*(1-s)*Math.min(1,s*6)}}function Uh(){let n=new Xt,t=.72,e=.32,i=.06;Gt(Bt(t,i,t),he.planks,0,i/2,0,n),Gt(Bt(t,e,i),he.planks,0,e/2,t/2-i/2,n),Gt(Bt(t,e,i),he.planks,0,e/2,-t/2+i/2,n),Gt(Bt(i,e,t-2*i),he.planks,t/2-i/2,e/2,0,n),Gt(Bt(i,e,t-2*i),he.planks,-t/2+i/2,e/2,0,n);for(let[r,a]of[[1,1],[1,-1],[-1,1],[-1,-1]])Gt(Bt(.05,.95,.05),he.stick,r*.38,.48,a*.38,n);for(let r=0;r<4;r++){let a=new Xt;a.rotation.y=r*Math.PI/2,n.add(a);let o=Gt(Bt(.86,.03,.4),he.leaf,0,.82,.24,a);o.rotation.x=-.5}let s=Gt(Bt(t-2*i,.02,t-2*i),new rn({color:5817062,emissive:1923698,transparent:!0,opacity:.9}),0,.08,0,n);return s.castShadow=!1,n.userData={water:s},n}function Dd(n,t){let e=n.userData.water;e.visible=t>.01,e.position.y=.08+.2*Math.min(1,t)}function kh(){let n=new Xt;Gt(Bt(.8,.46,.56),he.chest,0,.23,0,n);let t=Gt(Bt(.84,.16,.6),he.chest,0,.54,0,n);return Gt(Bt(.12,.14,.04),Ko(15123290),0,.42,.3,n),n.userData={lid:t},n}function Ud(){let n=new Xt;for(let t=0;t<4;t++)Gt(Bt(1.6-t*.25,1.4-t*.2,1.1),he.paint,0,0,-t*1.05,n);for(let t=0;t<5;t++)Gt(Bt(.22,.55,1.5-t*.2),he.paint,0,.9+t*.5,-2.4-t*.28,n);return Gt(Bt(3.2,.14,.9),he.paint,0,.2,-3.2,n),Gt(Bt(.2,.14,.2),new be({color:16730682}),0,3.3,-3.5,n),n}function Ge(n){let t=document.createElement("canvas");t.width=t.height=16;let e=t.getContext("2d");return n((r,a,o)=>{e.fillStyle=o,e.fillRect(r,a,1,1)},(r,a,o,l,c)=>{e.fillStyle=c,e.fillRect(r,a,o,l)}),t}var Xn=(n,t,e,i,s,r,a=1)=>{let o=Math.max(Math.abs(i-t),Math.abs(s-e));for(let l=0;l<=o;l++){let c=Math.round(t+(i-t)*l/o),h=Math.round(e+(s-e)*l/o);n(c,h,r),a>1&&n(c+1,h,r)}};function Nh(n,t,e){t(4,6,8,5,e[1]),t(5,5,6,1,e[1]),t(5,11,6,1,e[0]),t(4,9,8,2,e[0]),t(12,6,2,4,e[1]),n(14,7,e[1]),n(14,8,e[1]),t(1,5,2,2,e[2]),t(2,7,2,3,e[2]),t(1,10,2,2,e[2]),t(6,4,4,1,e[2]),n(12,7,"#10181c"),Xn(n,8,6,9,10,e[3])}var Ee=At.metal,Es=At.wood,yr=At.rope,ay={hook:Ge(n=>{for(let[t,e]of[[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[8,11],[7,12],[6,12],[5,12],[4,11],[3,10],[3,9],[4,8],[8,1],[10,1]])n(t,e,Ee[1]),n(t+1,e,Ee[3]);for(let t=0;t<3;t++)n(9,t,yr[1])}),spear:Ge((n,t)=>{Xn(n,2,14,11,5,Es[3],2),Xn(n,3,14,11,6,Es[4]),t(6,9,2,2,yr[1]),Xn(n,11,4,14,1,Ee[1],2),n(12,5,Ee[3]),n(13,3,Ee[0])}),knife:Ge((n,t)=>{Xn(n,2,14,6,10,yr[2],2),Xn(n,7,9,13,3,Ee[1],2),Xn(n,8,9,14,3,Ee[3]),t(6,9,2,2,Ee[3])}),plank:xr.planks,leaf:xr.frond,rope:Ge(n=>{for(let t=0;t<64;t++){let e=5+(t%3===0?1:0);n(Math.round(8+Math.cos(t/10)*e),Math.round(8+Math.sin(t/10)*e),t%4<2?yr[1]:yr[2])}for(let t=0;t<40;t++)n(Math.round(8+Math.cos(t/6.4)*3),Math.round(8+Math.sin(t/6.4)*3),yr[3])}),scrap:Ge((n,t)=>{t(1,4,14,9,Ee[1]),t(1,9,14,2,"#25a69e"),t(1,12,14,1,Ee[3]),t(14,4,1,9,Ee[3]);for(let e of[3,7,11])n(e,6,Ee[3]);n(2,3,Ee[0]),t(9,2,4,2,Ee[2])}),barrel:xr.barrel,campfire:Ge((n,t)=>{t(1,13,14,2,At.stone[1]);for(let e of[2,6,10,13])t(e,12,2,1,At.stone[0]);Xn(n,2,12,13,9,At.log[1],2),Xn(n,2,9,13,12,At.log[2],2),t(6,5,4,5,"#ff9a3a"),t(7,2,2,4,"#ffd35a"),t(5,7,1,3,"#ff6a2a"),t(10,6,1,4,"#ff6a2a"),t(7,7,2,2,"#ffe9a0")}),catcher:Ge((n,t)=>{t(3,9,10,6,Es[2]),t(3,9,10,1,Es[1]),t(4,10,8,3,"#58c2e6"),t(3,14,10,1,Es[4]),Xn(n,1,2,7,8,At.palm[1],2),Xn(n,14,2,8,8,At.palm[2],2),t(1,2,1,12,Es[3]),t(14,2,1,12,Es[3])}),chest:xr.chest,fish:Ge((n,t)=>Nh(n,t,At.fish)),cooked:Ge((n,t)=>Nh(n,t,At.cooked)),cup:Ge((n,t)=>{t(4,5,8,9,Ee[1]),t(4,5,8,1,Ee[3]),t(11,5,1,9,Ee[2]),t(12,7,2,1,Ee[2]),t(13,7,1,4,Ee[2]),t(12,10,2,1,Ee[2]),t(4,13,8,1,Ee[3])}),cupWater:Ge((n,t)=>{t(4,5,8,9,Ee[1]),t(5,5,6,2,"#58c2e6"),t(11,5,1,9,Ee[2]),t(12,7,2,1,Ee[2]),t(13,7,1,4,Ee[2]),t(12,10,2,1,Ee[2]),t(4,13,8,1,Ee[3]),n(7,3,"#b8e6f6"),n(9,2,"#b8e6f6")}),bottle:Ge((n,t)=>{t(5,5,6,10,"#9fd8ee"),t(6,2,4,3,"#9fd8ee"),t(6,1,4,1,"#2e7fd0"),t(5,8,6,3,"#f2f2ea"),t(6,9,4,1,"#2e7fd0"),t(10,5,1,10,"#7cc0dc")}),heart:Ge((n,t)=>{t(2,4,5,5,"#e8484f"),t(9,4,5,5,"#e8484f"),t(3,3,3,1,"#e8484f"),t(10,3,3,1,"#e8484f"),t(3,9,10,2,"#e8484f"),t(5,11,6,2,"#d23a42"),t(7,13,2,1,"#b8323a"),t(4,5,2,2,"#ff9da2")}),food:Ge((n,t)=>Nh(n,t,At.cooked)),drop:Ge((n,t)=>{t(7,2,2,2,"#58c2e6"),t(6,4,4,2,"#58c2e6"),t(5,6,6,3,"#58c2e6"),t(4,9,8,3,"#3aa0d0"),t(5,12,6,2,"#2e86b8"),n(6,7,"#d8f2fb"),n(6,8,"#d8f2fb")}),radio:Ge((n,t)=>{t(2,6,12,8,"#3b4247"),t(3,7,6,6,"#555e64");for(let e=8;e<13;e+=2)t(3,e,6,1,"#2a2f33");t(10,8,3,3,"#ffd37a"),t(10,12,3,1,"#a9b2b7"),Xn(n,11,5,14,1,"#a9b2b7")}),diary:Ge((n,t)=>{t(3,2,10,13,"#8a5a32"),t(4,3,8,11,"#f4ecd6"),t(3,2,2,13,"#6f4526");for(let e=5;e<13;e+=2)t(6,e,5,1,"#cbbd98");t(10,1,2,5,"#e8484f")}),sun:Ge((n,t)=>{t(5,5,6,6,"#ffd35a"),t(6,6,4,4,"#ffe9a0");for(let[e,i]of[[7,1],[7,13],[1,7],[13,7],[3,3],[11,3],[3,11],[11,11]])t(e,i,2,2,"#ffb43a")}),moon:Ge((n,t)=>{t(4,3,8,10,"#e8ecff"),t(3,5,1,6,"#e8ecff"),t(12,5,1,6,"#e8ecff"),t(6,5,2,2,"#c4cbe6"),t(9,9,2,2,"#c4cbe6")}),shark:Ge((n,t)=>{t(1,11,14,2,"#3aa0d0");for(let e=0;e<6;e++)t(5+e,10-e*1.4|0,6-e,1,At.shark[2]);t(4,10,8,1,At.shark[3]),t(0,13,16,1,"#2e86b8")})},Fh=n=>ay[n].toDataURL();var kd={title:"Plank to Paradise",menuSub:"Hoofdstuk 1 \u2014 Op het vlot",menuSave:"Opgeslagen spel: dag {d}",continue:"Verder spelen",resume:"Verder spelen",newGame:"Nieuw spel",newConfirm:"Zeker? Klik nog eens: oud spel wissen",ctrl1:"[W][A][S][D] / [Z][Q][S][D] lopen \xB7 [Spatie] springen / zwemmen",ctrl2:"Muis kijken \xB7 [F] of klik: gebruiken (ingedrukt: binnenhalen) \xB7 [R] of rechts ingedrukt: blok weghalen",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) of [1]\u2013[9]: kies \xB7 [C] maken \xB7 [P] instellingen",keysHud:"[Q]/[E] kiezen \xB7 [F] gebruiken \xB7 [C] maken \xB7 [P] instellingen",settings:"Instellingen",sens:"Muisgevoeligheid",smooth:"Vloeiend kijken",invy:"Omhoog/omlaag omkeren",language:"Taal",done:"Klaar",openWith:"Open met [P] of het tandwiel",loading:"Laden\u2026",goals:"Doelen",intro1:"Ergens boven de oceaan. Vlucht PP-714 schudt.",intro2:"Een knal. Gegil. Dan water \u2014 koud, overal.",intro3:"Je klampt je vast aan een plank\u2026",introSkip:"Druk op een toets om over te slaan",it_hook:"Haak",it_plank:"Plank",it_leaf:"Palmblad",it_rope:"Touw",it_scrap:"Schroot",it_spear:"Speer",it_knife:"Mes",it_campfire:"Kampvuur",it_catcher:"Regenvanger",it_chest:"Kist",it_fish:"Rauwe vis",it_cooked:"Gebakken vis",it_cup:"Beker",it_cupWater:"Beker water",it_bottle:"Fles water",the_plank:"plank",the_leaf:"palmblad",the_scrap:"schroot",the_barrel:"ton",the_crate:"kist",the_lost:"ton met je spullen",the_sail:"grote kist",d_rope:"Gevlochten uit palmbladeren",d_knife:"Kort, snel. Steek de haai van dichtbij",d_spear:"Lang bereik: vissen en de haai wegjagen",d_campfire:"Bak vis, kook zeewater in een beker",d_cup:"Kook er zeewater in op het vuur",d_catcher:"Vangt regen op om te drinken",d_chest:"Wat erin zit, raak je nooit kwijt",needs:"nodig",craftTitle:"Maken",craftKeys:"[W]/[S] of muis kiezen \xB7 [F] / [Enter] / klik maken \xB7 [1]\u2013[7] direct \xB7 [C] sluiten",chestTitle:"Kist",chestYou:"Bij je",chestIn:"In kist",chestEmpty:"Nog niets om op te bergen",chestKeys:"[W]/[S] kiezen \xB7 [D]/[\u2192] opbergen \xB7 [A]/[\u2192\u2190] pakken \xB7 [1] alles opbergen \xB7 [2] alles pakken \xB7 [C] sluiten",crafted:"{x} gemaakt!",cupHint:"Zet de beker op het kampvuur: kook zeewater",actTakeFish:"pak de gebakken vis",actTakeCup:"pak de beker met kookwater",actGrill:"leg de vis op het vuur",actBoil:"zet de beker met zeewater op het vuur",actCooking:"Aan het garen\u2026 {p}%",actFireIdle:"Leg een rauwe vis of een beker op het vuur",actFillCup:"vul je beker",actDrinkCatcher:"drink regenwater",actCatcherEmpty:"Regenvanger: wacht op regen ({p}%)",actChest:"open de kist",clickDo:"[F] / klik: {a}",grillTip:"Even wachten\u2026 de vis bakt",boilTip:"Het zeewater kookt: het zout blijft achter",fishDone:"De vis is gaar!",cupDone:"Het water is gekookt",ateCooked:"Heerlijk. Gebakken vis.",ateRaw:"Rauwe vis\u2026 bah. Liever bakken.",drank:"Ahh, water.",hAim:"Richt op drijfhout: het licht op",hHookTo:"[F] / klik: haak naar de {x}",hRelease:"Loslaten om te gooien",hReleaseTo:"Loslaten: haak naar de {x}",hReel:"Houd [F] / de muis ingedrukt om binnen te halen",hGotSome:"Beet! Houd [F] ingedrukt om binnen te halen",hReeling:"Binnenhalen\u2026 ({n} vast)",hReelingEmpty:"Binnenhalen\u2026",hWait:"Wacht\u2026 misschien bijt er een vis",hFishOn:"Een vis! Houd [F] ingedrukt om binnen te halen",fishBite:"Beet! Een vis!",hRemoving:"Ingedrukt houden om weg te halen\u2026",hPlace:"[F] / klik: plank op de gele + leggen",hLookPlus:"Kijk naar een + naast het vlot",hPlaceObj:"[F] / klik: {x} neerzetten",hLookCell:"Kijk naar een + op het vlot",hStabShark:"[F] / klik: steek de haai!",hStabFish:"[F] / klik: steek de vis",hSwitchWeapon:"De haai! Pak je speer of mes ([Q]/[E]) en steek!",hNoWeapon:"De haai! Maak een mes ([C]) om hem weg te jagen",hEatRaw:"[F] / klik: rauw eten (beter: bakken op het vuur)",hEat:"[F] / klik: opeten",hDrink:"[F] / klik: drinken",noPlanks:"Geen planken: haak er eerst een paar uit zee",placeWhere:"Kijk naar een vrij blok op het vlot",sharkComing:"De haai komt op het vlot af!",sharkBiting:"Hij bijt in het vlot! Raak hem!",blockLost:"Een blok is weg!",sharkFled:"Raak! De haai vlucht.",spearFish:"Gevangen met de speer!",splashShark:"In het water! De haai\u2026 snel terug op het vlot!",splashSafe:"Plons! De haai is weg: zwem snel terug",thirsty:"Je hebt dorst\u2026",hungry:"Je hebt honger\u2026",rainStarts:"Het regent",barrelSank:"Je ton met spullen is gezonken",deathTxt:"Alles wordt zwart\u2026",dayN:"Dag {n}",goalsStart:"Wakker worden",goalsCh1:"Hoofdstuk 1 \u2014 Op het vlot",gCrate:"Haak de drijvende kist",gSurvive:"Overleef 2 dagen (dag {d}/2)",gRaft:"Bouw een vlot van 3\xD73 ({n}/9)",g_spear:"Maak een speer",g_scared:"Jaag de haai \xE9\xE9n keer weg",g_cooked:"Bak een vis",g_survive_s:"2 dagen overleven",g_raft_s:"vlot van 3\xD73",g_spear_s:"speer",g_scared_s:"haai weggejaagd",g_cooked_s:"vis gebakken",goalDone:"Doel gehaald: {g}",tipCrate:"Richt op de kist en klik of druk [F]",tipBuild:"Kies de plank en klik op een + om je vlot groter te maken",tipKnife:"Druk [C]: maak een mes (1 schroot, 1 plank)",tipSpear:"Druk [C]: maak een speer, de haai komt",tipRaft:"Maak het vlot 3\xD73 groot",tipFire:"Druk [C]: maak een kampvuur",tipCook:"Vang een vis (haak in open water of speer) en leg hem op het vuur",tipScare:"Steek de haai als hij bijt",tipCatcher:"Een regenvanger ([C]) vangt water op bij regen",tipChest:"Een kist ([C]) houdt je spullen veilig",tipSurvive:"Houd het vol tot zonsondergang op dag 2",tipThirst:"Dorst! Maak een beker of een regenvanger ([C])",tipBoil:"Kook zeewater: zet de beker op het kampvuur",tipRain:"Wacht op regen bij je regenvanger",tipHungry:"Honger! Vang een vis met de haak of de speer",tipFinish:"Nog te doen: {list}",tipSail:"Haak de grote kist!",rCrash:"\u2026kzzt\u2026 zijn er nog\u2026 overlevenden? \u2026een eiland\u2026 volg de zon\u2026 kzzt\u2026",rMorning:"\u2026kzzt\u2026 we hebben vuur\u2026 op het strand\u2026 we wachten op jullie\u2026 kzzt\u2026",dWake:"Ik leef nog. Overal wrakstukken\u2026 en daar drijft een kist.",dGoal:"Iemand heeft het gehaald. Ik moet het volhouden tot ik ze vind.",dFin:"Een vin. Hij zwemt rondjes om me heen. Niet het water in.",dSharkBite:"Hij bijt in het vlot! Raak hem met een speer of mes. Druk [C] om te maken.",dScared:"Hij is weg\u2026 voor even. Hij komt terug.",dRain:"Regen! Met een regenvanger kan ik dit opvangen.",dFire:"Vuur. Warmte. Nu iets om te bakken.",dDusk:"De zon zakt in het westen. Volg de zon, zei de stem.",dNight:"Nacht. De sterren zijn zo helder hier. Blijf op het vlot.",dMorning:"Dag 2. Ze wachten op ons!",dSurvived:"Twee dagen. Ik ben er nog.",dSail:"Daar drijft iets groots\u2026 een kist met een zeil erop!",dMap:"Een zeildoek en een stuk kaart. Er staat een eiland op, met een kruisje: KAMP.",dRespawn:"Ik word wakker op het vlot. Mijn spullen drijven in een ton vlakbij. Snel, voor hij zinkt!",dRespawnEmpty:"Ik word wakker op het vlot. Dat was op het nippertje.",dGotBarrel:"Mijn spullen! Gelukkig.",dWelcomeBack:"Dag {d}. Nog steeds op het vlot.",cardKicker:"Plank to Paradise",cardTitle:"Hoofdstuk 1 voltooid",cardLead:"Je hebt het overleefd op het vlot. Met het zeildoek kun je eindelijk sturen.",stDays:"Dagen overleefd",stRaft:"Blokken vlot",stFish:"Vissen gevangen",stScared:"Haai weggejaagd",stDeaths:"Keer flauwgevallen",teaserHead:"Volgende keer \u2014 Hoofdstuk 2: Zeilen",teaserTxt:"Zet het zeil op en volg de kaart naar het westen. Onderweg drijft een deur voorbij\u2026 met daarop iets dat blaft. Of miauwt?",cardGo:"Verder dobberen"},Oh={title:"Plank to Paradise",menuSub:"Chapter 1 \u2014 On the raft",menuSave:"Saved game: day {d}",continue:"Continue",resume:"Continue",newGame:"New game",newConfirm:"Sure? Click again: erase the old game",ctrl1:"[W][A][S][D] / arrows move \xB7 [Space] jump / swim",ctrl2:"Mouse to look \xB7 [F] or click: use (hold: reel in) \xB7 [R] or hold right: remove a block",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) or [1]\u2013[9]: pick \xB7 [C] craft \xB7 [P] settings",keysHud:"[Q]/[E] pick \xB7 [F] use \xB7 [C] craft \xB7 [P] settings",settings:"Settings",sens:"Mouse sensitivity",smooth:"Smooth look",invy:"Invert up/down",language:"Language",done:"Done",openWith:"Open with [P] or the gear",loading:"Loading\u2026",goals:"Goals",intro1:"Somewhere above the ocean. Flight PP-714 shakes.",intro2:"A bang. Screams. Then water \u2014 cold, everywhere.",intro3:"You cling to a plank\u2026",introSkip:"Press any key to skip",it_hook:"Hook",it_plank:"Plank",it_leaf:"Palm leaf",it_rope:"Rope",it_scrap:"Scrap",it_spear:"Spear",it_knife:"Knife",it_campfire:"Campfire",it_catcher:"Rain catcher",it_chest:"Chest",it_fish:"Raw fish",it_cooked:"Cooked fish",it_cup:"Cup",it_cupWater:"Cup of water",it_bottle:"Water bottle",the_plank:"plank",the_leaf:"palm leaf",the_scrap:"scrap",the_barrel:"barrel",the_crate:"crate",the_lost:"barrel with your things",the_sail:"big crate",d_rope:"Braided from palm leaves",d_knife:"Short and quick. Stab the shark up close",d_spear:"Long reach: fishing and scaring the shark",d_campfire:"Cook fish, boil seawater in a cup",d_cup:"Boil seawater in it over the fire",d_catcher:"Catches rain to drink",d_chest:"What's inside is never lost",needs:"needed",craftTitle:"Craft",craftKeys:"[W]/[S] or mouse to pick \xB7 [F] / [Enter] / click to craft \xB7 [1]\u2013[7] direct \xB7 [C] close",chestTitle:"Chest",chestYou:"Carried",chestIn:"In chest",chestEmpty:"Nothing to store yet",chestKeys:"[W]/[S] pick \xB7 [D]/[\u2192] store \xB7 [A]/[\u2190] take \xB7 [1] store all \xB7 [2] take all \xB7 [C] close",crafted:"{x} crafted!",cupHint:"Put the cup on the campfire: boil seawater",actTakeFish:"take the cooked fish",actTakeCup:"take the cup of boiled water",actGrill:"put the fish on the fire",actBoil:"put the cup of seawater on the fire",actCooking:"Cooking\u2026 {p}%",actFireIdle:"Put a raw fish or a cup on the fire",actFillCup:"fill your cup",actDrinkCatcher:"drink rainwater",actCatcherEmpty:"Rain catcher: wait for rain ({p}%)",actChest:"open the chest",clickDo:"[F] / click: {a}",grillTip:"Wait a moment\u2026 the fish is cooking",boilTip:"The seawater boils: the salt stays behind",fishDone:"The fish is done!",cupDone:"The water has boiled",ateCooked:"Delicious. Cooked fish.",ateRaw:"Raw fish\u2026 yuck. Better cook it.",drank:"Ahh, water.",hAim:"Aim at floating debris: it lights up",hHookTo:"[F] / click: hook the {x}",hRelease:"Release to throw",hReleaseTo:"Release: hook the {x}",hReel:"Hold [F] / the mouse to reel in",hGotSome:"Got it! Hold [F] to reel in",hReeling:"Reeling in\u2026 ({n} hooked)",hReelingEmpty:"Reeling in\u2026",hWait:"Wait\u2026 maybe a fish bites",hFishOn:"A fish! Hold [F] to reel in",fishBite:"A bite! A fish!",hRemoving:"Keep holding to remove\u2026",hPlace:"[F] / click: put a plank on the yellow +",hLookPlus:"Look at a + next to the raft",hPlaceObj:"[F] / click: place the {x}",hLookCell:"Look at a + on the raft",hStabShark:"[F] / click: stab the shark!",hStabFish:"[F] / click: spear the fish",hSwitchWeapon:"The shark! Pick your spear or knife ([Q]/[E]) and stab!",hNoWeapon:"The shark! Make a knife ([C]) to scare it off",hEatRaw:"[F] / click: eat it raw (better: cook it)",hEat:"[F] / click: eat",hDrink:"[F] / click: drink",noPlanks:"No planks: hook a few out of the sea first",placeWhere:"Look at a free block on the raft",sharkComing:"The shark is heading for the raft!",sharkBiting:"It's biting the raft! Hit it!",blockLost:"A block is gone!",sharkFled:"Hit! The shark flees.",spearFish:"Caught with the spear!",splashShark:"In the water! The shark\u2026 get back on the raft!",splashSafe:"Splash! The shark is away: swim back fast",thirsty:"You're thirsty\u2026",hungry:"You're hungry\u2026",rainStarts:"It's raining",barrelSank:"Your barrel of things has sunk",deathTxt:"Everything goes dark\u2026",dayN:"Day {n}",goalsStart:"Waking up",goalsCh1:"Chapter 1 \u2014 On the raft",gCrate:"Hook the floating crate",gSurvive:"Survive 2 days (day {d}/2)",gRaft:"Build a 3\xD73 raft ({n}/9)",g_spear:"Make a spear",g_scared:"Scare off the shark once",g_cooked:"Cook a fish",g_survive_s:"survive 2 days",g_raft_s:"3\xD73 raft",g_spear_s:"spear",g_scared_s:"shark scared off",g_cooked_s:"fish cooked",goalDone:"Goal done: {g}",tipCrate:"Aim at the crate and click or press [F]",tipBuild:"Pick the plank and click a + to grow your raft",tipKnife:"Press [C]: make a knife (1 scrap, 1 plank)",tipSpear:"Press [C]: make a spear, the shark is coming",tipRaft:"Grow the raft to 3\xD73",tipFire:"Press [C]: make a campfire",tipCook:"Catch a fish (hook in open water or spear) and put it on the fire",tipScare:"Stab the shark when it bites",tipCatcher:"A rain catcher ([C]) collects water when it rains",tipChest:"A chest ([C]) keeps your things safe",tipSurvive:"Hold on until sunset on day 2",tipThirst:"Thirsty! Make a cup or a rain catcher ([C])",tipBoil:"Boil seawater: put the cup on the campfire",tipRain:"Wait for rain at your rain catcher",tipHungry:"Hungry! Catch a fish with the hook or the spear",tipFinish:"Still to do: {list}",tipSail:"Hook the big crate!",rCrash:"\u2026kzzt\u2026 any other\u2026 survivors? \u2026an island\u2026 follow the sun\u2026 kzzt\u2026",rMorning:"\u2026kzzt\u2026 we've got a fire\u2026 on the beach\u2026 we're waiting for you\u2026 kzzt\u2026",dWake:"I'm alive. Wreckage everywhere\u2026 and there's a crate floating.",dGoal:"Someone made it. I have to hold on until I find them.",dFin:"A fin. It's circling me. Stay out of the water.",dSharkBite:"It's biting the raft! Hit it with a spear or a knife. Press [C] to craft.",dScared:"It's gone\u2026 for now. It will be back.",dRain:"Rain! A rain catcher could collect this.",dFire:"Fire. Warmth. Now something to cook.",dDusk:"The sun sinks in the west. Follow the sun, the voice said.",dNight:"Night. The stars are so bright out here. Stay on the raft.",dMorning:"Day 2. They're waiting for us!",dSurvived:"Two days. I'm still here.",dSail:"Something big is floating there\u2026 a crate with a sail on it!",dMap:"Sail cloth and a piece of a map. It shows an island, with a cross: CAMP.",dRespawn:"I wake up on the raft. My things float in a barrel nearby. Quick, before it sinks!",dRespawnEmpty:"I wake up on the raft. That was close.",dGotBarrel:"My things! Thank goodness.",dWelcomeBack:"Day {d}. Still on the raft.",cardKicker:"Plank to Paradise",cardTitle:"Chapter 1 complete",cardLead:"You survived on the raft. With the sail cloth you can finally steer.",stDays:"Days survived",stRaft:"Raft blocks",stFish:"Fish caught",stScared:"Shark scared off",stDeaths:"Times passed out",teaserHead:"Next time \u2014 Chapter 2: Sailing",teaserTxt:"Raise the sail and follow the map west. On the way a door drifts by\u2026 with something on it that barks. Or meows?",cardGo:"Keep drifting"};kd.chestKeys="[W]/[S] kiezen \xB7 [D]/[\u2192] opbergen \xB7 [A]/[\u2190] pakken \xB7 [1] alles opbergen \xB7 [2] alles pakken \xB7 [C] sluiten";var Bh={nl:kd,en:Oh},fa=(navigator.language||"en").toLowerCase().startsWith("nl")?"nl":"en",zh=()=>fa;function Hh(n){Bh[n]&&(fa=n,document.documentElement.lang=n)}function _t(n,t){let e=Bh[fa][n]??Oh[n]??n;return t&&(e=e.replace(/\{(\w+)\}/g,(i,s)=>t[s]??"")),e.replace(/\[([^\]]+)\]/g,"$1")}function Ts(n,t){n.replaceChildren();for(let e of t.split(/(\[[^\]]+\])/))if(e)if(e.startsWith("[")){let i=document.createElement("kbd");i.textContent=e.slice(1,-1),n.appendChild(i)}else n.appendChild(document.createTextNode(e))}var Rt=(n,t)=>{let e=Bh[fa][n]??Oh[n]??n;return t&&(e=e.replace(/\{(\w+)\}/g,(i,s)=>t[s]??"")),e};function Vh(){document.documentElement.lang=fa;for(let n of document.querySelectorAll("[data-t]"))Ts(n,Rt(n.dataset.t))}var ga=new URLSearchParams(location.search),os=ga.has("debug"),Yd=ga.has("manual"),rl=os?"ptp3d.save.debug":"ptp3d.save.v1",ou=360,lu=.06,Zd=1.6,oy=100/430,ly=100/310,Ma={fish:8,cup:10},cy=180,Dn=new Io({antialias:!0,powerPreference:"high-performance",preserveDrawingBuffer:os});Dn.setPixelRatio(Math.min(window.devicePixelRatio||1,2));Dn.setSize(window.innerWidth,window.innerHeight);Dn.shadowMap.enabled=!0;Dn.shadowMap.type=ph;document.getElementById("game").appendChild(Dn.domElement);var ae=new Lo;ae.fog=new Po(16777215,dt.fogNear,dt.fogFar);var qt=new pn(72,window.innerWidth/window.innerHeight,.05,1500);qt.rotation.order="YXZ";ae.add(qt);var tl=new Oo(16777215,3381674,1),ri=new Ho(16777215,2);ri.castShadow=!0;ri.shadow.mapSize.set(2048,2048);Object.assign(ri.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:90});ri.shadow.bias=-4e-4;ri.shadow.normalBias=.03;ae.add(tl,ri,ri.target);var ma=new zo(16751178,0,11,1.4);ae.add(ma);var ba=vd();ae.add(ba);var Cs=yd();ae.add(Cs);var Sa=bd();ae.add(Sa);var cu=Md();ae.add(cu);var ki=_d();ae.add(ki);var Jd=Sd();ae.add(Jd);ki.material.uniforms.uIsleMin.value.set(1e5,1e5);var hy={hook:1,plank:0,leaf:0,rope:0,scrap:0,spear:0,knife:0,campfire:0,catcher:0,chest:0,fish:0,cooked:0,cup:0,cupWater:0,bottle:0};function hu(){return{time:0,stats:{hp:100,food:85,water:78},inv:{...hy},flags:{},goals:{raft:!1,spear:!1,scared:!1,cooked:!1,survive:!1},count:{fish:0,scared:0,deaths:0,cooked:0,caught:0,crafted:0},rain:{k:0,until:-1,next:105}}}var Z=hu(),vt=Z.inv,Ft=0,ul=()=>lu+Z.time/ou,La=()=>Math.floor(ul())+1,al=()=>ul()%1,ii=0;function Ar(){Ch(al(),ii),ae.fog.color.copy(dt.horizon),tl.color.copy(dt.hemiSky),tl.groundColor.copy(dt.hemiGround),tl.intensity=dt.hemi,ri.color.copy(dt.sun),ri.intensity=dt.light,ba.material.uniforms.uGlow.value=dt.glow,ba.material.uniforms.uNight.value=dt.night,ki.material.uniforms.uFogColor.value.copy(dt.horizon),ki.material.uniforms.uLight.value=dt.light/2.4,Cs.userData.core.material.color.copy(dt.sun).lerp(new Lt(16777215),.55),Cs.visible=dt.sunUp>.02,Cs.userData.halo.material.color.copy(dt.sun),Cs.userData.halo.material.opacity=(.18+dt.glow*.2)*dt.sunUp,Sa.visible=dt.moonUp>.02,Sa.traverse(n=>{n.material&&(n.material.opacity=(n.material.userData.base??=n.material.opacity)*dt.moonUp)}),cu.children[0].children[0].material.emissive.copy(dt.horizon).lerp(new Lt(16777215),.45-.3*dt.night)}Ar();var uy=new te(1,1,1),uu=re("planks"),fy=new te(1.006,1.006,1.006),en=new Xt;ae.add(en);var me=new Map,$e=(n,t)=>`${n},${t}`,wa=-.15,nn=.35;function Is(n,t){let e=new Ct(uy,uu);return e.position.set(n,wa,t),e.castShadow=e.receiveShadow=!0,e.userData={cell:[n,t],shake:0,crack:null},en.add(e),me.set($e(n,t),e),Kd(),e}function $d(n,t){let e=me.get($e(n,t));e&&(en.remove(e),me.delete($e(n,t)),Kd())}function dy(n,t){if(!n.userData.crack){let e=new Ct(fy,new be({map:_r("crack"),transparent:!0,depthWrite:!1}));n.add(e),n.userData.crack=e}n.userData.crack.material.opacity=[0,.55,.85,1][t]??1,n.userData.crack.rotation.y=t*Math.PI/2}var wn={x:0,z:0,half:.5};function Kd(){let n=1/0,t=-1/0,e=1/0,i=-1/0;for(let s of me.values()){let[r,a]=s.userData.cell;n=Math.min(n,r),t=Math.max(t,r),e=Math.min(e,a),i=Math.max(i,a)}Object.assign(He,{minX:n-.5,maxX:t+.5,minZ:e-.5,maxZ:i+.5}),Object.assign(wn,{x:(n+t)/2,z:(e+i)/2,half:Math.max(t-n,i-e)/2+.5}),ki.material.uniforms.uRaft.value.set(He.minX,He.minZ,He.maxX,He.maxZ)}function py(){for(let n of me.values()){let[t,e]=n.userData.cell,i=!0;for(let s=0;s<3&&i;s++)for(let r=0;r<3&&i;r++)me.has($e(t+s,e+r))||(i=!1);if(i)return!0}return!1}var Ea=new Set(["campfire","catcher","chest"]),my={campfire:.62,catcher:.95,chest:.7},Hn=new Map,gy=new te(.9,1,.9);function fu(n,t,e,i){let s=n==="campfire"?Dh():n==="catcher"?Uh():kh();s.position.set(t,nn,e);let r=new Ct(gy);r.visible=!1,r.position.set(t,nn+.5,e),en.add(s,r);let a={type:n,x:t,z:e,mesh:s,hit:r,data:i??(n==="campfire"?{grill:[null,null]}:n==="catcher"?{water:0}:{items:{}})};if(r.userData.obj=a,n==="campfire")for(let o=0;o<2;o++)a.data.grill[o]&&fl(a,o);return Hn.set($e(t,e),a),a}function fl(n,t){let e=n.mesh.userData.slots[t],i=n.data.grill[t];if(e.clear(),!i)return;let s=i.t>=Ma[i.kind];if(i.kind==="fish"){let r=ua(s,.8),a=new Xt;r.rotation.x=Math.PI/2,a.rotation.y=Math.PI/2,a.position.y=.02,a.add(r),e.add(a)}else{let r=Lh(!0);r.position.y=.06,e.add(r)}e.userData.done=s}var k={pos:new T(0,nn,0),vel:new T,yaw:.35,pitch:-.15,onGround:!0,inWater:!1,wall:!1,walkT:0,stepT:0,waterT:0},zn={yaw:k.yaw,pitch:k.pitch},xy=1.62,is=.3,Nd=1.8,Xe=0,di=0;function Mr(n,t,e){let i=Math.floor(n-is+.5),s=Math.floor(n+is+.5),r=Math.floor(e-is+.5),a=Math.floor(e+is+.5),o=Xe+wa-.5,l=Xe+nn;if(t<l&&t+Nd>o){for(let c=i;c<=s;c++)for(let h=r;h<=a;h++)if(me.has($e(c,h)))return l}for(let c of Hn.values()){let h=Xe+nn+my[c.type];if(Math.abs(n-c.x)<is+.38&&Math.abs(e-c.z)<is+.38&&t<h&&t+Nd>Xe+nn)return h}return null}var Ni=new Xt;qt.add(Ni);var du=new Ct(new te(.1,.1,.42),re("sleeve"));du.position.set(.035,-.07,.13);du.rotation.x=.28;var pu=new Ct(new te(.105,.105,.11),re("skin"));pu.position.set(.035,-.005,-.1);pu.rotation.x=.28;Ni.add(du,pu);var xa=new Xt;xa.position.set(.03,.03,-.13);Ni.add(xa);var dl=new Qe;Ni.add(dl);var jd=re("metal");function Qd(n){let t=new Xt,e=new te(n,n,n);for(let[i,s]of[[0,0],[0,1],[0,2],[0,3],[0,4],[0,-1],[1,-2],[2,-2],[3,-1],[3,0],[2,1]]){let r=new Ct(e,jd);r.position.set(i*n,s*n,0),r.castShadow=!0,t.add(r)}return t}var tp=re("rope",{emissive:3812888,emissiveIntensity:.6}),ep=new Ct(new te(.024,.15,.024),tp);ep.position.set(0,.05,0);var np=new Ct(new te(.03,.03,.03),jd);np.position.set(0,.13,0);var ol=Qd(.015);ol.position.set(0,.14,0);ol.rotation.set(0,.35,0);var _a=new Xt;_a.add(ep,np);_a.rotation.set(-.25,0,-.15);var ip=[re("barrel"),re("barrel"),re("barrelTop"),re("barrelTop"),re("barrel"),re("barrel")],Gh={};function _y(n){if(Gh[n])return Gh[n];let t,e=(i,s)=>(i.scale.setScalar(s),i);switch(n){case"spear":t=Rd(),t.position.set(.02,.03,-.12),t.rotation.set(.22,-.06,0),t.scale.setScalar(.5);break;case"knife":t=Cd(),t.position.set(0,.05,-.04),t.rotation.set(.35,0,0);break;case"plank":t=new Ct(new te(.12,.12,.12),uu),t.position.set(0,.05,-.04),t.rotation.set(.2,.6,0);break;case"campfire":t=e(Dh(),.16),t.position.set(0,0,-.05);break;case"catcher":t=e(Uh(),.13),t.position.set(0,0,-.05);break;case"chest":t=e(kh(),.15),t.position.set(0,.01,-.05),t.rotation.y=.5;break;case"fish":case"cooked":t=ua(n==="cooked",.55),t.position.set(0,.06,-.06),t.rotation.set(0,1.2,.3);break;case"cup":case"cupWater":t=e(Lh(n==="cupWater"),.55),t.position.set(0,.06,-.04);break;case"bottle":t=e(Id(),.5),t.position.set(0,.07,-.04);break;default:t=new Xt}return Gh[n]=t}var mu=["hook","spear","knife","plank","campfire","catcher","chest","fish","cooked","cup","cupWater","bottle"],gu=["leaf","rope","scrap"],Dt="hook",Da=()=>mu.filter(n=>n==="hook"||vt[n]>0),Ps=n=>_t("it_"+n);function ln(){xa.clear(),Dt==="hook"?(xa.add(_a),z.state==="held"||z.state==="charging"?_a.add(ol):_a.remove(ol)):vt[Dt]>0&&xa.add(_y(Dt))}function sp(){Dt!=="hook"&&!(vt[Dt]>0)&&(Dt="hook")}var z={state:"held",pos:new T,vel:new T,charge:0,reeling:!1,carry:[],biteT:1/0,fish:!1,nibble:0,aimed:null},pi=Qd(.065);pi.visible=!1;ae.add(pi);var Fi=ua(!1,1.1);Fi.position.set(.05,-.35,0);Fi.rotation.z=-1.2;Fi.visible=!1;pi.add(Fi);var Zh=32,Oi=new cr(new te(1,1,1),tp,Zh);Oi.visible=!1;Oi.frustumCulled=!1;Oi.castShadow=!0;ae.add(Oi);var Fd=new xe,Od=new Cn,vy=new T,Sr=new T,Wh=new T,yy=new T(0,0,1);function My(n,t,e){let i=null;for(let s=0;s<=Zh;s++){let r=s/Zh,a=new T().lerpVectors(n,t,r);if(a.y-=Math.sin(r*Math.PI)*e,r>.85&&z.state!=="flying"&&(a.y=Math.max(a.y,Pe(a.x,a.z,Ft)+.02)),i){Sr.subVectors(a,i);let o=Sr.length();Od.setFromUnitVectors(yy,Sr.normalize()),Wh.addVectors(a,i).multiplyScalar(.5);let l=.008+.026*Math.min(1,Wh.distanceTo(n)/2.5);Fd.compose(Wh,Od,vy.set(l,l,o+.01)),Oi.setMatrixAt(s-1,Fd)}i=a}Oi.instanceMatrix.needsUpdate=!0}var xu=[],by=new te(.08,.08,.08);for(let n=0;n<90;n++){let t=new Ct(by,new be({color:16777215,transparent:!0}));t.visible=!1,ae.add(t),xu.push({m:t,v:new T,life:0})}function ll(n,t,e,i,s=10,r=2.5,a=1){for(let o=0;o<s;o++){let l=xu.find(c=>c.life<=0);if(!l)return;l.life=.6+Math.random()*.5,l.m.visible=!0,l.m.position.set(n,t,e),l.m.material.color.set(i),l.m.scale.setScalar(a*(.6+Math.random()*.8)),l.v.set((Math.random()-.5)*r,1.5+Math.random()*r,(Math.random()-.5)*r)}}function Sy(n){for(let t of xu)t.life<=0||(t.life-=n,t.v.y-=9*n,t.m.position.addScaledVector(t.v,n),t.m.material.opacity=Math.min(1,t.life*2),t.life<=0&&(t.m.visible=!1))}var mi=(n,t,e=10,i=2)=>ll(n,Pe(n,t,Ft)+.05,t,15398911,e,i),Tn=[],Ta=new T(.75,0,.12),Xh=0,rp={plank:{geo:new te(1,.12,.36),mat:uu,sink:0},leaf:{geo:new Bn(1.1,1.1),mat:re("frond",{transparent:!1,alphaTest:.5,side:mn}),sink:-.03},scrap:{make:Pd,sink:0},barrel:{geo:new te(.62,.8,.62),mat:ip,sink:.12},crate:{geo:new te(.66,.66,.66),mat:re("crate"),sink:.18},lost:{make:wy,sink:.1},sail:{make:Ey,sink:.25}};function wy(){let n=new Xt,t=new Ct(rp.barrel.geo,ip);t.castShadow=!0,n.add(t);let e=new Ct(new te(.04,.9,.04),re("stick"));e.position.set(0,.8,0),n.add(e);let i=new Ct(new te(.02,.22,.34),new rn({color:15222863,emissive:5246992}));return i.position.set(0,1.12,.17),n.add(i),n}function Ey(){let n=new Xt,t=new Ct(new te(1.1,.9,1.1),re("crate"));t.castShadow=!0,n.add(t);let e=new Ct(new te(1.2,.32,.32),re("cloth"));e.position.set(0,.6,0),n.add(e);for(let i of[-.35,.35]){let s=new Ct(new te(.06,.36,.36),re("rope"));s.position.set(i,.6,0),n.add(s)}return n}var el={};function tn(n,t,e,i={}){let s=rp[n],r=s.make?s.make():new Ct(s.geo,s.mat);if(r.traverse(o=>{o.castShadow=!0}),n==="leaf"&&(r.rotation.x=-Math.PI/2),!el[n]&&n!=="leaf")if(s.geo)el[n]=s.geo;else{let o=new ti().setFromObject(r).getSize(new T);el[n]=new te(o.x,o.y,o.z)}let a={type:n,mesh:r,x:t,z:e,spin:(Math.random()-.5)*.4,yaw:Math.random()*6,caught:!1,sink:s.sink,off:new T,...i};return ae.add(r),Tn.push(a),a}var Bd=["plank","plank","plank","plank","leaf","leaf","leaf","scrap","scrap","barrel"];function Ty(){let n=[{plank:2},{scrap:2},{rope:1},{leaf:2},{fish:1},{bottle:1},{plank:1,scrap:1},{bottle:1}],t={};for(let e=0;e<2;e++)for(let[i,s]of Object.entries(n[Math.floor(Math.random()*n.length)]))t[i]=(t[i]||0)+s;return t}function Rr(n){ae.remove(n.mesh);let t=Tn.indexOf(n);t>=0&&Tn.splice(t,1)}var Pi=Ud();ae.add(Pi);var fi={x:10,z:-15,age:0},Ay=new be({color:15924223,transparent:!0,opacity:.3,depthWrite:!1,side:mn}),Cr=[];for(let n=0;n<4;n++){let t=ua(!1,1.5);ae.add(t);let e=new Ct(new ea(.3,.36,4).rotateX(-Math.PI/2).rotateY(Math.PI/4),Ay.clone());ae.add(e),Cr.push({mesh:t,ripple:e,a:n/4*Math.PI*2+Math.random(),r:1.6+Math.random()*2.6,w:(Math.random()<.5?-1:1)*(.5+Math.random()*.3),jumpT:3+Math.random()*8,jump:0,away:0,x:0,z:0,y:0})}function ap(n){for(let t of Cr){if(t.away>0){t.away-=n,t.mesh.visible=t.ripple.visible=!1;continue}t.mesh.visible=!0,t.ripple.visible=!1;let e=wn.half+t.r;t.a+=t.w*n*1.6/e,t.x=wn.x+Math.cos(t.a)*e,t.z=wn.z+Math.sin(t.a)*e;let i=Pe(t.x,t.z,Ft);t.jumpT-=n,t.jumpT<=0&&t.jump<=0&&(t.jump=1,mi(t.x,t.z,5,1.2));let s=i-.07,r=0;if(t.jump>0){let o=1-t.jump;t.jump-=n/.9,s+=Math.sin(o*Math.PI)*.9,r=(.5-o)*1.6,t.jump<=0&&(t.jumpT=6+Math.random()*9,mi(t.x,t.z,6,1.4))}t.y=s,t.mesh.position.set(t.x,s,t.z),t.mesh.rotation.set(0,-t.a-Math.PI/2+(t.w>0?0:Math.PI),r,"YZX"),t.mesh.userData.tail.rotation.y=Math.sin(Ft*9+t.a*5)*.5,t.ripple.position.set(t.x,i+.03,t.z);let a=(Ft*.6+t.a)%1;t.ripple.scale.setScalar(.7+a*.9),t.ripple.material.opacity=.35*(1-a)}}var Jt=new $o(ae);function Ry(n){let t=null,e=1/0;for(let i of me.values()){let[s,r]=i.userData.cell;if(!(s===0&&r===0||Hn.has($e(s,r))))for(let[a,o]of[[1,0],[-1,0],[0,1],[0,-1]]){if(me.has($e(s+a,r+o)))continue;let l=Math.hypot(s+a*1.75-n.x,r+o*1.75-n.z);l<e&&(e=l,t={x:s,z:r,nx:a,nz:o})}}return t}var br={t:0,center:wn,radius:1,swimmer:null,pickBlock:Ry,blockAt:(n,t)=>me.has($e(n,t)),onApproach:()=>{It.sharkPulse(3),Ne(_t("sharkComing"),2.2),Z.flags.firstApproach||(Z.flags.firstApproach=!0,Je("diary","dSharkBite"))},onChomp:(n,t)=>{let e=me.get($e(n.x,n.z));if(!e)return;e.userData.shake=1,dy(e,t),It.chomp(),t>=2&&It.crack();let i=en.localToWorld(new T(n.x+n.nx*.5,nn,n.z+n.nz*.5));ll(i.x,i.y,i.z,13605724,8,2.2),mi(n.x+n.nx*1.2,n.z+n.nz*1.2,8,2.5);let s=Math.hypot(k.pos.x-n.x,k.pos.z-n.z);di=Math.max(di,s<3?.5:.25),t===1&&Ne(_t("sharkBiting"),2)},onBreak:n=>{$d(n.x,n.z),It.crack(),It.splash(1.3),ll(n.x,Xe+nn,n.z,12157770,16,3.5,1.4),tn("plank",n.x+n.nx*1.4,n.z+n.nz*1.4),Ne(_t("blockLost"),2.4),Z.count.lostBlocks=(Z.count.lostBlocks||0)+1},onLunge:()=>{It.chomp()},onBitePlayer:()=>{iM(30),mi(k.pos.x,k.pos.z,14,3)}},Cy=ui.degToRad(26),Iy=8.5;function Py(){let n=document.createElement("canvas");n.width=n.height=64;let t=n.getContext("2d");t.fillStyle="rgba(255,255,255,0.22)",t.fillRect(4,4,56,56),t.strokeStyle="#fff",t.lineWidth=5,t.strokeRect(6,6,52,52),t.fillStyle="#fff",t.fillRect(28,16,8,32),t.fillRect(16,28,32,8);let e=new ur(n);return e.colorSpace=dn,e.anisotropy=4,e}var Ly=Py(),Dy=new Bn(.86,.86).rotateX(-Math.PI/2),wr=[];function Uy(n){if(!wr[n]){let t=new Ct(Dy,new be({map:Ly,transparent:!0,depthWrite:!1,fog:!1,color:16777215}));t.renderOrder=4,en.add(t),wr[n]=t}return wr[n]}var ss=new Xt,op=new Ct(new te(1.002,1.002,1.002),new be({color:16769952,transparent:!0,opacity:.35,depthWrite:!1,fog:!1})),ky=new jr(new ta(new te(1.01,1.01,1.01)),new hr({color:16765818,transparent:!0,opacity:.95,fog:!1}));ss.add(op,ky);ss.visible=!1;ss.renderOrder=5;en.add(ss);var As=new jr(new ta(new te(1.03,1.03,1.03)),new hr({color:16738906,transparent:!0,opacity:.9,fog:!1}));As.visible=!1;en.add(As);var da=new Vo,ie={place:null,spots:[],remove:null,obj:null,onTop:!1};function Ny(){let n=new Map;for(let t of me.values()){let[e,i]=t.userData.cell;for(let[s,r]of[[1,0],[-1,0],[0,1],[0,-1]])me.has($e(e+s,i+r))||n.set($e(e+s,i+r),[e+s,i+r])}return[...n.values()]}function Fy(){return[...me.values()].map(n=>n.userData.cell).filter(([n,t])=>!Hn.has($e(n,t)))}var qn=new T,Li=new T;function _u(){ie={place:null,spots:[],remove:null,obj:null,onTop:!1},qt.updateMatrixWorld(!0),en.updateMatrixWorld(!0),qt.getWorldDirection(qn);let n=Dt==="plank"&&vt.plank>0,t=Ea.has(Dt)&&vt[Dt]>0;if(n||t){ie.onTop=t;let s=t?nn+.02:.12,r=null,a=Cy;for(let[o,l]of n?Ny():Fy()){en.localToWorld(Li.set(o,s,l));let c=Math.abs(k.pos.x-o)<.5+is&&Math.abs(k.pos.z-l)<.5+is,h=n?c&&k.pos.y<Xe+nn-.05:c,u={x:o,z:l,blocked:h,angle:0,y:s};Li.sub(qt.position);let d=Li.length();u.angle=qn.angleTo(Li),!h&&d<Iy&&u.angle<a&&(a=u.angle,r=u),ie.spots.push(u)}r&&(ie.place=[r.x,r.z])}da.setFromCamera({x:0,y:0},qt),da.far=4.2;let e=da.intersectObjects([...Hn.values()].map(s=>s.hit),!1);e.length&&(ie.obj=e[0].object.userData.obj),da.far=5.5;let i=da.intersectObjects([...me.values()],!1);i.length&&(ie.remove=i[0].object.userData.cell)}function Oy(n){let t=0;if(n)for(let e of ie.spots){let i=Uy(t++),s=ie.place&&ie.place[0]===e.x&&ie.place[1]===e.z;i.visible=!0,i.position.set(e.x,e.y+(s?.04:0),e.z);let r=.5+.5*Math.sin(Ft*4+e.x+e.z);i.scale.setScalar(s?1.04+r*.06:.92),i.material.color.set(e.blocked?16747130:s?16765818:16777215),i.material.opacity=e.blocked?.35:s?1:.5+r*.2}for(;t<wr.length;t++)wr[t].visible=!1}var Be={cell:null,t:0,done:!1},By=1,zy=ui.degToRad(20),Hy=30,Vy=2.3,an=null,vu=new Ct(new ea(.95,1.2,4,1).rotateX(-Math.PI/2).rotateY(Math.PI/4),new be({color:16765818,transparent:!0,opacity:.9,depthWrite:!1,fog:!1,side:mn}));vu.renderOrder=4;var Jh=new Ct(new Qr(.22,.4,4).rotateX(Math.PI).rotateY(Math.PI/4),new be({color:16765818,fog:!1})),lp=new be({color:16769162,side:je,fog:!1}),ns=new Ct(new te(1,1,1),lp),Aa=new Xt;Aa.add(vu,Jh);Aa.visible=!1;ae.add(Aa);var Rs=new Ct(new Qr(.3,.55,4).rotateX(Math.PI).rotateY(Math.PI/4),new be({color:16765818,fog:!1}));Rs.visible=!1;ae.add(Rs);function cp(){if(Dt!=="hook"||!(z.state==="held"||z.state==="charging"))return null;qt.getWorldDirection(qn);let n=null,t=1/0;for(let e of Tn){if(e.caught)continue;Li.set(e.x,Pe(e.x,e.z,Ft),e.z).sub(qt.position);let i=Li.length();if(i>Hy||i<1.2)continue;let s=qn.angleTo(Li);if(s>zy*(e.special?1.4:1))continue;let r=s+i*.003-(e.special?.1:0);r<t&&(t=r,n=e)}return n}function Gy(){if(ns.parent&&(!an||ns.parent!==an.mesh)&&ns.parent.remove(ns),Aa.visible=!!an,!an)return;let n=an;n.type!=="leaf"&&ns.parent!==n.mesh&&(ns.geometry=el[n.type],ns.scale.setScalar(1.14),n.mesh.add(ns));let t=.5+.5*Math.sin(Ft*6);Aa.position.set(n.x,Pe(n.x,n.z,Ft)+.04,n.z),vu.scale.setScalar((n.type==="sail"?1.4:1)+t*.12),Jh.position.y=1.3+t*.18,Jh.rotation.y=Ft*1.5,lp.color.setRGB(1,.86+t*.1,.45+t*.2)}var yt=n=>document.getElementById(n),zt=(n,t,e)=>{let i=document.createElement(n);return t&&(i.className=t),e!=null&&(i.textContent=e),i},Di=n=>{let t=document.createElement("img");return t.src=Fh(n),t.alt="",t},Er=0;function Ne(n,t=1.8){let e=yt("toast");e.textContent=n,e.classList.add("show"),Er=t}var Ls=[],We=null;function Je(n,t,e){Ls.push({kind:n,text:_t(t,e),key:t})}function Wy(n){let t=yt("radio");if(!We&&Ls.length&&(We={...Ls.shift(),t:0},t.replaceChildren(Di(We.kind==="radio"?"radio":"diary"),zt("span","txt","")),t.classList.toggle("isradio",We.kind==="radio"),t.classList.add("show"),We.kind==="radio"?It.radio():It.pop(),Z.flags.lastMsg=We.key),!We)return;We.t+=n;let e=Math.min(We.text.length,Math.floor(We.t*38)),i=t.querySelector(".txt");i.textContent.length!==e&&(i.textContent=We.text.slice(0,e));let s=3.2+We.text.length*.045;We.t>We.text.length/38+s&&(t.classList.remove("show"),We=null)}var zd=yt("hotbar"),Hd=yt("bag");function cn(){sp(),zd.replaceChildren(),Da().forEach((n,t)=>{let e=zt("div","slot"+(n===Dt?" sel":""));e.append(Di(n),zt("span","count",n==="hook"?"":String(vt[n])),zt("span","key",String(t+1))),e.addEventListener("click",()=>pl(n)),zd.appendChild(e)}),Hd.replaceChildren();for(let n of gu){let t=zt("div","mat"+(vt[n]?"":" empty"));t.title=Ps(n),t.append(Di(n),zt("span","count",String(vt[n]||0))),Hd.appendChild(t)}}function Xy(){let n=yt("itemname");n.textContent=Ps(Dt),n.classList.remove("show"),n.offsetWidth,n.classList.add("show")}function pl(n){Dt=n,sp(),ln(),cn(),Xy()}function va(n){let t=Da();t.length&&pl(t[(n%t.length+t.length)%t.length])}var $h=()=>Da().indexOf(Dt);function Ua(n,t){for(let[e,i]of Object.entries(n))vt[e]=(vt[e]||0)+i;cn(),ln(),t||Ne(Object.entries(n).map(([e,i])=>`+${i} ${Ps(e)}`).join("   "))}function zi(){let n=Z.stats;for(let[s,r]of[["hp",n.hp],["food",n.food],["water",n.water]]){let a=yt("bar_"+s);a.querySelector(".track i").style.width=`${Math.max(0,Math.min(100,r))}%`,a.classList.toggle("low",r<25)}let t=al()>.7,e=yt("day"),i=_t("dayN",{n:Math.min(La(),9)});e.dataset.txt!==i+t&&(e.dataset.txt=i+t,e.replaceChildren(Di(t?"moon":"sun"),zt("span","",i),zt("i","track","")),e.lastChild.append(zt("b"))),e.querySelector(".track b").style.width=`${Math.round(al()*100)}%`}var ml=["survive","raft","spear","scared","cooked"];function hp(n){return n==="survive"?_t("gSurvive",{d:Math.min(2,La())}):n==="raft"?_t("gRaft",{n:Math.min(9,me.size)}):_t("g_"+n)}function gi(){let n=yt("goal");if(n.replaceChildren(),yt("goalhead").textContent=Z.flags.radio?_t("goalsCh1"):_t("goalsStart"),Z.flags.radio)for(let t of ml){let e=zt("li",Z.goals[t]?"done":"",hp(t));n.appendChild(e)}else{let t=zt("li","",_t("gCrate"));n.appendChild(t)}Ts(yt("tip"),up())}function up(){let n=Z.flags,t=Z.stats;return n.radio?Z.goals.survive&&!Z.flags.chapterDone?n.sailOut?Rt("tipSail"):Rt("tipFinish",{list:ml.filter(e=>!Z.goals[e]).map(e=>Rt("g_"+e+"_s")).join(", ")}):t.water<30&&!(vt.bottle||vt.cupWater)?jo("catcher").length?Rt("tipRain"):vt.cup?Rt("tipBoil"):Rt("tipThirst"):t.food<30&&!(vt.fish||vt.cooked)?Rt("tipHungry"):me.size<4?Rt("tipBuild"):!vt.knife&&!vt.spear&&!Z.goals.spear?Rt("tipKnife"):Z.goals.spear?Z.goals.raft?jo("campfire").length?Z.goals.cooked?Z.goals.scared?jo("catcher").length?jo("chest").length?Rt("tipSurvive"):Rt("tipChest"):Rt("tipCatcher"):Rt("tipScare"):Rt("tipCook"):Rt("tipFire"):Rt("tipRaft"):Rt("tipSpear"):Rt("tipCrate")}var jo=n=>[...Hn.values()].filter(t=>t.type===n);function Ds(){let n=Z.goals,t={...n};me.size>=9&&py()&&(n.raft=!0),ul()>=Zd&&(n.survive=!0);for(let e of ml)n[e]&&!t[e]&&(It.goal(),Ne(_t("goalDone",{g:_t("g_"+e+"_s")}),2.4));gi()}var rs=[{id:"rope",gives:{rope:1},cost:{leaf:2}},{id:"knife",gives:{knife:1},cost:{scrap:1,plank:1}},{id:"spear",gives:{spear:1},cost:{plank:2,scrap:1,rope:1},needs:"knife"},{id:"campfire",gives:{campfire:1},cost:{plank:2,leaf:2,scrap:1}},{id:"cup",gives:{cup:1},cost:{scrap:2}},{id:"catcher",gives:{catcher:1},cost:{plank:2,leaf:3,rope:1}},{id:"chest",gives:{chest:1},cost:{plank:4,rope:1}}],fp=n=>Object.entries(n.cost).every(([t,e])=>(vt[t]||0)>=e)&&(!n.needs||vt[n.needs]>0||n.needs==="knife"&&vt.spear>0);function cl(n){let t=rs.find(e=>e.id===n);if(!t||!fp(t))return It.denied(),qy(),!1;for(let[e,i]of Object.entries(t.cost))vt[e]-=i;return Ua(t.gives,!0),It.craft(),Z.count.crafted++,Ne(_t("crafted",{x:Ps(Object.keys(t.gives)[0])})),n==="spear"&&(Z.goals.spear=!0),Z.flags["made_"+n]||(Z.flags["made_"+n]=!0,["spear","campfire","catcher","chest"].includes(n)&&pl(n)),Ds(),ls(),cs(),!0}var Ht={panel:null,row:0,my:0,chest:null};function qy(){let n=yt("panel");n.classList.remove("nope"),n.offsetWidth,n.classList.add("nope")}function yu(n,t){Ht.panel=n,Ht.row=0,Ht.my=0,Ht.chest=t||null,as.clear(),Ue.l=Ue.r=!1,_l(!1),z.reeling=!1,n==="chest"&&t&&(t.mesh.userData.lid.rotation.x=-.9),yt("panel").classList.add("open"),document.body.classList.add("inpanel"),ls(),It.pop()}function Ir(){Ht.chest&&(Ht.chest.mesh.userData.lid.rotation.x=0),Ht.panel=null,Ht.chest=null,yt("panel").classList.remove("open"),document.body.classList.remove("inpanel"),It.pop()}function dp(){let n=Ht.chest.data.items;return[...mu.filter(t=>t!=="hook"),...gu].filter(t=>(vt[t]||0)>0||(n[t]||0)>0)}function ls(){if(!Ht.panel)return;let n=yt("panel"),t=zt("div","rows");if(Ht.panel==="craft"){Ht.row=Math.max(0,Math.min(rs.length-1,Ht.row)),rs.forEach((i,s)=>{let r=fp(i),a=zt("div","row"+(s===Ht.row?" sel":"")+(r?" ok":"")),o=zt("div","cost");for(let[c,h]of Object.entries(i.cost)){let u=zt("span",(vt[c]||0)>=h?"have":"lack");u.append(Di(c),document.createTextNode(`${vt[c]||0}/${h}`)),o.appendChild(u)}if(i.needs){let c=zt("span",vt[i.needs]||vt.spear?"have":"lack");c.append(Di(i.needs),document.createTextNode(_t("needs"))),o.appendChild(c)}let l=zt("div","txt");l.append(zt("b","",Ps(i.id)),zt("small","",_t("d_"+i.id))),a.append(zt("span","num",String(s+1)),Di(i.id),l,o),a.addEventListener("click",()=>{Ht.row=s,cl(i.id)}),t.appendChild(a)});let e=zt("div","foot");Ts(e,Rt("craftKeys")),n.replaceChildren(zt("h2","",_t("craftTitle")),t,e)}else{let e=dp(),i=Ht.chest.data.items;Ht.row=Math.max(0,Math.min(e.length-1,Ht.row));let s=zt("div","row head");s.append(zt("span"),zt("span","c",_t("chestYou")),zt("span","c",_t("chestIn"))),t.appendChild(s),e.length||t.appendChild(zt("div","row empty",_t("chestEmpty"))),e.forEach((a,o)=>{let l=zt("div","row two"+(o===Ht.row?" sel":"")),c=zt("span","nm");c.append(Di(a),document.createTextNode(Ps(a))),l.append(c,zt("span","c",String(vt[a]||0)),zt("span","c",String(i[a]||0))),l.addEventListener("click",()=>{Ht.row=o,nl(a,(vt[a]||0)>0?"store":"take")}),t.appendChild(l)});let r=zt("div","foot");Ts(r,Rt("chestKeys")),n.replaceChildren(zt("h2","",_t("chestTitle")),t,r)}}function nl(n,t){let e=Ht.chest.data.items;if(t==="store"&&vt[n]>0)e[n]=(e[n]||0)+vt[n],vt[n]=0;else if(t==="take"&&e[n]>0)vt[n]=(vt[n]||0)+e[n],delete e[n];else{It.denied();return}It.knock(),cn(),ln(),ls(),cs()}function Vd(n){let t=Ht.chest.data.items;for(let e of[...mu,...gu])e!=="hook"&&(n==="store"&&vt[e]>0&&(t[e]=(t[e]||0)+vt[e],vt[e]=0),n==="take"&&t[e]>0&&(vt[e]=(vt[e]||0)+t[e],delete t[e]));It.knock(),cn(),ln(),ls(),cs()}function Kh(n){let t=n==="KeyW"||n==="ArrowUp",e=n==="KeyS"||n==="ArrowDown";if(t&&Ht.row--,e&&Ht.row++,n==="KeyC"||n==="KeyR"||n==="Tab"){Ir();return}if(Ht.panel==="craft"){(n==="Enter"||n==="Space"||n==="KeyF")&&cl(rs[Math.max(0,Math.min(rs.length-1,Ht.row))].id);let i=/^Digit([1-9])$/.exec(n);i&&rs[+i[1]-1]&&(Ht.row=+i[1]-1,cl(rs[Ht.row].id))}else{let i=dp(),s=i[Math.max(0,Math.min(i.length-1,Ht.row))];s&&["KeyD","KeyE","ArrowRight"].includes(n)&&nl(s,"store"),s&&["KeyA","KeyQ","ArrowLeft"].includes(n)&&nl(s,"take"),s&&["Enter","Space","KeyF"].includes(n)&&nl(s,(vt[s]||0)>0?"store":"take"),n==="Digit1"&&Vd("store"),n==="Digit2"&&Vd("take")}ls()}var as=new Set,Ue={l:!1,r:!1},Ln=!1,En=!1,Ra=yt("overlay");function Ca(){ca(),ka(!1);let n;try{n=Dn.domElement.requestPointerLock?.({unadjustedMovement:!0})}catch{n=null}n&&n.catch&&n.catch(()=>{let t=Dn.domElement.requestPointerLock?.();t&&t.catch&&t.catch(()=>{})})}var Yy=.0014,xn={sens:1,smooth:!0,invertY:!1},pp=!os;try{pp&&Object.assign(xn,JSON.parse(localStorage.getItem("p3d.settings")||"{}"))}catch{}xn.lang&&Hh(xn.lang);function gl(){try{pp&&localStorage.setItem("p3d.settings",JSON.stringify(xn))}catch{}}var jh=yt("sens"),Zy=yt("sensval"),Qh=yt("smooth"),tu=yt("invy"),xl=yt("settings");function Mu(){jh.value=String(xn.sens),Zy.textContent=xn.sens.toFixed(2)+"\xD7",Qh.checked=xn.smooth,tu.checked=xn.invertY;for(let n of document.querySelectorAll("[data-lang]"))n.classList.toggle("on",n.dataset.lang===zh())}jh.addEventListener("input",()=>{xn.sens=Number(jh.value),Mu(),gl()});Qh.addEventListener("change",()=>{xn.smooth=Qh.checked,gl()});tu.addEventListener("change",()=>{xn.invertY=tu.checked,gl()});for(let n of document.querySelectorAll("[data-lang]"))n.addEventListener("click",t=>{t.stopPropagation(),mp(n.dataset.lang)});function mp(n){Hh(n),xn.lang=n,gl(),Mu(),Vh(),Pa(),cn(),gi(),ls(),zi()}function ka(n){xl.classList.toggle("open",n),n&&Ln&&document.exitPointerLock?.()}yt("gear").addEventListener("click",n=>{n.stopPropagation(),ka(!xl.classList.contains("open"))});yt("closeset").addEventListener("click",n=>{n.stopPropagation(),ka(!1)});xl.addEventListener("click",n=>n.stopPropagation());Mu();document.addEventListener("pointerlockchange",()=>{Ln=document.pointerLockElement===Dn.domElement,Ra.classList.toggle("hidden",Ln||Ui.open),document.body.classList.toggle("paused",!Ln),Ln||(as.clear(),Ue.l=Ue.r=!1,_l(!1),z.reeling=!1,Ht.panel&&Ir(),Pa(),Bi())});document.addEventListener("mousemove",n=>{if(!Ln)return;let t=Math.max(-180,Math.min(180,n.movementX)),e=Math.max(-180,Math.min(180,n.movementY));if(Ht.panel){Ht.my+=e,Math.abs(Ht.my)>38&&(Ht.row+=Math.sign(Ht.my),Ht.my=0,ls());return}let i=Yy*xn.sens;zn.yaw-=t*i,zn.pitch=Math.max(-1.5,Math.min(1.5,zn.pitch-e*i*(xn.invertY?-1:1)))});Dn.domElement.addEventListener("mousedown",n=>{if(Ln){if(Ht.panel){n.button===0&&Kh(Ht.panel==="craft"?"Enter":"KeyD"),n.button===2&&(Ht.panel==="craft"?Ir():Kh("KeyA"));return}n.button===0&&(Ue.l=!0,hl()),n.button===2&&(Ue.r=!0,xp())}});document.addEventListener("mouseup",n=>{n.button===0&&(Ue.l=!1,bu()),n.button===2&&_p(),!Ue.l&&!Ue.r&&(z.reeling=!1)});document.addEventListener("contextmenu",n=>n.preventDefault());document.addEventListener("wheel",n=>{Ln&&(Ht.panel?(Ht.row+=n.deltaY>0?1:-1,ls()):va($h()+(n.deltaY>0?1:-1)))},{passive:!0});document.addEventListener("keydown",n=>{if(["Space","Tab","ArrowUp","ArrowDown"].includes(n.code)&&n.preventDefault(),Ze.on){SM();return}if(Ui.open){["Enter","Space","KeyF"].includes(n.code)&&yt("cardGo").click();return}if(n.code==="KeyP"){ka(!xl.classList.contains("open"));return}if(Ln){if(Ht.panel){(!n.repeat||/Arrow|Key[WS]/.test(n.code))&&Kh(n.code);return}as.add(n.code),/^Digit[1-9]$/.test(n.code)&&Number(n.code.slice(5))<=Da().length&&va(Number(n.code.slice(5))-1),n.code==="KeyQ"&&!n.repeat&&va($h()-1),n.code==="KeyE"&&!n.repeat&&va($h()+1),n.code==="KeyC"&&!n.repeat&&!on&&yu("craft"),n.code==="KeyF"&&!n.repeat&&(Ue.l=!0,hl()),n.code==="KeyR"&&!n.repeat&&(Ue.r=!0,xp()),os&&n.code==="KeyT"&&(Z.time+=30)}});document.addEventListener("keyup",n=>{as.delete(n.code),n.code==="KeyF"&&(Ue.l=!1,bu()),n.code==="KeyR"&&_p(),!Ue.l&&!Ue.r&&(z.reeling=!1)});var pa=(...n)=>n.some(t=>as.has(t)),si=0,ya=0,eu=!1;function gp(n,t){if(!n)return null;if(n.type==="campfire"){let e=n.data.grill,i=e.findIndex(l=>l&&l.t>=Ma[l.kind]);if(i>=0)return{label:Rt(e[i].kind==="fish"?"actTakeFish":"actTakeCup"),run:()=>Jy(n,i)};let s=e.findIndex(l=>!l),r=e.find(l=>l),a=r?Rt("actCooking",{p:Math.floor(100*r.t/Ma[r.kind])}):"",o=a?` \xB7 ${a}`:"";return t==="fish"&&s>=0?{label:Rt("actGrill")+o,run:()=>Gd(n,s,"fish")}:t==="cup"&&s>=0?{label:Rt("actBoil")+o,run:()=>Gd(n,s,"cup")}:r?{label:a,run:null}:{label:Rt("actFireIdle"),run:null}}return n.type==="catcher"?n.data.water>=1?t==="cup"?{label:Rt("actFillCup"),run:()=>{n.data.water-=1,vt.cup--,vt.cupWater++,It.drink(),cn(),ln()}}:{label:Rt("actDrinkCatcher"),run:()=>{n.data.water-=1,vp(30)}}:{label:Rt("actCatcherEmpty",{p:Math.floor(n.data.water*100)}),run:null}:n.type==="chest"?{label:Rt("actChest"),run:()=>yu("chest",n)}:null}function Gd(n,t,e){vt[e]--,n.data.grill[t]={kind:e,t:0},fl(n,t),It.sizzle(),cn(),ln(),Z.flags.grilled||(Z.flags.grilled=!0,Ne(_t(e==="fish"?"grillTip":"boilTip"),2.4))}function Jy(n,t){let e=n.data.grill[t];n.data.grill[t]=null,fl(n,t),Ua(e.kind==="fish"?{cooked:1}:{cupWater:1}),It.pop()}function hl(){if(on||!En)return;let n=ie.obj?gp(ie.obj,Dt):null;if(n&&n.run&&z.state==="held"){n.run(),si=1,cs();return}switch(Dt){case"hook":z.state==="held"?(z.state="charging",z.charge=0):z.state==="water"&&(z.reeling=!0);break;case"spear":case"knife":jy();break;case"plank":yp();break;case"campfire":case"catcher":case"chest":Mp(Dt);break;case"fish":case"cooked":$y(Dt);break;case"cupWater":case"bottle":Ky(Dt);break;case"cup":Ne(_t("cupHint"),2.2),It.denied();break}}function bu(){z.state==="charging"&&_l(!0)}function xp(){Ue.r=!0,Dt==="hook"&&z.state==="water"&&(z.reeling=!0),Be.t=0,Be.done=!1,Be.cell=null}function _p(){Ue.r=!1,Be.cell=null,Be.t=0,Be.done=!1}function $y(n){if(!(vt[n]>0))return;vt[n]--,It.eat(),si=1;let t=Z.stats;n==="cooked"?(t.food=Math.min(100,t.food+38),t.water=Math.min(100,t.water+4),Ne(_t("ateCooked"))):(t.food=Math.min(100,t.food+12),t.water=Math.max(0,t.water-5),Ne(_t("ateRaw"),2.4)),cn(),ln(),zi()}function vp(n){Z.stats.water=Math.min(100,Z.stats.water+n),It.drink(),Ne(_t("drank")),zi()}function Ky(n){vt[n]>0&&(vt[n]--,n==="cupWater"&&vt.cup++,vp(n==="bottle"?35:40),si=1,cn(),ln())}function jy(){ya>0||(ya=.4,eu=!1,It.stab())}var Su=new T,Qy=new T;function tM(){let n=Dt==="spear"?4.8:2.7,t=ui.degToRad(Dt==="spear"?22:30);if(qt.getWorldDirection(qn),Jt.state!=="flee"){let a=[Jt.head(Su).clone(),Qy.set(Jt.pos.x,Jt.mesh.position.y+.3,Jt.pos.z).clone(),new T(Jt.pos.x,Jt.mesh.position.y+1,Jt.pos.z)];for(let o of a){let l=o.sub(qt.position),c=l.length();if(c<n+.6&&(qn.angleTo(l)<t||c<1.6)){eM();return}}}let e=null,i=1/0;for(let a of Cr){if(a.away>0)continue;let o=new T(a.x,a.y+.1,a.z).sub(qt.position),l=o.length();l<n+.3&&qn.angleTo(o)<t&&l<i&&(i=l,e=a)}if(e){e.away=12+Math.random()*10,mi(e.x,e.z,10,2),Z.count.fish++,Ua({fish:1}),It.pop(),It.splash(.6),Z.flags.spearFish||(Z.flags.spearFish=!0,Ne(_t("spearFish"),2.4));return}let s=qt.position.x+qn.x*n,r=qt.position.z+qn.z*n;qn.y<-.2&&!me.has($e(Math.round(s),Math.round(r)))&&(mi(s,r,5,1.2),It.splash(.3))}function eM(){Jt.hit()&&(It.sharkHit(),mi(Jt.pos.x,Jt.pos.z,18,3.5),ll(Jt.pos.x,Jt.mesh.position.y+.6,Jt.pos.z,14239567,6,2,.8),di=Math.max(di,.35),Z.count.scared++,Z.goals.scared||(Z.goals.scared=!0),Ne(_t("sharkFled"),2.4),Z.flags.scaredOnce||(Z.flags.scaredOnce=!0,Je("diary","dScared")),Ds(),cs())}function yp(){return _u(),ie.place?(Is(ie.place[0],ie.place[1]),vt.plank--,It.knock(),It.splash(.35),si=1,Z.flags.built=!0,cn(),ln(),Ds(),cs(),!0):(vt.plank||Ne(_t("noPlanks")),!1)}function Mp(n){return _u(),ie.place?(fu(n,ie.place[0],ie.place[1]),vt[n]--,It.knock(),si=1,n==="campfire"&&!Z.flags.fireTip&&(Z.flags.fireTip=!0,Je("diary","dFire")),cn(),ln(),gi(),cs(),!0):(Ne(_t("placeWhere")),It.denied(),!1)}function nM(n){let t=yt("ring"),i=Ue.r&&Dt==="plank"&&!Be.done?ie.remove:null;if(i&&(i[0]===0&&i[1]===0||Hn.has($e(i[0],i[1])))&&(i=null),!i||me.size<=1){Be.done||(Be.t=0),Be.cell=null,t.style.opacity="0",As.visible=!1;return}(!Be.cell||Be.cell[0]!==i[0]||Be.cell[1]!==i[1])&&(Be.cell=i,Be.t=0),Be.t+=n;let s=Math.min(1,Be.t/By);t.style.opacity="1",t.querySelector(".fg").style.strokeDashoffset=String(113.1*(1-s)),As.visible=!0,As.position.set(i[0],wa,i[1]),As.material.opacity=.5+.5*s,s>=1&&($d(i[0],i[1]),vt.plank++,It.knock(),si=1,cn(),ln(),Be.done=!0,Be.cell=null,t.style.opacity="0",As.visible=!1)}function _l(n){if(z.state!=="charging")return;if(!n){z.state="held";return}let t=Math.max(.15,z.charge);qt.updateMatrixWorld(!0),dl.getWorldPosition(z.pos);let e=an??cp();if(e){let i=Math.hypot(e.x-z.pos.x,e.z-z.pos.z),s=ui.clamp(.45+i*.035,.5,1.5),r=e.slow?.25:1,a=e.x+Ta.x*s*r,o=e.z+Ta.z*s*r;z.vel.set((a-z.pos.x)/s,(0-z.pos.y)/s+6*s,(o-z.pos.z)/s),z.aimed=e}else{let i=Math.min(1.2,k.pitch+.4),s=new T(-Math.sin(k.yaw)*Math.cos(i),Math.sin(i),-Math.cos(k.yaw)*Math.cos(i));z.vel.copy(s).multiplyScalar(6+14*t),z.aimed=null}z.state="flying",z.carry=[],z.fish=!1,z.biteT=1/0,Fi.visible=!1,pi.visible=!0,Oi.visible=!0,It.whoosh(t),si=1,ln()}var on=null,il=0,Qo=0,qh=0;function iM(n){on||(Z.stats.hp-=n,il=1,di=Math.max(di,.6),It.hurt(),zi())}function sM(n){let t=Z.stats;t.food=Math.max(0,t.food-n*oy),t.water=Math.max(0,t.water-n*ly*(k.inWater?.6:1)),t.food<=0&&(t.hp-=n*1),t.water<=0&&(t.hp-=n*1.3),t.food>40&&t.water>40&&t.hp<100&&(t.hp=Math.min(100,t.hp+n*.5)),Qo-=n,Qo<=0&&(t.water<20?(Ne(_t("thirsty"),2),Qo=25):t.food<20&&(Ne(_t("hungry"),2),Qo=25)),qh-=n,t.hp<30&&qh<=0&&(It.heartbeat(),qh=1.1),t.hp<=0&&!on&&rM()}function rM(){on={t:0,x:k.pos.x,z:k.pos.z},Z.count.deaths++,_l(!1),z.reeling=!1,Ht.panel&&Ir(),yt("death").classList.add("show"),yt("deathTxt").textContent=_t("deathTxt"),It.hurt()}function aM(){let n={};for(let[i,s]of Object.entries(vt))i!=="hook"&&s>0&&(n[i]=s,vt[i]=0);let t=Tn.find(i=>i.type==="lost");if(t){for(let[i,s]of Object.entries(t.items))n[i]=(n[i]||0)+s;Rr(t)}if(Object.keys(n).length){let i=on.x-wn.x,s=on.z-wn.z;Math.hypot(i,s)<.5&&(i=1,s=.3);let a=wn.half+3.5,o=Math.hypot(i,s);tn("lost",wn.x+i/o*a,wn.z+s/o*a,{items:n,life:cy,slow:!0,special:!0})}k.pos.set(0,Xe+nn+.05,0),k.vel.set(0,0,0),k.onGround=!1,k.inWater=!1,k.waterT=0;let e=Z.stats;e.hp=70,e.food=Math.max(e.food,45),e.water=Math.max(e.water,45),(Jt.state==="hunt"||Jt.state==="bite")&&(Jt.hit(),Jt.flash=0),on=null,yt("death").classList.remove("show"),Dt="hook",ln(),cn(),zi(),gi(),Je("diary",Object.keys(n).length?"dRespawn":"dRespawnEmpty"),Bi()}function oM(n){let t=Z.rain;Z.time>=t.next&&t.until<Z.time&&(t.until=Z.time+40+Math.random()*20,t.next=t.until+150+Math.random()*110,Z.flags.rain1?Ne(_t("rainStarts"),2):(Z.flags.rain1=!0,Je("diary","dRain")));let e=Z.time<t.until?1:0;ii+=(e-ii)*Math.min(1,n/4),t.k=ii,wd(ii),Jd.userData.update(n,qt.position,ii);for(let i of Hn.values())i.type==="catcher"&&(ii>.3&&(i.data.water=Math.min(4,i.data.water+n/9*ii)),Dd(i.mesh,i.data.water/4))}function lM(n){let t=Z.flags,e=ul();if(t.radio&&!t.fin&&Z.time>(t.radioAt||0)+14&&(t.fin=!0,Je("diary","dFin")),!t.dusk1&&e>=.6&&(t.dusk1=!0,Je("diary","dDusk")),!t.night1&&e>=.74&&(t.night1=!0,Je("diary","dNight")),!t.morning2&&e>=1.04&&(t.morning2=!0,Je("radio","rMorning"),Je("diary","dMorning")),!Z.goals.survive&&e>=Zd&&(Ds(),Je("diary","dSurvived")),Z.goals.survive&&ml.every(i=>Z.goals[i])&&!t.sailOut&&!t.chapterDone){t.sailOut=!0;let i=Math.atan2(-.3,-1);tn("sail",wn.x+Math.cos(i)*16,wn.z+Math.sin(i)*16,{special:!0,slow:!0}),It.goal(),Je("diary","dSail"),gi()}t.sailOut&&!t.chapterDone&&!Tn.some(i=>i.type==="sail")&&!z.carry.some(i=>i.type==="sail")&&tn("sail",wn.x-14,wn.z-4,{special:!0,slow:!0}),t.radio&&!t.sharkSeen&&Z.time>(t.radioAt||0)+6&&(t.sharkSeen=!0,It.sharkPulse(2))}var Ui={open:!1};function bp(){Z.flags.chapterDone=!0,Ui.open=!0,Er=0,yt("toast").classList.remove("show"),yt("radio").classList.remove("show"),Ls.length=0,We=null,It.jingle();let n=yt("card"),t=[[_t("stDays"),String(Math.min(La(),9))],[_t("stRaft"),String(me.size)],[_t("stFish"),String(Z.count.fish)],[_t("stScared"),String(Z.count.scared)],[_t("stDeaths"),String(Z.count.deaths)]],e=zt("ul","stats");for(let[o,l]of t){let c=zt("li");c.append(zt("span","",o),zt("b","",l)),e.appendChild(c)}let i=zt("div","teaser");i.append(zt("b","",_t("teaserHead")),zt("p","",_t("teaserTxt")));let s=zt("button","btn",_t("cardGo"));s.id="cardGo";let r=zt("button","btn ghost",_t("newGame"));s.addEventListener("click",o=>{o.stopPropagation(),Ui.open=!1,n.classList.remove("show"),Ra.classList.toggle("hidden",Ln),Ln||Ca()}),r.addEventListener("click",o=>{o.stopPropagation(),Ui.open=!1,n.classList.remove("show"),Ia(!0),Ca()});let a=zt("div","btns");a.append(s,r),n.querySelector(".inner").replaceChildren(zt("small","",_t("cardKicker")),zt("h1","",_t("cardTitle")),zt("p","lead",_t("cardLead")),e,i,a),n.classList.add("show"),Bi(),Ln&&!os&&document.exitPointerLock?.()}function cM(n,t){k.onGround&&(k.pos.y+=Xe-t);let e=Ht.panel||on,i=e?0:(pa("KeyW","ArrowUp")?1:0)-(pa("KeyS","ArrowDown")?1:0),s=e?0:(pa("KeyD","ArrowRight")?1:0)-(pa("KeyA","ArrowLeft")?1:0),r=-Math.sin(k.yaw),a=-Math.cos(k.yaw),o=r*i+Math.cos(k.yaw)*s,l=a*i-Math.sin(k.yaw)*s,c=Math.hypot(o,l)||1,h=Pe(k.pos.x,k.pos.z,Ft);k.inWater=!k.onGround&&k.pos.y<h-.35,k.waterT=k.inWater?k.waterT+n:0;let u=k.inWater?2.3:3.9,d=k.onGround?14:k.inWater?5:4;k.vel.x+=(o/c*u*(i||s?1:0)-k.vel.x)*Math.min(1,d*n),k.vel.z+=(l/c*u*(i||s?1:0)-k.vel.z)*Math.min(1,d*n);let p=!e&&pa("Space");if(k.inWater){let M=h-1.3;k.vel.y+=(M-k.pos.y)*9*n-k.vel.y*2.5*n,p&&(k.vel.y+=9*n)}else k.vel.y-=20*n,k.onGround&&p&&(k.vel.y=6.4,k.onGround=!1);k.wall&&(i>0||p)&&!k.onGround&&k.pos.y<Xe+nn+.05&&k.pos.y>Xe+nn-2.4&&(k.vel.y=4.2);let g=k.pos.y>h-.2;k.wall=!1;let _=k.pos.x+k.vel.x*n;Mr(_,k.pos.y,k.pos.z)===null?k.pos.x=_:(k.vel.x=0,k.wall=!0);let m=k.pos.z+k.vel.z*n;Mr(k.pos.x,k.pos.y,m)===null?k.pos.z=m:(k.vel.z=0,k.wall=!0);let f=k.pos.y+k.vel.y*n,E=Mr(k.pos.x,f,k.pos.z);E===null?(k.pos.y=f,k.onGround=!1):k.vel.y<=0&&k.pos.y>=E-.45?(k.pos.y=E,k.vel.y=0,k.onGround=!0):k.vel.y=Math.min(0,k.vel.y),k.onGround&&Mr(k.pos.x,k.pos.y+.001,k.pos.z)!==null&&(k.pos.y=Mr(k.pos.x,k.pos.y,k.pos.z)),k.onGround&&Mr(k.pos.x,k.pos.y-.06,k.pos.z)===null&&(k.onGround=!1),g&&k.pos.y<h-.2&&k.vel.y<-2&&(It.splash(1.2),mi(k.pos.x,k.pos.z,14,3),Ne(Jt.state==="flee"?_t("splashSafe"):_t("splashShark"),2.4),Jt.state!=="flee"&&It.sharkPulse(3)),(i||s)&&(k.onGround||k.inWater)&&(k.walkT+=n*(k.inWater?5:9),k.stepT-=n,k.stepT<=0&&k.onGround&&(It.step(),k.stepT=.42)),k.pos.x=ui.clamp(k.pos.x,-60,60),k.pos.z=ui.clamp(k.pos.z,-60,60)}var Yh=0;function hM(n){let t=new T;if(qt.updateMatrixWorld(!0),z.state==="water"&&(Ue.l||Ue.r)&&Dt==="hook"&&(z.reeling=!0),dl.getWorldPosition(t),z.state==="charging"&&(z.charge=Math.min(1,z.charge+n/1.1)),z.state==="flying"){z.vel.y-=12*n,z.pos.addScaledVector(z.vel,n);let e=Pe(z.pos.x,z.pos.z,Ft),i=me.has($e(Math.round(z.pos.x),Math.round(z.pos.z)))&&z.pos.y<Xe+nn+.05;if(z.pos.y<e||i){z.state="water",i?It.knock():(It.splash(.7),mi(z.pos.x,z.pos.z,6,1.4));let s=!i&&uM(z.pos.x,z.pos.z)>2.2;z.biteT=s&&(au.alwaysBite||Math.random()<.7)?au.alwaysBite?1.2:2+Math.random()*3.5:1/0}pi.rotation.set(-Math.atan2(z.vel.y,Math.hypot(z.vel.x,z.vel.z)),Math.atan2(z.vel.x,z.vel.z),0)}if(z.state==="water"){let e=Pe(z.pos.x,z.pos.z,Ft);if(z.pos.y=e+.02,(z.carry.length||z.reeling)&&(z.biteT=z.fish?z.biteT:1/0),!z.fish&&z.biteT<1/0&&(z.biteT-=n,z.biteT<1&&(z.pos.y-=Math.max(0,Math.sin(z.biteT*18))*.12),z.biteT<=0&&(z.fish=!0,Fi.visible=!0,It.splash(.6),It.pop(),mi(z.pos.x,z.pos.z,8,1.6),Ne(_t("fishBite"),2))),z.reeling){Sr.set(k.pos.x-z.pos.x,0,k.pos.z-z.pos.z);let s=Sr.length();z.pos.addScaledVector(Sr.normalize(),Math.min(s,6.5*n)),Yh-=n,Yh<=0&&(It.reel(),Yh=.14)}else z.pos.addScaledVector(Ta,n*.4);if(pi.rotation.set(.3*Math.sin(Ft*2),pi.rotation.y,.2*Math.sin(Ft*1.6)),z.fish&&(Fi.rotation.y=Math.sin(Ft*14)*.5),!z.fish)for(let s of Tn)!s.caught&&Math.hypot(s.x-z.pos.x,s.z-z.pos.z)<Vy*(s.type==="sail"?1.3:1)&&(s.caught=!0,s.off.set(s.x-z.pos.x,0,s.z-z.pos.z).multiplyScalar(.5),z.carry.push(s),It.pop());let i=me.has($e(Math.round(z.pos.x),Math.round(z.pos.z)));(Math.hypot(k.pos.x-z.pos.x,k.pos.z-z.pos.z)<1.4||i&&z.reeling)&&dM()}for(let e of z.carry)e.x=z.pos.x+e.off.x,e.z=z.pos.z+e.off.z;if(pi.position.copy(z.pos),z.state==="flying"||z.state==="water"){let e=t.distanceTo(z.pos),i=z.state==="flying"?.05*e:z.reeling?.02*e:.12*e;My(t,z.pos,i)}}function uM(n,t){let e=Math.max(He.minX-n,0,n-He.maxX),i=Math.max(He.minZ-t,0,t-He.maxZ);return Math.hypot(e,i)}var fM={plank:{plank:1},leaf:{leaf:1},scrap:{scrap:1}};function dM(){let n={},t=!1,e=i=>{for(let[s,r]of Object.entries(i))n[s]=(n[s]||0)+r};for(let i of z.carry)Rr(i),Z.count.caught++,i.type==="barrel"?e(Ty()):i.type==="crate"?(e({plank:2,rope:1,bottle:1}),Z.flags.radio||pM()):i.type==="lost"?(e(i.items),Je("diary","dGotBarrel")):i.type==="sail"?t=!0:e(fM[i.type]);z.fish&&(e({fish:1}),Z.count.fish++),Object.keys(n).length&&(It.pop(),setTimeout(()=>It.pop(),90),Ua(n)),z.carry=[],z.state="held",z.reeling=!1,z.fish=!1,z.biteT=1/0,Fi.visible=!1,pi.visible=!1,Oi.visible=!1,ln(),cn(),gi(),t&&(Je("diary","dMap"),bp()),cs()}function pM(){Z.flags.radio=!0,Z.flags.radioAt=Z.time,Je("radio","rCrash"),Je("diary","dGoal"),gi()}function mM(n){Xh-=n;let t=Tn.filter(e=>!e.caught&&!e.special).length;Xh<=0&&t<11&&Z.flags.radio&&(tn(Bd[Math.floor(Math.random()*Bd.length)],-38-Math.random()*6,-16+Math.random()*26),Xh=2.6+Math.random()*2.2),Rs.visible=!1;for(let e=Tn.length-1;e>=0;e--){let i=Tn[e],s=i.slow?.22:1;i.caught||(i.x+=Ta.x*n*s,i.z+=Ta.z*n*s+Math.sin(Ft*.3+i.yaw)*.05*n,i.yaw+=i.spin*n),!i.caught&&i.x>He.minX-.6&&i.x<He.maxX+.6&&i.z>He.minZ-.6&&i.z<He.maxZ+.6&&(i.z+=(i.z<(He.minZ+He.maxZ)/2?-1:1)*1.2*n);let r=Pe(i.x,i.z,Ft),a=Pe(i.x+.5,i.z,Ft)-Pe(i.x-.5,i.z,Ft),o=Pe(i.x,i.z+.5,Ft)-Pe(i.x,i.z-.5,Ft),l=i.sink;if(i.type==="lost"&&!i.caught&&(i.life-=n,i.life<20&&(l+=(20-i.life)*.05),i.life<=0)){Rr(i),Ne(_t("barrelSank"),2.4);continue}i.mesh.position.set(i.x,r-l,i.z),i.type==="leaf"?i.mesh.rotation.set(-Math.PI/2+o*.6,0,i.yaw):i.mesh.rotation.set(o*.8,i.yaw,-a*.8),i.special&&!i.caught&&!Rs.visible&&i!==an&&(Rs.visible=!0,Rs.position.set(i.x,r+2.2+Math.sin(Ft*3)*.2,i.z),Rs.rotation.y=Ft*2),i.x>45&&Rr(i)}if(Pi.visible){fi.age+=n,fi.x+=.12*n;let e=-.6-Math.max(0,fi.age-40)*.05;Pi.position.set(fi.x,Pe(fi.x,fi.z,Ft)*.5+e,fi.z),Pi.rotation.set(.12+Math.sin(Ft*.5)*.03,-.9,.18+Math.sin(Ft*.4)*.02),e<-6&&(Pi.visible=!1)}}var Wd="";function gM(){let n="",t=ie.obj?gp(ie.obj,Dt):null;if(on||!En)n="";else if((Jt.state==="bite"||Jt.state==="hunt")&&Dt!=="spear"&&Dt!=="knife"&&z.state==="held")n=vt.spear||vt.knife?Rt("hSwitchWeapon"):Rt("hNoWeapon");else if(t&&z.state==="held")n=t.run?Rt("clickDo",{a:t.label}):t.label;else if(Dt==="hook"){let e=an?Rt("the_"+an.type):"";z.state==="charging"?n=an?Rt("hReleaseTo",{x:e}):Rt("hRelease"):z.state==="held"?n=an?Rt("hHookTo",{x:e}):Z.count.caught<3?Rt("hAim"):"":z.state==="flying"?n="":z.fish?n=Rt("hFishOn"):z.reeling?n=z.carry.length?Rt("hReeling",{n:z.carry.length}):Rt("hReelingEmpty"):z.biteT<1/0?n=Rt("hWait"):n=z.carry.length?Rt("hGotSome"):Rt("hReel")}else Dt==="plank"?Ue.r&&Be.cell?n=Rt("hRemoving"):ie.place?n=Z.flags.built?"":Rt("hPlace"):n=Rt("hLookPlus"):Ea.has(Dt)?n=ie.place?Rt("hPlaceObj",{x:Ps(Dt)}):Rt("hLookCell"):Dt==="spear"||Dt==="knife"?n=xM()?Rt("hStabShark"):_M()?Rt("hStabFish"):"":Dt==="fish"?n=Rt("hEatRaw"):Dt==="cooked"?n=Rt("hEat"):Dt==="cupWater"||Dt==="bottle"?n=Rt("hDrink"):Dt==="cup"&&(n=Rt("cupHint"));n!==Wd&&(Wd=n,Ts(yt("reelhint"),n)),yt("reelhint").style.opacity=n?"1":"0"}function xM(){return Jt.state!=="flee"&&Jt.head(Su).distanceTo(qt.position)<(Dt==="spear"?5.3:3.3)}function _M(){return qt.getWorldDirection(qn),Cr.some(n=>n.away<=0&&Li.set(n.x,n.y,n.z).sub(qt.position).length()<5&&qn.angleTo(Li)<.4)}function vM(){let n=yt("sharkarrow");if(!(En&&(Jt.state==="approach"||Jt.state==="bite"||Jt.state==="hunt"))){n.style.opacity="0";return}let e=Jt.head(Su).clone().project(qt),i=e.z<1&&Math.abs(e.x)<.85&&Math.abs(e.y)<.85,s=Jt.pos.x-k.pos.x,r=Jt.pos.z-k.pos.z,a=Math.atan2(s,r)-Math.atan2(-Math.sin(k.yaw),-Math.cos(k.yaw));n.style.opacity=i?"0":"1";let o=Math.min(innerWidth,innerHeight)*.3;n.style.transform=`translate(${-Math.sin(a)*o}px, ${-Math.cos(a)*o}px) rotate(${-a}rad)`}var Xd=performance.now(),qd=new T,Ze={on:!1,t:0};function nu(n){let t=Math.min(os?.3:.1,(n-Xd)/1e3);if(Xd=n,Yd){requestAnimationFrame(nu);return}if(Ze.on&&bM(),En&&(Ln||os)&&!Ui.open&&!(Ze.on&&Ze.t<6.4))for(;t>1e-4;){let i=Math.min(t,.03333333333333333);su(i),t-=i}Dn.render(ae,qt),requestAnimationFrame(nu)}var iu=0,Tr=-1;function su(n){Ft+=n,!on&&!Ui.open&&(Z.time+=n),br.t=Ft,Ar();let t=Xe;if(Xe=Pe(0,0,Ft)*.9,en.position.y=Xe,en.rotation.z=(Pe(1.5,0,Ft)-Pe(-1.5,0,Ft))*.12,en.rotation.x=-(Pe(0,1.5,Ft)-Pe(0,-1.5,Ft))*.12,cM(n,t),xn.smooth){let h=1-Math.exp(-n*24);k.yaw+=(zn.yaw-k.yaw)*h,k.pitch+=(zn.pitch-k.pitch)*h}else k.yaw=zn.yaw,k.pitch=zn.pitch;di=Math.max(0,di-n*1.6);let e=di*di*.08;qt.position.set(k.pos.x+(Math.random()-.5)*e,k.pos.y+xy+(k.onGround?Math.sin(k.walkT*2)*.03:0)+(Math.random()-.5)*e,k.pos.z),qt.rotation.set(k.pitch,k.yaw,en.rotation.z*.5+Math.sin(Ft*.8)*.004);let i=z.state==="charging"?z.charge:0;si=Math.max(0,si-n*4);let s=0;if(ya>0){ya-=n;let h=1-ya/.4;s=Math.sin(Math.min(1,h)*Math.PI),!eu&&h>.35&&(eu=!0,tM())}Ni.position.set(.3+Math.sin(k.walkT)*.01,-.3+Math.abs(Math.cos(k.walkT))*.01-i*.04+Math.sin(Ft*1.3)*.003+s*.06,-.5+i*.12-si*.1-s*(Dt==="spear"?.75:.35)),Ni.rotation.set(i*.6-si*.5-s*.15,.08-s*.08,0),dl.position.set(.03,.16,-.15),hM(n),mM(n),ap(n),Sy(n),br.radius=wn.half,br.swimmer=k.inWater&&k.waterT>.6&&!on?k.pos:null,Jt.update(n,br);for(let h of me.values()){let u=h.userData;u.shake>0&&(u.shake=Math.max(0,u.shake-n*2.2),h.position.x=u.cell[0]+(Math.random()-.5)*.1*u.shake,h.position.z=u.cell[1]+(Math.random()-.5)*.1*u.shake,h.position.y=wa+(Math.random()-.5)*.06*u.shake)}let r=null;for(let h of Hn.values())h.type==="campfire"&&(Ld(h.mesh,Ft,n),r=r||h,h.data.grill.forEach((u,d)=>{if(!u)return;let p=u.t>=Ma[u.kind];u.t+=n,!p&&u.t>=Ma[u.kind]&&(fl(h,d),It.sizzle(),It.pop(),u.kind==="fish"?(Z.count.cooked++,Z.goals.cooked||(Z.goals.cooked=!0),Ds(),Ne(_t("fishDone"),2)):Ne(_t("cupDone"),2))}),Math.random()<n*3&&h.mesh.getWorldPosition(qd).distanceTo(qt.position)<8&&It.crackle());r?(r.mesh.getWorldPosition(ma.position),ma.position.y+=.6,ma.intensity=(1.2+dt.night*5)*(.85+.15*Math.sin(Ft*13)+.1*Math.sin(Ft*29))):ma.intensity=0,oM(n),_u();let a=(Dt==="plank"||Ea.has(Dt))&&vt[Dt]>0;if(Oy(a&&!Ue.r&&!ie.obj),ss.visible=a&&!!ie.place&&!Ue.r&&!ie.obj,ss.visible){let h=Ea.has(Dt);ss.scale.set(h?.8:1,h?.8:1,h?.8:1),ss.position.set(ie.place[0],h?nn+.4:wa,ie.place[1]),op.material.opacity=.26+Math.sin(Ft*5)*.08}nM(n),an=cp(),Gy(),on?(on.t+=n,on.t>2.8&&aM()):sM(n),il=Math.max(0,il-n*1.5),yt("hurt").style.opacity=String(Math.max(il,Z.stats.hp<30?.25+.1*Math.sin(Ft*5):0)),lM(n),Wy(n),ba.position.copy(qt.position),Cs.position.copy(qt.position).addScaledVector(dt.sunPos,800),Cs.lookAt(qt.position),Sa.position.copy(qt.position).addScaledVector(dt.moonPos,800),Sa.lookAt(qt.position),ri.position.copy(qd.set(k.pos.x,0,k.pos.z)).addScaledVector(dt.sunDir,40),ri.target.position.set(k.pos.x,0,k.pos.z);for(let h of cu.children)h.position.x+=1.4*n,h.position.x>420&&(h.position.x=-420);let o=ki.material.uniforms;o.uTime.value=Ft;let l=qt.position.y<Pe(qt.position.x,qt.position.z,Ft)-.02;o.uUnder.value=l?1:0,document.body.classList.toggle("under",l),l?(ae.fog.near=.5,ae.fog.far=22,ae.fog.color.copy(dt.deep).multiplyScalar(1.4),o.uFogNear.value=.5,o.uFogFar.value=22,o.uFogColor.value.copy(ae.fog.color)):(ae.fog.near=dt.fogNear,ae.fog.far=dt.fogFar,ae.fog.color.copy(dt.horizon),o.uFogNear.value=dt.fogNear,o.uFogFar.value=dt.fogFar,o.uFogColor.value.copy(dt.horizon));let c=yt("charge");if(c.style.opacity=i>0?"1":"0",c.firstElementChild.style.width=`${Math.round(i*100)}%`,gM(),vM(),Er>0&&(Er-=n,Er<=0&&yt("toast").classList.remove("show")),zi(),Math.floor(Z.time)%5===0&&Ts(yt("tip"),up()),Math.floor(Z.time/2)!==Math.floor((Z.time-n)/2)){let h=yt("goal");h.firstChild&&Z.flags.radio&&(h.firstChild.textContent=hp("survive"))}iu+=n,Tr>=0&&(Tr-=n,Tr<0&&Bi()),iu>15&&Bi()}function cs(){Tr<0&&(Tr=.5)}function yM(){let n=Tn.find(t=>t.type==="lost")||z.carry.find(t=>t.type==="lost");return{v:1,time:Z.time,stats:Z.stats,inv:vt,flags:Z.flags,goals:Z.goals,count:Z.count,rain:{until:Z.rain.until,next:Z.rain.next},cells:[...me.values()].map(t=>t.userData.cell),objs:[...Hn.values()].map(t=>({type:t.type,x:t.x,z:t.z,data:t.data})),pos:[k.pos.x,k.pos.z],yaw:k.yaw,sel:Dt,tail:Pi.visible?fi:null,lost:n?{x:n.x,z:n.z,items:n.items,life:n.life}:null,shark:{biteT:Jt.biteT}}}function Bi(){if(iu=0,Tr=-1,!!En)try{localStorage.setItem(rl,JSON.stringify(yM()))}catch{}}function wu(){try{let n=JSON.parse(localStorage.getItem(rl)||"null");return n&&n.v===1&&Array.isArray(n.cells)?n:null}catch{return null}}function Sp(){for(let n of[...me.values()])en.remove(n);me.clear();for(let n of Hn.values())en.remove(n.mesh,n.hit);Hn.clear();for(let n of[...Tn])Rr(n);z.carry=[],z.state="held",z.reeling=!1,z.fish=!1,z.biteT=1/0,pi.visible=Oi.visible=Fi.visible=!1,Ls.length=0,We=null,yt("radio").classList.remove("show"),on=null,yt("death").classList.remove("show"),Ht.panel&&Ir(),Ui.open=!1,yt("card").classList.remove("show"),Object.assign(Jt,{state:"circle",biteT:60,flash:0,target:null,y:-.55}),Jt.pos.set(-8,0,5);for(let n of Cr)n.away=0;ii=0}function Ia(n){Sp(),Z=hu(),vt=Z.inv,Dt="hook",Is(0,0),k.pos.set(0,nn+Xe,0),k.vel.set(0,0,0),zn.yaw=k.yaw=.35,zn.pitch=k.pitch=-.15,Object.assign(fi,{x:10,z:-15,age:0}),Pi.visible=!0,tn("crate",-2.2,-6.5,{special:!0,slow:!0}),tn("plank",4,-8),tn("scrap",7,-11),tn("leaf",-7,-4),tn("plank",-10,-9),tn("scrap",12,-6),tn("leaf",3,6),tn("plank",-5,8),tn("barrel",-14,-2),En=!0,Ni.visible=!0,document.body.classList.remove("menu"),ln(),cn(),gi(),zi(),Ar(),n?MM():Je("diary","dWake"),Bi()}function ru(n=wu()){if(!n)return!1;try{Sp(),Z=hu(),Object.assign(Z.stats,n.stats),Object.assign(Z.inv,n.inv),Object.assign(Z.flags,n.flags),Object.assign(Z.goals,n.goals),Object.assign(Z.count,n.count),Object.assign(Z.rain,n.rain||{}),Z.time=n.time||0,vt=Z.inv;for(let[s,r]of n.cells)Is(s,r);me.has("0,0")||Is(0,0);for(let s of n.objs||[])me.has($e(s.x,s.z))&&Ea.has(s.type)&&fu(s.type,s.x,s.z,s.data);n.tail?(Object.assign(fi,n.tail),Pi.visible=!0):Pi.visible=!1,n.lost&&tn("lost",n.lost.x,n.lost.z,{items:n.lost.items,life:n.lost.life,slow:!0,special:!0}),Z.flags.radio||tn("crate",-2.2,-6.5,{special:!0,slow:!0}),Z.flags.sailOut&&!Z.flags.chapterDone&&tn("sail",-12,-4,{special:!0,slow:!0}),Jt.biteT=n.shark?.biteT??60;let[t,e]=n.pos||[0,0],i=me.has($e(Math.round(t),Math.round(e)));return k.pos.set(i?t:0,nn+Xe+.05,i?e:0),k.vel.set(0,0,0),zn.yaw=k.yaw=n.yaw??.35,zn.pitch=k.pitch=-.15,Dt=n.sel||"hook",ii=Z.time<Z.rain.until?1:0,En=!0,Ni.visible=!0,document.body.classList.remove("menu"),ln(),cn(),gi(),zi(),Ar(),Je("diary","dWelcomeBack",{d:La()}),!0}catch(t){return console.warn("save could not be loaded, starting fresh",t&&t.message),!1}}window.addEventListener("pagehide",Bi);document.addEventListener("visibilitychange",()=>{document.hidden&&Bi()});function MM(){Ze.on=!0,Ze.t=0,Ze.start=performance.now();let n=yt("intro");n.classList.add("show"),n.classList.remove("fade"),n.querySelector(".lines").replaceChildren(...["intro1","intro2","intro3"].map(t=>zt("p","",_t(t)))),yt("introSkip").textContent=_t("introSkip"),Ze.sounds=0}function bM(){Ze.t=(performance.now()-Ze.start)/1e3,yt("intro").querySelectorAll(".lines p").forEach((t,e)=>t.classList.toggle("on",Ze.t>.4+e*2.1)),Ze.sounds===0&&Ze.t>2.4&&(Ze.sounds=1,It.rumble()),Ze.t>6.3&&yt("intro").classList.add("fade"),Ze.t>7.4&&(Ze.on=!1,yt("intro").classList.remove("show"),Je("diary","dWake"))}function SM(){Ze.t<6.3&&(Ze.start=performance.now()-6300)}var sl=!1;function Pa(){let n=wu(),t=yt("btnContinue"),e=yt("btnNew");t.style.display=En||n?"":"none",t.textContent=En?_t("resume"):_t("continue"),e.textContent=sl?_t("newConfirm"):_t("newGame"),e.classList.toggle("primary",!En&&!n),yt("menuSub").textContent=n&&!En?_t("menuSave",{d:Math.floor(lu+(n.time||0)/ou)+1}):_t("menuSub")}yt("btnContinue").addEventListener("click",n=>{n.stopPropagation(),ca(),!En&&!ru()&&Ia(!0),Ca()});yt("btnNew").addEventListener("click",n=>{if(n.stopPropagation(),ca(),(En||wu())&&!sl){sl=!0,Pa();return}sl=!1,Ia(!0),Ca(),Pa()});Ra.addEventListener("click",()=>{En&&Ca()});window.addEventListener("resize",()=>{qt.aspect=window.innerWidth/window.innerHeight,qt.updateProjectionMatrix(),Dn.setSize(window.innerWidth,window.innerHeight)});var au={alwaysBite:!1};Ni.visible=!1;document.body.classList.add("menu");Vh();for(let[n,t]of[["hp","heart"],["food","food"],["water","drop"]])yt("ic_"+n).src=Fh(t);yt("sharkarrow").replaceChildren(Di("shark"));Is(0,0);for(let[n,t]of[[1,0],[0,1],[-1,0],[1,1]])Is(n,t);ln();cn();gi();zi();Pa();yt("loading").remove();requestAnimationFrame(nu);(function n(){En||(Ft+=1/60,br.t=Ft,Xe=Pe(0,0,Ft)*.9,en.position.y=Xe,k.pos.y=Xe+nn,qt.position.set(-3.2,Xe+2.4,4.6),qt.rotation.set(-.22,-.55,0),Jt.update(1/60,{...br,swimmer:null,pickBlock:()=>null}),ki.material.uniforms.uTime.value=Ft,ap(1/60),Yd||requestAnimationFrame(n))})();os&&(Ra.classList.add("hidden"),ga.has("menu")||ga.has("continue")&&ru()||Ia(ga.has("intro")),window.__p3d={P:k,hook:z,debris:Tn,cells:me,objs:Hn,keys:as,shark:Jt,fishes:Cr,cfg:au,RECIPES:rs,get G(){return Z},get inv(){return vt},look:(n,t)=>{k.yaw=zn.yaw=n,k.pitch=zn.pitch=t},fov:n=>{qt.fov=n,qt.updateProjectionMatrix()},hideItemName:()=>yt("itemname").classList.remove("show"),hints:n=>{yt("reelhint").style.visibility=n?"":"hidden"},forceLock:n=>{Ln=n,Ra.classList.toggle("hidden",!0),document.body.classList.toggle("paused",!n)},settings:xn,showSettings:ka,switchLang:mp,lang:zh,mouseMove:(n,t)=>document.dispatchEvent(new MouseEvent("mousemove",{movementX:n,movementY:t})),markers:()=>(qt.updateMatrixWorld(!0),ie.spots.map(n=>{let t=en.localToWorld(new T(n.x,n.y,n.z)).project(qt);return{x:n.x,z:n.z,sx:(t.x+1)/2*innerWidth,sy:(1-t.y)/2*innerHeight,visible:!!wr.find(e=>e.visible&&e.position.x===n.x&&e.position.z===n.z),selected:!!ie.place&&ie.place[0]===n.x&&ie.place[1]===n.z,deg:n.angle*180/Math.PI}})),target:()=>an?{type:an.type,x:an.x,z:an.z,idx:Tn.indexOf(an)}:null,hint:()=>({hint:yt("reelhint").textContent,tip:yt("tip").textContent}),select:n=>typeof n=="number"?va(n):pl(n),sel:()=>Dt,owned:Da,give:n=>Ua(n,!0),craft:cl,panel:()=>Ht.panel,panelRow:()=>Ht.row,openPanel:yu,closePanel:Ir,charge:()=>{Ue.l=!0,hl()},release:()=>{Ue.l=!1,bu()},reel:n=>{z.reeling=n},place:()=>Dt==="plank"?yp():Mp(Dt),use:()=>hl(),spawn:(n,t,e,i)=>tn(n,t,e,i),clearDebris:()=>{for(let n of[...Tn])Rr(n)},addBlock:(n,t)=>{Is(n,t),Ds()},addObj:(n,t,e)=>fu(n,t,e),audio:()=>ca(),advance:n=>{let t=n;for(;t>1e-4;){let e=Math.min(t,.03333333333333333);su(e),t-=e}Dn.render(ae,qt)},fast:n=>{let t=n;for(;t>1e-4;){let e=Math.min(t,.1);su(e),t-=e}Dn.render(ae,qt)},render:()=>Dn.render(ae,qt),key:(n,t)=>t?as.add(n):as.delete(n),setTime:n=>{Z.time=n,Ar()},setPhase:n=>{Z.time=(n-lu)*ou,Ar()},rain:n=>{Z.rain.until=n?Z.time+60:-1,ii=n?1:0},save:()=>(Bi(),localStorage.getItem(rl)),clearSave:()=>localStorage.removeItem(rl),newGame:Ia,loadGame:()=>ru(),card:()=>Ui.open,completeChapter:bp,sharkTo:(n,t,e)=>{Jt.pos.set(n,0,t),e&&(Jt.state=e)},sharkBite:()=>{Jt.biteT=0,Jt.state="circle"},isleMap:()=>ki.material.uniforms.uIsleMin.value.toArray(),farMeshes:()=>{let n=[];return ae.traverse(t=>{if(t.isMesh&&t.visible&&t!==ki&&t!==ba){let e=t.getWorldPosition(new T);Math.hypot(e.x,e.z)>46&&Math.hypot(e.x,e.z)<400&&e.y>-2&&e.y<40&&n.push(t.geometry?.type||t.type)}}),n},quiet:()=>{Ls.length=0,We=null,yt("radio").classList.remove("show"),Er=0,yt("toast").classList.remove("show")},checkGoals:Ds,msg:()=>We?We.key:null,msgs:()=>Ls.map(n=>n.key),state:()=>({hook:z.state,carry:z.carry.length,carryTypes:z.carry.map(n=>n.type),fishOn:z.fish,inv:{...vt},blocks:me.size,cells:[...me.keys()],pos:k.pos.toArray(),place:ie.place,remove:ie.remove,removeT:Be.t,t:Ft,stats:{...Z.stats},shark:Jt.state,day:La(),phase:al(),goals:{...Z.goals},obj:ie.obj?ie.obj.type:null,dead:!!on,sel:Dt})});
