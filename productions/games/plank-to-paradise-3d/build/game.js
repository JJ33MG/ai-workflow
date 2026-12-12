var gg=0,Vd=1,xg=2;var em=1,Zu=2,rs=3,Fs=0,wn=1,on=2,Ns=0,Zr=1,ja=2,Gd=3,Wd=4,_g=5,ar=100,yg=101,vg=102,Mg=103,bg=104,Sg=200,wg=201,Eg=202,Tg=203,Ph=204,Ih=205,Ag=206,Rg=207,Cg=208,Pg=209,Ig=210,kg=211,Dg=212,Lg=213,Ug=214,kh=0,Dh=1,Lh=2,Qr=3,Uh=4,Nh=5,zh=6,Fh=7,ju=0,Ng=1,zg=2,zs=0,Fg=1,Og=2,Bg=3,Hg=4,Vg=5,Gg=6,Wg=7;var tm=300,ea=301,ta=302,Oh=303,Bh=304,nc=306,Ka=1e3,lr=1001,Hh=1002,mn=1003,Xg=1004;var Zo=1005;var Hi=1006,Jc=1007;var ls=1008;var Ri=1009,nm=1010,im=1011,Ja=1012,Ku=1013,cr=1014,Vi=1015,lo=1016,Ju=1017,$u=1018,na=1020,sm=35902,rm=1021,am=1022,Ai=1023,om=1024,lm=1025,jr=1026,ia=1027,co=1028,Qu=1029,cm=1030,ef=1031;var tf=1033,El=33776,Tl=33777,Al=33778,Rl=33779,Vh=35840,Gh=35841,Wh=35842,Xh=35843,qh=36196,Yh=37492,Zh=37496,jh=37808,Kh=37809,Jh=37810,$h=37811,Qh=37812,eu=37813,tu=37814,nu=37815,iu=37816,su=37817,ru=37818,au=37819,ou=37820,lu=37821,Cl=36492,cu=36494,hu=36495,hm=36283,uu=36284,fu=36285,du=36286;var Pl=2300,pu=2301,$c=2302,Xd=2400,qd=2401,Yd=2402;var qg=3200,Yg=3201;var um=0,Zg=1,Bi="",pn="srgb",ca="srgb-linear",ic="linear",Dt="srgb";var Rr=7680;var Zd=519,jg=512,Kg=513,Jg=514,fm=515,$g=516,Qg=517,ex=518,tx=519,mu=35044;var jd="300 es",cs=2e3,Il=2001,Os=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;let i=this._listeners;return i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;let s=this._listeners[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){if(this._listeners===void 0)return;let i=this._listeners[e.type];if(i!==void 0){e.target=this;let s=i.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},Dn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Kd=1234567,Kr=Math.PI/180,$a=180/Math.PI;function hs(){let n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Dn[n&255]+Dn[n>>8&255]+Dn[n>>16&255]+Dn[n>>24&255]+"-"+Dn[e&255]+Dn[e>>8&255]+"-"+Dn[e>>16&15|64]+Dn[e>>24&255]+"-"+Dn[t&63|128]+Dn[t>>8&255]+"-"+Dn[t>>16&255]+Dn[t>>24&255]+Dn[i&255]+Dn[i>>8&255]+Dn[i>>16&255]+Dn[i>>24&255]).toLowerCase()}function Gn(n,e,t){return Math.max(e,Math.min(t,n))}function nf(n,e){return(n%e+e)%e}function nx(n,e,t,i,s){return i+(n-e)*(s-i)/(t-e)}function ix(n,e,t){return n!==e?(t-n)/(e-n):0}function Ya(n,e,t){return(1-t)*n+t*e}function sx(n,e,t,i){return Ya(n,e,1-Math.exp(-t*i))}function rx(n,e=1){return e-Math.abs(nf(n,e*2)-e)}function ax(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function ox(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function lx(n,e){return n+Math.floor(Math.random()*(e-n+1))}function cx(n,e){return n+Math.random()*(e-n)}function hx(n){return n*(.5-Math.random())}function ux(n){n!==void 0&&(Kd=n);let e=Kd+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function fx(n){return n*Kr}function dx(n){return n*$a}function px(n){return(n&n-1)===0&&n!==0}function mx(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function gx(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function xx(n,e,t,i,s){let r=Math.cos,a=Math.sin,o=r(t/2),l=a(t/2),c=r((e+i)/2),h=a((e+i)/2),f=r((e-i)/2),u=a((e-i)/2),d=r((i-e)/2),g=a((i-e)/2);switch(s){case"XYX":n.set(o*h,l*f,l*u,o*c);break;case"YZY":n.set(l*u,o*h,l*f,o*c);break;case"ZXZ":n.set(l*f,l*u,o*h,o*c);break;case"XZX":n.set(o*h,l*g,l*d,o*c);break;case"YXY":n.set(l*d,o*h,l*g,o*c);break;case"ZYZ":n.set(l*g,l*d,o*h,o*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Ti(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function It(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}var oi={DEG2RAD:Kr,RAD2DEG:$a,generateUUID:hs,clamp:Gn,euclideanModulo:nf,mapLinear:nx,inverseLerp:ix,lerp:Ya,damp:sx,pingpong:rx,smoothstep:ax,smootherstep:ox,randInt:lx,randFloat:cx,randFloatSpread:hx,seededRandom:ux,degToRad:fx,radToDeg:dx,isPowerOfTwo:px,ceilPowerOfTwo:mx,floorPowerOfTwo:gx,setQuaternionFromProperEuler:xx,normalize:It,denormalize:Ti},nt=class n{constructor(e=0,t=0){n.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6],this.y=s[1]*t+s[4]*i+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Gn(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*i-a*s+e.x,this.y=r*s+a*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},tt=class n{constructor(e,t,i,s,r,a,o,l,c){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,a,o,l,c)}set(e,t,i,s,r,a,o,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=l,h[6]=i,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,a=i[0],o=i[3],l=i[6],c=i[1],h=i[4],f=i[7],u=i[2],d=i[5],g=i[8],x=s[0],m=s[3],p=s[6],w=s[1],v=s[4],M=s[7],D=s[2],R=s[5],C=s[8];return r[0]=a*x+o*w+l*D,r[3]=a*m+o*v+l*R,r[6]=a*p+o*M+l*C,r[1]=c*x+h*w+f*D,r[4]=c*m+h*v+f*R,r[7]=c*p+h*M+f*C,r[2]=u*x+d*w+g*D,r[5]=u*m+d*v+g*R,r[8]=u*p+d*M+g*C,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8];return t*a*h-t*o*c-i*r*h+i*o*l+s*r*c-s*a*l}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=h*a-o*c,u=o*l-h*r,d=c*r-a*l,g=t*f+i*u+s*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return e[0]=f*x,e[1]=(s*c-h*i)*x,e[2]=(o*i-s*a)*x,e[3]=u*x,e[4]=(h*t-s*l)*x,e[5]=(s*r-o*t)*x,e[6]=d*x,e[7]=(i*l-c*t)*x,e[8]=(a*t-i*r)*x,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*a+c*o)+a+e,-s*c,s*l,-s*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return this.premultiply(Qc.makeScale(e,t)),this}rotate(e){return this.premultiply(Qc.makeRotation(-e)),this}translate(e,t){return this.premultiply(Qc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<9;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Qc=new tt;function dm(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}function kl(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function _x(){let n=kl("canvas");return n.style.display="block",n}var Jd={};function Xa(n){n in Jd||(Jd[n]=!0,console.warn(n))}function yx(n,e,t){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:i()}}setTimeout(r,t)})}function vx(n){let e=n.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function Mx(n){let e=n.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}var St={enabled:!0,workingColorSpace:ca,spaces:{},convert:function(n,e,t){return this.enabled===!1||e===t||!e||!t||(this.spaces[e].transfer===Dt&&(n.r=us(n.r),n.g=us(n.g),n.b=us(n.b)),this.spaces[e].primaries!==this.spaces[t].primaries&&(n.applyMatrix3(this.spaces[e].toXYZ),n.applyMatrix3(this.spaces[t].fromXYZ)),this.spaces[t].transfer===Dt&&(n.r=Jr(n.r),n.g=Jr(n.g),n.b=Jr(n.b))),n},fromWorkingColorSpace:function(n,e){return this.convert(n,this.workingColorSpace,e)},toWorkingColorSpace:function(n,e){return this.convert(n,e,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===Bi?ic:this.spaces[n].transfer},getLuminanceCoefficients:function(n,e=this.workingColorSpace){return n.fromArray(this.spaces[e].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,e,t){return n.copy(this.spaces[e].toXYZ).multiply(this.spaces[t].fromXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}};function us(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Jr(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var $d=[.64,.33,.3,.6,.15,.06],Qd=[.2126,.7152,.0722],ep=[.3127,.329],tp=new tt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),np=new tt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);St.define({[ca]:{primaries:$d,whitePoint:ep,transfer:ic,toXYZ:tp,fromXYZ:np,luminanceCoefficients:Qd,workingColorSpaceConfig:{unpackColorSpace:pn},outputColorSpaceConfig:{drawingBufferColorSpace:pn}},[pn]:{primaries:$d,whitePoint:ep,transfer:Dt,toXYZ:tp,fromXYZ:np,luminanceCoefficients:Qd,outputColorSpaceConfig:{drawingBufferColorSpace:pn}}});var Cr,gu=class{static getDataURL(e){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let t;if(e instanceof HTMLCanvasElement)t=e;else{Cr===void 0&&(Cr=kl("canvas")),Cr.width=e.width,Cr.height=e.height;let i=Cr.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),t=Cr}return t.width>2048||t.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",e),t.toDataURL("image/jpeg",.6)):t.toDataURL("image/png")}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=kl("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let s=i.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=us(r[a]/255)*255;return i.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(us(t[i]/255)*255):t[i]=us(t[i]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},bx=0,Dl=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:bx++}),this.uuid=hs(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(eh(s[a].image)):r.push(eh(s[a]))}else r=eh(s);i.url=r}return t||(e.images[this.uuid]=i),i}};function eh(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?gu.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Sx=0,Kn=class n extends Os{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=lr,s=lr,r=Hi,a=ls,o=Ai,l=Ri,c=n.DEFAULT_ANISOTROPY,h=Bi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Sx++}),this.uuid=hs(),this.name="",this.source=new Dl(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new nt(0,0),this.repeat=new nt(1,1),this.center=new nt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new tt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==tm)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ka:e.x=e.x-Math.floor(e.x);break;case lr:e.x=e.x<0?0:1;break;case Hh:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ka:e.y=e.y-Math.floor(e.y);break;case lr:e.y=e.y<0?0:1;break;case Hh:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Kn.DEFAULT_IMAGE=null;Kn.DEFAULT_MAPPING=tm;Kn.DEFAULT_ANISOTROPY=1;var Et=class n{constructor(e=0,t=0,i=0,s=1){n.prototype.isVector4=!0,this.x=e,this.y=t,this.z=i,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,s){return this.x=e,this.y=t,this.z=i,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*i+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*i+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*i+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,s,r,l=e.elements,c=l[0],h=l[4],f=l[8],u=l[1],d=l[5],g=l[9],x=l[2],m=l[6],p=l[10];if(Math.abs(h-u)<.01&&Math.abs(f-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+u)<.1&&Math.abs(f+x)<.1&&Math.abs(g+m)<.1&&Math.abs(c+d+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let v=(c+1)/2,M=(d+1)/2,D=(p+1)/2,R=(h+u)/4,C=(f+x)/4,I=(g+m)/4;return v>M&&v>D?v<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(v),s=R/i,r=C/i):M>D?M<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),i=R/s,r=I/s):D<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(D),i=C/r,s=I/r),this.set(i,s,r,t),this}let w=Math.sqrt((m-g)*(m-g)+(f-x)*(f-x)+(u-h)*(u-h));return Math.abs(w)<.001&&(w=1),this.x=(m-g)/w,this.y=(f-x)/w,this.z=(u-h)/w,this.w=Math.acos((c+d+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this.w=Math.max(e.w,Math.min(t.w,this.w)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this.w=Math.max(e,Math.min(t,this.w)),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},xu=class extends Os{constructor(e=1,t=1,i={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new Et(0,0,e,t),this.scissorTest=!1,this.viewport=new Et(0,0,e,t);let s={width:e,height:t,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Hi,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);let r=new Kn(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];let a=i.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let i=0,s=e.textures.length;i<s;i++)this.textures[i]=e.textures[i].clone(),this.textures[i].isRenderTargetTexture=!0;let t=Object.assign({},e.texture.image);return this.texture.source=new Dl(t),this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},fs=class extends xu{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},Ll=class extends Kn{constructor(e=null,t=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=mn,this.minFilter=mn,this.wrapR=lr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var _u=class extends Kn{constructor(e=null,t=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=mn,this.minFilter=mn,this.wrapR=lr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Nn=class{constructor(e=0,t=0,i=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=s}static slerpFlat(e,t,i,s,r,a,o){let l=i[s+0],c=i[s+1],h=i[s+2],f=i[s+3],u=r[a+0],d=r[a+1],g=r[a+2],x=r[a+3];if(o===0){e[t+0]=l,e[t+1]=c,e[t+2]=h,e[t+3]=f;return}if(o===1){e[t+0]=u,e[t+1]=d,e[t+2]=g,e[t+3]=x;return}if(f!==x||l!==u||c!==d||h!==g){let m=1-o,p=l*u+c*d+h*g+f*x,w=p>=0?1:-1,v=1-p*p;if(v>Number.EPSILON){let D=Math.sqrt(v),R=Math.atan2(D,p*w);m=Math.sin(m*R)/D,o=Math.sin(o*R)/D}let M=o*w;if(l=l*m+u*M,c=c*m+d*M,h=h*m+g*M,f=f*m+x*M,m===1-o){let D=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=D,c*=D,h*=D,f*=D}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=f}static multiplyQuaternionsFlat(e,t,i,s,r,a){let o=i[s],l=i[s+1],c=i[s+2],h=i[s+3],f=r[a],u=r[a+1],d=r[a+2],g=r[a+3];return e[t]=o*g+h*f+l*d-c*u,e[t+1]=l*g+h*u+c*f-o*d,e[t+2]=c*g+h*d+o*u-l*f,e[t+3]=h*g-o*f-l*u-c*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,s){return this._x=e,this._y=t,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(i/2),h=o(s/2),f=o(r/2),u=l(i/2),d=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=u*h*f+c*d*g,this._y=c*d*f-u*h*g,this._z=c*h*g+u*d*f,this._w=c*h*f-u*d*g;break;case"YXZ":this._x=u*h*f+c*d*g,this._y=c*d*f-u*h*g,this._z=c*h*g-u*d*f,this._w=c*h*f+u*d*g;break;case"ZXY":this._x=u*h*f-c*d*g,this._y=c*d*f+u*h*g,this._z=c*h*g+u*d*f,this._w=c*h*f-u*d*g;break;case"ZYX":this._x=u*h*f-c*d*g,this._y=c*d*f+u*h*g,this._z=c*h*g-u*d*f,this._w=c*h*f+u*d*g;break;case"YZX":this._x=u*h*f+c*d*g,this._y=c*d*f+u*h*g,this._z=c*h*g-u*d*f,this._w=c*h*f-u*d*g;break;case"XZY":this._x=u*h*f-c*d*g,this._y=c*d*f-u*h*g,this._z=c*h*g+u*d*f,this._w=c*h*f+u*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,s=Math.sin(i);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],s=t[4],r=t[8],a=t[1],o=t[5],l=t[9],c=t[2],h=t[6],f=t[10],u=i+o+f;if(u>0){let d=.5/Math.sqrt(u+1);this._w=.25/d,this._x=(h-l)*d,this._y=(r-c)*d,this._z=(a-s)*d}else if(i>o&&i>f){let d=2*Math.sqrt(1+i-o-f);this._w=(h-l)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+c)/d}else if(o>f){let d=2*Math.sqrt(1+o-i-f);this._w=(r-c)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(l+h)/d}else{let d=2*Math.sqrt(1+f-i-o);this._w=(a-s)/d,this._x=(r+c)/d,this._y=(l+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<Number.EPSILON?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Gn(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let s=Math.min(1,t/i);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,s=e._y,r=e._z,a=e._w,o=t._x,l=t._y,c=t._z,h=t._w;return this._x=i*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-i*c,this._z=r*h+a*c+i*l-s*o,this._w=a*h-i*o-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let i=this._x,s=this._y,r=this._z,a=this._w,o=a*e._w+i*e._x+s*e._y+r*e._z;if(o<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,o=-o):this.copy(e),o>=1)return this._w=a,this._x=i,this._y=s,this._z=r,this;let l=1-o*o;if(l<=Number.EPSILON){let d=1-t;return this._w=d*a+t*this._w,this._x=d*i+t*this._x,this._y=d*s+t*this._y,this._z=d*r+t*this._z,this.normalize(),this}let c=Math.sqrt(l),h=Math.atan2(c,o),f=Math.sin((1-t)*h)/c,u=Math.sin(t*h)/c;return this._w=a*f+this._w*u,this._x=i*f+this._x*u,this._y=s*f+this._y*u,this._z=r*f+this._z*u,this._onChangeCallback(),this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},P=class n{constructor(e=0,t=0,i=0){n.prototype.isVector3=!0,this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ip.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ip.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6]*s,this.y=r[1]*t+r[4]*i+r[7]*s,this.z=r[2]*t+r[5]*i+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*i+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*i+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*i+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,i=this.y,s=this.z,r=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*s-o*i),h=2*(o*t-r*s),f=2*(r*i-a*t);return this.x=t+l*c+a*f-o*h,this.y=i+l*h+o*c-r*f,this.z=s+l*f+r*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*i+r[8]*s,this.y=r[1]*t+r[5]*i+r[9]*s,this.z=r[2]*t+r[6]*i+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Math.max(e.x,Math.min(t.x,this.x)),this.y=Math.max(e.y,Math.min(t.y,this.y)),this.z=Math.max(e.z,Math.min(t.z,this.z)),this}clampScalar(e,t){return this.x=Math.max(e,Math.min(t,this.x)),this.y=Math.max(e,Math.min(t,this.y)),this.z=Math.max(e,Math.min(t,this.z)),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(e,Math.min(t,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,s=e.y,r=e.z,a=t.x,o=t.y,l=t.z;return this.x=s*l-r*o,this.y=r*a-i*l,this.z=i*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return th.copy(this).projectOnVector(e),this.sub(th)}reflect(e){return this.sub(th.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(Gn(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,s=this.z-e.z;return t*t+i*i+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let s=Math.sin(t)*e;return this.x=s*Math.sin(i),this.y=Math.cos(t)*e,this.z=s*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},th=new P,ip=new Nn,Ci=class{constructor(e=new P(1/0,1/0,1/0),t=new P(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(Si.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(Si.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=Si.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let r=i.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Si):Si.fromBufferAttribute(r,a),Si.applyMatrix4(e.matrixWorld),this.expandByPoint(Si);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),jo.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),jo.copy(i.boundingBox)),jo.applyMatrix4(e.matrixWorld),this.union(jo)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Si),Si.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(La),Ko.subVectors(this.max,La),Pr.subVectors(e.a,La),Ir.subVectors(e.b,La),kr.subVectors(e.c,La),Ps.subVectors(Ir,Pr),Is.subVectors(kr,Ir),Qs.subVectors(Pr,kr);let t=[0,-Ps.z,Ps.y,0,-Is.z,Is.y,0,-Qs.z,Qs.y,Ps.z,0,-Ps.x,Is.z,0,-Is.x,Qs.z,0,-Qs.x,-Ps.y,Ps.x,0,-Is.y,Is.x,0,-Qs.y,Qs.x,0];return!nh(t,Pr,Ir,kr,Ko)||(t=[1,0,0,0,1,0,0,0,1],!nh(t,Pr,Ir,kr,Ko))?!1:(Jo.crossVectors(Ps,Is),t=[Jo.x,Jo.y,Jo.z],nh(t,Pr,Ir,kr,Ko))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Si).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Si).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(es[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),es[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),es[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),es[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),es[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),es[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),es[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),es[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(es),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}},es=[new P,new P,new P,new P,new P,new P,new P,new P],Si=new P,jo=new Ci,Pr=new P,Ir=new P,kr=new P,Ps=new P,Is=new P,Qs=new P,La=new P,Ko=new P,Jo=new P,er=new P;function nh(n,e,t,i,s){for(let r=0,a=n.length-3;r<=a;r+=3){er.fromArray(n,r);let o=s.x*Math.abs(er.x)+s.y*Math.abs(er.y)+s.z*Math.abs(er.z),l=e.dot(er),c=t.dot(er),h=i.dot(er);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var wx=new Ci,Ua=new P,ih=new P,Bs=class{constructor(e=new P,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):wx.setFromPoints(e).getCenter(i);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,i.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ua.subVectors(e,this.center);let t=Ua.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),s=(i-this.radius)*.5;this.center.addScaledVector(Ua,s/i),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ih.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ua.copy(e.center).add(ih)),this.expandByPoint(Ua.copy(e.center).sub(ih))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}},ts=new P,sh=new P,$o=new P,ks=new P,rh=new P,Qo=new P,ah=new P,Qa=class{constructor(e=new P,t=new P(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ts)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ts.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ts.copy(this.origin).addScaledVector(this.direction,t),ts.distanceToSquared(e))}distanceSqToSegment(e,t,i,s){sh.copy(e).add(t).multiplyScalar(.5),$o.copy(t).sub(e).normalize(),ks.copy(this.origin).sub(sh);let r=e.distanceTo(t)*.5,a=-this.direction.dot($o),o=ks.dot(this.direction),l=-ks.dot($o),c=ks.lengthSq(),h=Math.abs(1-a*a),f,u,d,g;if(h>0)if(f=a*l-o,u=a*o-l,g=r*h,f>=0)if(u>=-g)if(u<=g){let x=1/h;f*=x,u*=x,d=f*(f+a*u+2*o)+u*(a*f+u+2*l)+c}else u=r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;else u=-r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;else u<=-g?(f=Math.max(0,-(-a*r+o)),u=f>0?-r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c):u<=g?(f=0,u=Math.min(Math.max(-r,-l),r),d=u*(u+2*l)+c):(f=Math.max(0,-(a*r+o)),u=f>0?r:Math.min(Math.max(-r,-l),r),d=-f*f+u*(u+2*l)+c);else u=a>0?-r:r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(sh).addScaledVector($o,u),d}intersectSphere(e,t){ts.subVectors(e.center,this.origin);let i=ts.dot(this.direction),s=ts.dot(ts)-i*i,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=i-a,l=i+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,u=this.origin;return c>=0?(i=(e.min.x-u.x)*c,s=(e.max.x-u.x)*c):(i=(e.max.x-u.x)*c,s=(e.min.x-u.x)*c),h>=0?(r=(e.min.y-u.y)*h,a=(e.max.y-u.y)*h):(r=(e.max.y-u.y)*h,a=(e.min.y-u.y)*h),i>a||r>s||((r>i||isNaN(i))&&(i=r),(a<s||isNaN(s))&&(s=a),f>=0?(o=(e.min.z-u.z)*f,l=(e.max.z-u.z)*f):(o=(e.max.z-u.z)*f,l=(e.min.z-u.z)*f),i>l||o>s)||((o>i||i!==i)&&(i=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,t)}intersectsBox(e){return this.intersectBox(e,ts)!==null}intersectTriangle(e,t,i,s,r){rh.subVectors(t,e),Qo.subVectors(i,e),ah.crossVectors(rh,Qo);let a=this.direction.dot(ah),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;ks.subVectors(this.origin,e);let l=o*this.direction.dot(Qo.crossVectors(ks,Qo));if(l<0)return null;let c=o*this.direction.dot(rh.cross(ks));if(c<0||l+c>a)return null;let h=-o*ks.dot(ah);return h<0?null:this.at(h/a,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},vt=class n{constructor(e,t,i,s,r,a,o,l,c,h,f,u,d,g,x,m){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,a,o,l,c,h,f,u,d,g,x,m)}set(e,t,i,s,r,a,o,l,c,h,f,u,d,g,x,m){let p=this.elements;return p[0]=e,p[4]=t,p[8]=i,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=l,p[2]=c,p[6]=h,p[10]=f,p[14]=u,p[3]=d,p[7]=g,p[11]=x,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,i=e.elements,s=1/Dr.setFromMatrixColumn(e,0).length(),r=1/Dr.setFromMatrixColumn(e,1).length(),a=1/Dr.setFromMatrixColumn(e,2).length();return t[0]=i[0]*s,t[1]=i[1]*s,t[2]=i[2]*s,t[3]=0,t[4]=i[4]*r,t[5]=i[5]*r,t[6]=i[6]*r,t[7]=0,t[8]=i[8]*a,t[9]=i[9]*a,t[10]=i[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,s=e.y,r=e.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){let u=a*h,d=a*f,g=o*h,x=o*f;t[0]=l*h,t[4]=-l*f,t[8]=c,t[1]=d+g*c,t[5]=u-x*c,t[9]=-o*l,t[2]=x-u*c,t[6]=g+d*c,t[10]=a*l}else if(e.order==="YXZ"){let u=l*h,d=l*f,g=c*h,x=c*f;t[0]=u+x*o,t[4]=g*o-d,t[8]=a*c,t[1]=a*f,t[5]=a*h,t[9]=-o,t[2]=d*o-g,t[6]=x+u*o,t[10]=a*l}else if(e.order==="ZXY"){let u=l*h,d=l*f,g=c*h,x=c*f;t[0]=u-x*o,t[4]=-a*f,t[8]=g+d*o,t[1]=d+g*o,t[5]=a*h,t[9]=x-u*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){let u=a*h,d=a*f,g=o*h,x=o*f;t[0]=l*h,t[4]=g*c-d,t[8]=u*c+x,t[1]=l*f,t[5]=x*c+u,t[9]=d*c-g,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){let u=a*l,d=a*c,g=o*l,x=o*c;t[0]=l*h,t[4]=x-u*f,t[8]=g*f+d,t[1]=f,t[5]=a*h,t[9]=-o*h,t[2]=-c*h,t[6]=d*f+g,t[10]=u-x*f}else if(e.order==="XZY"){let u=a*l,d=a*c,g=o*l,x=o*c;t[0]=l*h,t[4]=-f,t[8]=c*h,t[1]=u*f+x,t[5]=a*h,t[9]=d*f-g,t[2]=g*f-d,t[6]=o*h,t[10]=x*f+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Ex,e,Tx)}lookAt(e,t,i){let s=this.elements;return ii.subVectors(e,t),ii.lengthSq()===0&&(ii.z=1),ii.normalize(),Ds.crossVectors(i,ii),Ds.lengthSq()===0&&(Math.abs(i.z)===1?ii.x+=1e-4:ii.z+=1e-4,ii.normalize(),Ds.crossVectors(i,ii)),Ds.normalize(),el.crossVectors(ii,Ds),s[0]=Ds.x,s[4]=el.x,s[8]=ii.x,s[1]=Ds.y,s[5]=el.y,s[9]=ii.y,s[2]=Ds.z,s[6]=el.z,s[10]=ii.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,a=i[0],o=i[4],l=i[8],c=i[12],h=i[1],f=i[5],u=i[9],d=i[13],g=i[2],x=i[6],m=i[10],p=i[14],w=i[3],v=i[7],M=i[11],D=i[15],R=s[0],C=s[4],I=s[8],S=s[12],y=s[1],E=s[5],O=s[9],F=s[13],W=s[2],j=s[6],q=s[10],ae=s[14],Y=s[3],_e=s[7],Ae=s[11],Ve=s[15];return r[0]=a*R+o*y+l*W+c*Y,r[4]=a*C+o*E+l*j+c*_e,r[8]=a*I+o*O+l*q+c*Ae,r[12]=a*S+o*F+l*ae+c*Ve,r[1]=h*R+f*y+u*W+d*Y,r[5]=h*C+f*E+u*j+d*_e,r[9]=h*I+f*O+u*q+d*Ae,r[13]=h*S+f*F+u*ae+d*Ve,r[2]=g*R+x*y+m*W+p*Y,r[6]=g*C+x*E+m*j+p*_e,r[10]=g*I+x*O+m*q+p*Ae,r[14]=g*S+x*F+m*ae+p*Ve,r[3]=w*R+v*y+M*W+D*Y,r[7]=w*C+v*E+M*j+D*_e,r[11]=w*I+v*O+M*q+D*Ae,r[15]=w*S+v*F+M*ae+D*Ve,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],s=e[8],r=e[12],a=e[1],o=e[5],l=e[9],c=e[13],h=e[2],f=e[6],u=e[10],d=e[14],g=e[3],x=e[7],m=e[11],p=e[15];return g*(+r*l*f-s*c*f-r*o*u+i*c*u+s*o*d-i*l*d)+x*(+t*l*d-t*c*u+r*a*u-s*a*d+s*c*h-r*l*h)+m*(+t*c*f-t*o*d-r*a*f+i*a*d+r*o*h-i*c*h)+p*(-s*o*h-t*l*f+t*o*u+s*a*f-i*a*u+i*l*h)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=e[9],u=e[10],d=e[11],g=e[12],x=e[13],m=e[14],p=e[15],w=f*m*c-x*u*c+x*l*d-o*m*d-f*l*p+o*u*p,v=g*u*c-h*m*c-g*l*d+a*m*d+h*l*p-a*u*p,M=h*x*c-g*f*c+g*o*d-a*x*d-h*o*p+a*f*p,D=g*f*l-h*x*l-g*o*u+a*x*u+h*o*m-a*f*m,R=t*w+i*v+s*M+r*D;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let C=1/R;return e[0]=w*C,e[1]=(x*u*r-f*m*r-x*s*d+i*m*d+f*s*p-i*u*p)*C,e[2]=(o*m*r-x*l*r+x*s*c-i*m*c-o*s*p+i*l*p)*C,e[3]=(f*l*r-o*u*r-f*s*c+i*u*c+o*s*d-i*l*d)*C,e[4]=v*C,e[5]=(h*m*r-g*u*r+g*s*d-t*m*d-h*s*p+t*u*p)*C,e[6]=(g*l*r-a*m*r-g*s*c+t*m*c+a*s*p-t*l*p)*C,e[7]=(a*u*r-h*l*r+h*s*c-t*u*c-a*s*d+t*l*d)*C,e[8]=M*C,e[9]=(g*f*r-h*x*r-g*i*d+t*x*d+h*i*p-t*f*p)*C,e[10]=(a*x*r-g*o*r+g*i*c-t*x*c-a*i*p+t*o*p)*C,e[11]=(h*o*r-a*f*r-h*i*c+t*f*c+a*i*d-t*o*d)*C,e[12]=D*C,e[13]=(h*x*s-g*f*s+g*i*u-t*x*u-h*i*m+t*f*m)*C,e[14]=(g*o*s-a*x*s-g*i*l+t*x*l+a*i*m-t*o*m)*C,e[15]=(a*f*s-h*o*s+h*i*l-t*f*l-a*i*u+t*o*u)*C,this}scale(e){let t=this.elements,i=e.x,s=e.y,r=e.z;return t[0]*=i,t[4]*=s,t[8]*=r,t[1]*=i,t[5]*=s,t[9]*=r,t[2]*=i,t[6]*=s,t[10]*=r,t[3]*=i,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,s))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),s=Math.sin(t),r=1-i,a=e.x,o=e.y,l=e.z,c=r*a,h=r*o;return this.set(c*a+i,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+i,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,s,r,a){return this.set(1,i,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,i){let s=this.elements,r=t._x,a=t._y,o=t._z,l=t._w,c=r+r,h=a+a,f=o+o,u=r*c,d=r*h,g=r*f,x=a*h,m=a*f,p=o*f,w=l*c,v=l*h,M=l*f,D=i.x,R=i.y,C=i.z;return s[0]=(1-(x+p))*D,s[1]=(d+M)*D,s[2]=(g-v)*D,s[3]=0,s[4]=(d-M)*R,s[5]=(1-(u+p))*R,s[6]=(m+w)*R,s[7]=0,s[8]=(g+v)*C,s[9]=(m-w)*C,s[10]=(1-(u+x))*C,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,i){let s=this.elements,r=Dr.set(s[0],s[1],s[2]).length(),a=Dr.set(s[4],s[5],s[6]).length(),o=Dr.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],wi.copy(this);let c=1/r,h=1/a,f=1/o;return wi.elements[0]*=c,wi.elements[1]*=c,wi.elements[2]*=c,wi.elements[4]*=h,wi.elements[5]*=h,wi.elements[6]*=h,wi.elements[8]*=f,wi.elements[9]*=f,wi.elements[10]*=f,t.setFromRotationMatrix(wi),i.x=r,i.y=a,i.z=o,this}makePerspective(e,t,i,s,r,a,o=cs){let l=this.elements,c=2*r/(t-e),h=2*r/(i-s),f=(t+e)/(t-e),u=(i+s)/(i-s),d,g;if(o===cs)d=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===Il)d=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=c,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=h,l[9]=u,l[13]=0,l[2]=0,l[6]=0,l[10]=d,l[14]=g,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,s,r,a,o=cs){let l=this.elements,c=1/(t-e),h=1/(i-s),f=1/(a-r),u=(t+e)*c,d=(i+s)*h,g,x;if(o===cs)g=(a+r)*f,x=-2*f;else if(o===Il)g=r*f,x=-1*f;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-u,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-d,l[2]=0,l[6]=0,l[10]=x,l[14]=-g,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<16;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},Dr=new P,wi=new vt,Ex=new P(0,0,0),Tx=new P(1,1,1),Ds=new P,el=new P,ii=new P,sp=new vt,rp=new Nn,Wn=class n{constructor(e=0,t=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,s=this._order){return this._x=e,this._y=t,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],f=s[2],u=s[6],d=s[10];switch(t){case"XYZ":this._y=Math.asin(Gn(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Gn(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(Gn(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Gn(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(u,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Gn(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Gn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return sp.makeRotationFromQuaternion(e),this.setFromRotationMatrix(sp,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return rp.setFromEuler(this),this.setFromQuaternion(rp,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Wn.DEFAULT_ORDER="XYZ";var eo=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Ax=0,ap=new P,Lr=new Nn,ns=new vt,tl=new P,Na=new P,Rx=new P,Cx=new Nn,op=new P(1,0,0),lp=new P(0,1,0),cp=new P(0,0,1),hp={type:"added"},Px={type:"removed"},Ur={type:"childadded",child:null},oh={type:"childremoved",child:null},ln=class n extends Os{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Ax++}),this.uuid=hs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new P,t=new Wn,i=new Nn,s=new P(1,1,1);function r(){i.setFromEuler(t,!1)}function a(){t.setFromQuaternion(i,void 0,!1)}t._onChange(r),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new vt},normalMatrix:{value:new tt}}),this.matrix=new vt,this.matrixWorld=new vt,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new eo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Lr.setFromAxisAngle(e,t),this.quaternion.multiply(Lr),this}rotateOnWorldAxis(e,t){return Lr.setFromAxisAngle(e,t),this.quaternion.premultiply(Lr),this}rotateX(e){return this.rotateOnAxis(op,e)}rotateY(e){return this.rotateOnAxis(lp,e)}rotateZ(e){return this.rotateOnAxis(cp,e)}translateOnAxis(e,t){return ap.copy(e).applyQuaternion(this.quaternion),this.position.add(ap.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(op,e)}translateY(e){return this.translateOnAxis(lp,e)}translateZ(e){return this.translateOnAxis(cp,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ns.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?tl.copy(e):tl.set(e,t,i);let s=this.parent;this.updateWorldMatrix(!0,!1),Na.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ns.lookAt(Na,tl,this.up):ns.lookAt(tl,Na,this.up),this.quaternion.setFromRotationMatrix(ns),s&&(ns.extractRotation(s.matrixWorld),Lr.setFromRotationMatrix(ns),this.quaternion.premultiply(Lr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(hp),Ur.child=e,this.dispatchEvent(Ur),Ur.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Px),oh.child=e,this.dispatchEvent(oh),oh.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ns.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ns.multiply(e.parent.matrixWorld)),e.applyMatrix4(ns),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(hp),Ur.child=e,this.dispatchEvent(Ur),Ur.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,s=this.children.length;i<s;i++){let a=this.children[i].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Na,e,Rx),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Na,Cx,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let f=l[c];r(e.shapes,f)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(e.materials,this.material[l]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(e.animations,l))}}if(t){let o=a(e.geometries),l=a(e.materials),c=a(e.textures),h=a(e.images),f=a(e.shapes),u=a(e.skeletons),d=a(e.animations),g=a(e.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),f.length>0&&(i.shapes=f),u.length>0&&(i.skeletons=u),d.length>0&&(i.animations=d),g.length>0&&(i.nodes=g)}return i.object=s,i;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let s=e.children[i];this.add(s.clone())}return this}};ln.DEFAULT_UP=new P(0,1,0);ln.DEFAULT_MATRIX_AUTO_UPDATE=!0;ln.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Ei=new P,is=new P,lh=new P,ss=new P,Nr=new P,zr=new P,up=new P,ch=new P,hh=new P,uh=new P,fh=new Et,dh=new Et,ph=new Et,os=class n{constructor(e=new P,t=new P,i=new P){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,s){s.subVectors(i,t),Ei.subVectors(e,t),s.cross(Ei);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,i,s,r){Ei.subVectors(s,t),is.subVectors(i,t),lh.subVectors(e,t);let a=Ei.dot(Ei),o=Ei.dot(is),l=Ei.dot(lh),c=is.dot(is),h=is.dot(lh),f=a*c-o*o;if(f===0)return r.set(0,0,0),null;let u=1/f,d=(c*l-o*h)*u,g=(a*h-o*l)*u;return r.set(1-d-g,g,d)}static containsPoint(e,t,i,s){return this.getBarycoord(e,t,i,s,ss)===null?!1:ss.x>=0&&ss.y>=0&&ss.x+ss.y<=1}static getInterpolation(e,t,i,s,r,a,o,l){return this.getBarycoord(e,t,i,s,ss)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ss.x),l.addScaledVector(a,ss.y),l.addScaledVector(o,ss.z),l)}static getInterpolatedAttribute(e,t,i,s,r,a){return fh.setScalar(0),dh.setScalar(0),ph.setScalar(0),fh.fromBufferAttribute(e,t),dh.fromBufferAttribute(e,i),ph.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(fh,r.x),a.addScaledVector(dh,r.y),a.addScaledVector(ph,r.z),a}static isFrontFacing(e,t,i,s){return Ei.subVectors(i,t),is.subVectors(e,t),Ei.cross(is).dot(s)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,s){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,i,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Ei.subVectors(this.c,this.b),is.subVectors(this.a,this.b),Ei.cross(is).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,s,r){return n.getInterpolation(e,this.a,this.b,this.c,t,i,s,r)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,s=this.b,r=this.c,a,o;Nr.subVectors(s,i),zr.subVectors(r,i),ch.subVectors(e,i);let l=Nr.dot(ch),c=zr.dot(ch);if(l<=0&&c<=0)return t.copy(i);hh.subVectors(e,s);let h=Nr.dot(hh),f=zr.dot(hh);if(h>=0&&f<=h)return t.copy(s);let u=l*f-h*c;if(u<=0&&l>=0&&h<=0)return a=l/(l-h),t.copy(i).addScaledVector(Nr,a);uh.subVectors(e,r);let d=Nr.dot(uh),g=zr.dot(uh);if(g>=0&&d<=g)return t.copy(r);let x=d*c-l*g;if(x<=0&&c>=0&&g<=0)return o=c/(c-g),t.copy(i).addScaledVector(zr,o);let m=h*g-d*f;if(m<=0&&f-h>=0&&d-g>=0)return up.subVectors(r,s),o=(f-h)/(f-h+(d-g)),t.copy(s).addScaledVector(up,o);let p=1/(m+x+u);return a=x*p,o=u*p,t.copy(i).addScaledVector(Nr,a).addScaledVector(zr,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},pm={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ls={h:0,s:0,l:0},nl={h:0,s:0,l:0};function mh(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}var De=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=pn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,St.toWorkingColorSpace(this,t),this}setRGB(e,t,i,s=St.workingColorSpace){return this.r=e,this.g=t,this.b=i,St.toWorkingColorSpace(this,s),this}setHSL(e,t,i,s=St.workingColorSpace){if(e=nf(e,1),t=Gn(t,0,1),i=Gn(i,0,1),t===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+t):i+t-i*t,a=2*i-r;this.r=mh(a,r,e+1/3),this.g=mh(a,r,e),this.b=mh(a,r,e-1/3)}return St.toWorkingColorSpace(this,s),this}setStyle(e,t=pn){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=pn){let i=pm[e.toLowerCase()];return i!==void 0?this.setHex(i,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=us(e.r),this.g=us(e.g),this.b=us(e.b),this}copyLinearToSRGB(e){return this.r=Jr(e.r),this.g=Jr(e.g),this.b=Jr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=pn){return St.fromWorkingColorSpace(Ln.copy(this),e),Math.round(Gn(Ln.r*255,0,255))*65536+Math.round(Gn(Ln.g*255,0,255))*256+Math.round(Gn(Ln.b*255,0,255))}getHexString(e=pn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=St.workingColorSpace){St.fromWorkingColorSpace(Ln.copy(this),t);let i=Ln.r,s=Ln.g,r=Ln.b,a=Math.max(i,s,r),o=Math.min(i,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let f=a-o;switch(c=h<=.5?f/(a+o):f/(2-a-o),a){case i:l=(s-r)/f+(s<r?6:0);break;case s:l=(r-i)/f+2;break;case r:l=(i-s)/f+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=St.workingColorSpace){return St.fromWorkingColorSpace(Ln.copy(this),t),e.r=Ln.r,e.g=Ln.g,e.b=Ln.b,e}getStyle(e=pn){St.fromWorkingColorSpace(Ln.copy(this),e);let t=Ln.r,i=Ln.g,s=Ln.b;return e!==pn?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(e,t,i){return this.getHSL(Ls),this.setHSL(Ls.h+e,Ls.s+t,Ls.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(Ls),e.getHSL(nl);let i=Ya(Ls.h,nl.h,t),s=Ya(Ls.s,nl.s,t),r=Ya(Ls.l,nl.l,t);return this.setHSL(i,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*i+r[6]*s,this.g=r[1]*t+r[4]*i+r[7]*s,this.b=r[2]*t+r[5]*i+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ln=new De;De.NAMES=pm;var Ix=0,ds=class extends Os{static get type(){return"Material"}get type(){return this.constructor.type}set type(e){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Ix++}),this.uuid=hs(),this.name="",this.blending=Zr,this.side=Fs,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Ph,this.blendDst=Ih,this.blendEquation=ar,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new De(0,0,0),this.blendAlpha=0,this.depthFunc=Qr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Zd,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Rr,this.stencilZFail=Rr,this.stencilZPass=Rr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Zr&&(i.blending=this.blending),this.side!==Fs&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==Ph&&(i.blendSrc=this.blendSrc),this.blendDst!==Ih&&(i.blendDst=this.blendDst),this.blendEquation!==ar&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Qr&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Zd&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Rr&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Rr&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Rr&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(i.textures=r),a.length>0&&(i.images=a)}return i}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let s=t.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=t[r].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},pt=class extends ds{static get type(){return"MeshBasicMaterial"}constructor(e){super(),this.isMeshBasicMaterial=!0,this.color=new De(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Wn,this.combine=ju,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}};var an=new P,il=new nt,jn=class{constructor(e,t,i=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=mu,this.updateRanges=[],this.gpuType=Vi,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[i+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)il.fromBufferAttribute(this,t),il.applyMatrix3(e),this.setXY(t,il.x,il.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)an.fromBufferAttribute(this,t),an.applyMatrix3(e),this.setXYZ(t,an.x,an.y,an.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)an.fromBufferAttribute(this,t),an.applyMatrix4(e),this.setXYZ(t,an.x,an.y,an.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)an.fromBufferAttribute(this,t),an.applyNormalMatrix(e),this.setXYZ(t,an.x,an.y,an.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)an.fromBufferAttribute(this,t),an.transformDirection(e),this.setXYZ(t,an.x,an.y,an.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Ti(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=It(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ti(t,this.array)),t}setX(e,t){return this.normalized&&(t=It(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ti(t,this.array)),t}setY(e,t){return this.normalized&&(t=It(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ti(t,this.array)),t}setZ(e,t){return this.normalized&&(t=It(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ti(t,this.array)),t}setW(e,t){return this.normalized&&(t=It(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=It(t,this.array),i=It(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,s){return e*=this.itemSize,this.normalized&&(t=It(t,this.array),i=It(i,this.array),s=It(s,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e*=this.itemSize,this.normalized&&(t=It(t,this.array),i=It(i,this.array),s=It(s,this.array),r=It(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==mu&&(e.usage=this.usage),e}};var Ul=class extends jn{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Nl=class extends jn{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Lt=class extends jn{constructor(e,t,i){super(new Float32Array(e),t,i)}},kx=0,mi=new vt,gh=new ln,Fr=new P,si=new Ci,za=new Ci,Sn=new P,En=class n extends Os{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:kx++}),this.uuid=hs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(dm(e)?Nl:Ul)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new tt().getNormalMatrix(e);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return mi.makeRotationFromQuaternion(e),this.applyMatrix4(mi),this}rotateX(e){return mi.makeRotationX(e),this.applyMatrix4(mi),this}rotateY(e){return mi.makeRotationY(e),this.applyMatrix4(mi),this}rotateZ(e){return mi.makeRotationZ(e),this.applyMatrix4(mi),this}translate(e,t,i){return mi.makeTranslation(e,t,i),this.applyMatrix4(mi),this}scale(e,t,i){return mi.makeScale(e,t,i),this.applyMatrix4(mi),this}lookAt(e){return gh.lookAt(e),gh.updateMatrix(),this.applyMatrix4(gh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Fr).negate(),this.translate(Fr.x,Fr.y,Fr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Lt(i,3))}else{for(let i=0,s=t.count;i<s;i++){let r=e[i];t.setXYZ(i,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ci);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new P(-1/0,-1/0,-1/0),new P(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,s=t.length;i<s;i++){let r=t[i];si.setFromBufferAttribute(r),this.morphTargetsRelative?(Sn.addVectors(this.boundingBox.min,si.min),this.boundingBox.expandByPoint(Sn),Sn.addVectors(this.boundingBox.max,si.max),this.boundingBox.expandByPoint(Sn)):(this.boundingBox.expandByPoint(si.min),this.boundingBox.expandByPoint(si.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Bs);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new P,1/0);return}if(e){let i=this.boundingSphere.center;if(si.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];za.setFromBufferAttribute(o),this.morphTargetsRelative?(Sn.addVectors(si.min,za.min),si.expandByPoint(Sn),Sn.addVectors(si.max,za.max),si.expandByPoint(Sn)):(si.expandByPoint(za.min),si.expandByPoint(za.max))}si.getCenter(i);let s=0;for(let r=0,a=e.count;r<a;r++)Sn.fromBufferAttribute(e,r),s=Math.max(s,i.distanceToSquared(Sn));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Sn.fromBufferAttribute(o,c),l&&(Fr.fromBufferAttribute(e,c),Sn.add(Fr)),s=Math.max(s,i.distanceToSquared(Sn))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new jn(new Float32Array(4*i.count),4));let a=this.getAttribute("tangent"),o=[],l=[];for(let I=0;I<i.count;I++)o[I]=new P,l[I]=new P;let c=new P,h=new P,f=new P,u=new nt,d=new nt,g=new nt,x=new P,m=new P;function p(I,S,y){c.fromBufferAttribute(i,I),h.fromBufferAttribute(i,S),f.fromBufferAttribute(i,y),u.fromBufferAttribute(r,I),d.fromBufferAttribute(r,S),g.fromBufferAttribute(r,y),h.sub(c),f.sub(c),d.sub(u),g.sub(u);let E=1/(d.x*g.y-g.x*d.y);isFinite(E)&&(x.copy(h).multiplyScalar(g.y).addScaledVector(f,-d.y).multiplyScalar(E),m.copy(f).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(E),o[I].add(x),o[S].add(x),o[y].add(x),l[I].add(m),l[S].add(m),l[y].add(m))}let w=this.groups;w.length===0&&(w=[{start:0,count:e.count}]);for(let I=0,S=w.length;I<S;++I){let y=w[I],E=y.start,O=y.count;for(let F=E,W=E+O;F<W;F+=3)p(e.getX(F+0),e.getX(F+1),e.getX(F+2))}let v=new P,M=new P,D=new P,R=new P;function C(I){D.fromBufferAttribute(s,I),R.copy(D);let S=o[I];v.copy(S),v.sub(D.multiplyScalar(D.dot(S))).normalize(),M.crossVectors(R,S);let E=M.dot(l[I])<0?-1:1;a.setXYZW(I,v.x,v.y,v.z,E)}for(let I=0,S=w.length;I<S;++I){let y=w[I],E=y.start,O=y.count;for(let F=E,W=E+O;F<W;F+=3)C(e.getX(F+0)),C(e.getX(F+1)),C(e.getX(F+2))}}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new jn(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let u=0,d=i.count;u<d;u++)i.setXYZ(u,0,0,0);let s=new P,r=new P,a=new P,o=new P,l=new P,c=new P,h=new P,f=new P;if(e)for(let u=0,d=e.count;u<d;u+=3){let g=e.getX(u+0),x=e.getX(u+1),m=e.getX(u+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,x),a.fromBufferAttribute(t,m),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),o.fromBufferAttribute(i,g),l.fromBufferAttribute(i,x),c.fromBufferAttribute(i,m),o.add(h),l.add(h),c.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(x,l.x,l.y,l.z),i.setXYZ(m,c.x,c.y,c.z)}else for(let u=0,d=t.count;u<d;u+=3)s.fromBufferAttribute(t,u+0),r.fromBufferAttribute(t,u+1),a.fromBufferAttribute(t,u+2),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),i.setXYZ(u+0,h.x,h.y,h.z),i.setXYZ(u+1,h.x,h.y,h.z),i.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Sn.fromBufferAttribute(e,t),Sn.normalize(),e.setXYZ(t,Sn.x,Sn.y,Sn.z)}toNonIndexed(){function e(o,l){let c=o.array,h=o.itemSize,f=o.normalized,u=new c.constructor(l.length*h),d=0,g=0;for(let x=0,m=l.length;x<m;x++){o.isInterleavedBufferAttribute?d=l[x]*o.data.stride+o.offset:d=l[x]*h;for(let p=0;p<h;p++)u[g++]=c[d++]}return new jn(u,h,f)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=e(l,i);t.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,f=c.length;h<f;h++){let u=c[h],d=e(u,i);l.push(d)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let l in i){let c=i[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let f=0,u=c.length;f<u;f++){let d=c[f];h.push(d.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone(t));let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],f=r[c];for(let u=0,d=f.length;u<d;u++)h.push(f[u].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let c=0,h=a.length;c<h;c++){let f=a[c];this.addGroup(f.start,f.count,f.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},fp=new vt,tr=new Qa,sl=new Bs,dp=new P,rl=new P,al=new P,ol=new P,xh=new P,ll=new P,pp=new P,cl=new P,Ce=class extends ln{constructor(e=new En,t=new pt){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,a=i.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){ll.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],f=r[l];h!==0&&(xh.fromBufferAttribute(f,e),a?ll.addScaledVector(xh,h):ll.addScaledVector(xh.sub(t),h))}t.add(ll)}return t}raycast(e,t){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),sl.copy(i.boundingSphere),sl.applyMatrix4(r),tr.copy(e.ray).recast(e.near),!(sl.containsPoint(tr.origin)===!1&&(tr.intersectSphere(sl,dp)===null||tr.origin.distanceToSquared(dp)>(e.far-e.near)**2))&&(fp.copy(r).invert(),tr.copy(e.ray).applyMatrix4(fp),!(i.boundingBox!==null&&tr.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,tr)))}_computeIntersections(e,t,i){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,u=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,x=u.length;g<x;g++){let m=u[g],p=a[m.materialIndex],w=Math.max(m.start,d.start),v=Math.min(o.count,Math.min(m.start+m.count,d.start+d.count));for(let M=w,D=v;M<D;M+=3){let R=o.getX(M),C=o.getX(M+1),I=o.getX(M+2);s=hl(this,p,e,i,c,h,f,R,C,I),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(o.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let w=o.getX(m),v=o.getX(m+1),M=o.getX(m+2);s=hl(this,a,e,i,c,h,f,w,v,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,x=u.length;g<x;g++){let m=u[g],p=a[m.materialIndex],w=Math.max(m.start,d.start),v=Math.min(l.count,Math.min(m.start+m.count,d.start+d.count));for(let M=w,D=v;M<D;M+=3){let R=M,C=M+1,I=M+2;s=hl(this,p,e,i,c,h,f,R,C,I),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(l.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let w=m,v=m+1,M=m+2;s=hl(this,a,e,i,c,h,f,w,v,M),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};function Dx(n,e,t,i,s,r,a,o){let l;if(e.side===wn?l=i.intersectTriangle(a,r,s,!0,o):l=i.intersectTriangle(s,r,a,e.side===Fs,o),l===null)return null;cl.copy(o),cl.applyMatrix4(n.matrixWorld);let c=t.ray.origin.distanceTo(cl);return c<t.near||c>t.far?null:{distance:c,point:cl.clone(),object:n}}function hl(n,e,t,i,s,r,a,o,l,c){n.getVertexPosition(o,rl),n.getVertexPosition(l,al),n.getVertexPosition(c,ol);let h=Dx(n,e,t,i,rl,al,ol,pp);if(h){let f=new P;os.getBarycoord(pp,rl,al,ol,f),s&&(h.uv=os.getInterpolatedAttribute(s,o,l,c,f,new nt)),r&&(h.uv1=os.getInterpolatedAttribute(r,o,l,c,f,new nt)),a&&(h.normal=os.getInterpolatedAttribute(a,o,l,c,f,new P),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let u={a:o,b:l,c,normal:new P,materialIndex:0};os.getNormal(rl,al,ol,u.normal),h.face=u,h.barycoord=f}return h}var Qe=class n extends En{constructor(e=1,t=1,i=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],f=[],u=0,d=0;g("z","y","x",-1,-1,i,t,e,a,r,0),g("z","y","x",1,-1,i,t,-e,a,r,1),g("x","z","y",1,1,e,i,t,s,a,2),g("x","z","y",1,-1,e,i,-t,s,a,3),g("x","y","z",1,-1,e,t,i,s,r,4),g("x","y","z",-1,-1,e,t,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new Lt(c,3)),this.setAttribute("normal",new Lt(h,3)),this.setAttribute("uv",new Lt(f,2));function g(x,m,p,w,v,M,D,R,C,I,S){let y=M/C,E=D/I,O=M/2,F=D/2,W=R/2,j=C+1,q=I+1,ae=0,Y=0,_e=new P;for(let Ae=0;Ae<q;Ae++){let Ve=Ae*E-F;for(let ft=0;ft<j;ft++){let Nt=ft*y-O;_e[x]=Nt*w,_e[m]=Ve*v,_e[p]=W,c.push(_e.x,_e.y,_e.z),_e[x]=0,_e[m]=0,_e[p]=R>0?1:-1,h.push(_e.x,_e.y,_e.z),f.push(ft/C),f.push(1-Ae/I),ae+=1}}for(let Ae=0;Ae<I;Ae++)for(let Ve=0;Ve<C;Ve++){let ft=u+Ve+j*Ae,Nt=u+Ve+j*(Ae+1),Q=u+(Ve+1)+j*(Ae+1),ue=u+(Ve+1)+j*Ae;l.push(ft,Nt,ue),l.push(Nt,Q,ue),Y+=6}o.addGroup(d,Y,S),d+=Y,u+=ae}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};function sa(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let s=n[t][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=s.clone():Array.isArray(s)?e[t][i]=s.slice():e[t][i]=s}}return e}function Vn(n){let e={};for(let t=0;t<n.length;t++){let i=sa(n[t]);for(let s in i)e[s]=i[s]}return e}function Lx(n){let e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function mm(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:St.workingColorSpace}var Ux={clone:sa,merge:Vn},Nx=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,zx=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ri=class extends ds{static get type(){return"ShaderMaterial"}constructor(e){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Nx,this.fragmentShader=zx,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=sa(e.uniforms),this.uniformsGroups=Lx(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}},zl=class extends ln{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new vt,this.projectionMatrix=new vt,this.projectionMatrixInverse=new vt,this.coordinateSystem=cs}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Us=new P,mp=new nt,gp=new nt,Un=class extends zl{constructor(e=50,t=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=$a*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Kr*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return $a*2*Math.atan(Math.tan(Kr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Us.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Us.x,Us.y).multiplyScalar(-e/Us.z),Us.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Us.x,Us.y).multiplyScalar(-e/Us.z)}getViewSize(e,t){return this.getViewBounds(e,mp,gp),t.subVectors(gp,mp)}setViewOffset(e,t,i,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Kr*.5*this.fov)/this.zoom,i=2*t,s=this.aspect*i,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,t-=a.offsetY*i/c,s*=a.width/l,i*=a.height/c}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-i,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Or=-90,Br=1,yu=class extends ln{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Un(Or,Br,e,t);s.layers=this.layers,this.add(s);let r=new Un(Or,Br,e,t);r.layers=this.layers,this.add(r);let a=new Un(Or,Br,e,t);a.layers=this.layers,this.add(a);let o=new Un(Or,Br,e,t);o.layers=this.layers,this.add(o);let l=new Un(Or,Br,e,t);l.layers=this.layers,this.add(l);let c=new Un(Or,Br,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,s,r,a,o,l]=t;for(let c of t)this.remove(c);if(e===cs)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===Il)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,f=e.getRenderTarget(),u=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let x=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,e.setRenderTarget(i,0,s),e.render(t,r),e.setRenderTarget(i,1,s),e.render(t,a),e.setRenderTarget(i,2,s),e.render(t,o),e.setRenderTarget(i,3,s),e.render(t,l),e.setRenderTarget(i,4,s),e.render(t,c),i.texture.generateMipmaps=x,e.setRenderTarget(i,5,s),e.render(t,h),e.setRenderTarget(f,u,d),e.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},Fl=class extends Kn{constructor(e,t,i,s,r,a,o,l,c,h){e=e!==void 0?e:[],t=t!==void 0?t:ea,super(e,t,i,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},vu=class extends fs{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},s=[i,i,i,i,i,i];this.texture=new Fl(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Hi}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Qe(5,5,5),r=new ri({name:"CubemapFromEquirect",uniforms:sa(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:wn,blending:Ns});r.uniforms.tEquirect.value=t;let a=new Ce(s,r),o=t.minFilter;return t.minFilter===ls&&(t.minFilter=Hi),new yu(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t,i,s){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,i,s);e.setRenderTarget(r)}},_h=new P,Fx=new P,Ox=new tt,as=class{constructor(e=new P(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,s){return this.normal.set(e,t,i),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let s=_h.subVectors(i,t).cross(Fx.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){let i=e.delta(_h),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let r=-(e.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:t.copy(e.start).addScaledVector(i,r)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||Ox.getNormalMatrix(e),s=this.coplanarPoint(_h).applyMatrix4(e),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},nr=new Bs,ul=new P,to=class{constructor(e=new as,t=new as,i=new as,s=new as,r=new as,a=new as){this.planes=[e,t,i,s,r,a]}set(e,t,i,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=cs){let i=this.planes,s=e.elements,r=s[0],a=s[1],o=s[2],l=s[3],c=s[4],h=s[5],f=s[6],u=s[7],d=s[8],g=s[9],x=s[10],m=s[11],p=s[12],w=s[13],v=s[14],M=s[15];if(i[0].setComponents(l-r,u-c,m-d,M-p).normalize(),i[1].setComponents(l+r,u+c,m+d,M+p).normalize(),i[2].setComponents(l+a,u+h,m+g,M+w).normalize(),i[3].setComponents(l-a,u-h,m-g,M-w).normalize(),i[4].setComponents(l-o,u-f,m-x,M-v).normalize(),t===cs)i[5].setComponents(l+o,u+f,m+x,M+v).normalize();else if(t===Il)i[5].setComponents(o,f,x,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),nr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),nr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(nr)}intersectsSprite(e){return nr.center.set(0,0,0),nr.radius=.7071067811865476,nr.applyMatrix4(e.matrixWorld),this.intersectsSphere(nr)}intersectsSphere(e){let t=this.planes,i=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let s=t[i];if(ul.x=s.normal.x>0?e.max.x:e.min.x,ul.y=s.normal.y>0?e.max.y:e.min.y,ul.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(ul)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};function gm(){let n=null,e=!1,t=null,i=null;function s(r,a){t(r,a),i=n.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(i=n.requestAnimationFrame(s),e=!0)},stop:function(){n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){n=r}}}function Bx(n){let e=new WeakMap;function t(o,l){let c=o.array,h=o.usage,f=c.byteLength,u=n.createBuffer();n.bindBuffer(l,u),n.bufferData(l,c,h),o.onUploadCallback();let d;if(c instanceof Float32Array)d=n.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?d=n.HALF_FLOAT:d=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)d=n.SHORT;else if(c instanceof Uint32Array)d=n.UNSIGNED_INT;else if(c instanceof Int32Array)d=n.INT;else if(c instanceof Int8Array)d=n.BYTE;else if(c instanceof Uint8Array)d=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)d=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:d,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:f}}function i(o,l,c){let h=l.array,f=l.updateRanges;if(n.bindBuffer(c,o),f.length===0)n.bufferSubData(c,0,h);else{f.sort((d,g)=>d.start-g.start);let u=0;for(let d=1;d<f.length;d++){let g=f[u],x=f[d];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++u,f[u]=x)}f.length=u+1;for(let d=0,g=f.length;d<g;d++){let x=f[d];n.bufferSubData(c,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=e.get(o);l&&(n.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=e.get(o);if(c===void 0)e.set(o,t(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var ai=class n extends En{constructor(e=1,t=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(i),l=Math.floor(s),c=o+1,h=l+1,f=e/o,u=t/l,d=[],g=[],x=[],m=[];for(let p=0;p<h;p++){let w=p*u-a;for(let v=0;v<c;v++){let M=v*f-r;g.push(M,-w,0),x.push(0,0,1),m.push(v/o),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let w=0;w<o;w++){let v=w+c*p,M=w+c*(p+1),D=w+1+c*(p+1),R=w+1+c*p;d.push(v,M,R),d.push(M,D,R)}this.setIndex(d),this.setAttribute("position",new Lt(g,3)),this.setAttribute("normal",new Lt(x,3)),this.setAttribute("uv",new Lt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},Hx=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Vx=`#ifdef USE_ALPHAHASH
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
#endif`,Gx=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Wx=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Xx=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,qx=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Yx=`#ifdef USE_AOMAP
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
#endif`,Zx=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,jx=`#ifdef USE_BATCHING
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
#endif`,Kx=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Jx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,$x=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Qx=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,e_=`#ifdef USE_IRIDESCENCE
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
#endif`,t_=`#ifdef USE_BUMPMAP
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
#endif`,n_=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,i_=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,s_=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,r_=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,a_=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,o_=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,l_=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,c_=`#if defined( USE_COLOR_ALPHA )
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
#endif`,h_=`#define PI 3.141592653589793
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
} // validated`,u_=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,f_=`vec3 transformedNormal = objectNormal;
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
#endif`,d_=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,p_=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,m_=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,g_=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,x_="gl_FragColor = linearToOutputTexel( gl_FragColor );",__=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,y_=`#ifdef USE_ENVMAP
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
#endif`,v_=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,M_=`#ifdef USE_ENVMAP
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
#endif`,b_=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,S_=`#ifdef USE_ENVMAP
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
#endif`,w_=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,E_=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,T_=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,A_=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,R_=`#ifdef USE_GRADIENTMAP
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
}`,C_=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,P_=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,I_=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,k_=`uniform bool receiveShadow;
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
#endif`,D_=`#ifdef USE_ENVMAP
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
#endif`,L_=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,U_=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,N_=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,z_=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,F_=`PhysicalMaterial material;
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
#endif`,O_=`struct PhysicalMaterial {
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
}`,B_=`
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
#endif`,H_=`#if defined( RE_IndirectDiffuse )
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
#endif`,V_=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,G_=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,W_=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,X_=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,q_=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Y_=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Z_=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,j_=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,K_=`#if defined( USE_POINTS_UV )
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
#endif`,J_=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,$_=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Q_=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ey=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ty=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ny=`#ifdef USE_MORPHTARGETS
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
#endif`,iy=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,sy=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,ry=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,ay=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,oy=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ly=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,cy=`#ifdef USE_NORMALMAP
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
#endif`,hy=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,uy=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,fy=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,dy=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,py=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,my=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,gy=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,xy=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,_y=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,yy=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,vy=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,My=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,by=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Sy=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,wy=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Ey=`float getShadowMask() {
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
}`,Ty=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Ay=`#ifdef USE_SKINNING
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
#endif`,Ry=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Cy=`#ifdef USE_SKINNING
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
#endif`,Py=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Iy=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,ky=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Dy=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Ly=`#ifdef USE_TRANSMISSION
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
#endif`,Uy=`#ifdef USE_TRANSMISSION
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
#endif`,Ny=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,zy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Fy=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Oy=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,By=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Hy=`uniform sampler2D t2D;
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
}`,Vy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Gy=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Wy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Xy=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,qy=`#include <common>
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
}`,Yy=`#if DEPTH_PACKING == 3200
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
}`,Zy=`#define DISTANCE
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
}`,jy=`#define DISTANCE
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
}`,Ky=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Jy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,$y=`uniform float scale;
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
}`,Qy=`uniform vec3 diffuse;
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
}`,ev=`#include <common>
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
}`,tv=`uniform vec3 diffuse;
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
}`,nv=`#define LAMBERT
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
}`,iv=`#define LAMBERT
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
}`,sv=`#define MATCAP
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
}`,rv=`#define MATCAP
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
}`,av=`#define NORMAL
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
}`,ov=`#define NORMAL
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
}`,lv=`#define PHONG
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
}`,cv=`#define PHONG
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
}`,hv=`#define STANDARD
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
}`,uv=`#define STANDARD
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
}`,fv=`#define TOON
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
}`,dv=`#define TOON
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
}`,pv=`uniform float size;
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
}`,mv=`uniform vec3 diffuse;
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
}`,gv=`#include <common>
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
}`,xv=`uniform vec3 color;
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
}`,_v=`uniform float rotation;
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
}`,yv=`uniform vec3 diffuse;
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
}`,ct={alphahash_fragment:Hx,alphahash_pars_fragment:Vx,alphamap_fragment:Gx,alphamap_pars_fragment:Wx,alphatest_fragment:Xx,alphatest_pars_fragment:qx,aomap_fragment:Yx,aomap_pars_fragment:Zx,batching_pars_vertex:jx,batching_vertex:Kx,begin_vertex:Jx,beginnormal_vertex:$x,bsdfs:Qx,iridescence_fragment:e_,bumpmap_pars_fragment:t_,clipping_planes_fragment:n_,clipping_planes_pars_fragment:i_,clipping_planes_pars_vertex:s_,clipping_planes_vertex:r_,color_fragment:a_,color_pars_fragment:o_,color_pars_vertex:l_,color_vertex:c_,common:h_,cube_uv_reflection_fragment:u_,defaultnormal_vertex:f_,displacementmap_pars_vertex:d_,displacementmap_vertex:p_,emissivemap_fragment:m_,emissivemap_pars_fragment:g_,colorspace_fragment:x_,colorspace_pars_fragment:__,envmap_fragment:y_,envmap_common_pars_fragment:v_,envmap_pars_fragment:M_,envmap_pars_vertex:b_,envmap_physical_pars_fragment:D_,envmap_vertex:S_,fog_vertex:w_,fog_pars_vertex:E_,fog_fragment:T_,fog_pars_fragment:A_,gradientmap_pars_fragment:R_,lightmap_pars_fragment:C_,lights_lambert_fragment:P_,lights_lambert_pars_fragment:I_,lights_pars_begin:k_,lights_toon_fragment:L_,lights_toon_pars_fragment:U_,lights_phong_fragment:N_,lights_phong_pars_fragment:z_,lights_physical_fragment:F_,lights_physical_pars_fragment:O_,lights_fragment_begin:B_,lights_fragment_maps:H_,lights_fragment_end:V_,logdepthbuf_fragment:G_,logdepthbuf_pars_fragment:W_,logdepthbuf_pars_vertex:X_,logdepthbuf_vertex:q_,map_fragment:Y_,map_pars_fragment:Z_,map_particle_fragment:j_,map_particle_pars_fragment:K_,metalnessmap_fragment:J_,metalnessmap_pars_fragment:$_,morphinstance_vertex:Q_,morphcolor_vertex:ey,morphnormal_vertex:ty,morphtarget_pars_vertex:ny,morphtarget_vertex:iy,normal_fragment_begin:sy,normal_fragment_maps:ry,normal_pars_fragment:ay,normal_pars_vertex:oy,normal_vertex:ly,normalmap_pars_fragment:cy,clearcoat_normal_fragment_begin:hy,clearcoat_normal_fragment_maps:uy,clearcoat_pars_fragment:fy,iridescence_pars_fragment:dy,opaque_fragment:py,packing:my,premultiplied_alpha_fragment:gy,project_vertex:xy,dithering_fragment:_y,dithering_pars_fragment:yy,roughnessmap_fragment:vy,roughnessmap_pars_fragment:My,shadowmap_pars_fragment:by,shadowmap_pars_vertex:Sy,shadowmap_vertex:wy,shadowmask_pars_fragment:Ey,skinbase_vertex:Ty,skinning_pars_vertex:Ay,skinning_vertex:Ry,skinnormal_vertex:Cy,specularmap_fragment:Py,specularmap_pars_fragment:Iy,tonemapping_fragment:ky,tonemapping_pars_fragment:Dy,transmission_fragment:Ly,transmission_pars_fragment:Uy,uv_pars_fragment:Ny,uv_pars_vertex:zy,uv_vertex:Fy,worldpos_vertex:Oy,background_vert:By,background_frag:Hy,backgroundCube_vert:Vy,backgroundCube_frag:Gy,cube_vert:Wy,cube_frag:Xy,depth_vert:qy,depth_frag:Yy,distanceRGBA_vert:Zy,distanceRGBA_frag:jy,equirect_vert:Ky,equirect_frag:Jy,linedashed_vert:$y,linedashed_frag:Qy,meshbasic_vert:ev,meshbasic_frag:tv,meshlambert_vert:nv,meshlambert_frag:iv,meshmatcap_vert:sv,meshmatcap_frag:rv,meshnormal_vert:av,meshnormal_frag:ov,meshphong_vert:lv,meshphong_frag:cv,meshphysical_vert:hv,meshphysical_frag:uv,meshtoon_vert:fv,meshtoon_frag:dv,points_vert:pv,points_frag:mv,shadow_vert:gv,shadow_frag:xv,sprite_vert:_v,sprite_frag:yv},de={common:{diffuse:{value:new De(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new tt},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new tt}},envmap:{envMap:{value:null},envMapRotation:{value:new tt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new tt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new tt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new tt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new tt},normalScale:{value:new nt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new tt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new tt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new tt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new tt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new De(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new De(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0},uvTransform:{value:new tt}},sprite:{diffuse:{value:new De(16777215)},opacity:{value:1},center:{value:new nt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new tt},alphaMap:{value:null},alphaMapTransform:{value:new tt},alphaTest:{value:0}}},Oi={basic:{uniforms:Vn([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.fog]),vertexShader:ct.meshbasic_vert,fragmentShader:ct.meshbasic_frag},lambert:{uniforms:Vn([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.fog,de.lights,{emissive:{value:new De(0)}}]),vertexShader:ct.meshlambert_vert,fragmentShader:ct.meshlambert_frag},phong:{uniforms:Vn([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.fog,de.lights,{emissive:{value:new De(0)},specular:{value:new De(1118481)},shininess:{value:30}}]),vertexShader:ct.meshphong_vert,fragmentShader:ct.meshphong_frag},standard:{uniforms:Vn([de.common,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.roughnessmap,de.metalnessmap,de.fog,de.lights,{emissive:{value:new De(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag},toon:{uniforms:Vn([de.common,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.gradientmap,de.fog,de.lights,{emissive:{value:new De(0)}}]),vertexShader:ct.meshtoon_vert,fragmentShader:ct.meshtoon_frag},matcap:{uniforms:Vn([de.common,de.bumpmap,de.normalmap,de.displacementmap,de.fog,{matcap:{value:null}}]),vertexShader:ct.meshmatcap_vert,fragmentShader:ct.meshmatcap_frag},points:{uniforms:Vn([de.points,de.fog]),vertexShader:ct.points_vert,fragmentShader:ct.points_frag},dashed:{uniforms:Vn([de.common,de.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ct.linedashed_vert,fragmentShader:ct.linedashed_frag},depth:{uniforms:Vn([de.common,de.displacementmap]),vertexShader:ct.depth_vert,fragmentShader:ct.depth_frag},normal:{uniforms:Vn([de.common,de.bumpmap,de.normalmap,de.displacementmap,{opacity:{value:1}}]),vertexShader:ct.meshnormal_vert,fragmentShader:ct.meshnormal_frag},sprite:{uniforms:Vn([de.sprite,de.fog]),vertexShader:ct.sprite_vert,fragmentShader:ct.sprite_frag},background:{uniforms:{uvTransform:{value:new tt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ct.background_vert,fragmentShader:ct.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new tt}},vertexShader:ct.backgroundCube_vert,fragmentShader:ct.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ct.cube_vert,fragmentShader:ct.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ct.equirect_vert,fragmentShader:ct.equirect_frag},distanceRGBA:{uniforms:Vn([de.common,de.displacementmap,{referencePosition:{value:new P},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ct.distanceRGBA_vert,fragmentShader:ct.distanceRGBA_frag},shadow:{uniforms:Vn([de.lights,de.fog,{color:{value:new De(0)},opacity:{value:1}}]),vertexShader:ct.shadow_vert,fragmentShader:ct.shadow_frag}};Oi.physical={uniforms:Vn([Oi.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new tt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new tt},clearcoatNormalScale:{value:new nt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new tt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new tt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new tt},sheen:{value:0},sheenColor:{value:new De(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new tt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new tt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new tt},transmissionSamplerSize:{value:new nt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new tt},attenuationDistance:{value:0},attenuationColor:{value:new De(0)},specularColor:{value:new De(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new tt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new tt},anisotropyVector:{value:new nt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new tt}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag};var fl={r:0,b:0,g:0},ir=new Wn,vv=new vt;function Mv(n,e,t,i,s,r,a){let o=new De(0),l=r===!0?0:1,c,h,f=null,u=0,d=null;function g(w){let v=w.isScene===!0?w.background:null;return v&&v.isTexture&&(v=(w.backgroundBlurriness>0?t:e).get(v)),v}function x(w){let v=!1,M=g(w);M===null?p(o,l):M&&M.isColor&&(p(M,1),v=!0);let D=n.xr.getEnvironmentBlendMode();D==="additive"?i.buffers.color.setClear(0,0,0,1,a):D==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,a),(n.autoClear||v)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function m(w,v){let M=g(v);M&&(M.isCubeTexture||M.mapping===nc)?(h===void 0&&(h=new Ce(new Qe(1,1,1),new ri({name:"BackgroundCubeMaterial",uniforms:sa(Oi.backgroundCube.uniforms),vertexShader:Oi.backgroundCube.vertexShader,fragmentShader:Oi.backgroundCube.fragmentShader,side:wn,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(D,R,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),ir.copy(v.backgroundRotation),ir.x*=-1,ir.y*=-1,ir.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(ir.y*=-1,ir.z*=-1),h.material.uniforms.envMap.value=M,h.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(vv.makeRotationFromEuler(ir)),h.material.toneMapped=St.getTransfer(M.colorSpace)!==Dt,(f!==M||u!==M.version||d!==n.toneMapping)&&(h.material.needsUpdate=!0,f=M,u=M.version,d=n.toneMapping),h.layers.enableAll(),w.unshift(h,h.geometry,h.material,0,0,null)):M&&M.isTexture&&(c===void 0&&(c=new Ce(new ai(2,2),new ri({name:"BackgroundMaterial",uniforms:sa(Oi.background.uniforms),vertexShader:Oi.background.vertexShader,fragmentShader:Oi.background.fragmentShader,side:Fs,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=M,c.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,c.material.toneMapped=St.getTransfer(M.colorSpace)!==Dt,M.matrixAutoUpdate===!0&&M.updateMatrix(),c.material.uniforms.uvTransform.value.copy(M.matrix),(f!==M||u!==M.version||d!==n.toneMapping)&&(c.material.needsUpdate=!0,f=M,u=M.version,d=n.toneMapping),c.layers.enableAll(),w.unshift(c,c.geometry,c.material,0,0,null))}function p(w,v){w.getRGB(fl,mm(n)),i.buffers.color.setClear(fl.r,fl.g,fl.b,v,a)}return{getClearColor:function(){return o},setClearColor:function(w,v=1){o.set(w),l=v,p(o,l)},getClearAlpha:function(){return l},setClearAlpha:function(w){l=w,p(o,l)},render:x,addToRenderList:m}}function bv(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=u(null),r=s,a=!1;function o(y,E,O,F,W){let j=!1,q=f(F,O,E);r!==q&&(r=q,c(r.object)),j=d(y,F,O,W),j&&g(y,F,O,W),W!==null&&e.update(W,n.ELEMENT_ARRAY_BUFFER),(j||a)&&(a=!1,M(y,E,O,F),W!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(W).buffer))}function l(){return n.createVertexArray()}function c(y){return n.bindVertexArray(y)}function h(y){return n.deleteVertexArray(y)}function f(y,E,O){let F=O.wireframe===!0,W=i[y.id];W===void 0&&(W={},i[y.id]=W);let j=W[E.id];j===void 0&&(j={},W[E.id]=j);let q=j[F];return q===void 0&&(q=u(l()),j[F]=q),q}function u(y){let E=[],O=[],F=[];for(let W=0;W<t;W++)E[W]=0,O[W]=0,F[W]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:E,enabledAttributes:O,attributeDivisors:F,object:y,attributes:{},index:null}}function d(y,E,O,F){let W=r.attributes,j=E.attributes,q=0,ae=O.getAttributes();for(let Y in ae)if(ae[Y].location>=0){let Ae=W[Y],Ve=j[Y];if(Ve===void 0&&(Y==="instanceMatrix"&&y.instanceMatrix&&(Ve=y.instanceMatrix),Y==="instanceColor"&&y.instanceColor&&(Ve=y.instanceColor)),Ae===void 0||Ae.attribute!==Ve||Ve&&Ae.data!==Ve.data)return!0;q++}return r.attributesNum!==q||r.index!==F}function g(y,E,O,F){let W={},j=E.attributes,q=0,ae=O.getAttributes();for(let Y in ae)if(ae[Y].location>=0){let Ae=j[Y];Ae===void 0&&(Y==="instanceMatrix"&&y.instanceMatrix&&(Ae=y.instanceMatrix),Y==="instanceColor"&&y.instanceColor&&(Ae=y.instanceColor));let Ve={};Ve.attribute=Ae,Ae&&Ae.data&&(Ve.data=Ae.data),W[Y]=Ve,q++}r.attributes=W,r.attributesNum=q,r.index=F}function x(){let y=r.newAttributes;for(let E=0,O=y.length;E<O;E++)y[E]=0}function m(y){p(y,0)}function p(y,E){let O=r.newAttributes,F=r.enabledAttributes,W=r.attributeDivisors;O[y]=1,F[y]===0&&(n.enableVertexAttribArray(y),F[y]=1),W[y]!==E&&(n.vertexAttribDivisor(y,E),W[y]=E)}function w(){let y=r.newAttributes,E=r.enabledAttributes;for(let O=0,F=E.length;O<F;O++)E[O]!==y[O]&&(n.disableVertexAttribArray(O),E[O]=0)}function v(y,E,O,F,W,j,q){q===!0?n.vertexAttribIPointer(y,E,O,W,j):n.vertexAttribPointer(y,E,O,F,W,j)}function M(y,E,O,F){x();let W=F.attributes,j=O.getAttributes(),q=E.defaultAttributeValues;for(let ae in j){let Y=j[ae];if(Y.location>=0){let _e=W[ae];if(_e===void 0&&(ae==="instanceMatrix"&&y.instanceMatrix&&(_e=y.instanceMatrix),ae==="instanceColor"&&y.instanceColor&&(_e=y.instanceColor)),_e!==void 0){let Ae=_e.normalized,Ve=_e.itemSize,ft=e.get(_e);if(ft===void 0)continue;let Nt=ft.buffer,Q=ft.type,ue=ft.bytesPerElement,Fe=Q===n.INT||Q===n.UNSIGNED_INT||_e.gpuType===Ku;if(_e.isInterleavedBufferAttribute){let ye=_e.data,Ze=ye.stride,st=_e.offset;if(ye.isInstancedInterleavedBuffer){for(let dt=0;dt<Y.locationSize;dt++)p(Y.location+dt,ye.meshPerAttribute);y.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=ye.meshPerAttribute*ye.count)}else for(let dt=0;dt<Y.locationSize;dt++)m(Y.location+dt);n.bindBuffer(n.ARRAY_BUFFER,Nt);for(let dt=0;dt<Y.locationSize;dt++)v(Y.location+dt,Ve/Y.locationSize,Q,Ae,Ze*ue,(st+Ve/Y.locationSize*dt)*ue,Fe)}else{if(_e.isInstancedBufferAttribute){for(let ye=0;ye<Y.locationSize;ye++)p(Y.location+ye,_e.meshPerAttribute);y.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=_e.meshPerAttribute*_e.count)}else for(let ye=0;ye<Y.locationSize;ye++)m(Y.location+ye);n.bindBuffer(n.ARRAY_BUFFER,Nt);for(let ye=0;ye<Y.locationSize;ye++)v(Y.location+ye,Ve/Y.locationSize,Q,Ae,Ve*ue,Ve/Y.locationSize*ye*ue,Fe)}}else if(q!==void 0){let Ae=q[ae];if(Ae!==void 0)switch(Ae.length){case 2:n.vertexAttrib2fv(Y.location,Ae);break;case 3:n.vertexAttrib3fv(Y.location,Ae);break;case 4:n.vertexAttrib4fv(Y.location,Ae);break;default:n.vertexAttrib1fv(Y.location,Ae)}}}}w()}function D(){I();for(let y in i){let E=i[y];for(let O in E){let F=E[O];for(let W in F)h(F[W].object),delete F[W];delete E[O]}delete i[y]}}function R(y){if(i[y.id]===void 0)return;let E=i[y.id];for(let O in E){let F=E[O];for(let W in F)h(F[W].object),delete F[W];delete E[O]}delete i[y.id]}function C(y){for(let E in i){let O=i[E];if(O[y.id]===void 0)continue;let F=O[y.id];for(let W in F)h(F[W].object),delete F[W];delete O[y.id]}}function I(){S(),a=!0,r!==s&&(r=s,c(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:I,resetDefaultState:S,dispose:D,releaseStatesOfGeometry:R,releaseStatesOfProgram:C,initAttributes:x,enableAttribute:m,disableUnusedAttributes:w}}function Sv(n,e,t){let i;function s(c){i=c}function r(c,h){n.drawArrays(i,c,h),t.update(h,i,1)}function a(c,h,f){f!==0&&(n.drawArraysInstanced(i,c,h,f),t.update(h,i,f))}function o(c,h,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,h,0,f);let d=0;for(let g=0;g<f;g++)d+=h[g];t.update(d,i,1)}function l(c,h,f,u){if(f===0)return;let d=e.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<c.length;g++)a(c[g],h[g],u[g]);else{d.multiDrawArraysInstancedWEBGL(i,c,0,h,0,u,0,f);let g=0;for(let x=0;x<f;x++)g+=h[x]*u[x];t.update(g,i,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function wv(n,e,t,i){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let C=e.get("EXT_texture_filter_anisotropic");s=n.getParameter(C.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(C){return!(C!==Ai&&i.convert(C)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(C){let I=C===lo&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(C!==Ri&&i.convert(C)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&C!==Vi&&!I)}function l(C){if(C==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";C="mediump"}return C==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let f=t.logarithmicDepthBuffer===!0,u=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),d=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),g=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=n.getParameter(n.MAX_TEXTURE_SIZE),m=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),p=n.getParameter(n.MAX_VERTEX_ATTRIBS),w=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),v=n.getParameter(n.MAX_VARYING_VECTORS),M=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),D=g>0,R=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:f,reverseDepthBuffer:u,maxTextures:d,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:w,maxVaryings:v,maxFragmentUniforms:M,vertexTextures:D,maxSamples:R}}function Ev(n){let e=this,t=null,i=0,s=!1,r=!1,a=new as,o=new tt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,u){let d=f.length!==0||u||i!==0||s;return s=u,i=f.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,u){t=h(f,u,0)},this.setState=function(f,u,d){let g=f.clippingPlanes,x=f.clipIntersection,m=f.clipShadows,p=n.get(f);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let w=r?0:i,v=w*4,M=p.clippingState||null;l.value=M,M=h(g,u,v,d);for(let D=0;D!==v;++D)M[D]=t[D];p.clippingState=M,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=w}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function h(f,u,d,g){let x=f!==null?f.length:0,m=null;if(x!==0){if(m=l.value,g!==!0||m===null){let p=d+x*4,w=u.matrixWorldInverse;o.getNormalMatrix(w),(m===null||m.length<p)&&(m=new Float32Array(p));for(let v=0,M=d;v!==x;++v,M+=4)a.copy(f[v]).applyMatrix4(w,o),a.normal.toArray(m,M),m[M+3]=a.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=x,e.numIntersection=0,m}}function Tv(n){let e=new WeakMap;function t(a,o){return o===Oh?a.mapping=ea:o===Bh&&(a.mapping=ta),a}function i(a){if(a&&a.isTexture){let o=a.mapping;if(o===Oh||o===Bh)if(e.has(a)){let l=e.get(a).texture;return t(l,a.mapping)}else{let l=a.image;if(l&&l.height>0){let c=new vu(l.height);return c.fromEquirectangularTexture(n,a),e.set(a,c),a.addEventListener("dispose",s),t(c.texture,a.mapping)}else return null}}return a}function s(a){let o=a.target;o.removeEventListener("dispose",s);let l=e.get(o);l!==void 0&&(e.delete(o),l.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}var Ol=class extends zl{constructor(e=-1,t=1,i=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-e,a=i+e,o=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Yr=4,xp=[.125,.215,.35,.446,.526,.582],or=20,yh=new Ol,_p=new De,vh=null,Mh=0,bh=0,Sh=!1,rr=(1+Math.sqrt(5))/2,Hr=1/rr,yp=[new P(-rr,Hr,0),new P(rr,Hr,0),new P(-Hr,0,rr),new P(Hr,0,rr),new P(0,rr,-Hr),new P(0,rr,Hr),new P(-1,1,-1),new P(1,1,-1),new P(-1,1,1),new P(1,1,1)],Bl=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,i=.1,s=100){vh=this._renderer.getRenderTarget(),Mh=this._renderer.getActiveCubeFace(),bh=this._renderer.getActiveMipmapLevel(),Sh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(e,i,s,r),t>0&&this._blur(r,0,0,t),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=bp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Mp(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(vh,Mh,bh),this._renderer.xr.enabled=Sh,e.scissorTest=!1,dl(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===ea||e.mapping===ta?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),vh=this._renderer.getRenderTarget(),Mh=this._renderer.getActiveCubeFace(),bh=this._renderer.getActiveMipmapLevel(),Sh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Hi,minFilter:Hi,generateMipmaps:!1,type:lo,format:Ai,colorSpace:ca,depthBuffer:!1},s=vp(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=vp(e,t,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Av(r)),this._blurMaterial=Rv(r,e,t)}return s}_compileMaterial(e){let t=new Ce(this._lodPlanes[0],e);this._renderer.compile(t,yh)}_sceneToCubeUV(e,t,i,s){let o=new Un(90,1,t,i),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,f=h.autoClear,u=h.toneMapping;h.getClearColor(_p),h.toneMapping=zs,h.autoClear=!1;let d=new pt({name:"PMREM.Background",side:wn,depthWrite:!1,depthTest:!1}),g=new Ce(new Qe,d),x=!1,m=e.background;m?m.isColor&&(d.color.copy(m),e.background=null,x=!0):(d.color.copy(_p),x=!0);for(let p=0;p<6;p++){let w=p%3;w===0?(o.up.set(0,l[p],0),o.lookAt(c[p],0,0)):w===1?(o.up.set(0,0,l[p]),o.lookAt(0,c[p],0)):(o.up.set(0,l[p],0),o.lookAt(0,0,c[p]));let v=this._cubeSize;dl(s,w*v,p>2?v:0,v,v),h.setRenderTarget(s),x&&h.render(g,o),h.render(e,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=u,h.autoClear=f,e.background=m}_textureToCubeUV(e,t){let i=this._renderer,s=e.mapping===ea||e.mapping===ta;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=bp()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Mp());let r=s?this._cubemapMaterial:this._equirectMaterial,a=new Ce(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=e;let l=this._cubeSize;dl(t,0,0,3*l,2*l),i.setRenderTarget(t),i.render(a,yh)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=yp[(s-r-1)%yp.length];this._blur(e,r-1,r,a,o)}t.autoClear=i}_blur(e,t,i,s,r){let a=this._pingPongRenderTarget;this._halfBlur(e,a,t,i,s,"latitudinal",r),this._halfBlur(a,e,i,i,s,"longitudinal",r)}_halfBlur(e,t,i,s,r,a,o){let l=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,f=new Ce(this._lodPlanes[s],c),u=c.uniforms,d=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*or-1),x=r/g,m=isFinite(r)?1+Math.floor(h*x):or;m>or&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${or}`);let p=[],w=0;for(let C=0;C<or;++C){let I=C/x,S=Math.exp(-I*I/2);p.push(S),C===0?w+=S:C<m&&(w+=2*S)}for(let C=0;C<p.length;C++)p[C]=p[C]/w;u.envMap.value=e.texture,u.samples.value=m,u.weights.value=p,u.latitudinal.value=a==="latitudinal",o&&(u.poleAxis.value=o);let{_lodMax:v}=this;u.dTheta.value=g,u.mipInt.value=v-i;let M=this._sizeLods[s],D=3*M*(s>v-Yr?s-v+Yr:0),R=4*(this._cubeSize-M);dl(t,D,R,3*M,2*M),l.setRenderTarget(t),l.render(f,yh)}};function Av(n){let e=[],t=[],i=[],s=n,r=n-Yr+1+xp.length;for(let a=0;a<r;a++){let o=Math.pow(2,s);t.push(o);let l=1/o;a>n-Yr?l=xp[a-n+Yr-1]:a===0&&(l=0),i.push(l);let c=1/(o-2),h=-c,f=1+c,u=[h,h,f,h,f,f,h,h,f,f,h,f],d=6,g=6,x=3,m=2,p=1,w=new Float32Array(x*g*d),v=new Float32Array(m*g*d),M=new Float32Array(p*g*d);for(let R=0;R<d;R++){let C=R%3*2/3-1,I=R>2?0:-1,S=[C,I,0,C+2/3,I,0,C+2/3,I+1,0,C,I,0,C+2/3,I+1,0,C,I+1,0];w.set(S,x*g*R),v.set(u,m*g*R);let y=[R,R,R,R,R,R];M.set(y,p*g*R)}let D=new En;D.setAttribute("position",new jn(w,x)),D.setAttribute("uv",new jn(v,m)),D.setAttribute("faceIndex",new jn(M,p)),e.push(D),s>Yr&&s--}return{lodPlanes:e,sizeLods:t,sigmas:i}}function vp(n,e,t){let i=new fs(n,e,t);return i.texture.mapping=nc,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function dl(n,e,t,i,s){n.viewport.set(e,t,i,s),n.scissor.set(e,t,i,s)}function Rv(n,e,t){let i=new Float32Array(or),s=new P(0,1,0);return new ri({name:"SphericalGaussianBlur",defines:{n:or,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:sf(),fragmentShader:`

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
		`,blending:Ns,depthTest:!1,depthWrite:!1})}function Mp(){return new ri({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:sf(),fragmentShader:`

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
		`,blending:Ns,depthTest:!1,depthWrite:!1})}function bp(){return new ri({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:sf(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Ns,depthTest:!1,depthWrite:!1})}function sf(){return`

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
	`}function Cv(n){let e=new WeakMap,t=null;function i(o){if(o&&o.isTexture){let l=o.mapping,c=l===Oh||l===Bh,h=l===ea||l===ta;if(c||h){let f=e.get(o),u=f!==void 0?f.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==u)return t===null&&(t=new Bl(n)),f=c?t.fromEquirectangular(o,f):t.fromCubemap(o,f),f.texture.pmremVersion=o.pmremVersion,e.set(o,f),f.texture;if(f!==void 0)return f.texture;{let d=o.image;return c&&d&&d.height>0||h&&d&&s(d)?(t===null&&(t=new Bl(n)),f=c?t.fromEquirectangular(o):t.fromCubemap(o),f.texture.pmremVersion=o.pmremVersion,e.set(o,f),o.addEventListener("dispose",r),f.texture):null}}}return o}function s(o){let l=0,c=6;for(let h=0;h<c;h++)o[h]!==void 0&&l++;return l===c}function r(o){let l=o.target;l.removeEventListener("dispose",r);let c=e.get(l);c!==void 0&&(e.delete(l),c.dispose())}function a(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:a}}function Pv(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return e[i]=s,s}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let s=t(i);return s===null&&Xa("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Iv(n,e,t,i){let s={},r=new WeakMap;function a(f){let u=f.target;u.index!==null&&e.remove(u.index);for(let g in u.attributes)e.remove(u.attributes[g]);for(let g in u.morphAttributes){let x=u.morphAttributes[g];for(let m=0,p=x.length;m<p;m++)e.remove(x[m])}u.removeEventListener("dispose",a),delete s[u.id];let d=r.get(u);d&&(e.remove(d),r.delete(u)),i.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,t.memory.geometries--}function o(f,u){return s[u.id]===!0||(u.addEventListener("dispose",a),s[u.id]=!0,t.memory.geometries++),u}function l(f){let u=f.attributes;for(let g in u)e.update(u[g],n.ARRAY_BUFFER);let d=f.morphAttributes;for(let g in d){let x=d[g];for(let m=0,p=x.length;m<p;m++)e.update(x[m],n.ARRAY_BUFFER)}}function c(f){let u=[],d=f.index,g=f.attributes.position,x=0;if(d!==null){let w=d.array;x=d.version;for(let v=0,M=w.length;v<M;v+=3){let D=w[v+0],R=w[v+1],C=w[v+2];u.push(D,R,R,C,C,D)}}else if(g!==void 0){let w=g.array;x=g.version;for(let v=0,M=w.length/3-1;v<M;v+=3){let D=v+0,R=v+1,C=v+2;u.push(D,R,R,C,C,D)}}else return;let m=new(dm(u)?Nl:Ul)(u,1);m.version=x;let p=r.get(f);p&&e.remove(p),r.set(f,m)}function h(f){let u=r.get(f);if(u){let d=f.index;d!==null&&u.version<d.version&&c(f)}else c(f);return r.get(f)}return{get:o,update:l,getWireframeAttribute:h}}function kv(n,e,t){let i;function s(u){i=u}let r,a;function o(u){r=u.type,a=u.bytesPerElement}function l(u,d){n.drawElements(i,d,r,u*a),t.update(d,i,1)}function c(u,d,g){g!==0&&(n.drawElementsInstanced(i,d,r,u*a,g),t.update(d,i,g))}function h(u,d,g){if(g===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,r,u,0,g);let m=0;for(let p=0;p<g;p++)m+=d[p];t.update(m,i,1)}function f(u,d,g,x){if(g===0)return;let m=e.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<u.length;p++)c(u[p]/a,d[p],x[p]);else{m.multiDrawElementsInstancedWEBGL(i,d,0,r,u,0,x,0,g);let p=0;for(let w=0;w<g;w++)p+=d[w]*x[w];t.update(p,i,1)}}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=f}function Dv(n){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,a,o){switch(t.calls++,a){case n.TRIANGLES:t.triangles+=o*(r/3);break;case n.LINES:t.lines+=o*(r/2);break;case n.LINE_STRIP:t.lines+=o*(r-1);break;case n.LINE_LOOP:t.lines+=o*r;break;case n.POINTS:t.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:i}}function Lv(n,e,t){let i=new WeakMap,s=new Et;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=h!==void 0?h.length:0,u=i.get(o);if(u===void 0||u.count!==f){let S=function(){C.dispose(),i.delete(o),o.removeEventListener("dispose",S)};u!==void 0&&u.texture.dispose();let d=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],w=o.morphAttributes.color||[],v=0;d===!0&&(v=1),g===!0&&(v=2),x===!0&&(v=3);let M=o.attributes.position.count*v,D=1;M>e.maxTextureSize&&(D=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let R=new Float32Array(M*D*4*f),C=new Ll(R,M,D,f);C.type=Vi,C.needsUpdate=!0;let I=v*4;for(let y=0;y<f;y++){let E=m[y],O=p[y],F=w[y],W=M*D*4*y;for(let j=0;j<E.count;j++){let q=j*I;d===!0&&(s.fromBufferAttribute(E,j),R[W+q+0]=s.x,R[W+q+1]=s.y,R[W+q+2]=s.z,R[W+q+3]=0),g===!0&&(s.fromBufferAttribute(O,j),R[W+q+4]=s.x,R[W+q+5]=s.y,R[W+q+6]=s.z,R[W+q+7]=0),x===!0&&(s.fromBufferAttribute(F,j),R[W+q+8]=s.x,R[W+q+9]=s.y,R[W+q+10]=s.z,R[W+q+11]=F.itemSize===4?s.w:1)}}u={count:f,texture:C,size:new nt(M,D)},i.set(o,u),o.addEventListener("dispose",S)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",a.morphTexture,t);else{let d=0;for(let x=0;x<c.length;x++)d+=c[x];let g=o.morphTargetsRelative?1:1-d;l.getUniforms().setValue(n,"morphTargetBaseInfluence",g),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",u.texture,t),l.getUniforms().setValue(n,"morphTargetsTextureSize",u.size)}return{update:r}}function Uv(n,e,t,i){let s=new WeakMap;function r(l){let c=i.render.frame,h=l.geometry,f=e.get(l,h);if(s.get(f)!==c&&(e.update(f),s.set(f,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",o)===!1&&l.addEventListener("dispose",o),s.get(l)!==c&&(t.update(l.instanceMatrix,n.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,n.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let u=l.skeleton;s.get(u)!==c&&(u.update(),s.set(u,c))}return f}function a(){s=new WeakMap}function o(l){let c=l.target;c.removeEventListener("dispose",o),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:r,dispose:a}}var Hl=class extends Kn{constructor(e,t,i,s,r,a,o,l,c,h=jr){if(h!==jr&&h!==ia)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&h===jr&&(i=cr),i===void 0&&h===ia&&(i=na),super(null,s,r,a,o,l,h,i,c),this.isDepthTexture=!0,this.image={width:e,height:t},this.magFilter=o!==void 0?o:mn,this.minFilter=l!==void 0?l:mn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},xm=new Kn,Sp=new Hl(1,1),_m=new Ll,ym=new _u,vm=new Fl,wp=[],Ep=[],Tp=new Float32Array(16),Ap=new Float32Array(9),Rp=new Float32Array(4);function ha(n,e,t){let i=n[0];if(i<=0||i>0)return n;let s=e*t,r=wp[s];if(r===void 0&&(r=new Float32Array(s),wp[s]=r),e!==0){i.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,n[a].toArray(r,o)}return r}function gn(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function xn(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function sc(n,e){let t=Ep[e];t===void 0&&(t=new Int32Array(e),Ep[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function Nv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function zv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(gn(t,e))return;n.uniform2fv(this.addr,e),xn(t,e)}}function Fv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(gn(t,e))return;n.uniform3fv(this.addr,e),xn(t,e)}}function Ov(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(gn(t,e))return;n.uniform4fv(this.addr,e),xn(t,e)}}function Bv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(gn(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),xn(t,e)}else{if(gn(t,i))return;Rp.set(i),n.uniformMatrix2fv(this.addr,!1,Rp),xn(t,i)}}function Hv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(gn(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),xn(t,e)}else{if(gn(t,i))return;Ap.set(i),n.uniformMatrix3fv(this.addr,!1,Ap),xn(t,i)}}function Vv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(gn(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),xn(t,e)}else{if(gn(t,i))return;Tp.set(i),n.uniformMatrix4fv(this.addr,!1,Tp),xn(t,i)}}function Gv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function Wv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(gn(t,e))return;n.uniform2iv(this.addr,e),xn(t,e)}}function Xv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(gn(t,e))return;n.uniform3iv(this.addr,e),xn(t,e)}}function qv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(gn(t,e))return;n.uniform4iv(this.addr,e),xn(t,e)}}function Yv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function Zv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(gn(t,e))return;n.uniform2uiv(this.addr,e),xn(t,e)}}function jv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(gn(t,e))return;n.uniform3uiv(this.addr,e),xn(t,e)}}function Kv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(gn(t,e))return;n.uniform4uiv(this.addr,e),xn(t,e)}}function Jv(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(Sp.compareFunction=fm,r=Sp):r=xm,t.setTexture2D(e||r,s)}function $v(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture3D(e||ym,s)}function Qv(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTextureCube(e||vm,s)}function e1(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture2DArray(e||_m,s)}function t1(n){switch(n){case 5126:return Nv;case 35664:return zv;case 35665:return Fv;case 35666:return Ov;case 35674:return Bv;case 35675:return Hv;case 35676:return Vv;case 5124:case 35670:return Gv;case 35667:case 35671:return Wv;case 35668:case 35672:return Xv;case 35669:case 35673:return qv;case 5125:return Yv;case 36294:return Zv;case 36295:return jv;case 36296:return Kv;case 35678:case 36198:case 36298:case 36306:case 35682:return Jv;case 35679:case 36299:case 36307:return $v;case 35680:case 36300:case 36308:case 36293:return Qv;case 36289:case 36303:case 36311:case 36292:return e1}}function n1(n,e){n.uniform1fv(this.addr,e)}function i1(n,e){let t=ha(e,this.size,2);n.uniform2fv(this.addr,t)}function s1(n,e){let t=ha(e,this.size,3);n.uniform3fv(this.addr,t)}function r1(n,e){let t=ha(e,this.size,4);n.uniform4fv(this.addr,t)}function a1(n,e){let t=ha(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function o1(n,e){let t=ha(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function l1(n,e){let t=ha(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function c1(n,e){n.uniform1iv(this.addr,e)}function h1(n,e){n.uniform2iv(this.addr,e)}function u1(n,e){n.uniform3iv(this.addr,e)}function f1(n,e){n.uniform4iv(this.addr,e)}function d1(n,e){n.uniform1uiv(this.addr,e)}function p1(n,e){n.uniform2uiv(this.addr,e)}function m1(n,e){n.uniform3uiv(this.addr,e)}function g1(n,e){n.uniform4uiv(this.addr,e)}function x1(n,e,t){let i=this.cache,s=e.length,r=sc(t,s);gn(i,r)||(n.uniform1iv(this.addr,r),xn(i,r));for(let a=0;a!==s;++a)t.setTexture2D(e[a]||xm,r[a])}function _1(n,e,t){let i=this.cache,s=e.length,r=sc(t,s);gn(i,r)||(n.uniform1iv(this.addr,r),xn(i,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||ym,r[a])}function y1(n,e,t){let i=this.cache,s=e.length,r=sc(t,s);gn(i,r)||(n.uniform1iv(this.addr,r),xn(i,r));for(let a=0;a!==s;++a)t.setTextureCube(e[a]||vm,r[a])}function v1(n,e,t){let i=this.cache,s=e.length,r=sc(t,s);gn(i,r)||(n.uniform1iv(this.addr,r),xn(i,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||_m,r[a])}function M1(n){switch(n){case 5126:return n1;case 35664:return i1;case 35665:return s1;case 35666:return r1;case 35674:return a1;case 35675:return o1;case 35676:return l1;case 5124:case 35670:return c1;case 35667:case 35671:return h1;case 35668:case 35672:return u1;case 35669:case 35673:return f1;case 5125:return d1;case 36294:return p1;case 36295:return m1;case 36296:return g1;case 35678:case 36198:case 36298:case 36306:case 35682:return x1;case 35679:case 36299:case 36307:return _1;case 35680:case 36300:case 36308:case 36293:return y1;case 36289:case 36303:case 36311:case 36292:return v1}}var Mu=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=t1(t.type)}},bu=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=M1(t.type)}},Su=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],i)}}},wh=/(\w+)(\])?(\[|\.)?/g;function Cp(n,e){n.seq.push(e),n.map[e.id]=e}function b1(n,e,t){let i=n.name,s=i.length;for(wh.lastIndex=0;;){let r=wh.exec(i),a=wh.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Cp(t,c===void 0?new Mu(o,n,e):new bu(o,n,e));break}else{let f=t.map[o];f===void 0&&(f=new Su(o),Cp(t,f)),t=f}}}var $r=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=e.getActiveUniform(t,s),a=e.getUniformLocation(t,r.name);b1(r,a,this)}}setValue(e,t,i,s){let r=this.map[t];r!==void 0&&r.setValue(e,i,s)}setOptional(e,t,i){let s=t[i];s!==void 0&&this.setValue(e,i,s)}static upload(e,t,i,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],l=i[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,s)}}static seqWithValue(e,t){let i=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&i.push(a)}return i}};function Pp(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var S1=37297,w1=0;function E1(n,e){let t=n.split(`
`),i=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;i.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return i.join(`
`)}var Ip=new tt;function T1(n){St._getMatrix(Ip,St.workingColorSpace,n);let e=`mat3( ${Ip.elements.map(t=>t.toFixed(4))} )`;switch(St.getTransfer(n)){case ic:return[e,"LinearTransferOETF"];case Dt:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function kp(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),s=n.getShaderInfoLog(e).trim();if(i&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let a=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+E1(n.getShaderSource(e),a)}else return s}function A1(n,e){let t=T1(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function R1(n,e){let t;switch(e){case Fg:t="Linear";break;case Og:t="Reinhard";break;case Bg:t="Cineon";break;case Hg:t="ACESFilmic";break;case Gg:t="AgX";break;case Wg:t="Neutral";break;case Vg:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var pl=new P;function C1(){St.getLuminanceCoefficients(pl);let n=pl.x.toFixed(4),e=pl.y.toFixed(4),t=pl.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function P1(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(qa).join(`
`)}function I1(n){let e=[];for(let t in n){let i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function k1(n,e){let t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(e,s),a=r.name,o=1;r.type===n.FLOAT_MAT2&&(o=2),r.type===n.FLOAT_MAT3&&(o=3),r.type===n.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:n.getAttribLocation(e,a),locationSize:o}}return t}function qa(n){return n!==""}function Dp(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Lp(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var D1=/^[ \t]*#include +<([\w\d./]+)>/gm;function wu(n){return n.replace(D1,U1)}var L1=new Map;function U1(n,e){let t=ct[e];if(t===void 0){let i=L1.get(e);if(i!==void 0)t=ct[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return wu(t)}var N1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Up(n){return n.replace(N1,z1)}function z1(n,e,t,i){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Np(n){let e=`precision ${n.precision} float;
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
	`;return n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function F1(n){let e="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===em?e="SHADOWMAP_TYPE_PCF":n.shadowMapType===Zu?e="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===rs&&(e="SHADOWMAP_TYPE_VSM"),e}function O1(n){let e="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case ea:case ta:e="ENVMAP_TYPE_CUBE";break;case nc:e="ENVMAP_TYPE_CUBE_UV";break}return e}function B1(n){let e="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case ta:e="ENVMAP_MODE_REFRACTION";break}return e}function H1(n){let e="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case ju:e="ENVMAP_BLENDING_MULTIPLY";break;case Ng:e="ENVMAP_BLENDING_MIX";break;case zg:e="ENVMAP_BLENDING_ADD";break}return e}function V1(n){let e=n.envMapCubeUVHeight;if(e===null)return null;let t=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function G1(n,e,t,i){let s=n.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,l=F1(t),c=O1(t),h=B1(t),f=H1(t),u=V1(t),d=P1(t),g=I1(r),x=s.createProgram(),m,p,w=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(qa).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g].filter(qa).join(`
`),p.length>0&&(p+=`
`)):(m=[Np(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(qa).join(`
`),p=[Np(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,g,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+f:"",u?"#define CUBEUV_TEXEL_WIDTH "+u.texelWidth:"",u?"#define CUBEUV_TEXEL_HEIGHT "+u.texelHeight:"",u?"#define CUBEUV_MAX_MIP "+u.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==zs?"#define TONE_MAPPING":"",t.toneMapping!==zs?ct.tonemapping_pars_fragment:"",t.toneMapping!==zs?R1("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ct.colorspace_pars_fragment,A1("linearToOutputTexel",t.outputColorSpace),C1(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(qa).join(`
`)),a=wu(a),a=Dp(a,t),a=Lp(a,t),o=wu(o),o=Dp(o,t),o=Lp(o,t),a=Up(a),o=Up(o),t.isRawShaderMaterial!==!0&&(w=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",t.glslVersion===jd?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===jd?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let v=w+m+a,M=w+p+o,D=Pp(s,s.VERTEX_SHADER,v),R=Pp(s,s.FRAGMENT_SHADER,M);s.attachShader(x,D),s.attachShader(x,R),t.index0AttributeName!==void 0?s.bindAttribLocation(x,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function C(E){if(n.debug.checkShaderErrors){let O=s.getProgramInfoLog(x).trim(),F=s.getShaderInfoLog(D).trim(),W=s.getShaderInfoLog(R).trim(),j=!0,q=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(j=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,x,D,R);else{let ae=kp(s,D,"vertex"),Y=kp(s,R,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+E.name+`
Material Type: `+E.type+`

Program Info Log: `+O+`
`+ae+`
`+Y)}else O!==""?console.warn("THREE.WebGLProgram: Program Info Log:",O):(F===""||W==="")&&(q=!1);q&&(E.diagnostics={runnable:j,programLog:O,vertexShader:{log:F,prefix:m},fragmentShader:{log:W,prefix:p}})}s.deleteShader(D),s.deleteShader(R),I=new $r(s,x),S=k1(s,x)}let I;this.getUniforms=function(){return I===void 0&&C(this),I};let S;this.getAttributes=function(){return S===void 0&&C(this),S};let y=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(x,S1)),y},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=w1++,this.cacheKey=e,this.usedTimes=1,this.program=x,this.vertexShader=D,this.fragmentShader=R,this}var W1=0,Eu=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let t=e.vertexShader,i=e.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(i),a=this._getShaderCacheForMaterial(e);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new Tu(e),t.set(e,i)),i}},Tu=class{constructor(e){this.id=W1++,this.code=e,this.usedTimes=0}};function X1(n,e,t,i,s,r,a){let o=new eo,l=new Eu,c=new Set,h=[],f=s.logarithmicDepthBuffer,u=s.vertexTextures,d=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(S){return c.add(S),S===0?"uv":`uv${S}`}function m(S,y,E,O,F){let W=O.fog,j=F.geometry,q=S.isMeshStandardMaterial?O.environment:null,ae=(S.isMeshStandardMaterial?t:e).get(S.envMap||q),Y=ae&&ae.mapping===nc?ae.image.height:null,_e=g[S.type];S.precision!==null&&(d=s.getMaxPrecision(S.precision),d!==S.precision&&console.warn("THREE.WebGLProgram.getParameters:",S.precision,"not supported, using",d,"instead."));let Ae=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Ve=Ae!==void 0?Ae.length:0,ft=0;j.morphAttributes.position!==void 0&&(ft=1),j.morphAttributes.normal!==void 0&&(ft=2),j.morphAttributes.color!==void 0&&(ft=3);let Nt,Q,ue,Fe;if(_e){let Pt=Oi[_e];Nt=Pt.vertexShader,Q=Pt.fragmentShader}else Nt=S.vertexShader,Q=S.fragmentShader,l.update(S),ue=l.getVertexShaderID(S),Fe=l.getFragmentShaderID(S);let ye=n.getRenderTarget(),Ze=n.state.buffers.depth.getReversed(),st=F.isInstancedMesh===!0,dt=F.isBatchedMesh===!0,Zt=!!S.map,Mt=!!S.matcap,nn=!!ae,z=!!S.aoMap,di=!!S.lightMap,xt=!!S.bumpMap,_t=!!S.normalMap,Xe=!!S.displacementMap,Vt=!!S.emissiveMap,We=!!S.metalnessMap,T=!!S.roughnessMap,_=S.anisotropy>0,B=S.clearcoat>0,te=S.dispersion>0,se=S.iridescence>0,$=S.sheen>0,Oe=S.transmission>0,ve=_&&!!S.anisotropyMap,Re=B&&!!S.clearcoatMap,bt=B&&!!S.clearcoatNormalMap,ce=B&&!!S.clearcoatRoughnessMap,Pe=se&&!!S.iridescenceMap,qe=se&&!!S.iridescenceThicknessMap,Ke=$&&!!S.sheenColorMap,Ie=$&&!!S.sheenRoughnessMap,yt=!!S.specularMap,lt=!!S.specularColorMap,Ot=!!S.specularIntensityMap,L=Oe&&!!S.transmissionMap,xe=Oe&&!!S.thicknessMap,Z=!!S.gradientMap,ne=!!S.alphaMap,we=S.alphaTest>0,Me=!!S.alphaHash,rt=!!S.extensions,en=zs;S.toneMapped&&(ye===null||ye.isXRRenderTarget===!0)&&(en=n.toneMapping);let kn={shaderID:_e,shaderType:S.type,shaderName:S.name,vertexShader:Nt,fragmentShader:Q,defines:S.defines,customVertexShaderID:ue,customFragmentShaderID:Fe,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:d,batching:dt,batchingColor:dt&&F._colorsTexture!==null,instancing:st,instancingColor:st&&F.instanceColor!==null,instancingMorph:st&&F.morphTexture!==null,supportsVertexTextures:u,outputColorSpace:ye===null?n.outputColorSpace:ye.isXRRenderTarget===!0?ye.texture.colorSpace:ca,alphaToCoverage:!!S.alphaToCoverage,map:Zt,matcap:Mt,envMap:nn,envMapMode:nn&&ae.mapping,envMapCubeUVHeight:Y,aoMap:z,lightMap:di,bumpMap:xt,normalMap:_t,displacementMap:u&&Xe,emissiveMap:Vt,normalMapObjectSpace:_t&&S.normalMapType===Zg,normalMapTangentSpace:_t&&S.normalMapType===um,metalnessMap:We,roughnessMap:T,anisotropy:_,anisotropyMap:ve,clearcoat:B,clearcoatMap:Re,clearcoatNormalMap:bt,clearcoatRoughnessMap:ce,dispersion:te,iridescence:se,iridescenceMap:Pe,iridescenceThicknessMap:qe,sheen:$,sheenColorMap:Ke,sheenRoughnessMap:Ie,specularMap:yt,specularColorMap:lt,specularIntensityMap:Ot,transmission:Oe,transmissionMap:L,thicknessMap:xe,gradientMap:Z,opaque:S.transparent===!1&&S.blending===Zr&&S.alphaToCoverage===!1,alphaMap:ne,alphaTest:we,alphaHash:Me,combine:S.combine,mapUv:Zt&&x(S.map.channel),aoMapUv:z&&x(S.aoMap.channel),lightMapUv:di&&x(S.lightMap.channel),bumpMapUv:xt&&x(S.bumpMap.channel),normalMapUv:_t&&x(S.normalMap.channel),displacementMapUv:Xe&&x(S.displacementMap.channel),emissiveMapUv:Vt&&x(S.emissiveMap.channel),metalnessMapUv:We&&x(S.metalnessMap.channel),roughnessMapUv:T&&x(S.roughnessMap.channel),anisotropyMapUv:ve&&x(S.anisotropyMap.channel),clearcoatMapUv:Re&&x(S.clearcoatMap.channel),clearcoatNormalMapUv:bt&&x(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ce&&x(S.clearcoatRoughnessMap.channel),iridescenceMapUv:Pe&&x(S.iridescenceMap.channel),iridescenceThicknessMapUv:qe&&x(S.iridescenceThicknessMap.channel),sheenColorMapUv:Ke&&x(S.sheenColorMap.channel),sheenRoughnessMapUv:Ie&&x(S.sheenRoughnessMap.channel),specularMapUv:yt&&x(S.specularMap.channel),specularColorMapUv:lt&&x(S.specularColorMap.channel),specularIntensityMapUv:Ot&&x(S.specularIntensityMap.channel),transmissionMapUv:L&&x(S.transmissionMap.channel),thicknessMapUv:xe&&x(S.thicknessMap.channel),alphaMapUv:ne&&x(S.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(_t||_),vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!j.attributes.uv&&(Zt||ne),fog:!!W,useFog:S.fog===!0,fogExp2:!!W&&W.isFogExp2,flatShading:S.flatShading===!0,sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:f,reverseDepthBuffer:Ze,skinning:F.isSkinnedMesh===!0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:Ve,morphTextureStride:ft,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:S.dithering,shadowMapEnabled:n.shadowMap.enabled&&E.length>0,shadowMapType:n.shadowMap.type,toneMapping:en,decodeVideoTexture:Zt&&S.map.isVideoTexture===!0&&St.getTransfer(S.map.colorSpace)===Dt,decodeVideoTextureEmissive:Vt&&S.emissiveMap.isVideoTexture===!0&&St.getTransfer(S.emissiveMap.colorSpace)===Dt,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===on,flipSided:S.side===wn,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:rt&&S.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(rt&&S.extensions.multiDraw===!0||dt)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return kn.vertexUv1s=c.has(1),kn.vertexUv2s=c.has(2),kn.vertexUv3s=c.has(3),c.clear(),kn}function p(S){let y=[];if(S.shaderID?y.push(S.shaderID):(y.push(S.customVertexShaderID),y.push(S.customFragmentShaderID)),S.defines!==void 0)for(let E in S.defines)y.push(E),y.push(S.defines[E]);return S.isRawShaderMaterial===!1&&(w(y,S),v(y,S),y.push(n.outputColorSpace)),y.push(S.customProgramCacheKey),y.join()}function w(S,y){S.push(y.precision),S.push(y.outputColorSpace),S.push(y.envMapMode),S.push(y.envMapCubeUVHeight),S.push(y.mapUv),S.push(y.alphaMapUv),S.push(y.lightMapUv),S.push(y.aoMapUv),S.push(y.bumpMapUv),S.push(y.normalMapUv),S.push(y.displacementMapUv),S.push(y.emissiveMapUv),S.push(y.metalnessMapUv),S.push(y.roughnessMapUv),S.push(y.anisotropyMapUv),S.push(y.clearcoatMapUv),S.push(y.clearcoatNormalMapUv),S.push(y.clearcoatRoughnessMapUv),S.push(y.iridescenceMapUv),S.push(y.iridescenceThicknessMapUv),S.push(y.sheenColorMapUv),S.push(y.sheenRoughnessMapUv),S.push(y.specularMapUv),S.push(y.specularColorMapUv),S.push(y.specularIntensityMapUv),S.push(y.transmissionMapUv),S.push(y.thicknessMapUv),S.push(y.combine),S.push(y.fogExp2),S.push(y.sizeAttenuation),S.push(y.morphTargetsCount),S.push(y.morphAttributeCount),S.push(y.numDirLights),S.push(y.numPointLights),S.push(y.numSpotLights),S.push(y.numSpotLightMaps),S.push(y.numHemiLights),S.push(y.numRectAreaLights),S.push(y.numDirLightShadows),S.push(y.numPointLightShadows),S.push(y.numSpotLightShadows),S.push(y.numSpotLightShadowsWithMaps),S.push(y.numLightProbes),S.push(y.shadowMapType),S.push(y.toneMapping),S.push(y.numClippingPlanes),S.push(y.numClipIntersection),S.push(y.depthPacking)}function v(S,y){o.disableAll(),y.supportsVertexTextures&&o.enable(0),y.instancing&&o.enable(1),y.instancingColor&&o.enable(2),y.instancingMorph&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),y.dispersion&&o.enable(20),y.batchingColor&&o.enable(21),S.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reverseDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),S.push(o.mask)}function M(S){let y=g[S.type],E;if(y){let O=Oi[y];E=Ux.clone(O.uniforms)}else E=S.uniforms;return E}function D(S,y){let E;for(let O=0,F=h.length;O<F;O++){let W=h[O];if(W.cacheKey===y){E=W,++E.usedTimes;break}}return E===void 0&&(E=new G1(n,y,S,r),h.push(E)),E}function R(S){if(--S.usedTimes===0){let y=h.indexOf(S);h[y]=h[h.length-1],h.pop(),S.destroy()}}function C(S){l.remove(S)}function I(){l.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:M,acquireProgram:D,releaseProgram:R,releaseShaderCache:C,programs:h,dispose:I}}function q1(){let n=new WeakMap;function e(a){return n.has(a)}function t(a){let o=n.get(a);return o===void 0&&(o={},n.set(a,o)),o}function i(a){n.delete(a)}function s(a,o,l){n.get(a)[o]=l}function r(){n=new WeakMap}return{has:e,get:t,remove:i,update:s,dispose:r}}function Y1(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.z!==e.z?n.z-e.z:n.id-e.id}function zp(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Fp(){let n=[],e=0,t=[],i=[],s=[];function r(){e=0,t.length=0,i.length=0,s.length=0}function a(f,u,d,g,x,m){let p=n[e];return p===void 0?(p={id:f.id,object:f,geometry:u,material:d,groupOrder:g,renderOrder:f.renderOrder,z:x,group:m},n[e]=p):(p.id=f.id,p.object=f,p.geometry=u,p.material=d,p.groupOrder=g,p.renderOrder=f.renderOrder,p.z=x,p.group=m),e++,p}function o(f,u,d,g,x,m){let p=a(f,u,d,g,x,m);d.transmission>0?i.push(p):d.transparent===!0?s.push(p):t.push(p)}function l(f,u,d,g,x,m){let p=a(f,u,d,g,x,m);d.transmission>0?i.unshift(p):d.transparent===!0?s.unshift(p):t.unshift(p)}function c(f,u){t.length>1&&t.sort(f||Y1),i.length>1&&i.sort(u||zp),s.length>1&&s.sort(u||zp)}function h(){for(let f=e,u=n.length;f<u;f++){let d=n[f];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:t,transmissive:i,transparent:s,init:r,push:o,unshift:l,finish:h,sort:c}}function Z1(){let n=new WeakMap;function e(i,s){let r=n.get(i),a;return r===void 0?(a=new Fp,n.set(i,[a])):s>=r.length?(a=new Fp,r.push(a)):a=r[s],a}function t(){n=new WeakMap}return{get:e,dispose:t}}function j1(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new P,color:new De};break;case"SpotLight":t={position:new P,direction:new P,color:new De,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new P,color:new De,distance:0,decay:0};break;case"HemisphereLight":t={direction:new P,skyColor:new De,groundColor:new De};break;case"RectAreaLight":t={color:new De,position:new P,halfWidth:new P,halfHeight:new P};break}return n[e.id]=t,t}}}function K1(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new nt};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new nt};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new nt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}var J1=0;function $1(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function Q1(n){let e=new j1,t=K1(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new P);let s=new P,r=new vt,a=new vt;function o(c){let h=0,f=0,u=0;for(let S=0;S<9;S++)i.probe[S].set(0,0,0);let d=0,g=0,x=0,m=0,p=0,w=0,v=0,M=0,D=0,R=0,C=0;c.sort($1);for(let S=0,y=c.length;S<y;S++){let E=c[S],O=E.color,F=E.intensity,W=E.distance,j=E.shadow&&E.shadow.map?E.shadow.map.texture:null;if(E.isAmbientLight)h+=O.r*F,f+=O.g*F,u+=O.b*F;else if(E.isLightProbe){for(let q=0;q<9;q++)i.probe[q].addScaledVector(E.sh.coefficients[q],F);C++}else if(E.isDirectionalLight){let q=e.get(E);if(q.color.copy(E.color).multiplyScalar(E.intensity),E.castShadow){let ae=E.shadow,Y=t.get(E);Y.shadowIntensity=ae.intensity,Y.shadowBias=ae.bias,Y.shadowNormalBias=ae.normalBias,Y.shadowRadius=ae.radius,Y.shadowMapSize=ae.mapSize,i.directionalShadow[d]=Y,i.directionalShadowMap[d]=j,i.directionalShadowMatrix[d]=E.shadow.matrix,w++}i.directional[d]=q,d++}else if(E.isSpotLight){let q=e.get(E);q.position.setFromMatrixPosition(E.matrixWorld),q.color.copy(O).multiplyScalar(F),q.distance=W,q.coneCos=Math.cos(E.angle),q.penumbraCos=Math.cos(E.angle*(1-E.penumbra)),q.decay=E.decay,i.spot[x]=q;let ae=E.shadow;if(E.map&&(i.spotLightMap[D]=E.map,D++,ae.updateMatrices(E),E.castShadow&&R++),i.spotLightMatrix[x]=ae.matrix,E.castShadow){let Y=t.get(E);Y.shadowIntensity=ae.intensity,Y.shadowBias=ae.bias,Y.shadowNormalBias=ae.normalBias,Y.shadowRadius=ae.radius,Y.shadowMapSize=ae.mapSize,i.spotShadow[x]=Y,i.spotShadowMap[x]=j,M++}x++}else if(E.isRectAreaLight){let q=e.get(E);q.color.copy(O).multiplyScalar(F),q.halfWidth.set(E.width*.5,0,0),q.halfHeight.set(0,E.height*.5,0),i.rectArea[m]=q,m++}else if(E.isPointLight){let q=e.get(E);if(q.color.copy(E.color).multiplyScalar(E.intensity),q.distance=E.distance,q.decay=E.decay,E.castShadow){let ae=E.shadow,Y=t.get(E);Y.shadowIntensity=ae.intensity,Y.shadowBias=ae.bias,Y.shadowNormalBias=ae.normalBias,Y.shadowRadius=ae.radius,Y.shadowMapSize=ae.mapSize,Y.shadowCameraNear=ae.camera.near,Y.shadowCameraFar=ae.camera.far,i.pointShadow[g]=Y,i.pointShadowMap[g]=j,i.pointShadowMatrix[g]=E.shadow.matrix,v++}i.point[g]=q,g++}else if(E.isHemisphereLight){let q=e.get(E);q.skyColor.copy(E.color).multiplyScalar(F),q.groundColor.copy(E.groundColor).multiplyScalar(F),i.hemi[p]=q,p++}}m>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=de.LTC_FLOAT_1,i.rectAreaLTC2=de.LTC_FLOAT_2):(i.rectAreaLTC1=de.LTC_HALF_1,i.rectAreaLTC2=de.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=f,i.ambient[2]=u;let I=i.hash;(I.directionalLength!==d||I.pointLength!==g||I.spotLength!==x||I.rectAreaLength!==m||I.hemiLength!==p||I.numDirectionalShadows!==w||I.numPointShadows!==v||I.numSpotShadows!==M||I.numSpotMaps!==D||I.numLightProbes!==C)&&(i.directional.length=d,i.spot.length=x,i.rectArea.length=m,i.point.length=g,i.hemi.length=p,i.directionalShadow.length=w,i.directionalShadowMap.length=w,i.pointShadow.length=v,i.pointShadowMap.length=v,i.spotShadow.length=M,i.spotShadowMap.length=M,i.directionalShadowMatrix.length=w,i.pointShadowMatrix.length=v,i.spotLightMatrix.length=M+D-R,i.spotLightMap.length=D,i.numSpotLightShadowsWithMaps=R,i.numLightProbes=C,I.directionalLength=d,I.pointLength=g,I.spotLength=x,I.rectAreaLength=m,I.hemiLength=p,I.numDirectionalShadows=w,I.numPointShadows=v,I.numSpotShadows=M,I.numSpotMaps=D,I.numLightProbes=C,i.version=J1++)}function l(c,h){let f=0,u=0,d=0,g=0,x=0,m=h.matrixWorldInverse;for(let p=0,w=c.length;p<w;p++){let v=c[p];if(v.isDirectionalLight){let M=i.directional[f];M.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),f++}else if(v.isSpotLight){let M=i.spot[d];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(m),d++}else if(v.isRectAreaLight){let M=i.rectArea[g];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(m),a.identity(),r.copy(v.matrixWorld),r.premultiply(m),a.extractRotation(r),M.halfWidth.set(v.width*.5,0,0),M.halfHeight.set(0,v.height*.5,0),M.halfWidth.applyMatrix4(a),M.halfHeight.applyMatrix4(a),g++}else if(v.isPointLight){let M=i.point[u];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(m),u++}else if(v.isHemisphereLight){let M=i.hemi[x];M.direction.setFromMatrixPosition(v.matrixWorld),M.direction.transformDirection(m),x++}}}return{setup:o,setupView:l,state:i}}function Op(n){let e=new Q1(n),t=[],i=[];function s(h){c.camera=h,t.length=0,i.length=0}function r(h){t.push(h)}function a(h){i.push(h)}function o(){e.setup(t)}function l(h){e.setupView(t,h)}let c={lightsArray:t,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:o,setupLightsView:l,pushLight:r,pushShadow:a}}function eM(n){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new Op(n),e.set(s,[o])):r>=a.length?(o=new Op(n),a.push(o)):o=a[r],o}function i(){e=new WeakMap}return{get:t,dispose:i}}var Au=class extends ds{static get type(){return"MeshDepthMaterial"}constructor(e){super(),this.isMeshDepthMaterial=!0,this.depthPacking=qg,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Ru=class extends ds{static get type(){return"MeshDistanceMaterial"}constructor(e){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}},tM=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,nM=`uniform sampler2D shadow_pass;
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
}`;function iM(n,e,t){let i=new to,s=new nt,r=new nt,a=new Et,o=new Au({depthPacking:Yg}),l=new Ru,c={},h=t.maxTextureSize,f={[Fs]:wn,[wn]:Fs,[on]:on},u=new ri({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new nt},radius:{value:4}},vertexShader:tM,fragmentShader:nM}),d=u.clone();d.defines.HORIZONTAL_PASS=1;let g=new En;g.setAttribute("position",new jn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new Ce(g,u),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=em;let p=this.type;this.render=function(R,C,I){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||R.length===0)return;let S=n.getRenderTarget(),y=n.getActiveCubeFace(),E=n.getActiveMipmapLevel(),O=n.state;O.setBlending(Ns),O.buffers.color.setClear(1,1,1,1),O.buffers.depth.setTest(!0),O.setScissorTest(!1);let F=p!==rs&&this.type===rs,W=p===rs&&this.type!==rs;for(let j=0,q=R.length;j<q;j++){let ae=R[j],Y=ae.shadow;if(Y===void 0){console.warn("THREE.WebGLShadowMap:",ae,"has no shadow.");continue}if(Y.autoUpdate===!1&&Y.needsUpdate===!1)continue;s.copy(Y.mapSize);let _e=Y.getFrameExtents();if(s.multiply(_e),r.copy(Y.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/_e.x),s.x=r.x*_e.x,Y.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/_e.y),s.y=r.y*_e.y,Y.mapSize.y=r.y)),Y.map===null||F===!0||W===!0){let Ve=this.type!==rs?{minFilter:mn,magFilter:mn}:{};Y.map!==null&&Y.map.dispose(),Y.map=new fs(s.x,s.y,Ve),Y.map.texture.name=ae.name+".shadowMap",Y.camera.updateProjectionMatrix()}n.setRenderTarget(Y.map),n.clear();let Ae=Y.getViewportCount();for(let Ve=0;Ve<Ae;Ve++){let ft=Y.getViewport(Ve);a.set(r.x*ft.x,r.y*ft.y,r.x*ft.z,r.y*ft.w),O.viewport(a),Y.updateMatrices(ae,Ve),i=Y.getFrustum(),M(C,I,Y.camera,ae,this.type)}Y.isPointLightShadow!==!0&&this.type===rs&&w(Y,I),Y.needsUpdate=!1}p=this.type,m.needsUpdate=!1,n.setRenderTarget(S,y,E)};function w(R,C){let I=e.update(x);u.defines.VSM_SAMPLES!==R.blurSamples&&(u.defines.VSM_SAMPLES=R.blurSamples,d.defines.VSM_SAMPLES=R.blurSamples,u.needsUpdate=!0,d.needsUpdate=!0),R.mapPass===null&&(R.mapPass=new fs(s.x,s.y)),u.uniforms.shadow_pass.value=R.map.texture,u.uniforms.resolution.value=R.mapSize,u.uniforms.radius.value=R.radius,n.setRenderTarget(R.mapPass),n.clear(),n.renderBufferDirect(C,null,I,u,x,null),d.uniforms.shadow_pass.value=R.mapPass.texture,d.uniforms.resolution.value=R.mapSize,d.uniforms.radius.value=R.radius,n.setRenderTarget(R.map),n.clear(),n.renderBufferDirect(C,null,I,d,x,null)}function v(R,C,I,S){let y=null,E=I.isPointLight===!0?R.customDistanceMaterial:R.customDepthMaterial;if(E!==void 0)y=E;else if(y=I.isPointLight===!0?l:o,n.localClippingEnabled&&C.clipShadows===!0&&Array.isArray(C.clippingPlanes)&&C.clippingPlanes.length!==0||C.displacementMap&&C.displacementScale!==0||C.alphaMap&&C.alphaTest>0||C.map&&C.alphaTest>0){let O=y.uuid,F=C.uuid,W=c[O];W===void 0&&(W={},c[O]=W);let j=W[F];j===void 0&&(j=y.clone(),W[F]=j,C.addEventListener("dispose",D)),y=j}if(y.visible=C.visible,y.wireframe=C.wireframe,S===rs?y.side=C.shadowSide!==null?C.shadowSide:C.side:y.side=C.shadowSide!==null?C.shadowSide:f[C.side],y.alphaMap=C.alphaMap,y.alphaTest=C.alphaTest,y.map=C.map,y.clipShadows=C.clipShadows,y.clippingPlanes=C.clippingPlanes,y.clipIntersection=C.clipIntersection,y.displacementMap=C.displacementMap,y.displacementScale=C.displacementScale,y.displacementBias=C.displacementBias,y.wireframeLinewidth=C.wireframeLinewidth,y.linewidth=C.linewidth,I.isPointLight===!0&&y.isMeshDistanceMaterial===!0){let O=n.properties.get(y);O.light=I}return y}function M(R,C,I,S,y){if(R.visible===!1)return;if(R.layers.test(C.layers)&&(R.isMesh||R.isLine||R.isPoints)&&(R.castShadow||R.receiveShadow&&y===rs)&&(!R.frustumCulled||i.intersectsObject(R))){R.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,R.matrixWorld);let F=e.update(R),W=R.material;if(Array.isArray(W)){let j=F.groups;for(let q=0,ae=j.length;q<ae;q++){let Y=j[q],_e=W[Y.materialIndex];if(_e&&_e.visible){let Ae=v(R,_e,S,y);R.onBeforeShadow(n,R,C,I,F,Ae,Y),n.renderBufferDirect(I,null,F,Ae,R,Y),R.onAfterShadow(n,R,C,I,F,Ae,Y)}}}else if(W.visible){let j=v(R,W,S,y);R.onBeforeShadow(n,R,C,I,F,j,null),n.renderBufferDirect(I,null,F,j,R,null),R.onAfterShadow(n,R,C,I,F,j,null)}}let O=R.children;for(let F=0,W=O.length;F<W;F++)M(O[F],C,I,S,y)}function D(R){R.target.removeEventListener("dispose",D);for(let I in c){let S=c[I],y=R.target.uuid;y in S&&(S[y].dispose(),delete S[y])}}}var sM={[kh]:Dh,[Lh]:zh,[Uh]:Fh,[Qr]:Nh,[Dh]:kh,[zh]:Lh,[Fh]:Uh,[Nh]:Qr};function rM(n,e){function t(){let L=!1,xe=new Et,Z=null,ne=new Et(0,0,0,0);return{setMask:function(we){Z!==we&&!L&&(n.colorMask(we,we,we,we),Z=we)},setLocked:function(we){L=we},setClear:function(we,Me,rt,en,kn){kn===!0&&(we*=en,Me*=en,rt*=en),xe.set(we,Me,rt,en),ne.equals(xe)===!1&&(n.clearColor(we,Me,rt,en),ne.copy(xe))},reset:function(){L=!1,Z=null,ne.set(-1,0,0,0)}}}function i(){let L=!1,xe=!1,Z=null,ne=null,we=null;return{setReversed:function(Me){if(xe!==Me){let rt=e.get("EXT_clip_control");xe?rt.clipControlEXT(rt.LOWER_LEFT_EXT,rt.ZERO_TO_ONE_EXT):rt.clipControlEXT(rt.LOWER_LEFT_EXT,rt.NEGATIVE_ONE_TO_ONE_EXT);let en=we;we=null,this.setClear(en)}xe=Me},getReversed:function(){return xe},setTest:function(Me){Me?ye(n.DEPTH_TEST):Ze(n.DEPTH_TEST)},setMask:function(Me){Z!==Me&&!L&&(n.depthMask(Me),Z=Me)},setFunc:function(Me){if(xe&&(Me=sM[Me]),ne!==Me){switch(Me){case kh:n.depthFunc(n.NEVER);break;case Dh:n.depthFunc(n.ALWAYS);break;case Lh:n.depthFunc(n.LESS);break;case Qr:n.depthFunc(n.LEQUAL);break;case Uh:n.depthFunc(n.EQUAL);break;case Nh:n.depthFunc(n.GEQUAL);break;case zh:n.depthFunc(n.GREATER);break;case Fh:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}ne=Me}},setLocked:function(Me){L=Me},setClear:function(Me){we!==Me&&(xe&&(Me=1-Me),n.clearDepth(Me),we=Me)},reset:function(){L=!1,Z=null,ne=null,we=null,xe=!1}}}function s(){let L=!1,xe=null,Z=null,ne=null,we=null,Me=null,rt=null,en=null,kn=null;return{setTest:function(Pt){L||(Pt?ye(n.STENCIL_TEST):Ze(n.STENCIL_TEST))},setMask:function(Pt){xe!==Pt&&!L&&(n.stencilMask(Pt),xe=Pt)},setFunc:function(Pt,Mi,$i){(Z!==Pt||ne!==Mi||we!==$i)&&(n.stencilFunc(Pt,Mi,$i),Z=Pt,ne=Mi,we=$i)},setOp:function(Pt,Mi,$i){(Me!==Pt||rt!==Mi||en!==$i)&&(n.stencilOp(Pt,Mi,$i),Me=Pt,rt=Mi,en=$i)},setLocked:function(Pt){L=Pt},setClear:function(Pt){kn!==Pt&&(n.clearStencil(Pt),kn=Pt)},reset:function(){L=!1,xe=null,Z=null,ne=null,we=null,Me=null,rt=null,en=null,kn=null}}}let r=new t,a=new i,o=new s,l=new WeakMap,c=new WeakMap,h={},f={},u=new WeakMap,d=[],g=null,x=!1,m=null,p=null,w=null,v=null,M=null,D=null,R=null,C=new De(0,0,0),I=0,S=!1,y=null,E=null,O=null,F=null,W=null,j=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),q=!1,ae=0,Y=n.getParameter(n.VERSION);Y.indexOf("WebGL")!==-1?(ae=parseFloat(/^WebGL (\d)/.exec(Y)[1]),q=ae>=1):Y.indexOf("OpenGL ES")!==-1&&(ae=parseFloat(/^OpenGL ES (\d)/.exec(Y)[1]),q=ae>=2);let _e=null,Ae={},Ve=n.getParameter(n.SCISSOR_BOX),ft=n.getParameter(n.VIEWPORT),Nt=new Et().fromArray(Ve),Q=new Et().fromArray(ft);function ue(L,xe,Z,ne){let we=new Uint8Array(4),Me=n.createTexture();n.bindTexture(L,Me),n.texParameteri(L,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(L,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let rt=0;rt<Z;rt++)L===n.TEXTURE_3D||L===n.TEXTURE_2D_ARRAY?n.texImage3D(xe,0,n.RGBA,1,1,ne,0,n.RGBA,n.UNSIGNED_BYTE,we):n.texImage2D(xe+rt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,we);return Me}let Fe={};Fe[n.TEXTURE_2D]=ue(n.TEXTURE_2D,n.TEXTURE_2D,1),Fe[n.TEXTURE_CUBE_MAP]=ue(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Fe[n.TEXTURE_2D_ARRAY]=ue(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Fe[n.TEXTURE_3D]=ue(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),ye(n.DEPTH_TEST),a.setFunc(Qr),xt(!1),_t(Vd),ye(n.CULL_FACE),z(Ns);function ye(L){h[L]!==!0&&(n.enable(L),h[L]=!0)}function Ze(L){h[L]!==!1&&(n.disable(L),h[L]=!1)}function st(L,xe){return f[L]!==xe?(n.bindFramebuffer(L,xe),f[L]=xe,L===n.DRAW_FRAMEBUFFER&&(f[n.FRAMEBUFFER]=xe),L===n.FRAMEBUFFER&&(f[n.DRAW_FRAMEBUFFER]=xe),!0):!1}function dt(L,xe){let Z=d,ne=!1;if(L){Z=u.get(xe),Z===void 0&&(Z=[],u.set(xe,Z));let we=L.textures;if(Z.length!==we.length||Z[0]!==n.COLOR_ATTACHMENT0){for(let Me=0,rt=we.length;Me<rt;Me++)Z[Me]=n.COLOR_ATTACHMENT0+Me;Z.length=we.length,ne=!0}}else Z[0]!==n.BACK&&(Z[0]=n.BACK,ne=!0);ne&&n.drawBuffers(Z)}function Zt(L){return g!==L?(n.useProgram(L),g=L,!0):!1}let Mt={[ar]:n.FUNC_ADD,[yg]:n.FUNC_SUBTRACT,[vg]:n.FUNC_REVERSE_SUBTRACT};Mt[Mg]=n.MIN,Mt[bg]=n.MAX;let nn={[Sg]:n.ZERO,[wg]:n.ONE,[Eg]:n.SRC_COLOR,[Ph]:n.SRC_ALPHA,[Ig]:n.SRC_ALPHA_SATURATE,[Cg]:n.DST_COLOR,[Ag]:n.DST_ALPHA,[Tg]:n.ONE_MINUS_SRC_COLOR,[Ih]:n.ONE_MINUS_SRC_ALPHA,[Pg]:n.ONE_MINUS_DST_COLOR,[Rg]:n.ONE_MINUS_DST_ALPHA,[kg]:n.CONSTANT_COLOR,[Dg]:n.ONE_MINUS_CONSTANT_COLOR,[Lg]:n.CONSTANT_ALPHA,[Ug]:n.ONE_MINUS_CONSTANT_ALPHA};function z(L,xe,Z,ne,we,Me,rt,en,kn,Pt){if(L===Ns){x===!0&&(Ze(n.BLEND),x=!1);return}if(x===!1&&(ye(n.BLEND),x=!0),L!==_g){if(L!==m||Pt!==S){if((p!==ar||M!==ar)&&(n.blendEquation(n.FUNC_ADD),p=ar,M=ar),Pt)switch(L){case Zr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case ja:n.blendFunc(n.ONE,n.ONE);break;case Gd:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Wd:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}else switch(L){case Zr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case ja:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Gd:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Wd:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",L);break}w=null,v=null,D=null,R=null,C.set(0,0,0),I=0,m=L,S=Pt}return}we=we||xe,Me=Me||Z,rt=rt||ne,(xe!==p||we!==M)&&(n.blendEquationSeparate(Mt[xe],Mt[we]),p=xe,M=we),(Z!==w||ne!==v||Me!==D||rt!==R)&&(n.blendFuncSeparate(nn[Z],nn[ne],nn[Me],nn[rt]),w=Z,v=ne,D=Me,R=rt),(en.equals(C)===!1||kn!==I)&&(n.blendColor(en.r,en.g,en.b,kn),C.copy(en),I=kn),m=L,S=!1}function di(L,xe){L.side===on?Ze(n.CULL_FACE):ye(n.CULL_FACE);let Z=L.side===wn;xe&&(Z=!Z),xt(Z),L.blending===Zr&&L.transparent===!1?z(Ns):z(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),a.setFunc(L.depthFunc),a.setTest(L.depthTest),a.setMask(L.depthWrite),r.setMask(L.colorWrite);let ne=L.stencilWrite;o.setTest(ne),ne&&(o.setMask(L.stencilWriteMask),o.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),o.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),Vt(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?ye(n.SAMPLE_ALPHA_TO_COVERAGE):Ze(n.SAMPLE_ALPHA_TO_COVERAGE)}function xt(L){y!==L&&(L?n.frontFace(n.CW):n.frontFace(n.CCW),y=L)}function _t(L){L!==gg?(ye(n.CULL_FACE),L!==E&&(L===Vd?n.cullFace(n.BACK):L===xg?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):Ze(n.CULL_FACE),E=L}function Xe(L){L!==O&&(q&&n.lineWidth(L),O=L)}function Vt(L,xe,Z){L?(ye(n.POLYGON_OFFSET_FILL),(F!==xe||W!==Z)&&(n.polygonOffset(xe,Z),F=xe,W=Z)):Ze(n.POLYGON_OFFSET_FILL)}function We(L){L?ye(n.SCISSOR_TEST):Ze(n.SCISSOR_TEST)}function T(L){L===void 0&&(L=n.TEXTURE0+j-1),_e!==L&&(n.activeTexture(L),_e=L)}function _(L,xe,Z){Z===void 0&&(_e===null?Z=n.TEXTURE0+j-1:Z=_e);let ne=Ae[Z];ne===void 0&&(ne={type:void 0,texture:void 0},Ae[Z]=ne),(ne.type!==L||ne.texture!==xe)&&(_e!==Z&&(n.activeTexture(Z),_e=Z),n.bindTexture(L,xe||Fe[L]),ne.type=L,ne.texture=xe)}function B(){let L=Ae[_e];L!==void 0&&L.type!==void 0&&(n.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function te(){try{n.compressedTexImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function se(){try{n.compressedTexImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function $(){try{n.texSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Oe(){try{n.texSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ve(){try{n.compressedTexSubImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Re(){try{n.compressedTexSubImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function bt(){try{n.texStorage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function ce(){try{n.texStorage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Pe(){try{n.texImage2D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function qe(){try{n.texImage3D.apply(n,arguments)}catch(L){console.error("THREE.WebGLState:",L)}}function Ke(L){Nt.equals(L)===!1&&(n.scissor(L.x,L.y,L.z,L.w),Nt.copy(L))}function Ie(L){Q.equals(L)===!1&&(n.viewport(L.x,L.y,L.z,L.w),Q.copy(L))}function yt(L,xe){let Z=c.get(xe);Z===void 0&&(Z=new WeakMap,c.set(xe,Z));let ne=Z.get(L);ne===void 0&&(ne=n.getUniformBlockIndex(xe,L.name),Z.set(L,ne))}function lt(L,xe){let ne=c.get(xe).get(L);l.get(xe)!==ne&&(n.uniformBlockBinding(xe,ne,L.__bindingPointIndex),l.set(xe,ne))}function Ot(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),a.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},_e=null,Ae={},f={},u=new WeakMap,d=[],g=null,x=!1,m=null,p=null,w=null,v=null,M=null,D=null,R=null,C=new De(0,0,0),I=0,S=!1,y=null,E=null,O=null,F=null,W=null,Nt.set(0,0,n.canvas.width,n.canvas.height),Q.set(0,0,n.canvas.width,n.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:ye,disable:Ze,bindFramebuffer:st,drawBuffers:dt,useProgram:Zt,setBlending:z,setMaterial:di,setFlipSided:xt,setCullFace:_t,setLineWidth:Xe,setPolygonOffset:Vt,setScissorTest:We,activeTexture:T,bindTexture:_,unbindTexture:B,compressedTexImage2D:te,compressedTexImage3D:se,texImage2D:Pe,texImage3D:qe,updateUBOMapping:yt,uniformBlockBinding:lt,texStorage2D:bt,texStorage3D:ce,texSubImage2D:$,texSubImage3D:Oe,compressedTexSubImage2D:ve,compressedTexSubImage3D:Re,scissor:Ke,viewport:Ie,reset:Ot}}function Bp(n,e,t,i){let s=aM(i);switch(t){case rm:return n*e;case om:return n*e;case lm:return n*e*2;case co:return n*e/s.components*s.byteLength;case Qu:return n*e/s.components*s.byteLength;case cm:return n*e*2/s.components*s.byteLength;case ef:return n*e*2/s.components*s.byteLength;case am:return n*e*3/s.components*s.byteLength;case Ai:return n*e*4/s.components*s.byteLength;case tf:return n*e*4/s.components*s.byteLength;case El:case Tl:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case Al:case Rl:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case Gh:case Xh:return Math.max(n,16)*Math.max(e,8)/4;case Vh:case Wh:return Math.max(n,8)*Math.max(e,8)/2;case qh:case Yh:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case Zh:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case jh:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case Kh:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case Jh:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case $h:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case Qh:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case eu:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case tu:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case nu:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case iu:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case su:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case ru:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case au:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case ou:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case lu:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case Cl:case cu:case hu:return Math.ceil(n/4)*Math.ceil(e/4)*16;case hm:case uu:return Math.ceil(n/4)*Math.ceil(e/4)*8;case fu:case du:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function aM(n){switch(n){case Ri:case nm:return{byteLength:1,components:1};case Ja:case im:case lo:return{byteLength:2,components:1};case Ju:case $u:return{byteLength:2,components:4};case cr:case Ku:case Vi:return{byteLength:4,components:1};case sm:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}function oM(n,e,t,i,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new nt,h=new WeakMap,f,u=new WeakMap,d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(T,_){return d?new OffscreenCanvas(T,_):kl("canvas")}function x(T,_,B){let te=1,se=We(T);if((se.width>B||se.height>B)&&(te=B/Math.max(se.width,se.height)),te<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){let $=Math.floor(te*se.width),Oe=Math.floor(te*se.height);f===void 0&&(f=g($,Oe));let ve=_?g($,Oe):f;return ve.width=$,ve.height=Oe,ve.getContext("2d").drawImage(T,0,0,$,Oe),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+se.width+"x"+se.height+") to ("+$+"x"+Oe+")."),ve}else return"data"in T&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+se.width+"x"+se.height+")."),T;return T}function m(T){return T.generateMipmaps}function p(T){n.generateMipmap(T)}function w(T){return T.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?n.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function v(T,_,B,te,se=!1){if(T!==null){if(n[T]!==void 0)return n[T];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let $=_;if(_===n.RED&&(B===n.FLOAT&&($=n.R32F),B===n.HALF_FLOAT&&($=n.R16F),B===n.UNSIGNED_BYTE&&($=n.R8)),_===n.RED_INTEGER&&(B===n.UNSIGNED_BYTE&&($=n.R8UI),B===n.UNSIGNED_SHORT&&($=n.R16UI),B===n.UNSIGNED_INT&&($=n.R32UI),B===n.BYTE&&($=n.R8I),B===n.SHORT&&($=n.R16I),B===n.INT&&($=n.R32I)),_===n.RG&&(B===n.FLOAT&&($=n.RG32F),B===n.HALF_FLOAT&&($=n.RG16F),B===n.UNSIGNED_BYTE&&($=n.RG8)),_===n.RG_INTEGER&&(B===n.UNSIGNED_BYTE&&($=n.RG8UI),B===n.UNSIGNED_SHORT&&($=n.RG16UI),B===n.UNSIGNED_INT&&($=n.RG32UI),B===n.BYTE&&($=n.RG8I),B===n.SHORT&&($=n.RG16I),B===n.INT&&($=n.RG32I)),_===n.RGB_INTEGER&&(B===n.UNSIGNED_BYTE&&($=n.RGB8UI),B===n.UNSIGNED_SHORT&&($=n.RGB16UI),B===n.UNSIGNED_INT&&($=n.RGB32UI),B===n.BYTE&&($=n.RGB8I),B===n.SHORT&&($=n.RGB16I),B===n.INT&&($=n.RGB32I)),_===n.RGBA_INTEGER&&(B===n.UNSIGNED_BYTE&&($=n.RGBA8UI),B===n.UNSIGNED_SHORT&&($=n.RGBA16UI),B===n.UNSIGNED_INT&&($=n.RGBA32UI),B===n.BYTE&&($=n.RGBA8I),B===n.SHORT&&($=n.RGBA16I),B===n.INT&&($=n.RGBA32I)),_===n.RGB&&B===n.UNSIGNED_INT_5_9_9_9_REV&&($=n.RGB9_E5),_===n.RGBA){let Oe=se?ic:St.getTransfer(te);B===n.FLOAT&&($=n.RGBA32F),B===n.HALF_FLOAT&&($=n.RGBA16F),B===n.UNSIGNED_BYTE&&($=Oe===Dt?n.SRGB8_ALPHA8:n.RGBA8),B===n.UNSIGNED_SHORT_4_4_4_4&&($=n.RGBA4),B===n.UNSIGNED_SHORT_5_5_5_1&&($=n.RGB5_A1)}return($===n.R16F||$===n.R32F||$===n.RG16F||$===n.RG32F||$===n.RGBA16F||$===n.RGBA32F)&&e.get("EXT_color_buffer_float"),$}function M(T,_){let B;return T?_===null||_===cr||_===na?B=n.DEPTH24_STENCIL8:_===Vi?B=n.DEPTH32F_STENCIL8:_===Ja&&(B=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):_===null||_===cr||_===na?B=n.DEPTH_COMPONENT24:_===Vi?B=n.DEPTH_COMPONENT32F:_===Ja&&(B=n.DEPTH_COMPONENT16),B}function D(T,_){return m(T)===!0||T.isFramebufferTexture&&T.minFilter!==mn&&T.minFilter!==Hi?Math.log2(Math.max(_.width,_.height))+1:T.mipmaps!==void 0&&T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?_.mipmaps.length:1}function R(T){let _=T.target;_.removeEventListener("dispose",R),I(_),_.isVideoTexture&&h.delete(_)}function C(T){let _=T.target;_.removeEventListener("dispose",C),y(_)}function I(T){let _=i.get(T);if(_.__webglInit===void 0)return;let B=T.source,te=u.get(B);if(te){let se=te[_.__cacheKey];se.usedTimes--,se.usedTimes===0&&S(T),Object.keys(te).length===0&&u.delete(B)}i.remove(T)}function S(T){let _=i.get(T);n.deleteTexture(_.__webglTexture);let B=T.source,te=u.get(B);delete te[_.__cacheKey],a.memory.textures--}function y(T){let _=i.get(T);if(T.depthTexture&&(T.depthTexture.dispose(),i.remove(T.depthTexture)),T.isWebGLCubeRenderTarget)for(let te=0;te<6;te++){if(Array.isArray(_.__webglFramebuffer[te]))for(let se=0;se<_.__webglFramebuffer[te].length;se++)n.deleteFramebuffer(_.__webglFramebuffer[te][se]);else n.deleteFramebuffer(_.__webglFramebuffer[te]);_.__webglDepthbuffer&&n.deleteRenderbuffer(_.__webglDepthbuffer[te])}else{if(Array.isArray(_.__webglFramebuffer))for(let te=0;te<_.__webglFramebuffer.length;te++)n.deleteFramebuffer(_.__webglFramebuffer[te]);else n.deleteFramebuffer(_.__webglFramebuffer);if(_.__webglDepthbuffer&&n.deleteRenderbuffer(_.__webglDepthbuffer),_.__webglMultisampledFramebuffer&&n.deleteFramebuffer(_.__webglMultisampledFramebuffer),_.__webglColorRenderbuffer)for(let te=0;te<_.__webglColorRenderbuffer.length;te++)_.__webglColorRenderbuffer[te]&&n.deleteRenderbuffer(_.__webglColorRenderbuffer[te]);_.__webglDepthRenderbuffer&&n.deleteRenderbuffer(_.__webglDepthRenderbuffer)}let B=T.textures;for(let te=0,se=B.length;te<se;te++){let $=i.get(B[te]);$.__webglTexture&&(n.deleteTexture($.__webglTexture),a.memory.textures--),i.remove(B[te])}i.remove(T)}let E=0;function O(){E=0}function F(){let T=E;return T>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+T+" texture units while this GPU supports only "+s.maxTextures),E+=1,T}function W(T){let _=[];return _.push(T.wrapS),_.push(T.wrapT),_.push(T.wrapR||0),_.push(T.magFilter),_.push(T.minFilter),_.push(T.anisotropy),_.push(T.internalFormat),_.push(T.format),_.push(T.type),_.push(T.generateMipmaps),_.push(T.premultiplyAlpha),_.push(T.flipY),_.push(T.unpackAlignment),_.push(T.colorSpace),_.join()}function j(T,_){let B=i.get(T);if(T.isVideoTexture&&Xe(T),T.isRenderTargetTexture===!1&&T.version>0&&B.__version!==T.version){let te=T.image;if(te===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(te.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Q(B,T,_);return}}t.bindTexture(n.TEXTURE_2D,B.__webglTexture,n.TEXTURE0+_)}function q(T,_){let B=i.get(T);if(T.version>0&&B.__version!==T.version){Q(B,T,_);return}t.bindTexture(n.TEXTURE_2D_ARRAY,B.__webglTexture,n.TEXTURE0+_)}function ae(T,_){let B=i.get(T);if(T.version>0&&B.__version!==T.version){Q(B,T,_);return}t.bindTexture(n.TEXTURE_3D,B.__webglTexture,n.TEXTURE0+_)}function Y(T,_){let B=i.get(T);if(T.version>0&&B.__version!==T.version){ue(B,T,_);return}t.bindTexture(n.TEXTURE_CUBE_MAP,B.__webglTexture,n.TEXTURE0+_)}let _e={[Ka]:n.REPEAT,[lr]:n.CLAMP_TO_EDGE,[Hh]:n.MIRRORED_REPEAT},Ae={[mn]:n.NEAREST,[Xg]:n.NEAREST_MIPMAP_NEAREST,[Zo]:n.NEAREST_MIPMAP_LINEAR,[Hi]:n.LINEAR,[Jc]:n.LINEAR_MIPMAP_NEAREST,[ls]:n.LINEAR_MIPMAP_LINEAR},Ve={[jg]:n.NEVER,[tx]:n.ALWAYS,[Kg]:n.LESS,[fm]:n.LEQUAL,[Jg]:n.EQUAL,[ex]:n.GEQUAL,[$g]:n.GREATER,[Qg]:n.NOTEQUAL};function ft(T,_){if(_.type===Vi&&e.has("OES_texture_float_linear")===!1&&(_.magFilter===Hi||_.magFilter===Jc||_.magFilter===Zo||_.magFilter===ls||_.minFilter===Hi||_.minFilter===Jc||_.minFilter===Zo||_.minFilter===ls)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(T,n.TEXTURE_WRAP_S,_e[_.wrapS]),n.texParameteri(T,n.TEXTURE_WRAP_T,_e[_.wrapT]),(T===n.TEXTURE_3D||T===n.TEXTURE_2D_ARRAY)&&n.texParameteri(T,n.TEXTURE_WRAP_R,_e[_.wrapR]),n.texParameteri(T,n.TEXTURE_MAG_FILTER,Ae[_.magFilter]),n.texParameteri(T,n.TEXTURE_MIN_FILTER,Ae[_.minFilter]),_.compareFunction&&(n.texParameteri(T,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(T,n.TEXTURE_COMPARE_FUNC,Ve[_.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(_.magFilter===mn||_.minFilter!==Zo&&_.minFilter!==ls||_.type===Vi&&e.has("OES_texture_float_linear")===!1)return;if(_.anisotropy>1||i.get(_).__currentAnisotropy){let B=e.get("EXT_texture_filter_anisotropic");n.texParameterf(T,B.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(_.anisotropy,s.getMaxAnisotropy())),i.get(_).__currentAnisotropy=_.anisotropy}}}function Nt(T,_){let B=!1;T.__webglInit===void 0&&(T.__webglInit=!0,_.addEventListener("dispose",R));let te=_.source,se=u.get(te);se===void 0&&(se={},u.set(te,se));let $=W(_);if($!==T.__cacheKey){se[$]===void 0&&(se[$]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,B=!0),se[$].usedTimes++;let Oe=se[T.__cacheKey];Oe!==void 0&&(se[T.__cacheKey].usedTimes--,Oe.usedTimes===0&&S(_)),T.__cacheKey=$,T.__webglTexture=se[$].texture}return B}function Q(T,_,B){let te=n.TEXTURE_2D;(_.isDataArrayTexture||_.isCompressedArrayTexture)&&(te=n.TEXTURE_2D_ARRAY),_.isData3DTexture&&(te=n.TEXTURE_3D);let se=Nt(T,_),$=_.source;t.bindTexture(te,T.__webglTexture,n.TEXTURE0+B);let Oe=i.get($);if($.version!==Oe.__version||se===!0){t.activeTexture(n.TEXTURE0+B);let ve=St.getPrimaries(St.workingColorSpace),Re=_.colorSpace===Bi?null:St.getPrimaries(_.colorSpace),bt=_.colorSpace===Bi||ve===Re?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,_.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,_.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,bt);let ce=x(_.image,!1,s.maxTextureSize);ce=Vt(_,ce);let Pe=r.convert(_.format,_.colorSpace),qe=r.convert(_.type),Ke=v(_.internalFormat,Pe,qe,_.colorSpace,_.isVideoTexture);ft(te,_);let Ie,yt=_.mipmaps,lt=_.isVideoTexture!==!0,Ot=Oe.__version===void 0||se===!0,L=$.dataReady,xe=D(_,ce);if(_.isDepthTexture)Ke=M(_.format===ia,_.type),Ot&&(lt?t.texStorage2D(n.TEXTURE_2D,1,Ke,ce.width,ce.height):t.texImage2D(n.TEXTURE_2D,0,Ke,ce.width,ce.height,0,Pe,qe,null));else if(_.isDataTexture)if(yt.length>0){lt&&Ot&&t.texStorage2D(n.TEXTURE_2D,xe,Ke,yt[0].width,yt[0].height);for(let Z=0,ne=yt.length;Z<ne;Z++)Ie=yt[Z],lt?L&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Ie.width,Ie.height,Pe,qe,Ie.data):t.texImage2D(n.TEXTURE_2D,Z,Ke,Ie.width,Ie.height,0,Pe,qe,Ie.data);_.generateMipmaps=!1}else lt?(Ot&&t.texStorage2D(n.TEXTURE_2D,xe,Ke,ce.width,ce.height),L&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,ce.width,ce.height,Pe,qe,ce.data)):t.texImage2D(n.TEXTURE_2D,0,Ke,ce.width,ce.height,0,Pe,qe,ce.data);else if(_.isCompressedTexture)if(_.isCompressedArrayTexture){lt&&Ot&&t.texStorage3D(n.TEXTURE_2D_ARRAY,xe,Ke,yt[0].width,yt[0].height,ce.depth);for(let Z=0,ne=yt.length;Z<ne;Z++)if(Ie=yt[Z],_.format!==Ai)if(Pe!==null)if(lt){if(L)if(_.layerUpdates.size>0){let we=Bp(Ie.width,Ie.height,_.format,_.type);for(let Me of _.layerUpdates){let rt=Ie.data.subarray(Me*we/Ie.data.BYTES_PER_ELEMENT,(Me+1)*we/Ie.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,Me,Ie.width,Ie.height,1,Pe,rt)}_.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,0,Ie.width,Ie.height,ce.depth,Pe,Ie.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,Z,Ke,Ie.width,Ie.height,ce.depth,0,Ie.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else lt?L&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,0,Ie.width,Ie.height,ce.depth,Pe,qe,Ie.data):t.texImage3D(n.TEXTURE_2D_ARRAY,Z,Ke,Ie.width,Ie.height,ce.depth,0,Pe,qe,Ie.data)}else{lt&&Ot&&t.texStorage2D(n.TEXTURE_2D,xe,Ke,yt[0].width,yt[0].height);for(let Z=0,ne=yt.length;Z<ne;Z++)Ie=yt[Z],_.format!==Ai?Pe!==null?lt?L&&t.compressedTexSubImage2D(n.TEXTURE_2D,Z,0,0,Ie.width,Ie.height,Pe,Ie.data):t.compressedTexImage2D(n.TEXTURE_2D,Z,Ke,Ie.width,Ie.height,0,Ie.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):lt?L&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Ie.width,Ie.height,Pe,qe,Ie.data):t.texImage2D(n.TEXTURE_2D,Z,Ke,Ie.width,Ie.height,0,Pe,qe,Ie.data)}else if(_.isDataArrayTexture)if(lt){if(Ot&&t.texStorage3D(n.TEXTURE_2D_ARRAY,xe,Ke,ce.width,ce.height,ce.depth),L)if(_.layerUpdates.size>0){let Z=Bp(ce.width,ce.height,_.format,_.type);for(let ne of _.layerUpdates){let we=ce.data.subarray(ne*Z/ce.data.BYTES_PER_ELEMENT,(ne+1)*Z/ce.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,ne,ce.width,ce.height,1,Pe,qe,we)}_.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,ce.width,ce.height,ce.depth,Pe,qe,ce.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,Ke,ce.width,ce.height,ce.depth,0,Pe,qe,ce.data);else if(_.isData3DTexture)lt?(Ot&&t.texStorage3D(n.TEXTURE_3D,xe,Ke,ce.width,ce.height,ce.depth),L&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,ce.width,ce.height,ce.depth,Pe,qe,ce.data)):t.texImage3D(n.TEXTURE_3D,0,Ke,ce.width,ce.height,ce.depth,0,Pe,qe,ce.data);else if(_.isFramebufferTexture){if(Ot)if(lt)t.texStorage2D(n.TEXTURE_2D,xe,Ke,ce.width,ce.height);else{let Z=ce.width,ne=ce.height;for(let we=0;we<xe;we++)t.texImage2D(n.TEXTURE_2D,we,Ke,Z,ne,0,Pe,qe,null),Z>>=1,ne>>=1}}else if(yt.length>0){if(lt&&Ot){let Z=We(yt[0]);t.texStorage2D(n.TEXTURE_2D,xe,Ke,Z.width,Z.height)}for(let Z=0,ne=yt.length;Z<ne;Z++)Ie=yt[Z],lt?L&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Pe,qe,Ie):t.texImage2D(n.TEXTURE_2D,Z,Ke,Pe,qe,Ie);_.generateMipmaps=!1}else if(lt){if(Ot){let Z=We(ce);t.texStorage2D(n.TEXTURE_2D,xe,Ke,Z.width,Z.height)}L&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Pe,qe,ce)}else t.texImage2D(n.TEXTURE_2D,0,Ke,Pe,qe,ce);m(_)&&p(te),Oe.__version=$.version,_.onUpdate&&_.onUpdate(_)}T.__version=_.version}function ue(T,_,B){if(_.image.length!==6)return;let te=Nt(T,_),se=_.source;t.bindTexture(n.TEXTURE_CUBE_MAP,T.__webglTexture,n.TEXTURE0+B);let $=i.get(se);if(se.version!==$.__version||te===!0){t.activeTexture(n.TEXTURE0+B);let Oe=St.getPrimaries(St.workingColorSpace),ve=_.colorSpace===Bi?null:St.getPrimaries(_.colorSpace),Re=_.colorSpace===Bi||Oe===ve?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,_.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,_.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Re);let bt=_.isCompressedTexture||_.image[0].isCompressedTexture,ce=_.image[0]&&_.image[0].isDataTexture,Pe=[];for(let ne=0;ne<6;ne++)!bt&&!ce?Pe[ne]=x(_.image[ne],!0,s.maxCubemapSize):Pe[ne]=ce?_.image[ne].image:_.image[ne],Pe[ne]=Vt(_,Pe[ne]);let qe=Pe[0],Ke=r.convert(_.format,_.colorSpace),Ie=r.convert(_.type),yt=v(_.internalFormat,Ke,Ie,_.colorSpace),lt=_.isVideoTexture!==!0,Ot=$.__version===void 0||te===!0,L=se.dataReady,xe=D(_,qe);ft(n.TEXTURE_CUBE_MAP,_);let Z;if(bt){lt&&Ot&&t.texStorage2D(n.TEXTURE_CUBE_MAP,xe,yt,qe.width,qe.height);for(let ne=0;ne<6;ne++){Z=Pe[ne].mipmaps;for(let we=0;we<Z.length;we++){let Me=Z[we];_.format!==Ai?Ke!==null?lt?L&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we,0,0,Me.width,Me.height,Ke,Me.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we,yt,Me.width,Me.height,0,Me.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):lt?L&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we,0,0,Me.width,Me.height,Ke,Ie,Me.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we,yt,Me.width,Me.height,0,Ke,Ie,Me.data)}}}else{if(Z=_.mipmaps,lt&&Ot){Z.length>0&&xe++;let ne=We(Pe[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,xe,yt,ne.width,ne.height)}for(let ne=0;ne<6;ne++)if(ce){lt?L&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,0,0,0,Pe[ne].width,Pe[ne].height,Ke,Ie,Pe[ne].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,0,yt,Pe[ne].width,Pe[ne].height,0,Ke,Ie,Pe[ne].data);for(let we=0;we<Z.length;we++){let rt=Z[we].image[ne].image;lt?L&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we+1,0,0,rt.width,rt.height,Ke,Ie,rt.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we+1,yt,rt.width,rt.height,0,Ke,Ie,rt.data)}}else{lt?L&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,0,0,0,Ke,Ie,Pe[ne]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,0,yt,Ke,Ie,Pe[ne]);for(let we=0;we<Z.length;we++){let Me=Z[we];lt?L&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we+1,0,0,Ke,Ie,Me.image[ne]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ne,we+1,yt,Ke,Ie,Me.image[ne])}}}m(_)&&p(n.TEXTURE_CUBE_MAP),$.__version=se.version,_.onUpdate&&_.onUpdate(_)}T.__version=_.version}function Fe(T,_,B,te,se,$){let Oe=r.convert(B.format,B.colorSpace),ve=r.convert(B.type),Re=v(B.internalFormat,Oe,ve,B.colorSpace),bt=i.get(_),ce=i.get(B);if(ce.__renderTarget=_,!bt.__hasExternalTextures){let Pe=Math.max(1,_.width>>$),qe=Math.max(1,_.height>>$);se===n.TEXTURE_3D||se===n.TEXTURE_2D_ARRAY?t.texImage3D(se,$,Re,Pe,qe,_.depth,0,Oe,ve,null):t.texImage2D(se,$,Re,Pe,qe,0,Oe,ve,null)}t.bindFramebuffer(n.FRAMEBUFFER,T),_t(_)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,te,se,ce.__webglTexture,0,xt(_)):(se===n.TEXTURE_2D||se>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&se<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,te,se,ce.__webglTexture,$),t.bindFramebuffer(n.FRAMEBUFFER,null)}function ye(T,_,B){if(n.bindRenderbuffer(n.RENDERBUFFER,T),_.depthBuffer){let te=_.depthTexture,se=te&&te.isDepthTexture?te.type:null,$=M(_.stencilBuffer,se),Oe=_.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ve=xt(_);_t(_)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ve,$,_.width,_.height):B?n.renderbufferStorageMultisample(n.RENDERBUFFER,ve,$,_.width,_.height):n.renderbufferStorage(n.RENDERBUFFER,$,_.width,_.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Oe,n.RENDERBUFFER,T)}else{let te=_.textures;for(let se=0;se<te.length;se++){let $=te[se],Oe=r.convert($.format,$.colorSpace),ve=r.convert($.type),Re=v($.internalFormat,Oe,ve,$.colorSpace),bt=xt(_);B&&_t(_)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,bt,Re,_.width,_.height):_t(_)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,bt,Re,_.width,_.height):n.renderbufferStorage(n.RENDERBUFFER,Re,_.width,_.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function Ze(T,_){if(_&&_.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(n.FRAMEBUFFER,T),!(_.depthTexture&&_.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let te=i.get(_.depthTexture);te.__renderTarget=_,(!te.__webglTexture||_.depthTexture.image.width!==_.width||_.depthTexture.image.height!==_.height)&&(_.depthTexture.image.width=_.width,_.depthTexture.image.height=_.height,_.depthTexture.needsUpdate=!0),j(_.depthTexture,0);let se=te.__webglTexture,$=xt(_);if(_.depthTexture.format===jr)_t(_)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,se,0,$):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,se,0);else if(_.depthTexture.format===ia)_t(_)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,se,0,$):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,se,0);else throw new Error("Unknown depthTexture format")}function st(T){let _=i.get(T),B=T.isWebGLCubeRenderTarget===!0;if(_.__boundDepthTexture!==T.depthTexture){let te=T.depthTexture;if(_.__depthDisposeCallback&&_.__depthDisposeCallback(),te){let se=()=>{delete _.__boundDepthTexture,delete _.__depthDisposeCallback,te.removeEventListener("dispose",se)};te.addEventListener("dispose",se),_.__depthDisposeCallback=se}_.__boundDepthTexture=te}if(T.depthTexture&&!_.__autoAllocateDepthBuffer){if(B)throw new Error("target.depthTexture not supported in Cube render targets");Ze(_.__webglFramebuffer,T)}else if(B){_.__webglDepthbuffer=[];for(let te=0;te<6;te++)if(t.bindFramebuffer(n.FRAMEBUFFER,_.__webglFramebuffer[te]),_.__webglDepthbuffer[te]===void 0)_.__webglDepthbuffer[te]=n.createRenderbuffer(),ye(_.__webglDepthbuffer[te],T,!1);else{let se=T.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,$=_.__webglDepthbuffer[te];n.bindRenderbuffer(n.RENDERBUFFER,$),n.framebufferRenderbuffer(n.FRAMEBUFFER,se,n.RENDERBUFFER,$)}}else if(t.bindFramebuffer(n.FRAMEBUFFER,_.__webglFramebuffer),_.__webglDepthbuffer===void 0)_.__webglDepthbuffer=n.createRenderbuffer(),ye(_.__webglDepthbuffer,T,!1);else{let te=T.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,se=_.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,se),n.framebufferRenderbuffer(n.FRAMEBUFFER,te,n.RENDERBUFFER,se)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function dt(T,_,B){let te=i.get(T);_!==void 0&&Fe(te.__webglFramebuffer,T,T.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),B!==void 0&&st(T)}function Zt(T){let _=T.texture,B=i.get(T),te=i.get(_);T.addEventListener("dispose",C);let se=T.textures,$=T.isWebGLCubeRenderTarget===!0,Oe=se.length>1;if(Oe||(te.__webglTexture===void 0&&(te.__webglTexture=n.createTexture()),te.__version=_.version,a.memory.textures++),$){B.__webglFramebuffer=[];for(let ve=0;ve<6;ve++)if(_.mipmaps&&_.mipmaps.length>0){B.__webglFramebuffer[ve]=[];for(let Re=0;Re<_.mipmaps.length;Re++)B.__webglFramebuffer[ve][Re]=n.createFramebuffer()}else B.__webglFramebuffer[ve]=n.createFramebuffer()}else{if(_.mipmaps&&_.mipmaps.length>0){B.__webglFramebuffer=[];for(let ve=0;ve<_.mipmaps.length;ve++)B.__webglFramebuffer[ve]=n.createFramebuffer()}else B.__webglFramebuffer=n.createFramebuffer();if(Oe)for(let ve=0,Re=se.length;ve<Re;ve++){let bt=i.get(se[ve]);bt.__webglTexture===void 0&&(bt.__webglTexture=n.createTexture(),a.memory.textures++)}if(T.samples>0&&_t(T)===!1){B.__webglMultisampledFramebuffer=n.createFramebuffer(),B.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,B.__webglMultisampledFramebuffer);for(let ve=0;ve<se.length;ve++){let Re=se[ve];B.__webglColorRenderbuffer[ve]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,B.__webglColorRenderbuffer[ve]);let bt=r.convert(Re.format,Re.colorSpace),ce=r.convert(Re.type),Pe=v(Re.internalFormat,bt,ce,Re.colorSpace,T.isXRRenderTarget===!0),qe=xt(T);n.renderbufferStorageMultisample(n.RENDERBUFFER,qe,Pe,T.width,T.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ve,n.RENDERBUFFER,B.__webglColorRenderbuffer[ve])}n.bindRenderbuffer(n.RENDERBUFFER,null),T.depthBuffer&&(B.__webglDepthRenderbuffer=n.createRenderbuffer(),ye(B.__webglDepthRenderbuffer,T,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if($){t.bindTexture(n.TEXTURE_CUBE_MAP,te.__webglTexture),ft(n.TEXTURE_CUBE_MAP,_);for(let ve=0;ve<6;ve++)if(_.mipmaps&&_.mipmaps.length>0)for(let Re=0;Re<_.mipmaps.length;Re++)Fe(B.__webglFramebuffer[ve][Re],T,_,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ve,Re);else Fe(B.__webglFramebuffer[ve],T,_,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ve,0);m(_)&&p(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(Oe){for(let ve=0,Re=se.length;ve<Re;ve++){let bt=se[ve],ce=i.get(bt);t.bindTexture(n.TEXTURE_2D,ce.__webglTexture),ft(n.TEXTURE_2D,bt),Fe(B.__webglFramebuffer,T,bt,n.COLOR_ATTACHMENT0+ve,n.TEXTURE_2D,0),m(bt)&&p(n.TEXTURE_2D)}t.unbindTexture()}else{let ve=n.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(ve=T.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(ve,te.__webglTexture),ft(ve,_),_.mipmaps&&_.mipmaps.length>0)for(let Re=0;Re<_.mipmaps.length;Re++)Fe(B.__webglFramebuffer[Re],T,_,n.COLOR_ATTACHMENT0,ve,Re);else Fe(B.__webglFramebuffer,T,_,n.COLOR_ATTACHMENT0,ve,0);m(_)&&p(ve),t.unbindTexture()}T.depthBuffer&&st(T)}function Mt(T){let _=T.textures;for(let B=0,te=_.length;B<te;B++){let se=_[B];if(m(se)){let $=w(T),Oe=i.get(se).__webglTexture;t.bindTexture($,Oe),p($),t.unbindTexture()}}}let nn=[],z=[];function di(T){if(T.samples>0){if(_t(T)===!1){let _=T.textures,B=T.width,te=T.height,se=n.COLOR_BUFFER_BIT,$=T.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Oe=i.get(T),ve=_.length>1;if(ve)for(let Re=0;Re<_.length;Re++)t.bindFramebuffer(n.FRAMEBUFFER,Oe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Re,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,Oe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Re,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,Oe.__webglMultisampledFramebuffer),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Oe.__webglFramebuffer);for(let Re=0;Re<_.length;Re++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(se|=n.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(se|=n.STENCIL_BUFFER_BIT)),ve){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Oe.__webglColorRenderbuffer[Re]);let bt=i.get(_[Re]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,bt,0)}n.blitFramebuffer(0,0,B,te,0,0,B,te,se,n.NEAREST),l===!0&&(nn.length=0,z.length=0,nn.push(n.COLOR_ATTACHMENT0+Re),T.depthBuffer&&T.resolveDepthBuffer===!1&&(nn.push($),z.push($),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,z)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,nn))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),ve)for(let Re=0;Re<_.length;Re++){t.bindFramebuffer(n.FRAMEBUFFER,Oe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Re,n.RENDERBUFFER,Oe.__webglColorRenderbuffer[Re]);let bt=i.get(_[Re]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,Oe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Re,n.TEXTURE_2D,bt,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Oe.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.resolveDepthBuffer===!1&&l){let _=T.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[_])}}}function xt(T){return Math.min(s.maxSamples,T.samples)}function _t(T){let _=i.get(T);return T.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&_.__useRenderToTexture!==!1}function Xe(T){let _=a.render.frame;h.get(T)!==_&&(h.set(T,_),T.update())}function Vt(T,_){let B=T.colorSpace,te=T.format,se=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||B!==ca&&B!==Bi&&(St.getTransfer(B)===Dt?(te!==Ai||se!==Ri)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",B)),_}function We(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(c.width=T.naturalWidth||T.width,c.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(c.width=T.displayWidth,c.height=T.displayHeight):(c.width=T.width,c.height=T.height),c}this.allocateTextureUnit=F,this.resetTextureUnits=O,this.setTexture2D=j,this.setTexture2DArray=q,this.setTexture3D=ae,this.setTextureCube=Y,this.rebindTextures=dt,this.setupRenderTarget=Zt,this.updateRenderTargetMipmap=Mt,this.updateMultisampleRenderTarget=di,this.setupDepthRenderbuffer=st,this.setupFrameBufferTexture=Fe,this.useMultisampledRTT=_t}function lM(n,e){function t(i,s=Bi){let r,a=St.getTransfer(s);if(i===Ri)return n.UNSIGNED_BYTE;if(i===Ju)return n.UNSIGNED_SHORT_4_4_4_4;if(i===$u)return n.UNSIGNED_SHORT_5_5_5_1;if(i===sm)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===nm)return n.BYTE;if(i===im)return n.SHORT;if(i===Ja)return n.UNSIGNED_SHORT;if(i===Ku)return n.INT;if(i===cr)return n.UNSIGNED_INT;if(i===Vi)return n.FLOAT;if(i===lo)return n.HALF_FLOAT;if(i===rm)return n.ALPHA;if(i===am)return n.RGB;if(i===Ai)return n.RGBA;if(i===om)return n.LUMINANCE;if(i===lm)return n.LUMINANCE_ALPHA;if(i===jr)return n.DEPTH_COMPONENT;if(i===ia)return n.DEPTH_STENCIL;if(i===co)return n.RED;if(i===Qu)return n.RED_INTEGER;if(i===cm)return n.RG;if(i===ef)return n.RG_INTEGER;if(i===tf)return n.RGBA_INTEGER;if(i===El||i===Tl||i===Al||i===Rl)if(a===Dt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===El)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Tl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Al)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Rl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===El)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Tl)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Al)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Rl)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Vh||i===Gh||i===Wh||i===Xh)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Vh)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Gh)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Wh)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Xh)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===qh||i===Yh||i===Zh)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(i===qh||i===Yh)return a===Dt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===Zh)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===jh||i===Kh||i===Jh||i===$h||i===Qh||i===eu||i===tu||i===nu||i===iu||i===su||i===ru||i===au||i===ou||i===lu)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(i===jh)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Kh)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Jh)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===$h)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Qh)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===eu)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===tu)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===nu)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===iu)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===su)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===ru)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===au)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===ou)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===lu)return a===Dt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Cl||i===cu||i===hu)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(i===Cl)return a===Dt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===cu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===hu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===hm||i===uu||i===fu||i===du)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(i===Cl)return r.COMPRESSED_RED_RGTC1_EXT;if(i===uu)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===fu)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===du)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===na?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}var Cu=class extends Un{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e}},me=class extends ln{constructor(){super(),this.isGroup=!0,this.type="Group"}},cM={type:"move"},Za=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new me,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new me,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new P,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new P),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new me,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new P,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new P),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(let x of e.hand.values()){let m=t.getJointPose(x,i),p=this._getHandJoint(c,x);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],u=h.position.distanceTo(f.position),d=.02,g=.005;c.inputState.pinching&&u>d+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&u<=d-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(s=t.getPose(e.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(cM)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new me;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},hM=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,uM=`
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

}`,Pu=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,i){if(this.texture===null){let s=new Kn,r=e.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!=i.depthNear||t.depthFar!=i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new ri({vertexShader:hM,fragmentShader:uM,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Ce(new ai(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Iu=class extends Os{constructor(e,t){super();let i=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,f=null,u=null,d=null,g=null,x=new Pu,m=t.getContextAttributes(),p=null,w=null,v=[],M=[],D=new nt,R=null,C=new Un;C.viewport=new Et;let I=new Un;I.viewport=new Et;let S=[C,I],y=new Cu,E=null,O=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Q){let ue=v[Q];return ue===void 0&&(ue=new Za,v[Q]=ue),ue.getTargetRaySpace()},this.getControllerGrip=function(Q){let ue=v[Q];return ue===void 0&&(ue=new Za,v[Q]=ue),ue.getGripSpace()},this.getHand=function(Q){let ue=v[Q];return ue===void 0&&(ue=new Za,v[Q]=ue),ue.getHandSpace()};function F(Q){let ue=M.indexOf(Q.inputSource);if(ue===-1)return;let Fe=v[ue];Fe!==void 0&&(Fe.update(Q.inputSource,Q.frame,c||a),Fe.dispatchEvent({type:Q.type,data:Q.inputSource}))}function W(){s.removeEventListener("select",F),s.removeEventListener("selectstart",F),s.removeEventListener("selectend",F),s.removeEventListener("squeeze",F),s.removeEventListener("squeezestart",F),s.removeEventListener("squeezeend",F),s.removeEventListener("end",W),s.removeEventListener("inputsourceschange",j);for(let Q=0;Q<v.length;Q++){let ue=M[Q];ue!==null&&(M[Q]=null,v[Q].disconnect(ue))}E=null,O=null,x.reset(),e.setRenderTarget(p),d=null,u=null,f=null,s=null,w=null,Nt.stop(),i.isPresenting=!1,e.setPixelRatio(R),e.setSize(D.width,D.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Q){r=Q,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Q){o=Q,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(Q){c=Q},this.getBaseLayer=function(){return u!==null?u:d},this.getBinding=function(){return f},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(Q){if(s=Q,s!==null){if(p=e.getRenderTarget(),s.addEventListener("select",F),s.addEventListener("selectstart",F),s.addEventListener("selectend",F),s.addEventListener("squeeze",F),s.addEventListener("squeezestart",F),s.addEventListener("squeezeend",F),s.addEventListener("end",W),s.addEventListener("inputsourceschange",j),m.xrCompatible!==!0&&await t.makeXRCompatible(),R=e.getPixelRatio(),e.getSize(D),s.renderState.layers===void 0){let ue={antialias:m.antialias,alpha:!0,depth:m.depth,stencil:m.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,t,ue),s.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),w=new fs(d.framebufferWidth,d.framebufferHeight,{format:Ai,type:Ri,colorSpace:e.outputColorSpace,stencilBuffer:m.stencil})}else{let ue=null,Fe=null,ye=null;m.depth&&(ye=m.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ue=m.stencil?ia:jr,Fe=m.stencil?na:cr);let Ze={colorFormat:t.RGBA8,depthFormat:ye,scaleFactor:r};f=new XRWebGLBinding(s,t),u=f.createProjectionLayer(Ze),s.updateRenderState({layers:[u]}),e.setPixelRatio(1),e.setSize(u.textureWidth,u.textureHeight,!1),w=new fs(u.textureWidth,u.textureHeight,{format:Ai,type:Ri,depthTexture:new Hl(u.textureWidth,u.textureHeight,Fe,void 0,void 0,void 0,void 0,void 0,void 0,ue),stencilBuffer:m.stencil,colorSpace:e.outputColorSpace,samples:m.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1})}w.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Nt.setContext(s),Nt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function j(Q){for(let ue=0;ue<Q.removed.length;ue++){let Fe=Q.removed[ue],ye=M.indexOf(Fe);ye>=0&&(M[ye]=null,v[ye].disconnect(Fe))}for(let ue=0;ue<Q.added.length;ue++){let Fe=Q.added[ue],ye=M.indexOf(Fe);if(ye===-1){for(let st=0;st<v.length;st++)if(st>=M.length){M.push(Fe),ye=st;break}else if(M[st]===null){M[st]=Fe,ye=st;break}if(ye===-1)break}let Ze=v[ye];Ze&&Ze.connect(Fe)}}let q=new P,ae=new P;function Y(Q,ue,Fe){q.setFromMatrixPosition(ue.matrixWorld),ae.setFromMatrixPosition(Fe.matrixWorld);let ye=q.distanceTo(ae),Ze=ue.projectionMatrix.elements,st=Fe.projectionMatrix.elements,dt=Ze[14]/(Ze[10]-1),Zt=Ze[14]/(Ze[10]+1),Mt=(Ze[9]+1)/Ze[5],nn=(Ze[9]-1)/Ze[5],z=(Ze[8]-1)/Ze[0],di=(st[8]+1)/st[0],xt=dt*z,_t=dt*di,Xe=ye/(-z+di),Vt=Xe*-z;if(ue.matrixWorld.decompose(Q.position,Q.quaternion,Q.scale),Q.translateX(Vt),Q.translateZ(Xe),Q.matrixWorld.compose(Q.position,Q.quaternion,Q.scale),Q.matrixWorldInverse.copy(Q.matrixWorld).invert(),Ze[10]===-1)Q.projectionMatrix.copy(ue.projectionMatrix),Q.projectionMatrixInverse.copy(ue.projectionMatrixInverse);else{let We=dt+Xe,T=Zt+Xe,_=xt-Vt,B=_t+(ye-Vt),te=Mt*Zt/T*We,se=nn*Zt/T*We;Q.projectionMatrix.makePerspective(_,B,te,se,We,T),Q.projectionMatrixInverse.copy(Q.projectionMatrix).invert()}}function _e(Q,ue){ue===null?Q.matrixWorld.copy(Q.matrix):Q.matrixWorld.multiplyMatrices(ue.matrixWorld,Q.matrix),Q.matrixWorldInverse.copy(Q.matrixWorld).invert()}this.updateCamera=function(Q){if(s===null)return;let ue=Q.near,Fe=Q.far;x.texture!==null&&(x.depthNear>0&&(ue=x.depthNear),x.depthFar>0&&(Fe=x.depthFar)),y.near=I.near=C.near=ue,y.far=I.far=C.far=Fe,(E!==y.near||O!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),E=y.near,O=y.far),C.layers.mask=Q.layers.mask|2,I.layers.mask=Q.layers.mask|4,y.layers.mask=C.layers.mask|I.layers.mask;let ye=Q.parent,Ze=y.cameras;_e(y,ye);for(let st=0;st<Ze.length;st++)_e(Ze[st],ye);Ze.length===2?Y(y,C,I):y.projectionMatrix.copy(C.projectionMatrix),Ae(Q,y,ye)};function Ae(Q,ue,Fe){Fe===null?Q.matrix.copy(ue.matrixWorld):(Q.matrix.copy(Fe.matrixWorld),Q.matrix.invert(),Q.matrix.multiply(ue.matrixWorld)),Q.matrix.decompose(Q.position,Q.quaternion,Q.scale),Q.updateMatrixWorld(!0),Q.projectionMatrix.copy(ue.projectionMatrix),Q.projectionMatrixInverse.copy(ue.projectionMatrixInverse),Q.isPerspectiveCamera&&(Q.fov=$a*2*Math.atan(1/Q.projectionMatrix.elements[5]),Q.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(u===null&&d===null))return l},this.setFoveation=function(Q){l=Q,u!==null&&(u.fixedFoveation=Q),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Q)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(y)};let Ve=null;function ft(Q,ue){if(h=ue.getViewerPose(c||a),g=ue,h!==null){let Fe=h.views;d!==null&&(e.setRenderTargetFramebuffer(w,d.framebuffer),e.setRenderTarget(w));let ye=!1;Fe.length!==y.cameras.length&&(y.cameras.length=0,ye=!0);for(let st=0;st<Fe.length;st++){let dt=Fe[st],Zt=null;if(d!==null)Zt=d.getViewport(dt);else{let nn=f.getViewSubImage(u,dt);Zt=nn.viewport,st===0&&(e.setRenderTargetTextures(w,nn.colorTexture,u.ignoreDepthValues?void 0:nn.depthStencilTexture),e.setRenderTarget(w))}let Mt=S[st];Mt===void 0&&(Mt=new Un,Mt.layers.enable(st),Mt.viewport=new Et,S[st]=Mt),Mt.matrix.fromArray(dt.transform.matrix),Mt.matrix.decompose(Mt.position,Mt.quaternion,Mt.scale),Mt.projectionMatrix.fromArray(dt.projectionMatrix),Mt.projectionMatrixInverse.copy(Mt.projectionMatrix).invert(),Mt.viewport.set(Zt.x,Zt.y,Zt.width,Zt.height),st===0&&(y.matrix.copy(Mt.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),ye===!0&&y.cameras.push(Mt)}let Ze=s.enabledFeatures;if(Ze&&Ze.includes("depth-sensing")){let st=f.getDepthInformation(Fe[0]);st&&st.isValid&&st.texture&&x.init(e,st,s.renderState)}}for(let Fe=0;Fe<v.length;Fe++){let ye=M[Fe],Ze=v[Fe];ye!==null&&Ze!==void 0&&Ze.update(ye,ue,c||a)}Ve&&Ve(Q,ue),ue.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:ue}),g=null}let Nt=new gm;Nt.setAnimationLoop(ft),this.setAnimationLoop=function(Q){Ve=Q},this.dispose=function(){}}},sr=new Wn,fM=new vt;function dM(n,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function i(m,p){p.color.getRGB(m.fogColor.value,mm(n)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,w,v,M){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),f(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p)):p.isMeshStandardMaterial?(r(m,p),u(m,p),p.isMeshPhysicalMaterial&&d(m,p,M)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),x(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(a(m,p),p.isLineDashedMaterial&&o(m,p)):p.isPointsMaterial?l(m,p,w,v):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===wn&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===wn&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let w=e.get(p),v=w.envMap,M=w.envMapRotation;v&&(m.envMap.value=v,sr.copy(M),sr.x*=-1,sr.y*=-1,sr.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(sr.y*=-1,sr.z*=-1),m.envMapRotation.value.setFromMatrix4(fM.makeRotationFromEuler(sr)),m.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function a(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function o(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,w,v){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*w,m.scale.value=v*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function f(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function u(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,w){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===wn&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=w.texture,m.transmissionSamplerSize.value.set(w.width,w.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function x(m,p){let w=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(w.matrixWorld),m.nearDistance.value=w.shadow.camera.near,m.farDistance.value=w.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function pM(n,e,t,i){let s={},r={},a=[],o=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function l(w,v){let M=v.program;i.uniformBlockBinding(w,M)}function c(w,v){let M=s[w.id];M===void 0&&(g(w),M=h(w),s[w.id]=M,w.addEventListener("dispose",m));let D=v.program;i.updateUBOMapping(w,D);let R=e.render.frame;r[w.id]!==R&&(u(w),r[w.id]=R)}function h(w){let v=f();w.__bindingPointIndex=v;let M=n.createBuffer(),D=w.__size,R=w.usage;return n.bindBuffer(n.UNIFORM_BUFFER,M),n.bufferData(n.UNIFORM_BUFFER,D,R),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,v,M),M}function f(){for(let w=0;w<o;w++)if(a.indexOf(w)===-1)return a.push(w),w;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function u(w){let v=s[w.id],M=w.uniforms,D=w.__cache;n.bindBuffer(n.UNIFORM_BUFFER,v);for(let R=0,C=M.length;R<C;R++){let I=Array.isArray(M[R])?M[R]:[M[R]];for(let S=0,y=I.length;S<y;S++){let E=I[S];if(d(E,R,S,D)===!0){let O=E.__offset,F=Array.isArray(E.value)?E.value:[E.value],W=0;for(let j=0;j<F.length;j++){let q=F[j],ae=x(q);typeof q=="number"||typeof q=="boolean"?(E.__data[0]=q,n.bufferSubData(n.UNIFORM_BUFFER,O+W,E.__data)):q.isMatrix3?(E.__data[0]=q.elements[0],E.__data[1]=q.elements[1],E.__data[2]=q.elements[2],E.__data[3]=0,E.__data[4]=q.elements[3],E.__data[5]=q.elements[4],E.__data[6]=q.elements[5],E.__data[7]=0,E.__data[8]=q.elements[6],E.__data[9]=q.elements[7],E.__data[10]=q.elements[8],E.__data[11]=0):(q.toArray(E.__data,W),W+=ae.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,O,E.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function d(w,v,M,D){let R=w.value,C=v+"_"+M;if(D[C]===void 0)return typeof R=="number"||typeof R=="boolean"?D[C]=R:D[C]=R.clone(),!0;{let I=D[C];if(typeof R=="number"||typeof R=="boolean"){if(I!==R)return D[C]=R,!0}else if(I.equals(R)===!1)return I.copy(R),!0}return!1}function g(w){let v=w.uniforms,M=0,D=16;for(let C=0,I=v.length;C<I;C++){let S=Array.isArray(v[C])?v[C]:[v[C]];for(let y=0,E=S.length;y<E;y++){let O=S[y],F=Array.isArray(O.value)?O.value:[O.value];for(let W=0,j=F.length;W<j;W++){let q=F[W],ae=x(q),Y=M%D,_e=Y%ae.boundary,Ae=Y+_e;M+=_e,Ae!==0&&D-Ae<ae.storage&&(M+=D-Ae),O.__data=new Float32Array(ae.storage/Float32Array.BYTES_PER_ELEMENT),O.__offset=M,M+=ae.storage}}}let R=M%D;return R>0&&(M+=D-R),w.__size=M,w.__cache={},this}function x(w){let v={boundary:0,storage:0};return typeof w=="number"||typeof w=="boolean"?(v.boundary=4,v.storage=4):w.isVector2?(v.boundary=8,v.storage=8):w.isVector3||w.isColor?(v.boundary=16,v.storage=12):w.isVector4?(v.boundary=16,v.storage=16):w.isMatrix3?(v.boundary=48,v.storage=48):w.isMatrix4?(v.boundary=64,v.storage=64):w.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",w),v}function m(w){let v=w.target;v.removeEventListener("dispose",m);let M=a.indexOf(v.__bindingPointIndex);a.splice(M,1),n.deleteBuffer(s[v.id]),delete s[v.id],delete r[v.id]}function p(){for(let w in s)n.deleteBuffer(s[w]);a=[],s={},r={}}return{bind:l,update:c,dispose:p}}var Vl=class{constructor(e={}){let{canvas:t=_x(),context:i=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reverseDepthBuffer:u=!1}=e;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=a;let g=new Uint32Array(4),x=new Int32Array(4),m=null,p=null,w=[],v=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=pn,this.toneMapping=zs,this.toneMappingExposure=1;let M=this,D=!1,R=0,C=0,I=null,S=-1,y=null,E=new Et,O=new Et,F=null,W=new De(0),j=0,q=t.width,ae=t.height,Y=1,_e=null,Ae=null,Ve=new Et(0,0,q,ae),ft=new Et(0,0,q,ae),Nt=!1,Q=new to,ue=!1,Fe=!1,ye=new vt,Ze=new vt,st=new P,dt=new Et,Zt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Mt=!1;function nn(){return I===null?Y:1}let z=i;function di(b,U){return t.getContext(b,U)}try{let b={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine","three.js r170"),t.addEventListener("webglcontextlost",ne,!1),t.addEventListener("webglcontextrestored",we,!1),t.addEventListener("webglcontextcreationerror",Me,!1),z===null){let U="webgl2";if(z=di(U,b),z===null)throw di(U)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(b){throw console.error("THREE.WebGLRenderer: "+b.message),b}let xt,_t,Xe,Vt,We,T,_,B,te,se,$,Oe,ve,Re,bt,ce,Pe,qe,Ke,Ie,yt,lt,Ot,L;function xe(){xt=new Pv(z),xt.init(),lt=new lM(z,xt),_t=new wv(z,xt,e,lt),Xe=new rM(z,xt),_t.reverseDepthBuffer&&u&&Xe.buffers.depth.setReversed(!0),Vt=new Dv(z),We=new q1,T=new oM(z,xt,Xe,We,_t,lt,Vt),_=new Tv(M),B=new Cv(M),te=new Bx(z),Ot=new bv(z,te),se=new Iv(z,te,Vt,Ot),$=new Uv(z,se,te,Vt),Ke=new Lv(z,_t,T),ce=new Ev(We),Oe=new X1(M,_,B,xt,_t,Ot,ce),ve=new dM(M,We),Re=new Z1,bt=new eM(xt),qe=new Mv(M,_,B,Xe,$,d,l),Pe=new iM(M,$,_t),L=new pM(z,Vt,_t,Xe),Ie=new Sv(z,xt,Vt),yt=new kv(z,xt,Vt),Vt.programs=Oe.programs,M.capabilities=_t,M.extensions=xt,M.properties=We,M.renderLists=Re,M.shadowMap=Pe,M.state=Xe,M.info=Vt}xe();let Z=new Iu(M,z);this.xr=Z,this.getContext=function(){return z},this.getContextAttributes=function(){return z.getContextAttributes()},this.forceContextLoss=function(){let b=xt.get("WEBGL_lose_context");b&&b.loseContext()},this.forceContextRestore=function(){let b=xt.get("WEBGL_lose_context");b&&b.restoreContext()},this.getPixelRatio=function(){return Y},this.setPixelRatio=function(b){b!==void 0&&(Y=b,this.setSize(q,ae,!1))},this.getSize=function(b){return b.set(q,ae)},this.setSize=function(b,U,V=!0){if(Z.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}q=b,ae=U,t.width=Math.floor(b*Y),t.height=Math.floor(U*Y),V===!0&&(t.style.width=b+"px",t.style.height=U+"px"),this.setViewport(0,0,b,U)},this.getDrawingBufferSize=function(b){return b.set(q*Y,ae*Y).floor()},this.setDrawingBufferSize=function(b,U,V){q=b,ae=U,Y=V,t.width=Math.floor(b*V),t.height=Math.floor(U*V),this.setViewport(0,0,b,U)},this.getCurrentViewport=function(b){return b.copy(E)},this.getViewport=function(b){return b.copy(Ve)},this.setViewport=function(b,U,V,G){b.isVector4?Ve.set(b.x,b.y,b.z,b.w):Ve.set(b,U,V,G),Xe.viewport(E.copy(Ve).multiplyScalar(Y).round())},this.getScissor=function(b){return b.copy(ft)},this.setScissor=function(b,U,V,G){b.isVector4?ft.set(b.x,b.y,b.z,b.w):ft.set(b,U,V,G),Xe.scissor(O.copy(ft).multiplyScalar(Y).round())},this.getScissorTest=function(){return Nt},this.setScissorTest=function(b){Xe.setScissorTest(Nt=b)},this.setOpaqueSort=function(b){_e=b},this.setTransparentSort=function(b){Ae=b},this.getClearColor=function(b){return b.copy(qe.getClearColor())},this.setClearColor=function(){qe.setClearColor.apply(qe,arguments)},this.getClearAlpha=function(){return qe.getClearAlpha()},this.setClearAlpha=function(){qe.setClearAlpha.apply(qe,arguments)},this.clear=function(b=!0,U=!0,V=!0){let G=0;if(b){let N=!1;if(I!==null){let he=I.texture.format;N=he===tf||he===ef||he===Qu}if(N){let he=I.texture.type,be=he===Ri||he===cr||he===Ja||he===na||he===Ju||he===$u,Ue=qe.getClearColor(),Ne=qe.getClearAlpha(),$e=Ue.r,at=Ue.g,ze=Ue.b;be?(g[0]=$e,g[1]=at,g[2]=ze,g[3]=Ne,z.clearBufferuiv(z.COLOR,0,g)):(x[0]=$e,x[1]=at,x[2]=ze,x[3]=Ne,z.clearBufferiv(z.COLOR,0,x))}else G|=z.COLOR_BUFFER_BIT}U&&(G|=z.DEPTH_BUFFER_BIT),V&&(G|=z.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),z.clear(G)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",ne,!1),t.removeEventListener("webglcontextrestored",we,!1),t.removeEventListener("webglcontextcreationerror",Me,!1),Re.dispose(),bt.dispose(),We.dispose(),_.dispose(),B.dispose(),$.dispose(),Ot.dispose(),L.dispose(),Oe.dispose(),Z.dispose(),Z.removeEventListener("sessionstart",Ld),Z.removeEventListener("sessionend",Ud),$s.stop()};function ne(b){b.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),D=!0}function we(){console.log("THREE.WebGLRenderer: Context Restored."),D=!1;let b=Vt.autoReset,U=Pe.enabled,V=Pe.autoUpdate,G=Pe.needsUpdate,N=Pe.type;xe(),Vt.autoReset=b,Pe.enabled=U,Pe.autoUpdate=V,Pe.needsUpdate=G,Pe.type=N}function Me(b){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",b.statusMessage)}function rt(b){let U=b.target;U.removeEventListener("dispose",rt),en(U)}function en(b){kn(b),We.remove(b)}function kn(b){let U=We.get(b).programs;U!==void 0&&(U.forEach(function(V){Oe.releaseProgram(V)}),b.isShaderMaterial&&Oe.releaseShaderCache(b))}this.renderBufferDirect=function(b,U,V,G,N,he){U===null&&(U=Zt);let be=N.isMesh&&N.matrixWorld.determinant()<0,Ue=dg(b,U,V,G,N);Xe.setMaterial(G,be);let Ne=V.index,$e=1;if(G.wireframe===!0){if(Ne=se.getWireframeAttribute(V),Ne===void 0)return;$e=2}let at=V.drawRange,ze=V.attributes.position,wt=at.start*$e,Bt=(at.start+at.count)*$e;he!==null&&(wt=Math.max(wt,he.start*$e),Bt=Math.min(Bt,(he.start+he.count)*$e)),Ne!==null?(wt=Math.max(wt,0),Bt=Math.min(Bt,Ne.count)):ze!=null&&(wt=Math.max(wt,0),Bt=Math.min(Bt,ze.count));let Gt=Bt-wt;if(Gt<0||Gt===1/0)return;Ot.setup(N,G,Ue,V,Ne);let Zn,At=Ie;if(Ne!==null&&(Zn=te.get(Ne),At=yt,At.setIndex(Zn)),N.isMesh)G.wireframe===!0?(Xe.setLineWidth(G.wireframeLinewidth*nn()),At.setMode(z.LINES)):At.setMode(z.TRIANGLES);else if(N.isLine){let Be=G.linewidth;Be===void 0&&(Be=1),Xe.setLineWidth(Be*nn()),N.isLineSegments?At.setMode(z.LINES):N.isLineLoop?At.setMode(z.LINE_LOOP):At.setMode(z.LINE_STRIP)}else N.isPoints?At.setMode(z.POINTS):N.isSprite&&At.setMode(z.TRIANGLES);if(N.isBatchedMesh)if(N._multiDrawInstances!==null)At.renderMultiDrawInstances(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount,N._multiDrawInstances);else if(xt.get("WEBGL_multi_draw"))At.renderMultiDraw(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount);else{let Be=N._multiDrawStarts,Qi=N._multiDrawCounts,Rt=N._multiDrawCount,bi=Ne?te.get(Ne).bytesPerElement:1,Ar=We.get(G).currentProgram.getUniforms();for(let ni=0;ni<Rt;ni++)Ar.setValue(z,"_gl_DrawID",ni),At.render(Be[ni]/bi,Qi[ni])}else if(N.isInstancedMesh)At.renderInstances(wt,Gt,N.count);else if(V.isInstancedBufferGeometry){let Be=V._maxInstanceCount!==void 0?V._maxInstanceCount:1/0,Qi=Math.min(V.instanceCount,Be);At.renderInstances(wt,Gt,Qi)}else At.render(wt,Gt)};function Pt(b,U,V){b.transparent===!0&&b.side===on&&b.forceSinglePass===!1?(b.side=wn,b.needsUpdate=!0,Yo(b,U,V),b.side=Fs,b.needsUpdate=!0,Yo(b,U,V),b.side=on):Yo(b,U,V)}this.compile=function(b,U,V=null){V===null&&(V=b),p=bt.get(V),p.init(U),v.push(p),V.traverseVisible(function(N){N.isLight&&N.layers.test(U.layers)&&(p.pushLight(N),N.castShadow&&p.pushShadow(N))}),b!==V&&b.traverseVisible(function(N){N.isLight&&N.layers.test(U.layers)&&(p.pushLight(N),N.castShadow&&p.pushShadow(N))}),p.setupLights();let G=new Set;return b.traverse(function(N){if(!(N.isMesh||N.isPoints||N.isLine||N.isSprite))return;let he=N.material;if(he)if(Array.isArray(he))for(let be=0;be<he.length;be++){let Ue=he[be];Pt(Ue,V,N),G.add(Ue)}else Pt(he,V,N),G.add(he)}),v.pop(),p=null,G},this.compileAsync=function(b,U,V=null){let G=this.compile(b,U,V);return new Promise(N=>{function he(){if(G.forEach(function(be){We.get(be).currentProgram.isReady()&&G.delete(be)}),G.size===0){N(b);return}setTimeout(he,10)}xt.get("KHR_parallel_shader_compile")!==null?he():setTimeout(he,10)})};let Mi=null;function $i(b){Mi&&Mi(b)}function Ld(){$s.stop()}function Ud(){$s.start()}let $s=new gm;$s.setAnimationLoop($i),typeof self<"u"&&$s.setContext(self),this.setAnimationLoop=function(b){Mi=b,Z.setAnimationLoop(b),b===null?$s.stop():$s.start()},Z.addEventListener("sessionstart",Ld),Z.addEventListener("sessionend",Ud),this.render=function(b,U){if(U!==void 0&&U.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(D===!0)return;if(b.matrixWorldAutoUpdate===!0&&b.updateMatrixWorld(),U.parent===null&&U.matrixWorldAutoUpdate===!0&&U.updateMatrixWorld(),Z.enabled===!0&&Z.isPresenting===!0&&(Z.cameraAutoUpdate===!0&&Z.updateCamera(U),U=Z.getCamera()),b.isScene===!0&&b.onBeforeRender(M,b,U,I),p=bt.get(b,v.length),p.init(U),v.push(p),Ze.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse),Q.setFromProjectionMatrix(Ze),Fe=this.localClippingEnabled,ue=ce.init(this.clippingPlanes,Fe),m=Re.get(b,w.length),m.init(),w.push(m),Z.enabled===!0&&Z.isPresenting===!0){let he=M.xr.getDepthSensingMesh();he!==null&&Kc(he,U,-1/0,M.sortObjects)}Kc(b,U,0,M.sortObjects),m.finish(),M.sortObjects===!0&&m.sort(_e,Ae),Mt=Z.enabled===!1||Z.isPresenting===!1||Z.hasDepthSensing()===!1,Mt&&qe.addToRenderList(m,b),this.info.render.frame++,ue===!0&&ce.beginShadows();let V=p.state.shadowsArray;Pe.render(V,b,U),ue===!0&&ce.endShadows(),this.info.autoReset===!0&&this.info.reset();let G=m.opaque,N=m.transmissive;if(p.setupLights(),U.isArrayCamera){let he=U.cameras;if(N.length>0)for(let be=0,Ue=he.length;be<Ue;be++){let Ne=he[be];zd(G,N,b,Ne)}Mt&&qe.render(b);for(let be=0,Ue=he.length;be<Ue;be++){let Ne=he[be];Nd(m,b,Ne,Ne.viewport)}}else N.length>0&&zd(G,N,b,U),Mt&&qe.render(b),Nd(m,b,U);I!==null&&(T.updateMultisampleRenderTarget(I),T.updateRenderTargetMipmap(I)),b.isScene===!0&&b.onAfterRender(M,b,U),Ot.resetDefaultState(),S=-1,y=null,v.pop(),v.length>0?(p=v[v.length-1],ue===!0&&ce.setGlobalState(M.clippingPlanes,p.state.camera)):p=null,w.pop(),w.length>0?m=w[w.length-1]:m=null};function Kc(b,U,V,G){if(b.visible===!1)return;if(b.layers.test(U.layers)){if(b.isGroup)V=b.renderOrder;else if(b.isLOD)b.autoUpdate===!0&&b.update(U);else if(b.isLight)p.pushLight(b),b.castShadow&&p.pushShadow(b);else if(b.isSprite){if(!b.frustumCulled||Q.intersectsSprite(b)){G&&dt.setFromMatrixPosition(b.matrixWorld).applyMatrix4(Ze);let be=$.update(b),Ue=b.material;Ue.visible&&m.push(b,be,Ue,V,dt.z,null)}}else if((b.isMesh||b.isLine||b.isPoints)&&(!b.frustumCulled||Q.intersectsObject(b))){let be=$.update(b),Ue=b.material;if(G&&(b.boundingSphere!==void 0?(b.boundingSphere===null&&b.computeBoundingSphere(),dt.copy(b.boundingSphere.center)):(be.boundingSphere===null&&be.computeBoundingSphere(),dt.copy(be.boundingSphere.center)),dt.applyMatrix4(b.matrixWorld).applyMatrix4(Ze)),Array.isArray(Ue)){let Ne=be.groups;for(let $e=0,at=Ne.length;$e<at;$e++){let ze=Ne[$e],wt=Ue[ze.materialIndex];wt&&wt.visible&&m.push(b,be,wt,V,dt.z,ze)}}else Ue.visible&&m.push(b,be,Ue,V,dt.z,null)}}let he=b.children;for(let be=0,Ue=he.length;be<Ue;be++)Kc(he[be],U,V,G)}function Nd(b,U,V,G){let N=b.opaque,he=b.transmissive,be=b.transparent;p.setupLightsView(V),ue===!0&&ce.setGlobalState(M.clippingPlanes,V),G&&Xe.viewport(E.copy(G)),N.length>0&&qo(N,U,V),he.length>0&&qo(he,U,V),be.length>0&&qo(be,U,V),Xe.buffers.depth.setTest(!0),Xe.buffers.depth.setMask(!0),Xe.buffers.color.setMask(!0),Xe.setPolygonOffset(!1)}function zd(b,U,V,G){if((V.isScene===!0?V.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[G.id]===void 0&&(p.state.transmissionRenderTarget[G.id]=new fs(1,1,{generateMipmaps:!0,type:xt.has("EXT_color_buffer_half_float")||xt.has("EXT_color_buffer_float")?lo:Ri,minFilter:ls,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:St.workingColorSpace}));let he=p.state.transmissionRenderTarget[G.id],be=G.viewport||E;he.setSize(be.z,be.w);let Ue=M.getRenderTarget();M.setRenderTarget(he),M.getClearColor(W),j=M.getClearAlpha(),j<1&&M.setClearColor(16777215,.5),M.clear(),Mt&&qe.render(V);let Ne=M.toneMapping;M.toneMapping=zs;let $e=G.viewport;if(G.viewport!==void 0&&(G.viewport=void 0),p.setupLightsView(G),ue===!0&&ce.setGlobalState(M.clippingPlanes,G),qo(b,V,G),T.updateMultisampleRenderTarget(he),T.updateRenderTargetMipmap(he),xt.has("WEBGL_multisampled_render_to_texture")===!1){let at=!1;for(let ze=0,wt=U.length;ze<wt;ze++){let Bt=U[ze],Gt=Bt.object,Zn=Bt.geometry,At=Bt.material,Be=Bt.group;if(At.side===on&&Gt.layers.test(G.layers)){let Qi=At.side;At.side=wn,At.needsUpdate=!0,Fd(Gt,V,G,Zn,At,Be),At.side=Qi,At.needsUpdate=!0,at=!0}}at===!0&&(T.updateMultisampleRenderTarget(he),T.updateRenderTargetMipmap(he))}M.setRenderTarget(Ue),M.setClearColor(W,j),$e!==void 0&&(G.viewport=$e),M.toneMapping=Ne}function qo(b,U,V){let G=U.isScene===!0?U.overrideMaterial:null;for(let N=0,he=b.length;N<he;N++){let be=b[N],Ue=be.object,Ne=be.geometry,$e=G===null?be.material:G,at=be.group;Ue.layers.test(V.layers)&&Fd(Ue,U,V,Ne,$e,at)}}function Fd(b,U,V,G,N,he){b.onBeforeRender(M,U,V,G,N,he),b.modelViewMatrix.multiplyMatrices(V.matrixWorldInverse,b.matrixWorld),b.normalMatrix.getNormalMatrix(b.modelViewMatrix),N.onBeforeRender(M,U,V,G,b,he),N.transparent===!0&&N.side===on&&N.forceSinglePass===!1?(N.side=wn,N.needsUpdate=!0,M.renderBufferDirect(V,U,G,N,b,he),N.side=Fs,N.needsUpdate=!0,M.renderBufferDirect(V,U,G,N,b,he),N.side=on):M.renderBufferDirect(V,U,G,N,b,he),b.onAfterRender(M,U,V,G,N,he)}function Yo(b,U,V){U.isScene!==!0&&(U=Zt);let G=We.get(b),N=p.state.lights,he=p.state.shadowsArray,be=N.state.version,Ue=Oe.getParameters(b,N.state,he,U,V),Ne=Oe.getProgramCacheKey(Ue),$e=G.programs;G.environment=b.isMeshStandardMaterial?U.environment:null,G.fog=U.fog,G.envMap=(b.isMeshStandardMaterial?B:_).get(b.envMap||G.environment),G.envMapRotation=G.environment!==null&&b.envMap===null?U.environmentRotation:b.envMapRotation,$e===void 0&&(b.addEventListener("dispose",rt),$e=new Map,G.programs=$e);let at=$e.get(Ne);if(at!==void 0){if(G.currentProgram===at&&G.lightsStateVersion===be)return Bd(b,Ue),at}else Ue.uniforms=Oe.getUniforms(b),b.onBeforeCompile(Ue,M),at=Oe.acquireProgram(Ue,Ne),$e.set(Ne,at),G.uniforms=Ue.uniforms;let ze=G.uniforms;return(!b.isShaderMaterial&&!b.isRawShaderMaterial||b.clipping===!0)&&(ze.clippingPlanes=ce.uniform),Bd(b,Ue),G.needsLights=mg(b),G.lightsStateVersion=be,G.needsLights&&(ze.ambientLightColor.value=N.state.ambient,ze.lightProbe.value=N.state.probe,ze.directionalLights.value=N.state.directional,ze.directionalLightShadows.value=N.state.directionalShadow,ze.spotLights.value=N.state.spot,ze.spotLightShadows.value=N.state.spotShadow,ze.rectAreaLights.value=N.state.rectArea,ze.ltc_1.value=N.state.rectAreaLTC1,ze.ltc_2.value=N.state.rectAreaLTC2,ze.pointLights.value=N.state.point,ze.pointLightShadows.value=N.state.pointShadow,ze.hemisphereLights.value=N.state.hemi,ze.directionalShadowMap.value=N.state.directionalShadowMap,ze.directionalShadowMatrix.value=N.state.directionalShadowMatrix,ze.spotShadowMap.value=N.state.spotShadowMap,ze.spotLightMatrix.value=N.state.spotLightMatrix,ze.spotLightMap.value=N.state.spotLightMap,ze.pointShadowMap.value=N.state.pointShadowMap,ze.pointShadowMatrix.value=N.state.pointShadowMatrix),G.currentProgram=at,G.uniformsList=null,at}function Od(b){if(b.uniformsList===null){let U=b.currentProgram.getUniforms();b.uniformsList=$r.seqWithValue(U.seq,b.uniforms)}return b.uniformsList}function Bd(b,U){let V=We.get(b);V.outputColorSpace=U.outputColorSpace,V.batching=U.batching,V.batchingColor=U.batchingColor,V.instancing=U.instancing,V.instancingColor=U.instancingColor,V.instancingMorph=U.instancingMorph,V.skinning=U.skinning,V.morphTargets=U.morphTargets,V.morphNormals=U.morphNormals,V.morphColors=U.morphColors,V.morphTargetsCount=U.morphTargetsCount,V.numClippingPlanes=U.numClippingPlanes,V.numIntersection=U.numClipIntersection,V.vertexAlphas=U.vertexAlphas,V.vertexTangents=U.vertexTangents,V.toneMapping=U.toneMapping}function dg(b,U,V,G,N){U.isScene!==!0&&(U=Zt),T.resetTextureUnits();let he=U.fog,be=G.isMeshStandardMaterial?U.environment:null,Ue=I===null?M.outputColorSpace:I.isXRRenderTarget===!0?I.texture.colorSpace:ca,Ne=(G.isMeshStandardMaterial?B:_).get(G.envMap||be),$e=G.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,at=!!V.attributes.tangent&&(!!G.normalMap||G.anisotropy>0),ze=!!V.morphAttributes.position,wt=!!V.morphAttributes.normal,Bt=!!V.morphAttributes.color,Gt=zs;G.toneMapped&&(I===null||I.isXRRenderTarget===!0)&&(Gt=M.toneMapping);let Zn=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,At=Zn!==void 0?Zn.length:0,Be=We.get(G),Qi=p.state.lights;if(ue===!0&&(Fe===!0||b!==y)){let pi=b===y&&G.id===S;ce.setState(G,b,pi)}let Rt=!1;G.version===Be.__version?(Be.needsLights&&Be.lightsStateVersion!==Qi.state.version||Be.outputColorSpace!==Ue||N.isBatchedMesh&&Be.batching===!1||!N.isBatchedMesh&&Be.batching===!0||N.isBatchedMesh&&Be.batchingColor===!0&&N.colorTexture===null||N.isBatchedMesh&&Be.batchingColor===!1&&N.colorTexture!==null||N.isInstancedMesh&&Be.instancing===!1||!N.isInstancedMesh&&Be.instancing===!0||N.isSkinnedMesh&&Be.skinning===!1||!N.isSkinnedMesh&&Be.skinning===!0||N.isInstancedMesh&&Be.instancingColor===!0&&N.instanceColor===null||N.isInstancedMesh&&Be.instancingColor===!1&&N.instanceColor!==null||N.isInstancedMesh&&Be.instancingMorph===!0&&N.morphTexture===null||N.isInstancedMesh&&Be.instancingMorph===!1&&N.morphTexture!==null||Be.envMap!==Ne||G.fog===!0&&Be.fog!==he||Be.numClippingPlanes!==void 0&&(Be.numClippingPlanes!==ce.numPlanes||Be.numIntersection!==ce.numIntersection)||Be.vertexAlphas!==$e||Be.vertexTangents!==at||Be.morphTargets!==ze||Be.morphNormals!==wt||Be.morphColors!==Bt||Be.toneMapping!==Gt||Be.morphTargetsCount!==At)&&(Rt=!0):(Rt=!0,Be.__version=G.version);let bi=Be.currentProgram;Rt===!0&&(bi=Yo(G,U,N));let Ar=!1,ni=!1,ka=!1,Wt=bi.getUniforms(),Fi=Be.uniforms;if(Xe.useProgram(bi.program)&&(Ar=!0,ni=!0,ka=!0),G.id!==S&&(S=G.id,ni=!0),Ar||y!==b){Xe.buffers.depth.getReversed()?(ye.copy(b.projectionMatrix),vx(ye),Mx(ye),Wt.setValue(z,"projectionMatrix",ye)):Wt.setValue(z,"projectionMatrix",b.projectionMatrix),Wt.setValue(z,"viewMatrix",b.matrixWorldInverse);let Rs=Wt.map.cameraPosition;Rs!==void 0&&Rs.setValue(z,st.setFromMatrixPosition(b.matrixWorld)),_t.logarithmicDepthBuffer&&Wt.setValue(z,"logDepthBufFC",2/(Math.log(b.far+1)/Math.LN2)),(G.isMeshPhongMaterial||G.isMeshToonMaterial||G.isMeshLambertMaterial||G.isMeshBasicMaterial||G.isMeshStandardMaterial||G.isShaderMaterial)&&Wt.setValue(z,"isOrthographic",b.isOrthographicCamera===!0),y!==b&&(y=b,ni=!0,ka=!0)}if(N.isSkinnedMesh){Wt.setOptional(z,N,"bindMatrix"),Wt.setOptional(z,N,"bindMatrixInverse");let pi=N.skeleton;pi&&(pi.boneTexture===null&&pi.computeBoneTexture(),Wt.setValue(z,"boneTexture",pi.boneTexture,T))}N.isBatchedMesh&&(Wt.setOptional(z,N,"batchingTexture"),Wt.setValue(z,"batchingTexture",N._matricesTexture,T),Wt.setOptional(z,N,"batchingIdTexture"),Wt.setValue(z,"batchingIdTexture",N._indirectTexture,T),Wt.setOptional(z,N,"batchingColorTexture"),N._colorsTexture!==null&&Wt.setValue(z,"batchingColorTexture",N._colorsTexture,T));let Da=V.morphAttributes;if((Da.position!==void 0||Da.normal!==void 0||Da.color!==void 0)&&Ke.update(N,V,bi),(ni||Be.receiveShadow!==N.receiveShadow)&&(Be.receiveShadow=N.receiveShadow,Wt.setValue(z,"receiveShadow",N.receiveShadow)),G.isMeshGouraudMaterial&&G.envMap!==null&&(Fi.envMap.value=Ne,Fi.flipEnvMap.value=Ne.isCubeTexture&&Ne.isRenderTargetTexture===!1?-1:1),G.isMeshStandardMaterial&&G.envMap===null&&U.environment!==null&&(Fi.envMapIntensity.value=U.environmentIntensity),ni&&(Wt.setValue(z,"toneMappingExposure",M.toneMappingExposure),Be.needsLights&&pg(Fi,ka),he&&G.fog===!0&&ve.refreshFogUniforms(Fi,he),ve.refreshMaterialUniforms(Fi,G,Y,ae,p.state.transmissionRenderTarget[b.id]),$r.upload(z,Od(Be),Fi,T)),G.isShaderMaterial&&G.uniformsNeedUpdate===!0&&($r.upload(z,Od(Be),Fi,T),G.uniformsNeedUpdate=!1),G.isSpriteMaterial&&Wt.setValue(z,"center",N.center),Wt.setValue(z,"modelViewMatrix",N.modelViewMatrix),Wt.setValue(z,"normalMatrix",N.normalMatrix),Wt.setValue(z,"modelMatrix",N.matrixWorld),G.isShaderMaterial||G.isRawShaderMaterial){let pi=G.uniformsGroups;for(let Rs=0,Cs=pi.length;Rs<Cs;Rs++){let Hd=pi[Rs];L.update(Hd,bi),L.bind(Hd,bi)}}return bi}function pg(b,U){b.ambientLightColor.needsUpdate=U,b.lightProbe.needsUpdate=U,b.directionalLights.needsUpdate=U,b.directionalLightShadows.needsUpdate=U,b.pointLights.needsUpdate=U,b.pointLightShadows.needsUpdate=U,b.spotLights.needsUpdate=U,b.spotLightShadows.needsUpdate=U,b.rectAreaLights.needsUpdate=U,b.hemisphereLights.needsUpdate=U}function mg(b){return b.isMeshLambertMaterial||b.isMeshToonMaterial||b.isMeshPhongMaterial||b.isMeshStandardMaterial||b.isShadowMaterial||b.isShaderMaterial&&b.lights===!0}this.getActiveCubeFace=function(){return R},this.getActiveMipmapLevel=function(){return C},this.getRenderTarget=function(){return I},this.setRenderTargetTextures=function(b,U,V){We.get(b.texture).__webglTexture=U,We.get(b.depthTexture).__webglTexture=V;let G=We.get(b);G.__hasExternalTextures=!0,G.__autoAllocateDepthBuffer=V===void 0,G.__autoAllocateDepthBuffer||xt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),G.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(b,U){let V=We.get(b);V.__webglFramebuffer=U,V.__useDefaultFramebuffer=U===void 0},this.setRenderTarget=function(b,U=0,V=0){I=b,R=U,C=V;let G=!0,N=null,he=!1,be=!1;if(b){let Ne=We.get(b);if(Ne.__useDefaultFramebuffer!==void 0)Xe.bindFramebuffer(z.FRAMEBUFFER,null),G=!1;else if(Ne.__webglFramebuffer===void 0)T.setupRenderTarget(b);else if(Ne.__hasExternalTextures)T.rebindTextures(b,We.get(b.texture).__webglTexture,We.get(b.depthTexture).__webglTexture);else if(b.depthBuffer){let ze=b.depthTexture;if(Ne.__boundDepthTexture!==ze){if(ze!==null&&We.has(ze)&&(b.width!==ze.image.width||b.height!==ze.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");T.setupDepthRenderbuffer(b)}}let $e=b.texture;($e.isData3DTexture||$e.isDataArrayTexture||$e.isCompressedArrayTexture)&&(be=!0);let at=We.get(b).__webglFramebuffer;b.isWebGLCubeRenderTarget?(Array.isArray(at[U])?N=at[U][V]:N=at[U],he=!0):b.samples>0&&T.useMultisampledRTT(b)===!1?N=We.get(b).__webglMultisampledFramebuffer:Array.isArray(at)?N=at[V]:N=at,E.copy(b.viewport),O.copy(b.scissor),F=b.scissorTest}else E.copy(Ve).multiplyScalar(Y).floor(),O.copy(ft).multiplyScalar(Y).floor(),F=Nt;if(Xe.bindFramebuffer(z.FRAMEBUFFER,N)&&G&&Xe.drawBuffers(b,N),Xe.viewport(E),Xe.scissor(O),Xe.setScissorTest(F),he){let Ne=We.get(b.texture);z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_CUBE_MAP_POSITIVE_X+U,Ne.__webglTexture,V)}else if(be){let Ne=We.get(b.texture),$e=U||0;z.framebufferTextureLayer(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,Ne.__webglTexture,V||0,$e)}S=-1},this.readRenderTargetPixels=function(b,U,V,G,N,he,be){if(!(b&&b.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ue=We.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&be!==void 0&&(Ue=Ue[be]),Ue){Xe.bindFramebuffer(z.FRAMEBUFFER,Ue);try{let Ne=b.texture,$e=Ne.format,at=Ne.type;if(!_t.textureFormatReadable($e)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!_t.textureTypeReadable(at)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}U>=0&&U<=b.width-G&&V>=0&&V<=b.height-N&&z.readPixels(U,V,G,N,lt.convert($e),lt.convert(at),he)}finally{let Ne=I!==null?We.get(I).__webglFramebuffer:null;Xe.bindFramebuffer(z.FRAMEBUFFER,Ne)}}},this.readRenderTargetPixelsAsync=async function(b,U,V,G,N,he,be){if(!(b&&b.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ue=We.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&be!==void 0&&(Ue=Ue[be]),Ue){let Ne=b.texture,$e=Ne.format,at=Ne.type;if(!_t.textureFormatReadable($e))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!_t.textureTypeReadable(at))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(U>=0&&U<=b.width-G&&V>=0&&V<=b.height-N){Xe.bindFramebuffer(z.FRAMEBUFFER,Ue);let ze=z.createBuffer();z.bindBuffer(z.PIXEL_PACK_BUFFER,ze),z.bufferData(z.PIXEL_PACK_BUFFER,he.byteLength,z.STREAM_READ),z.readPixels(U,V,G,N,lt.convert($e),lt.convert(at),0);let wt=I!==null?We.get(I).__webglFramebuffer:null;Xe.bindFramebuffer(z.FRAMEBUFFER,wt);let Bt=z.fenceSync(z.SYNC_GPU_COMMANDS_COMPLETE,0);return z.flush(),await yx(z,Bt,4),z.bindBuffer(z.PIXEL_PACK_BUFFER,ze),z.getBufferSubData(z.PIXEL_PACK_BUFFER,0,he),z.deleteBuffer(ze),z.deleteSync(Bt),he}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(b,U=null,V=0){b.isTexture!==!0&&(Xa("WebGLRenderer: copyFramebufferToTexture function signature has changed."),U=arguments[0]||null,b=arguments[1]);let G=Math.pow(2,-V),N=Math.floor(b.image.width*G),he=Math.floor(b.image.height*G),be=U!==null?U.x:0,Ue=U!==null?U.y:0;T.setTexture2D(b,0),z.copyTexSubImage2D(z.TEXTURE_2D,V,0,0,be,Ue,N,he),Xe.unbindTexture()},this.copyTextureToTexture=function(b,U,V=null,G=null,N=0){b.isTexture!==!0&&(Xa("WebGLRenderer: copyTextureToTexture function signature has changed."),G=arguments[0]||null,b=arguments[1],U=arguments[2],N=arguments[3]||0,V=null);let he,be,Ue,Ne,$e,at,ze,wt,Bt,Gt=b.isCompressedTexture?b.mipmaps[N]:b.image;V!==null?(he=V.max.x-V.min.x,be=V.max.y-V.min.y,Ue=V.isBox3?V.max.z-V.min.z:1,Ne=V.min.x,$e=V.min.y,at=V.isBox3?V.min.z:0):(he=Gt.width,be=Gt.height,Ue=Gt.depth||1,Ne=0,$e=0,at=0),G!==null?(ze=G.x,wt=G.y,Bt=G.z):(ze=0,wt=0,Bt=0);let Zn=lt.convert(U.format),At=lt.convert(U.type),Be;U.isData3DTexture?(T.setTexture3D(U,0),Be=z.TEXTURE_3D):U.isDataArrayTexture||U.isCompressedArrayTexture?(T.setTexture2DArray(U,0),Be=z.TEXTURE_2D_ARRAY):(T.setTexture2D(U,0),Be=z.TEXTURE_2D),z.pixelStorei(z.UNPACK_FLIP_Y_WEBGL,U.flipY),z.pixelStorei(z.UNPACK_PREMULTIPLY_ALPHA_WEBGL,U.premultiplyAlpha),z.pixelStorei(z.UNPACK_ALIGNMENT,U.unpackAlignment);let Qi=z.getParameter(z.UNPACK_ROW_LENGTH),Rt=z.getParameter(z.UNPACK_IMAGE_HEIGHT),bi=z.getParameter(z.UNPACK_SKIP_PIXELS),Ar=z.getParameter(z.UNPACK_SKIP_ROWS),ni=z.getParameter(z.UNPACK_SKIP_IMAGES);z.pixelStorei(z.UNPACK_ROW_LENGTH,Gt.width),z.pixelStorei(z.UNPACK_IMAGE_HEIGHT,Gt.height),z.pixelStorei(z.UNPACK_SKIP_PIXELS,Ne),z.pixelStorei(z.UNPACK_SKIP_ROWS,$e),z.pixelStorei(z.UNPACK_SKIP_IMAGES,at);let ka=b.isDataArrayTexture||b.isData3DTexture,Wt=U.isDataArrayTexture||U.isData3DTexture;if(b.isRenderTargetTexture||b.isDepthTexture){let Fi=We.get(b),Da=We.get(U),pi=We.get(Fi.__renderTarget),Rs=We.get(Da.__renderTarget);Xe.bindFramebuffer(z.READ_FRAMEBUFFER,pi.__webglFramebuffer),Xe.bindFramebuffer(z.DRAW_FRAMEBUFFER,Rs.__webglFramebuffer);for(let Cs=0;Cs<Ue;Cs++)ka&&z.framebufferTextureLayer(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,We.get(b).__webglTexture,N,at+Cs),b.isDepthTexture?(Wt&&z.framebufferTextureLayer(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,We.get(U).__webglTexture,N,Bt+Cs),z.blitFramebuffer(Ne,$e,he,be,ze,wt,he,be,z.DEPTH_BUFFER_BIT,z.NEAREST)):Wt?z.copyTexSubImage3D(Be,N,ze,wt,Bt+Cs,Ne,$e,he,be):z.copyTexSubImage2D(Be,N,ze,wt,Bt+Cs,Ne,$e,he,be);Xe.bindFramebuffer(z.READ_FRAMEBUFFER,null),Xe.bindFramebuffer(z.DRAW_FRAMEBUFFER,null)}else Wt?b.isDataTexture||b.isData3DTexture?z.texSubImage3D(Be,N,ze,wt,Bt,he,be,Ue,Zn,At,Gt.data):U.isCompressedArrayTexture?z.compressedTexSubImage3D(Be,N,ze,wt,Bt,he,be,Ue,Zn,Gt.data):z.texSubImage3D(Be,N,ze,wt,Bt,he,be,Ue,Zn,At,Gt):b.isDataTexture?z.texSubImage2D(z.TEXTURE_2D,N,ze,wt,he,be,Zn,At,Gt.data):b.isCompressedTexture?z.compressedTexSubImage2D(z.TEXTURE_2D,N,ze,wt,Gt.width,Gt.height,Zn,Gt.data):z.texSubImage2D(z.TEXTURE_2D,N,ze,wt,he,be,Zn,At,Gt);z.pixelStorei(z.UNPACK_ROW_LENGTH,Qi),z.pixelStorei(z.UNPACK_IMAGE_HEIGHT,Rt),z.pixelStorei(z.UNPACK_SKIP_PIXELS,bi),z.pixelStorei(z.UNPACK_SKIP_ROWS,Ar),z.pixelStorei(z.UNPACK_SKIP_IMAGES,ni),N===0&&U.generateMipmaps&&z.generateMipmap(Be),Xe.unbindTexture()},this.copyTextureToTexture3D=function(b,U,V=null,G=null,N=0){return b.isTexture!==!0&&(Xa("WebGLRenderer: copyTextureToTexture3D function signature has changed."),V=arguments[0]||null,G=arguments[1]||null,b=arguments[2],U=arguments[3],N=arguments[4]||0),Xa('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(b,U,V,G,N)},this.initRenderTarget=function(b){We.get(b).__webglFramebuffer===void 0&&T.setupRenderTarget(b)},this.initTexture=function(b){b.isCubeTexture?T.setTextureCube(b,0):b.isData3DTexture?T.setTexture3D(b,0):b.isDataArrayTexture||b.isCompressedArrayTexture?T.setTexture2DArray(b,0):T.setTexture2D(b,0),Xe.unbindTexture()},this.resetState=function(){R=0,C=0,I=null,Xe.reset(),Ot.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return cs}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorspace=St._getDrawingBufferColorSpace(e),t.unpackColorSpace=St._getUnpackColorSpace()}};var Gl=class n{constructor(e,t=1,i=1e3){this.isFog=!0,this.name="",this.color=new De(e),this.near=t,this.far=i}clone(){return new n(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Wl=class extends ln{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Wn,this.environmentIntensity=1,this.environmentRotation=new Wn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},ku=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=mu,this.updateRanges=[],this.version=0,this.uuid=hs()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,i){e*=this.stride,i*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[i+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=hs()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);let t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(t,this.stride);return i.setUsage(this.usage),i}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=hs()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}},Hn=new P,Xl=class n{constructor(e,t,i,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=i,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,i=this.data.count;t<i;t++)Hn.fromBufferAttribute(this,t),Hn.applyMatrix4(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Hn.fromBufferAttribute(this,t),Hn.applyNormalMatrix(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Hn.fromBufferAttribute(this,t),Hn.transformDirection(e),this.setXYZ(t,Hn.x,Hn.y,Hn.z);return this}getComponent(e,t){let i=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(i=Ti(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=It(i,this.array)),this.data.array[e*this.data.stride+this.offset+t]=i,this}setX(e,t){return this.normalized&&(t=It(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=It(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=It(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=It(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=Ti(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=Ti(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=Ti(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=Ti(t,this.array)),t}setXY(e,t,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=It(t,this.array),i=It(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this}setXYZ(e,t,i,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=It(t,this.array),i=It(i,this.array),s=It(s,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this.data.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=It(t,this.array),i=It(i,this.array),s=It(s,this.array),r=It(r,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=i,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let i=0;i<this.count;i++){let s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new jn(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new n(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let i=0;i<this.count;i++){let s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}},hr=class extends ds{static get type(){return"SpriteMaterial"}constructor(e){super(),this.isSpriteMaterial=!0,this.color=new De(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Vr,Fa=new P,Gr=new P,Wr=new P,Xr=new nt,Oa=new nt,Mm=new vt,ml=new P,Ba=new P,gl=new P,Hp=new nt,Eh=new nt,Vp=new nt,ra=class extends ln{constructor(e=new hr){if(super(),this.isSprite=!0,this.type="Sprite",Vr===void 0){Vr=new En;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new ku(t,5);Vr.setIndex([0,1,2,0,2,3]),Vr.setAttribute("position",new Xl(i,3,0,!1)),Vr.setAttribute("uv",new Xl(i,2,3,!1))}this.geometry=Vr,this.material=e,this.center=new nt(.5,.5)}raycast(e,t){e.camera===null&&console.error('THREE.Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Gr.setFromMatrixScale(this.matrixWorld),Mm.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Wr.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Gr.multiplyScalar(-Wr.z);let i=this.material.rotation,s,r;i!==0&&(r=Math.cos(i),s=Math.sin(i));let a=this.center;xl(ml.set(-.5,-.5,0),Wr,a,Gr,s,r),xl(Ba.set(.5,-.5,0),Wr,a,Gr,s,r),xl(gl.set(.5,.5,0),Wr,a,Gr,s,r),Hp.set(0,0),Eh.set(1,0),Vp.set(1,1);let o=e.ray.intersectTriangle(ml,Ba,gl,!1,Fa);if(o===null&&(xl(Ba.set(-.5,.5,0),Wr,a,Gr,s,r),Eh.set(0,1),o=e.ray.intersectTriangle(ml,gl,Ba,!1,Fa),o===null))return;let l=e.ray.origin.distanceTo(Fa);l<e.near||l>e.far||t.push({distance:l,point:Fa.clone(),uv:os.getInterpolation(Fa,ml,Ba,gl,Hp,Eh,Vp,new nt),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}};function xl(n,e,t,i,s,r){Xr.subVectors(n,t).addScalar(.5).multiply(i),s!==void 0?(Oa.x=r*Xr.x-s*Xr.y,Oa.y=s*Xr.x+r*Xr.y):Oa.copy(Xr),n.copy(e),n.x+=Oa.x,n.y+=Oa.y,n.applyMatrix4(Mm)}var no=class extends Kn{constructor(e=null,t=1,i=1,s,r,a,o,l,c=mn,h=mn,f,u){super(null,a,o,l,c,h,s,r,f,u),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ql=class extends jn{constructor(e,t,i,s=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},qr=new vt,Gp=new vt,_l=[],Wp=new Ci,mM=new vt,Ha=new Ce,Va=new Bs,aa=class extends Ce{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new ql(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<i;s++)this.setMatrixAt(s,mM)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Ci),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,qr),Wp.copy(e.boundingBox).applyMatrix4(qr),this.boundingBox.union(Wp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Bs),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,qr),Va.copy(e.boundingSphere).applyMatrix4(qr),this.boundingSphere.union(Va)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let i=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=i.length+1,a=e*r+1;for(let o=0;o<i.length;o++)i[o]=s[a+o]}raycast(e,t){let i=this.matrixWorld,s=this.count;if(Ha.geometry=this.geometry,Ha.material=this.material,Ha.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Va.copy(this.boundingSphere),Va.applyMatrix4(i),e.ray.intersectsSphere(Va)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,qr),Gp.multiplyMatrices(i,qr),Ha.matrixWorld=Gp,Ha.raycast(e,_l);for(let a=0,o=_l.length;a<o;a++){let l=_l[a];l.instanceId=r,l.object=this,t.push(l)}_l.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new ql(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){let i=t.morphTargetInfluences,s=i.length+1;this.morphTexture===null&&(this.morphTexture=new no(new Float32Array(s*this.count),s,this.count,co,Vi));let r=this.morphTexture.source.data.data,a=0;for(let c=0;c<i.length;c++)a+=i[c];let o=this.geometry.morphTargetsRelative?1:1-a,l=s*e;r[l]=o,r.set(i,l+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}};var oa=class extends ds{static get type(){return"LineBasicMaterial"}constructor(e){super(),this.isLineBasicMaterial=!0,this.color=new De(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Yl=new P,Zl=new P,Xp=new vt,Ga=new Qa,yl=new Bs,Th=new P,qp=new P,Du=class extends ln{constructor(e=new En,t=new oa){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[0];for(let s=1,r=t.count;s<r;s++)Yl.fromBufferAttribute(t,s-1),Zl.fromBufferAttribute(t,s),i[s]=i[s-1],i[s]+=Yl.distanceTo(Zl);e.setAttribute("lineDistance",new Lt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){let i=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),yl.copy(i.boundingSphere),yl.applyMatrix4(s),yl.radius+=r,e.ray.intersectsSphere(yl)===!1)return;Xp.copy(s).invert(),Ga.copy(e.ray).applyMatrix4(Xp);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=i.index,u=i.attributes.position;if(h!==null){let d=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let x=d,m=g-1;x<m;x+=c){let p=h.getX(x),w=h.getX(x+1),v=vl(this,e,Ga,l,p,w);v&&t.push(v)}if(this.isLineLoop){let x=h.getX(g-1),m=h.getX(d),p=vl(this,e,Ga,l,x,m);p&&t.push(p)}}else{let d=Math.max(0,a.start),g=Math.min(u.count,a.start+a.count);for(let x=d,m=g-1;x<m;x+=c){let p=vl(this,e,Ga,l,x,x+1);p&&t.push(p)}if(this.isLineLoop){let x=vl(this,e,Ga,l,g-1,d);x&&t.push(x)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function vl(n,e,t,i,s,r){let a=n.geometry.attributes.position;if(Yl.fromBufferAttribute(a,s),Zl.fromBufferAttribute(a,r),t.distanceSqToSegment(Yl,Zl,Th,qp)>i)return;Th.applyMatrix4(n.matrixWorld);let l=e.ray.origin.distanceTo(Th);if(!(l<e.near||l>e.far))return{distance:l,point:qp.clone().applyMatrix4(n.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:n}}var Yp=new P,Zp=new P,io=class extends Du{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[];for(let s=0,r=t.count;s<r;s+=2)Yp.fromBufferAttribute(t,s),Zp.fromBufferAttribute(t,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+Yp.distanceTo(Zp);e.setAttribute("lineDistance",new Lt(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var ps=class extends Kn{constructor(e,t,i,s,r,a,o,l,c){super(e,t,i,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var Lu=class n extends En{constructor(e=1,t=1,i=1,s=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],f=[],u=[],d=[],g=0,x=[],m=i/2,p=0;w(),a===!1&&(e>0&&v(!0),t>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new Lt(f,3)),this.setAttribute("normal",new Lt(u,3)),this.setAttribute("uv",new Lt(d,2));function w(){let M=new P,D=new P,R=0,C=(t-e)/i;for(let I=0;I<=r;I++){let S=[],y=I/r,E=y*(t-e)+e;for(let O=0;O<=s;O++){let F=O/s,W=F*l+o,j=Math.sin(W),q=Math.cos(W);D.x=E*j,D.y=-y*i+m,D.z=E*q,f.push(D.x,D.y,D.z),M.set(j,C,q).normalize(),u.push(M.x,M.y,M.z),d.push(F,1-y),S.push(g++)}x.push(S)}for(let I=0;I<s;I++)for(let S=0;S<r;S++){let y=x[S][I],E=x[S+1][I],O=x[S+1][I+1],F=x[S][I+1];(e>0||S!==0)&&(h.push(y,E,F),R+=3),(t>0||S!==r-1)&&(h.push(E,O,F),R+=3)}c.addGroup(p,R,0),p+=R}function v(M){let D=g,R=new nt,C=new P,I=0,S=M===!0?e:t,y=M===!0?1:-1;for(let O=1;O<=s;O++)f.push(0,m*y,0),u.push(0,y,0),d.push(.5,.5),g++;let E=g;for(let O=0;O<=s;O++){let W=O/s*l+o,j=Math.cos(W),q=Math.sin(W);C.x=S*q,C.y=m*y,C.z=S*j,f.push(C.x,C.y,C.z),u.push(0,y,0),R.x=j*.5+.5,R.y=q*.5*y+.5,d.push(R.x,R.y),g++}for(let O=0;O<s;O++){let F=D+O,W=E+O;M===!0?h.push(W,W+1,F):h.push(W+1,W,F),I+=3}c.addGroup(p,I,M===!0?1:2),p+=I}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},so=class n extends Lu{constructor(e=1,t=1,i=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,e,t,i,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var Ml=new P,bl=new P,Ah=new P,Sl=new os,ro=class extends En{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let s=Math.pow(10,4),r=Math.cos(Kr*t),a=e.getIndex(),o=e.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],f=new Array(3),u={},d=[];for(let g=0;g<l;g+=3){a?(c[0]=a.getX(g),c[1]=a.getX(g+1),c[2]=a.getX(g+2)):(c[0]=g,c[1]=g+1,c[2]=g+2);let{a:x,b:m,c:p}=Sl;if(x.fromBufferAttribute(o,c[0]),m.fromBufferAttribute(o,c[1]),p.fromBufferAttribute(o,c[2]),Sl.getNormal(Ah),f[0]=`${Math.round(x.x*s)},${Math.round(x.y*s)},${Math.round(x.z*s)}`,f[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,f[2]=`${Math.round(p.x*s)},${Math.round(p.y*s)},${Math.round(p.z*s)}`,!(f[0]===f[1]||f[1]===f[2]||f[2]===f[0]))for(let w=0;w<3;w++){let v=(w+1)%3,M=f[w],D=f[v],R=Sl[h[w]],C=Sl[h[v]],I=`${M}_${D}`,S=`${D}_${M}`;S in u&&u[S]?(Ah.dot(u[S].normal)<=r&&(d.push(R.x,R.y,R.z),d.push(C.x,C.y,C.z)),u[S]=null):I in u||(u[I]={index0:c[w],index1:c[v],normal:Ah.clone()})}}for(let g in u)if(u[g]){let{index0:x,index1:m}=u[g];Ml.fromBufferAttribute(o,x),bl.fromBufferAttribute(o,m),d.push(Ml.x,Ml.y,Ml.z),d.push(bl.x,bl.y,bl.z)}this.setAttribute("position",new Lt(d,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};var ao=class n extends En{constructor(e=.5,t=1,i=32,s=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:s,thetaStart:r,thetaLength:a},i=Math.max(3,i),s=Math.max(1,s);let o=[],l=[],c=[],h=[],f=e,u=(t-e)/s,d=new P,g=new nt;for(let x=0;x<=s;x++){for(let m=0;m<=i;m++){let p=r+m/i*a;d.x=f*Math.cos(p),d.y=f*Math.sin(p),l.push(d.x,d.y,d.z),c.push(0,0,1),g.x=(d.x/t+1)/2,g.y=(d.y/t+1)/2,h.push(g.x,g.y)}f+=u}for(let x=0;x<s;x++){let m=x*(i+1);for(let p=0;p<i;p++){let w=p+m,v=w,M=w+i+1,D=w+i+2,R=w+1;o.push(v,M,R),o.push(M,D,R)}}this.setIndex(o),this.setAttribute("position",new Lt(l,3)),this.setAttribute("normal",new Lt(c,3)),this.setAttribute("uv",new Lt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}};var jl=class n extends En{constructor(e=1,t=32,i=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let l=Math.min(a+o,Math.PI),c=0,h=[],f=new P,u=new P,d=[],g=[],x=[],m=[];for(let p=0;p<=i;p++){let w=[],v=p/i,M=0;p===0&&a===0?M=.5/t:p===i&&l===Math.PI&&(M=-.5/t);for(let D=0;D<=t;D++){let R=D/t;f.x=-e*Math.cos(s+R*r)*Math.sin(a+v*o),f.y=e*Math.cos(a+v*o),f.z=e*Math.sin(s+R*r)*Math.sin(a+v*o),g.push(f.x,f.y,f.z),u.copy(f).normalize(),x.push(u.x,u.y,u.z),m.push(R+M,1-v),w.push(c++)}h.push(w)}for(let p=0;p<i;p++)for(let w=0;w<t;w++){let v=h[p][w+1],M=h[p][w],D=h[p+1][w],R=h[p+1][w+1];(p!==0||a>0)&&d.push(v,M,R),(p!==i-1||l<Math.PI)&&d.push(M,D,R)}this.setIndex(d),this.setAttribute("position",new Lt(g,3)),this.setAttribute("normal",new Lt(x,3)),this.setAttribute("uv",new Lt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var Tn=class extends ds{static get type(){return"MeshLambertMaterial"}constructor(e){super(),this.isMeshLambertMaterial=!0,this.color=new De(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new De(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=um,this.normalScale=new nt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Wn,this.combine=ju,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};function wl(n,e,t){return!n||!t&&n.constructor===e?n:typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n)}function gM(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}var la=class{constructor(e,t,i,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,s=t[i],r=t[i-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=i+2;;){if(s===void 0){if(e<r)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(r=s,s=t[++i],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(i=2,r=o);for(let l=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(s=r,r=t[--i-1],e>=r)break e}a=i,i=0;break t}break n}for(;i<a;){let o=i+a>>>1;e<t[o]?a=o:i=o+1}if(s=t[i],r=t[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=i[r+a];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Uu=class extends la{constructor(e,t,i,s){super(e,t,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Xd,endingEnd:Xd}}intervalChanged_(e,t,i){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case qd:r=e,o=2*t-i;break;case Yd:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=i}if(l===void 0)switch(this.getSettings_().endingEnd){case qd:a=e,l=2*i-t;break;case Yd:a=1,l=i+s[1]-s[0];break;default:a=e-1,l=t}let c=(i-t)*.5,h=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-i),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this._offsetPrev,f=this._offsetNext,u=this._weightPrev,d=this._weightNext,g=(i-t)/(s-t),x=g*g,m=x*g,p=-u*m+2*u*x-u*g,w=(1+u)*m+(-1.5-2*u)*x+(-.5+u)*g+1,v=(-1-d)*m+(1.5+d)*x+.5*g,M=d*m-d*x;for(let D=0;D!==o;++D)r[D]=p*a[h+D]+w*a[c+D]+v*a[l+D]+M*a[f+D];return r}},Nu=class extends la{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=(i-t)/(s-t),f=1-h;for(let u=0;u!==o;++u)r[u]=a[c+u]*f+a[l+u]*h;return r}},zu=class extends la{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e){return this.copySampleValue_(e-1)}},Pi=class{constructor(e,t,i,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=wl(t,this.TimeBufferType),this.values=wl(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:wl(e.times,Array),values:wl(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(i.interpolation=s)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new zu(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Nu(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Uu(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case Pl:t=this.InterpolantFactoryMethodDiscrete;break;case pu:t=this.InterpolantFactoryMethodLinear;break;case $c:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Pl;case this.InterpolantFactoryMethodLinear:return pu;case this.InterpolantFactoryMethodSmooth:return $c}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]*=e}return this}trim(e,t){let i=this.times,s=i.length,r=0,a=s-1;for(;r!==s&&i[r]<e;)++r;for(;a!==-1&&i[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=i.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let l=i[o];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(a!==null&&a>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,o,l,a),e=!1;break}a=l}if(s!==void 0&&gM(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===$c,r=e.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=e[o],h=e[o+1];if(c!==h&&(o!==1||c!==e[0]))if(s)l=!0;else{let f=o*i,u=f-i,d=f+i;for(let g=0;g!==i;++g){let x=t[f+g];if(x!==t[u+g]||x!==t[d+g]){l=!0;break}}}if(l){if(o!==a){e[a]=e[o];let f=o*i,u=a*i;for(let d=0;d!==i;++d)t[u+d]=t[f+d]}++a}}if(r>0){e[a]=e[r];for(let o=r*i,l=a*i,c=0;c!==i;++c)t[l+c]=t[o+c];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,s=new i(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}};Pi.prototype.TimeBufferType=Float32Array;Pi.prototype.ValueBufferType=Float32Array;Pi.prototype.DefaultInterpolation=pu;var ur=class extends Pi{constructor(e,t,i){super(e,t,i)}};ur.prototype.ValueTypeName="bool";ur.prototype.ValueBufferType=Array;ur.prototype.DefaultInterpolation=Pl;ur.prototype.InterpolantFactoryMethodLinear=void 0;ur.prototype.InterpolantFactoryMethodSmooth=void 0;var Fu=class extends Pi{};Fu.prototype.ValueTypeName="color";var Ou=class extends Pi{};Ou.prototype.ValueTypeName="number";var Bu=class extends la{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(i-t)/(s-t),c=e*o;for(let h=c+o;c!==h;c+=4)Nn.slerpFlat(r,0,a,c-o,a,c,l);return r}},Kl=class extends Pi{InterpolantFactoryMethodLinear(e){return new Bu(this.times,this.values,this.getValueSize(),e)}};Kl.prototype.ValueTypeName="quaternion";Kl.prototype.InterpolantFactoryMethodSmooth=void 0;var fr=class extends Pi{constructor(e,t,i){super(e,t,i)}};fr.prototype.ValueTypeName="string";fr.prototype.ValueBufferType=Array;fr.prototype.DefaultInterpolation=Pl;fr.prototype.InterpolantFactoryMethodLinear=void 0;fr.prototype.InterpolantFactoryMethodSmooth=void 0;var Hu=class extends Pi{};Hu.prototype.ValueTypeName="vector";var Vu=class{constructor(e,t,i){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return c.push(h,f),this},this.removeHandler=function(h){let f=c.indexOf(h);return f!==-1&&c.splice(f,2),this},this.getHandler=function(h){for(let f=0,u=c.length;f<u;f+=2){let d=c[f],g=c[f+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null}}},xM=new Vu,Gu=class{constructor(e){this.manager=e!==void 0?e:xM,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){let i=this;return new Promise(function(s,r){i.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}};Gu.DEFAULT_MATERIAL_NAME="__DEFAULT";var oo=class extends ln{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new De(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}},Jl=class extends oo{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(ln.DEFAULT_UP),this.updateMatrix(),this.groundColor=new De(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}},Rh=new vt,jp=new P,Kp=new P,$l=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new nt(512,512),this.map=null,this.mapPass=null,this.matrix=new vt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new to,this._frameExtents=new nt(1,1),this._viewportCount=1,this._viewports=[new Et(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;jp.setFromMatrixPosition(e.matrixWorld),t.position.copy(jp),Kp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Kp),t.updateMatrixWorld(),Rh.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Rh),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(Rh)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}};var Jp=new vt,Wa=new P,Ch=new P,Wu=class extends $l{constructor(){super(new Un(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new nt(4,2),this._viewportCount=6,this._viewports=[new Et(2,1,1,1),new Et(0,1,1,1),new Et(3,1,1,1),new Et(1,1,1,1),new Et(3,0,1,1),new Et(1,0,1,1)],this._cubeDirections=[new P(1,0,0),new P(-1,0,0),new P(0,0,1),new P(0,0,-1),new P(0,1,0),new P(0,-1,0)],this._cubeUps=[new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,1,0),new P(0,0,1),new P(0,0,-1)]}updateMatrices(e,t=0){let i=this.camera,s=this.matrix,r=e.distance||i.far;r!==i.far&&(i.far=r,i.updateProjectionMatrix()),Wa.setFromMatrixPosition(e.matrixWorld),i.position.copy(Wa),Ch.copy(i.position),Ch.add(this._cubeDirections[t]),i.up.copy(this._cubeUps[t]),i.lookAt(Ch),i.updateMatrixWorld(),s.makeTranslation(-Wa.x,-Wa.y,-Wa.z),Jp.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Jp)}},Ql=class extends oo{constructor(e,t,i=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=s,this.shadow=new Wu}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}},Xu=class extends $l{constructor(){super(new Ol(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ec=class extends oo{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(ln.DEFAULT_UP),this.updateMatrix(),this.target=new ln,this.shadow=new Xu}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}};var rf="\\[\\]\\.:\\/",_M=new RegExp("["+rf+"]","g"),af="[^"+rf+"]",yM="[^"+rf.replace("\\.","")+"]",vM=/((?:WC+[\/:])*)/.source.replace("WC",af),MM=/(WCOD+)?/.source.replace("WCOD",yM),bM=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",af),SM=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",af),wM=new RegExp("^"+vM+MM+bM+SM+"$"),EM=["material","materials","bones","map"],qu=class{constructor(e,t,i){let s=i||Xt.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},Xt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(_M,"")}static parseTrackName(e){let t=wM.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);EM.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let l=i(o.children);if(l)return l}return null},s=i(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)e[t++]=i[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let c=t.objectIndex;switch(i){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(c!==void 0){if(e[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let a=e[s];if(a===void 0){let c=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.needsUpdate!==void 0?o=this.Versioning.NeedsUpdate:e.matrixWorldNeedsUpdate!==void 0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Xt.Composite=qu;Xt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Xt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Xt.prototype.GetterByBindingType=[Xt.prototype._getValue_direct,Xt.prototype._getValue_array,Xt.prototype._getValue_arrayElement,Xt.prototype._getValue_toArray];Xt.prototype.SetterByBindingTypeAndVersioning=[[Xt.prototype._setValue_direct,Xt.prototype._setValue_direct_setNeedsUpdate,Xt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Xt.prototype._setValue_array,Xt.prototype._setValue_array_setNeedsUpdate,Xt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Xt.prototype._setValue_arrayElement,Xt.prototype._setValue_arrayElement_setNeedsUpdate,Xt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Xt.prototype._setValue_fromArray,Xt.prototype._setValue_fromArray_setNeedsUpdate,Xt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var $S=new Float32Array(1);var $p=new vt,tc=class{constructor(e,t,i=0,s=1/0){this.ray=new Qa(e,t),this.near=i,this.far=s,this.camera=null,this.layers=new eo,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return $p.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4($p),this}intersectObject(e,t=!0,i=[]){return Yu(e,this,i,t),i.sort(Qp),i}intersectObjects(e,t=!0,i=[]){for(let s=0,r=e.length;s<r;s++)Yu(e[s],this,i,t);return i.sort(Qp),i}};function Qp(n,e){return n.distance-e.distance}function Yu(n,e,t,i){let s=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(s=!1),s===!0&&i===!0){let r=n.children;for(let a=0,o=r.length;a<o;a++)Yu(r[a],e,t,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"170"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="170");var ge={wood:["#e3b77c","#cf9b5c","#b9834a","#9a6838","#7a4f29","#5a3a1f"],rope:["#ead29a","#d1b375","#a98a50","#7d6437"],metal:["#d8dde0","#a9b2b7","#7d878d","#555e64","#3b4247"],leaf:["#9bdc5c","#6fc046","#4f9e35","#367a2a","#25591f"],sand:["#fbe9b7","#f3d99a","#e6c682","#d3ae6a"],grass:["#8fd65a","#6dbd45","#529d36"],log:["#a27a4c","#8a643b","#6e4d2c","#523820"],skin:["#f2c39b","#e2a982","#c98d68"],sleeve:["#4f9fc9","#3a84ad","#2b6a8f"],stone:["#b8b6ad","#9a988f","#7b7a73"],dirt:["#b98a5c","#a0744b","#865d3b","#6b482d"],drift:["#c9b9a0","#ad9c84","#8f7f69","#6f6150","#524739"],palm:["#a6e05e","#7ccb45","#5aac36","#3f8a2b","#2c6a22"],bush:["#79b944","#5c9c35","#46802b","#336322"],coconut:["#8a5a32","#6f4526","#56341c"],cloth:["#f4ecd6","#e4d8b8","#cbbd98"],shark:["#8597a6","#66798a","#4f6172","#3a4a59"],fish:["#f2f7f6","#b9d6dc","#6fa6bd","#4a86a3"],cooked:["#f0c27a","#c98a45","#93592b","#5e351a"]};function TM(n){let e=n>>>0;return()=>(e=e*1664525+1013904223>>>0)/4294967296}function AM(){let n=document.createElement("canvas");return n.width=n.height=16,n}function ht(n,e){let t=AM(),i=t.getContext("2d"),s=TM(n);return e((a,o,l)=>{i.fillStyle=l,i.fillRect(a,o,1,1)},s,i),t}var bm=(n,e)=>e[Math.floor(n()*e.length)],fa={planks:ht(11,(n,e)=>{let t=ge.wood;for(let i=0;i<4;i++){let s=[1,2,1,2][i],r=[5,11,2,13][i];for(let a=i*4;a<i*4+4;a++)for(let o=0;o<16;o++){let l=t[s],c=e();c<.18?l=t[s+1]:c>.9&&(l=t[s-1]),a===i*4&&(l=t[0]),a===i*4+3&&(l=t[4]),o===r&&a!==i*4+3&&(l=t[4]),n(o,a,l)}n((r+2)%16,i*4+1,t[5]),n((r+14)%16,i*4+1,t[5])}}),crate:ht(23,(n,e)=>{let t=ge.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.2?t[2]:t[1];i%5===0&&(r=t[3]),(s<2||s>13||i<2||i>13)&&(r=e()<.25?t[4]:t[3]),(s===0||s===15||i===0||i===15)&&(r=t[5]),Math.abs(s-i)<1.5&&s>1&&s<14&&(r=e()<.3?t[4]:t[3]),n(s,i,r)}for(let[i,s]of[[1,1],[14,1],[1,14],[14,14]])n(i,s,ge.metal[2])}),barrel:ht(37,(n,e)=>{let t=ge.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=Math.floor(s/3),a=t[1+r%2];s%3===2&&(a=t[4]),e()<.12&&(a=t[3]),(i===2||i===3||i===12||i===13)&&(a=i===2||i===12?ge.metal[3]:ge.metal[4]),n(s,i,a)}}),barrelTop:ht(41,(n,e)=>{let t=ge.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=Math.hypot(s-7.5,i-7.5),a=r>7?ge.metal[4]:r>6?ge.metal[3]:Math.floor(s/4)%2?t[1]:t[2];r<6&&e()<.12&&(a=t[3]),n(s,i,a)}n(5,7,ge.wood[5])}),rope:ht(53,(n,e)=>{let t=ge.rope;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=(s+i)%4,a=r===0?t[3]:r===1?t[1]:r===2?t[0]:t[2];e()<.08&&(a=t[2]),n(s,i,a)}}),leaf:ht(67,(n,e)=>{let t=ge.leaf;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.15?t[3]:r<.45?t[2]:r<.85?t[1]:t[0];r<.04&&(a=t[4]),n(s,i,a)}}),frond:ht(71,(n,e)=>{let t=ge.leaf;for(let i=1;i<15;i++){n(7,i,t[3]),n(8,i,t[2]);let s=Math.round(Math.sin(i/15*Math.PI)*6);for(let r=1;r<=s;r++)(i+r)%3===0&&r>2||(n(7-r,i+(r>3?1:0)>15?15:i+(r>3?1:0),r===s?t[3]:bm(e,[t[1],t[2],t[0]])),n(8+r,i+(r>3?1:0)>15?15:i+(r>3?1:0),r===s?t[3]:bm(e,[t[1],t[2],t[2]])))}}),sand:ht(79,(n,e)=>{let t=ge.sand;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.1?t[3]:r<.35?t[2]:r<.9?t[1]:t[0])}}),grassTop:ht(83,(n,e)=>{let t=ge.grass;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.2?t[2]:r<.85?t[1]:t[0])}}),grassSide:ht(89,(n,e)=>{let t=ge.grass,i=ge.dirt;for(let s=0;s<16;s++){let r=6+Math.floor(e()*4);for(let a=0;a<16;a++){let o=e();n(s,a,a<r?a===0&&o<.4?t[0]:o<.3?t[2]:t[1]:a===r?t[2]:o<.15?i[3]:o<.55?i[1]:o<.9?i[0]:i[2])}}}),dirt:ht(91,(n,e)=>{let t=ge.dirt;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.12?t[3]:r<.5?t[1]:r<.9?t[0]:t[2])}for(let i=0;i<5;i++)n(Math.floor(e()*16),Math.floor(e()*16),ge.stone[1])}),meadow:ht(93,(n,e)=>{let t=ge.grass;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.2?t[2]:r<.86?t[1]:t[0])}for(let[i,s,r]of[[3,4,"#fff6d6"],[11,9,"#ffd25e"],[7,13,"#fff6d6"],[13,2,"#ff9db0"]])n(i,s,r),n(i,s+1,t[2])}),palmLeaf:ht(131,(n,e)=>{let t=ge.palm;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=(s+Math.abs(i-7.5)*1.2)%4<1,a=e(),o=r?t[3]:a<.3?t[2]:a<.85?t[1]:t[0];(i===7||i===8)&&(o=i===7?t[0]:"#c9ec8a"),(i===0||i===15)&&(o=t[4]),n(s,i,o)}}),bush:ht(137,(n,e)=>{let t=ge.bush;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.18?t[3]:r<.5?t[2]:r<.9?t[1]:t[0])}for(let[i,s]of[[4,5],[10,11],[12,4]])n(i,s,"#e8484f"),n(i+1,s,"#b8323a")}),coconut:ht(139,(n,e)=>{let t=ge.coconut;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.25?t[2]:r<.75?t[1]:t[0])}n(5,5,t[2]),n(10,5,t[2]),n(7,9,t[2])}),driftPlanks:ht(149,(n,e)=>{let t=ge.drift;for(let i=0;i<4;i++){let s=[1,2,1,1][i],r=[6,12,3,9][i];for(let a=i*4;a<i*4+4;a++)for(let o=0;o<16;o++){let l=e(),c=l<.2?t[s+1]:l>.92?t[s-1]:t[s];a===i*4+3&&(c=t[4]),o===r&&a!==i*4+3&&(c=t[3]),l<.03&&(c="#6f8f7a"),n(o,a,c)}}}),cloth:ht(151,(n,e)=>{let t=ge.cloth;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.2?t[1]:t[0];s%8===0&&(a=t[2]),s>9&&s<14&&i>3&&i<8&&(a=r<.5?"#d9b48a":"#cfa57a"),n(s,i,a)}}),sailcloth:ht(153,(n,e)=>{let t=ge.cloth;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let a=e()<.12?t[1]:t[0];s===0&&(a=t[2]),(i===5||i===11)&&(a=s%2?t[1]:t[2]),n(s,i,a)}}),rock:ht(157,(n,e)=>{let t=ge.stone;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.22?t[2]:r<.82?t[1]:t[0];(s*3+i*5)%17===0&&(a=t[2]),n(s,i,a)}}),log:ht(97,(n,e)=>{let t=ge.log;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i%4===0?t[3]:i%4===1?t[0]:t[1];e()<.15&&(r=t[2]),(s===3||s===11)&&i%4!==0&&(r=t[2]),n(s,i,r)}}),metal:ht(101,(n,e)=>{let t=ge.metal;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.2?t[2]:r<.8?t[1]:t[0];(s===0||i===15)&&(a=t[3]),(s===15||i===0)&&(a=t[0]),n(s,i,a)}}),stick:ht(103,(n,e)=>{let t=ge.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=s%5===0?t[4]:t[3];e()<.2&&(r=t[2]),e()<.05&&(r=t[5]),n(s,i,r)}}),skin:ht(107,(n,e)=>{let t=ge.skin;for(let i=0;i<16;i++)for(let s=0;s<16;s++)n(s,i,e()<.15?t[1]:t[0])}),sleeve:ht(109,(n,e)=>{let t=ge.sleeve;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.2?t[1]:t[0];i>12&&(r=t[2]),i===12&&(r="#f3efe2"),n(s,i,r)}}),stone:ht(113,(n,e)=>{let t=ge.stone;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.2?t[2]:r<.8?t[1]:t[0])}}),sharkTop:ht(211,(n,e)=>{let t=ge.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.18?t[2]:r<.85?t[1]:t[0];i<3&&(a=r<.5?t[2]:t[3]),n(s,i,a)}}),sharkBelly:ht(213,(n,e)=>{let t=ge.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e(),a=r<.2?"#d6dfe3":"#eef3f4";i<3&&(a=r<.5?t[0]:"#c8d3d8"),n(s,i,a)}}),sharkGill:ht(217,(n,e)=>{let t=ge.shark;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.2?t[2]:t[1];(s===3||s===7||s===11)&&i>3&&i<13&&(r=t[3]),n(s,i,r)}}),fishRaw:ht(223,(n,e)=>{let t=ge.fish;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i<6?t[2]:i<11?t[1]:t[0];(s+i*2)%5===0&&i>3&&i<12&&(r=t[3]),e()<.08&&(r=t[0]),n(s,i,r)}}),fishCooked:ht(227,(n,e)=>{let t=ge.cooked;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=i<6?t[2]:i<11?t[1]:t[0];(s+i)%6===0&&(r=t[3]),e()<.1&&(r=t[2]),n(s,i,r)}}),chest:ht(229,(n,e)=>{let t=ge.wood;for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.2?t[3]:t[2];i%4===3&&(r=t[4]),(s===0||s===15||i===0||i===15)&&(r=t[5]),(s===2||s===13)&&(r=ge.metal[3]),(i===6||i===7)&&(r=ge.metal[i===6?2:3]),n(s,i,r)}for(let[i,s]of[[7,8],[8,8],[7,9],[8,9]])n(i,s,"#e6c35a")}),planePaint:ht(231,(n,e)=>{for(let t=0;t<16;t++)for(let i=0;i<16;i++){let s=e()<.15?"#dfe4e6":"#f1f3f2";t>=9&&t<=11&&(s=e()<.2?"#1f8f8a":"#25a69e"),t===12&&(s="#f2b544"),i%5===0&&(t===2||t===14)&&(s="#a9b2b7"),e()<.04&&(s="#c4cacc"),n(i,t,s)}}),door:ht(239,(n,e)=>{let t=["#5fb8b0","#4aa39b","#3a8780","#2b6a64"];for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.25?t[1]:t[0],a=s>=3&&s<=12&&(i>=2&&i<=6||i>=9&&i<=13);a&&(s===3||i===2||i===9)?r=t[3]:a&&(s===12||i===6||i===13)?r="#8fd6cf":a&&(r=e()<.2?t[1]:t[2]),e()<.07&&(r=ge.wood[2]),(s===0||s===15||i===0||i===15)&&(r=t[3]),n(s,i,r)}}),furDog:ht(241,(n,e)=>{let t=["#e9b56a","#d89c4e","#c4853c","#a86d2e"];for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e();n(s,i,r<.15?t[2]:r<.5?t[1]:r<.95?t[0]:t[3])}}),furCat:ht(243,(n,e)=>{let t=["#f0a050","#e08a3a","#c8702a","#a4561c"];for(let i=0;i<16;i++)for(let s=0;s<16;s++){let r=e()<.3?t[1]:t[0];(i+Math.floor(s/5))%5===0&&(r=e()<.5?t[2]:t[3]),n(s,i,r)}}),furCream:ht(247,(n,e)=>{for(let t=0;t<16;t++)for(let i=0;i<16;i++)n(i,t,e()<.2?"#efe2c8":"#fbf2de")}),crack:ht(233,(n,e,t)=>{t.clearRect(0,0,16,16);let i="#2b1a0c",s=8,r=0;for(let a=0;a<18&&(n(s,r,i),r++,s+=Math.floor(e()*3)-1,s=Math.max(1,Math.min(14,s)),!(r>15));a++);s=3,r=4;for(let a=0;a<9;a++)n(s,r,i),s++,r+=e()<.5?1:0;s=13,r=10;for(let a=0;a<7;a++)n(s,r,i),s--,r+=e()<.4?1:0}),foam:ht(127,(n,e,t)=>{t.fillStyle="#000",t.fillRect(0,0,16,16);for(let i=0;i<70;i++){let s=Math.floor(80+e()*175);n(Math.floor(e()*16),Math.floor(e()*16),`rgb(${s},${s},${s})`)}})},of={};function ms(n){if(of[n])return of[n];let e=new ps(fa[n]);return e.magFilter=mn,e.minFilter=ls,e.colorSpace=n==="foam"?Bi:pn,e.wrapS=e.wrapT=Ka,e.generateMipmaps=!0,of[n]=e}function je(n,e={}){return new Tn({map:ms(n),...e})}var ac=new P(-31,0,-71),li=32;function ho(n,e){let t=Math.sin(n*127.1+e*311.7)*43758.5453;return t-Math.floor(t)}function uo(n,e){let t=Math.floor(n),i=Math.floor(e),s=n-t,r=e-i,a=s*s*(3-2*s),o=r*r*(3-2*r),l=ho(t,i),c=ho(t+1,i),h=ho(t,i+1),f=ho(t+1,i+1);return l+(c-l)*a+(h-l)*o+(l-c-h+f)*a*o}var Sm=7,jt=()=>(Sm=Sm*16807%2147483647)/2147483647,RM=18.5,CM=13.5;function PM(n,e){let t=Math.atan2(e,n);return Math.hypot(n/RM,e/CM)*(1+.09*Math.sin(t*3+.7)+.06*Math.sin(t*5+2.1)+(uo(n*.17+5,e*.17-3)-.5)*.2)}function hf(n,e){let t=PM(n,e),i=n+2.2*Math.sin(e*.37+1.3),s=e+2*Math.cos(n*.33-.4);if(t>=1)return-(t-1)*7.5;let a=6.2*(.75+.5*uo(i*.23+11,s*.23-4))*Math.exp(-((i+3)**2+(s+4)**2)/(2*4.2**2))+2.6*Math.exp(-((i-6)**2+(s+3)**2)/(2*3.2**2))+1.3*Math.exp(-((i+11)**2+(s+1)**2)/(2*2.6**2));return(1-t)*2.6+a+(uo(i*.3,s*.3)-.5)*1.6*(1-t)*(1-t)}var dr=new Map,da=(n,e)=>`${n},${e}`;for(let n=-li;n<li;n++)for(let e=-li;e<li;e++){let t=hf(n,e);t>0&&dr.set(da(n,e),{x:n,z:e,e:t,top:Math.floor(t)})}var rc=new Map,lf=(n,e,t)=>`${n},${e},${t}`;for(let n of dr.values()){let e=n.top>=1&&n.e>=1.55,t=n.top>=5&&uo(n.x*.5+9,n.z*.5)>.62;for(let i=-1;i<=n.top;i++){let s=n.e<.4&&i===n.top?"slab":"sand";i===n.top?s=t?"rock":e?"grass":"sand":e&&i>=1&&(s=n.top-i>2&&uo(n.x*.6,i*.8+n.z*.6)>.6?"rock":"dirt"),rc.set(lf(n.x,i,n.z),s)}}var Hs=(n,e)=>{let t=dr.get(da(Math.round(n),Math.round(e)));return t?t.top+.5:0},wm=(()=>{let n=li*2,e=new Uint8Array(n*n);for(let i=0;i<n;i++)for(let s=0;s<n;s++){let r=s-li,a=i-li,o=hf(r,a),l=(o>0,Math.floor(o)+.5);e[i*n+s]=Math.max(0,Math.min(255,Math.round((Math.max(l,-9.5)+10)*10)))}let t=new no(e,n,n,co,Ri);return t.magFilter=t.minFilter=mn,t.needsUpdate=!0,t})(),cf=class{constructor(){this.b={}}bucket(e){return this.b[e]??={pos:[],nor:[],uv:[],col:[],idx:[]}}quad(e,t,i,s,r,a){let o=this.bucket(e),l=o.pos.length/3;for(let c=0;c<4;c++)o.pos.push(...t[c]),o.nor.push(...i),o.uv.push(...s[c]),o.col.push(...r[c]);a?o.idx.push(l+1,l+2,l+3,l+1,l+3,l):o.idx.push(l,l+1,l+2,l,l+2,l+3)}box(e,t,i,s=1,r={}){let a=new Qe(i[0],i[1],i[2]),o=a.attributes.position,l=a.attributes.normal,c=a.attributes.uv,h=this.bucket(e),f=h.pos.length/3,u=new tt().getNormalMatrix(t),d=new P,g=new P,x=r.lo??.72,m=r.under??.55,p=typeof s=="number"?[s,s,s]:s;for(let w=0;w<o.count;w++){let v=l.getY(w),M=o.getY(w)/i[1]+.5,D=v<-.5?m:v>.5?1:x+(1-x)*M;d.fromBufferAttribute(o,w).applyMatrix4(t),g.fromBufferAttribute(l,w).applyMatrix3(u).normalize(),h.pos.push(d.x,d.y,d.z),h.nor.push(g.x,g.y,g.z),h.uv.push(c.getX(w)*(r.uvx??1),c.getY(w)*(r.uvy??1)),h.col.push(p[0]*D,p[1]*D,p[2]*D)}for(let w of a.index.array)h.idx.push(f+w);a.dispose()}build(e={}){let t=new me;for(let[i,s]of Object.entries(this.b)){let r=new En;r.setAttribute("position",new Lt(s.pos,3)),r.setAttribute("normal",new Lt(s.nor,3)),r.setAttribute("uv",new Lt(s.uv,2)),r.setAttribute("color",new Lt(s.col,3)),r.setIndex(s.idx),r.computeBoundingSphere();let a=new Ce(r,je(i,{vertexColors:!0,...e[i]??{}}));a.name=i,t.add(a)}return t}},IM=[{n:[0,1,0],t1:[0,0,1],t2:[1,0,0]},{n:[1,0,0],t1:[0,0,-1],t2:[0,1,0]},{n:[-1,0,0],t1:[0,0,1],t2:[0,1,0]},{n:[0,0,1],t1:[1,0,0],t2:[0,1,0]},{n:[0,0,-1],t1:[-1,0,0],t2:[0,1,0]}],kM=[.56,.72,.87,1],DM={slab:["sand","sand"],sand:["sand","sand"],grass:["meadow","grassSide"],dirt:["dirt","dirt"],rock:["rock","rock"]};function LM(n){let e=(i,s,r)=>rc.has(lf(i,s,r)),t=(i,s,r)=>{let a=rc.get(lf(i,s,r));return!!a&&a!=="slab"};for(let[i,s]of rc){let[r,a,o]=i.split(",").map(Number),l=.94+ho(r*3+a,o*7-a)*.1;for(let c of IM){let[h,f,u]=c.n;if(f===1?e(r,a+1,o):t(r+h,a,o+u))continue;let d=s==="slab",g=d?.14:.5,x=f===1,m=DM[s][x?0:1],p=d?.86:s==="sand"&&a<=0&&!x||s==="sand"&&a===0&&x&&!dr.has(da(r+1,o))+!dr.has(da(r-1,o))+!dr.has(da(r,o+1))+!dr.has(da(r,o-1))>0?.9:1,w=[],v=[],M=[],D=[];for(let[R,C]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let I=r+.5*(h+R*c.t1[0]+C*c.t2[0]),S=a+.5*(f+R*c.t1[1]+C*c.t2[1]);S>a&&(S=a+g);let y=o+.5*(u+R*c.t1[2]+C*c.t2[2]),E=e(r+h+R*c.t1[0],a+f+R*c.t1[1],o+u+R*c.t1[2]),O=e(r+h+C*c.t2[0],a+f+C*c.t2[1],o+u+C*c.t2[2]),F=e(r+h+R*c.t1[0]+C*c.t2[0],a+f+R*c.t1[1]+C*c.t2[1],o+u+R*c.t1[2]+C*c.t2[2]),W=E&&O?0:3-(E+O+F);D.push(W);let j=kM[W]*l*p;w.push([I,S,y]),v.push([(R+1)/2,(C+1)/2]),M.push([j,j,j])}n.quad(m,w,c.n,v,M,D[0]+D[2]<D[1]+D[3])}}}var Em=()=>new vt,UM=new Nn,NM=new Wn,zM=new P,Tm=new P(1,1,1),gs=(n,e,t,i=0,s=0,r=0)=>Em().compose(zM.set(n,e,t),UM.setFromEuler(NM.set(i,s,r,"YXZ")),Tm);function FM(n,e,t,i,s,r){let a=Hs(e,t),o=new P(0,1,0),l=o.clone(),c=new P(e,a-.2,t),h=new P(Math.cos(s),0,Math.sin(s)),f=new Nn;for(let m=0;m<i;m++){l.addScaledVector(h,r*(.25+m/i)/i*2.2).normalize();let p=.62-.2*(m/i);f.setFromUnitVectors(o,l);let w=c.clone().addScaledVector(l,.5);n.box("log",Em().compose(w,f,Tm),[p,1.04,p],m%2?.9:1,{lo:.85}),c.addScaledVector(l,1)}let u=c.clone();n.box("palmLeaf",gs(u.x,u.y+.1,u.z,0,jt(),0),[1,.6,1],1);let d=7,g=jt()*6;for(let m=0;m<2;m++){let p=m?d:5,w=m?4:2,v=m?.32:.12;for(let M=0;M<p;M++){let D=g+M/p*Math.PI*2+m*.45+(jt()-.5)*.3,R=Math.cos(D),C=Math.sin(D),I=u.x,S=u.y+(m?.05:.35),y=u.z;for(let E=0;E<w;E++){let O=-v*(E+.5)*(m?1:.6)+(m?.15:.35),F=.9,W=I+R*F*.5,j=y+C*F*.5,q=S+O*F*.5,ae=(m?.8:.72)*(1-E/(w+1.4));n.box("palmLeaf",gs(W,q,j,0,-D,Math.atan(O)),[F*Math.hypot(1,O)+.3,.16,ae],m?.92:1.05,{lo:.8,under:.62}),I+=R*F,y+=C*F,S+=O*F}}}let x=2+Math.floor(jt()*3);for(let m=0;m<x;m++){let p=jt()*6.3;n.box("coconut",gs(u.x+Math.cos(p)*.42,u.y-.35-jt()*.15,u.z+Math.sin(p)*.42,jt(),jt(),0),[.36,.36,.36],1,{lo:.75})}}function OM(n,e,t,i){let s=Hs(e,t),r=2+Math.floor(jt()*3);for(let a=0;a<r;a++){let o=i*(.6+jt()*.5),l=(jt()-.5)*i,c=(jt()-.5)*i;n.box("bush",gs(e+l,s+o*.42,t+c,0,jt()*1.5,0),[o,o*.85,o],.95+jt()*.1,{lo:.6})}}function BM(n,e,t,i,s=.3){let r=Math.max(Hs(e,t),-.2),a=1+Math.floor(jt()*3);for(let o=0;o<a;o++){let l=i*(.55+jt()*.5),c=(jt()-.5)*i*.9,h=(jt()-.5)*i*.9;n.box("rock",gs(e+c,r+l*.5-s*l,t+h,(jt()-.5)*.25,jt()*1.5,(jt()-.5)*.25),[l*1.1,l*.85,l],1.05+jt()*.15,{lo:.72})}}function HM(n,e,t,i){let s=gs(e,Hs(e,t)-.15,t,.32,i,0),r=(a,o,l,c,h,f,u,d=0,g=0,x=0,m=1)=>n.box(a,s.clone().multiply(gs(o,l,c,d,g,x)),[h,f,u],m,{lo:.7});r("driftPlanks",0,.1,0,5.2,.45,1.1,0,0,0,.85);for(let a of[-1,1])for(let o=0;o<3;o++){let l=5.6-o*.2-(a>0&&o===2?2.4:0),c=a>0&&o===2?-1.2:0;r("driftPlanks",c,.42+o*.38,a*(.62+o*.2),l,.38,.22,a*(.18+o*.12),0,0,.95-o*.04)}r("driftPlanks",3,.65,0,1.2,1,1.1,0,Math.PI/4,0,.9),r("driftPlanks",-2.9,.75,0,.25,1.2,1.7,0,0,0,.88);for(let a of[-.4,.6,1.4])r("log",a,1.2,.95,.16,.9,.16,.35,0,0,.8);r("log",.2,1.8,.05,.26,3.2,.26,-.55,0,.2,.95),r("cloth",.15,2.1,-.75,1.5,1.6,.06,-.5,.15,.1,1),n.box("crate",gs(e+2.2*Math.cos(i+1.9),Hs(e,t)+.28,t-2.2*Math.sin(i+1.9),0,.5,.12),[.6,.6,.6],.95),n.box("barrel",gs(e+3.2*Math.cos(i-.4),Hs(e,t)+.25,t-3.2*Math.sin(i-.4),Math.PI/2,.4,0),[.58,.75,.58],.95)}function Am(){let n=new cf;LM(n);let e=[[-4,-5,9,.35],[0,-7,6,.5],[-9,3,10,.9],[-5,8,6,1.1],[3,8,11,1.2],[11,4,7,1],[14,-2,9,.8],[-15,-1,6,.9],[6,-8,8,.6],[-11,-7,5,.6],[8,1,5,.5],[-1,10,4,.9]];for(let[i,s,r,a]of e)FM(n,i,s,r,Math.atan2(s,i)+(jt()-.5)*.8,a);for(let[i,s,r]of[[-6,0,1.3],[2,-2,1.1],[-1,3,1.2],[7,-4,1],[-10,-3,1.1],[3,-9,1],[-3,-9,1.2],[9,6,.9]])OM(n,i,s,r);for(let[i,s,r,a]of[[-17,4,1.8,.45],[-16,6,1.2,.5],[16,-6,1.6,.45],[-2,-1,1,.3],[11,-9,1.3,.4],[18,3,1,.5]])BM(n,i,s,r,a);HM(n,7.5,10.5,-.35);let t=n.build({palmLeaf:{side:on}});return t.position.copy(ac),t}var oc=(n,e)=>Math.abs(n)<li&&Math.abs(e)<li&&hf(Math.round(n),Math.round(e))>0;var Ut={minX:-1.5,maxX:1.5,minZ:-1.5,maxZ:1.5};function VM(n,e){let t=Math.max(Ut.minX-n,0,n-Ut.maxX),i=Math.max(Ut.minZ-e,0,e-Ut.maxZ);return Math.hypot(t,i)}var ot={x:0,z:0,c:1,s:0,h:0,amp:1};function Im(n,e,t){ot.x=n,ot.z=e,ot.h=t,ot.c=Math.cos(t),ot.s=Math.sin(t)}var pa=(n,e,t={})=>(t.x=ot.x+ot.c*n+ot.s*e,t.z=ot.z-ot.s*n+ot.c*e,t),Ii=(n,e,t={})=>{let i=n-ot.x,s=e-ot.z;return t.x=ot.c*i-ot.s*s,t.z=ot.s*i+ot.c*s,t};function Tt(n,e,t){let i=ot.x+ot.c*n+ot.s*e,s=ot.z-ot.s*n+ot.c*e,r=.13*Math.sin(.33*i+.85*t)+.09*Math.sin(.47*s-1.05*t+1.3)+.05*Math.sin(.83*(i+s)+1.6*t)+.03*Math.sin(1.6*i-1.25*s+2.2*t),a=VM(n,e),o=.35+.65*Math.min(1,Math.max(0,a/3));return r*o*ot.amp}var Rm=`
uniform float uTime, uAmp; uniform vec4 uRaft, uFrame;
vec2 toW(vec2 l){ return vec2(uFrame.x + uFrame.z*l.x + uFrame.w*l.y, uFrame.y - uFrame.w*l.x + uFrame.z*l.y); }
float rectDist(vec2 p){ vec2 d = max(max(uRaft.xy - p, vec2(0.0)), p - uRaft.zw); return length(d); }
float waveH(vec2 p){
  float t = uTime; vec2 w = toW(p);
  float h = 0.13*sin(0.33*w.x + 0.85*t) + 0.09*sin(0.47*w.y - 1.05*t + 1.3)
    + 0.05*sin(0.83*(w.x+w.y) + 1.6*t) + 0.03*sin(1.6*w.x - 1.25*w.y + 2.2*t);
  float damp = 0.35 + 0.65*clamp(rectDist(p)/3.0, 0.0, 1.0);
  return h*damp*uAmp;
}
uniform sampler2D uBed; uniform vec2 uIsleC, uIsleRot; uniform float uIsleSize; uniform vec4 uBank;
float seabed(vec2 l){ // height of the stepped sand floor around the island and the sandbank (-20 = open sea)
  vec2 p = toW(l), d = p - uIsleC;
  vec2 il = vec2(uIsleRot.x*d.x - uIsleRot.y*d.y, uIsleRot.y*d.x + uIsleRot.x*d.y);
  vec2 uv = (il + 0.5*uIsleSize + 0.5) / uIsleSize;
  float b = -20.0;
  if (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) b = texture2D(uBed, uv).r * 25.5 - 10.0;
  vec2 q = (p - uBank.xy) / uBank.zw; float e = length(q);
  if (e < 3.0) b = max(b, floor((0.6 - (e - 1.0) * 2.2) * 2.0) / 2.0 - 0.5);
  return b;
}`,oe={zenith:new De,horizon:new De,sun:new De,deep:new De,shallow:new De,sunDir:new P,glow:0,fogNear:70,fogFar:520,light:1,hemiSky:new De,hemiGround:new De,hemi:1,sunPos:new P,moonPos:new P,sunUp:1,moonUp:0,night:0,rain:0},lc={dawn:{zenith:4878254,horizon:16106650,sun:16765600,deep:1920888,shallow:3904424,glow:.8,light:1.5,hemiSky:15780016,hemiGround:3828362,hemi:.85,night:0},day:{zenith:3114710,horizon:12904179,sun:16774360,deep:678534,shallow:2865352,glow:.35,light:2.4,hemiSky:13625855,hemiGround:3842224,hemi:1.15,night:0},sunset:{zenith:2768252,horizon:16229482,sun:16757862,deep:1456738,shallow:4163232,glow:1,light:1.7,hemiSky:15904906,hemiGround:3824256,hemi:.75,night:0},night:{zenith:660528,horizon:2373471,sun:11058672,deep:532539,shallow:1919595,glow:.12,light:.75,hemiSky:5927088,hemiGround:1258058,hemi:.7,night:1},storm:{zenith:1053980,horizon:2765628,sun:11056316,deep:860208,shallow:2244686,glow:0,light:.6,hemiSky:5661294,hemiGround:1454140,hemi:.7,night:0},rain:{zenith:6123392,horizon:10135730,sun:14673642,deep:2181731,shallow:4161423,glow:0,light:1.1,hemiSky:12109004,hemiGround:3828344,hemi:1,night:0}},fo=.7,cc=[[0,"dawn"],[.07,"day"],[.55,"day"],[.655,"sunset"],[.735,"night"],[.955,"night"],[1,"dawn"]],Cm=["zenith","horizon","sun","deep","shallow","hemiSky","hemiGround"],GM=["glow","light","hemi","night"],WM=new De,XM=new De,Pm=new De,qM=n=>n*n*(3-2*n);function hc(n,e,t){let i=Math.sin(Math.PI*n)*oi.degToRad(e)-(n<0||n>1?.3:0),s=oi.degToRad(100+160*n);return t.set(Math.cos(i)*Math.sin(s),Math.sin(i),Math.cos(i)*Math.cos(s)).normalize()}function uf(n,e=0,t=0){n=(n%1+1)%1;let i=0;for(;i<cc.length-2&&n>=cc[i+1][0];)i++;let[s,r]=cc[i],[a,o]=cc[i+1],l=qM(Math.min(1,Math.max(0,(n-s)/(a-s)))),c=lc[r],h=lc[o],f=lc.rain,u=e*(1-.6*(c.night+(h.night-c.night)*l));for(let d of Cm)oe[d].copy(WM.setHex(c[d])).lerp(XM.setHex(h[d]),l).lerp(Pm.setHex(f[d]),u*.75);for(let d of GM)oe[d]=c[d]+(h[d]-c[d])*l;if(oe.glow*=1-e,oe.light*=1-.4*e,oe.rain=e,hc(n/fo,62,oe.sunPos),hc((n-fo)/(1-fo),48,oe.moonPos),n>=fo?hc(1.02,62,oe.sunPos):hc(-.02,48,oe.moonPos),oe.sunUp=Math.min(1,Math.max(0,oe.sunPos.y*12+.4)),oe.moonUp=Math.min(1,Math.max(0,oe.moonPos.y*12+.2))*(1-e*.7),oe.sunDir.copy(n<fo?oe.sunPos:oe.moonPos),oe.sunDir.y<.12&&(oe.sunDir.y=.12,oe.sunDir.normalize()),oe.fogNear=70-40*e,oe.fogFar=520-330*e-120*oe.night,t>0){let d=lc.storm,g=t*(1-.5*oe.night);for(let x of Cm)oe[x].lerp(Pm.setHex(d[x]),g*.92);oe.light*=1-.68*t,oe.hemi*=1-.42*t,oe.glow=0,oe.fogNear=Math.max(6,oe.fogNear-30*t),oe.fogFar=Math.max(110,oe.fogFar-(oe.fogFar-120)*t),oe.moonUp*=1-t,oe.sunUp*=1-t}oe.storm=t}uf(.3);function km(){let t=[],i=[],s=c=>Math.sign(c)*Math.pow(Math.abs(c),2.2)*700;for(let c=0;c<=140;c++)for(let h=0;h<=140;h++)t.push(s(h/140*2-1),0,s(c/140*2-1));for(let c=0;c<140;c++)for(let h=0;h<140;h++){let f=c*141+h,u=f+1,d=f+140+1,g=d+1;(h+c)%2?i.push(f,d,u,u,d,g):i.push(f,d,g,f,g,u)}let r=new En;r.setAttribute("position",new Lt(t,3)),r.setIndex(i);let a={uTime:{value:0},uRaft:{value:new Et},uFrame:{value:new Et(0,0,1,0)},uAmp:{value:1},uDeep:{value:oe.deep},uShallow:{value:oe.shallow},uHorizon:{value:oe.horizon},uZenith:{value:oe.zenith},uSun:{value:oe.sun},uSunDir:{value:oe.sunDir},uFogNear:{value:70},uFogFar:{value:520},uFogColor:{value:new De},uFoam:{value:ms("foam")},uUnder:{value:0},uLight:{value:1},uBed:{value:wm},uSand:{value:ms("sand")},uIsleC:{value:new nt(ac.x,ac.z)},uIsleRot:{value:new nt(1,0)},uIsleSize:{value:li*2},uBank:{value:new Et(1e5,1e5,4,3)},uLagoon:{value:new De(5431506)}},o=new ri({uniforms:a,side:on,extensions:{},vertexShader:`${Rm}
      varying vec3 vW;
      void main(){
        vec3 p = position; p.y = waveH(p.xz);
        float bedV = seabed(p.xz);
        if (bedV > -19.0) p.y *= mix(0.3, 1.0, smoothstep(0.0, 4.0, -bedV)); // calmer water in the lagoon
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,fragmentShader:`${Rm}
      uniform vec3 uDeep, uShallow, uHorizon, uZenith, uSun, uSunDir, uFogColor, uLagoon;
      uniform float uFogNear, uFogFar, uUnder, uLight; uniform sampler2D uFoam, uSand;
      varying vec3 vW;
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
          vec3 sandC = texture2D(uSand, toW(vW.xz)).rgb * vec3(0.86, 1.0, 0.98);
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
        vec2 wq = toW(vW.xz);
        float f = texture2D(uFoam, wq * 0.5).r;
        float raftD = rectDist(vW.xz);
        float foamAmt = smoothstep(0.17 * uAmp, 0.25 * uAmp, h) * (0.32 + 0.2 * (uAmp - 1.0)) + (1.0 - smoothstep(0.0, 0.9, raftD)) * 0.95;
        float foam = step(1.0 - foamAmt, f) * (1.0 - smoothstep(25.0, 60.0, dist));
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.8);
        // surf line where the water meets the beach (visible from far away)
        if (bed > -19.0) {
          float surf = 1.0 - smoothstep(0.15, 0.9 + 0.25 * sin(uTime * 1.3 + vW.x * 0.4), depth);
          float sf = texture2D(uFoam, wq * 0.5 + vec2(uTime * 0.05, 0.0)).r;
          col = mix(col, vec3(0.96, 0.99, 1.0), clamp(surf * 0.55 + step(1.0 - surf, sf) * surf, 0.0, 0.9));
        }
        // tiny sparkle pixels
        vec2 cell = floor(wq * 4.0);
        float r = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float sp = step(0.9975, r) * step(0.5, sin(uTime * 2.0 + r * 60.0)) * (1.0 - smoothstep(15.0, 40.0, dist));
        col += sp * 0.5 * uSun;
        // fog to the horizon
        float fog = clamp((length(cameraPosition - vW) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fog);
        if (uUnder > 0.5) col = mix(uShallow * 0.7, col, 0.35);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`}),l=new Ce(r,o);return l.frustumCulled=!1,l}function Dm(){let n={uZenith:{value:oe.zenith},uHorizon:{value:oe.horizon},uSun:{value:oe.sun},uSunDir:{value:oe.sunPos},uGlow:{value:0},uNight:{value:0}},e=new ri({uniforms:n,side:wn,depthWrite:!1,fog:!1,vertexShader:"varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",fragmentShader:`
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
      }`}),t=new Ce(new jl(900,32,16),e);return t.frustumCulled=!1,t.renderOrder=-10,t}function Lm(){let n=new me,e=new Ce(new ai(46,46),new pt({color:16777215,fog:!1,depthWrite:!1})),t=new Ce(new ai(80,80),new pt({color:16777215,transparent:!0,opacity:.22,fog:!1,depthWrite:!1}));return t.position.z=-1,n.add(t,e),n.userData={core:e,halo:t},n.renderOrder=-9,n}function Um(){let n=new me,e=new Tn({color:16777215,emissive:12372178,emissiveIntensity:.7}),t=new Qe(1,1,1),i=5,s=()=>(i=i*16807%2147483647)/2147483647;for(let r=0;r<18;r++){let a=new me,o=3+Math.floor(s()*4);for(let h=0;h<o;h++){let f=new Ce(t,e);f.scale.set(10+s()*16,3+s()*2,8+s()*12),f.position.set((s()-.5)*22,Math.floor(s()*2)*2.5,(s()-.5)*14),a.add(f)}let l=s()*Math.PI*2,c=90+s()*300;a.position.set(Math.cos(l)*c,70+s()*30,Math.sin(l)*c),n.add(a)}return n}function Nm(){let n=new me,e=new Ce(new ai(70,70),new pt({color:11059455,transparent:!0,opacity:.12,fog:!1,depthWrite:!1}));e.position.z=-1;let t=new Ce(new ai(30,30),new pt({color:15856895,fog:!1,depthWrite:!1,transparent:!0}));n.add(e,t);for(let[i,s,r]of[[-6,5,7],[7,-4,5],[-2,-8,4],[8,8,3]]){let a=new Ce(new ai(r,r),new pt({color:13226214,fog:!1,depthWrite:!1,transparent:!0}));a.position.set(i,s,.5),n.add(a)}return n.renderOrder=-9,n}function zm(n=1400){let e=new Qe(.025,.7,.025),t=new pt({color:14215412,transparent:!0,opacity:0,depthWrite:!1}),i=new aa(e,t,n);i.frustumCulled=!1;let s=[];for(let h=0;h<n;h++)s.push({x:(Math.random()-.5)*36,y:Math.random()*16,z:(Math.random()-.5)*36,v:15+Math.random()*5});let r=new vt,a=new Nn().setFromEuler(new Wn(.12,0,.08)),o=new P(1,1,1),l=new P,c=new Nn().setFromEuler(new Wn(.45,0,.35));return i.userData.update=(h,f,u)=>{if(i.visible=u>.02,t.opacity=.55*Math.min(1,u)+.1*Math.max(0,u-1),!i.visible)return;let d=Math.floor(n*(.5*Math.min(1,u)+.5*Math.max(0,Math.min(1,u-1)))),g=u>1.2,x=g?c:a;for(let m=0;m<n;m++){let p=s[m];p.y-=p.v*h*(g?1.3:1),p.x+=(g?7:1.2)*h,p.z+=(g?5:0)*h,p.x>18&&(p.x-=36),p.z>18&&(p.z-=36),p.y<-1&&(p.y+=16,p.x=(Math.random()-.5)*36,p.z=(Math.random()-.5)*36),r.compose(l.set(f.x+p.x,f.y-4+p.y,f.z+p.z),x,o.setScalar(m<d?1:0)),i.setMatrixAt(m,r)}i.instanceMatrix.needsUpdate=!0},i}var X=null,Jt=null,_a=null,uc=null,po=null,mo=null,ga=null,YM=.32;function go(){if(X){X.state==="suspended"&&X.resume();return}let n=window.AudioContext||window.webkitAudioContext;if(!n)return;X=new n,Jt=X.createGain(),Jt.gain.value=.9,Jt.connect(X.destination),_a=X.createBuffer(1,X.sampleRate*2,X.sampleRate);let e=_a.getChannelData(0),t=0;for(let i=0;i<e.length;i++){let s=Math.random()*2-1;t=.97*t+.03*s,e[i]=s*.6+t*2.5}ZM(),jM(),KM(),uc=new Audio("audio/music_ocean.mp3"),uc.loop=!0,uc.volume=YM,uc.play().catch(()=>{})}function xa(n){let e=X.createBufferSource();return e.buffer=_a,e.loop=!0,e.loopStart=Math.random(),e.start(X.currentTime,Math.random(),n+.1),e}function ZM(){let n=X.createBufferSource();n.buffer=_a,n.loop=!0;let e=X.createBiquadFilter();e.type="lowpass",e.frequency.value=520;let t=X.createGain();t.gain.value=.05;let i=X.createOscillator();i.frequency.value=.16;let s=X.createGain();s.gain.value=.035,i.connect(s).connect(t.gain),n.connect(e).connect(t).connect(Jt),n.start(),i.start()}function jM(){let n=X.createBufferSource();n.buffer=_a,n.loop=!0;let e=X.createBiquadFilter();e.type="highpass",e.frequency.value=900;let t=X.createBiquadFilter();t.type="lowpass",t.frequency.value=6e3,po=X.createGain(),po.gain.value=0,n.connect(e).connect(t).connect(po).connect(Jt),n.start()}function KM(){let n=X.createBufferSource();n.buffer=_a,n.loop=!0,ga=X.createBiquadFilter(),ga.type="bandpass",ga.frequency.value=500,ga.Q.value=.7,mo=X.createGain(),mo.gain.value=0,n.connect(ga).connect(mo).connect(Jt),n.start()}function Fm(n){mo&&(mo.gain.setTargetAtTime(.045*n,X.currentTime,.5),ga.frequency.setTargetAtTime(380+420*Math.min(2,n),X.currentTime,.6))}function Om(n){po&&po.gain.setTargetAtTime(.07*n,X.currentTime,.4)}function xs(n,e,t,i,s="triangle",r=900){let a=X.createOscillator(),o=X.createGain(),l=X.createBiquadFilter();return l.type="lowpass",l.frequency.value=r,a.type=s,a.frequency.setValueAtTime(n,e),An(o,e,.02,i,t),a.connect(l).connect(o).connect(Jt),a.start(e),a.stop(e+t+.1),a}function Kt(n,e,t,i,s,r=1){let a=xa(e),o=X.createBiquadFilter();o.type=i,o.frequency.value=s,o.Q.value=r;let l=X.createGain();return An(l,n,.004,t,e),a.connect(o).connect(l).connect(Jt),o}function An(n,e,t,i,s){n.gain.setValueAtTime(1e-4,e),n.gain.exponentialRampToValueAtTime(i,e+t),n.gain.exponentialRampToValueAtTime(1e-4,e+t+s)}function ma(n,e,t,i,s,r,a="triangle",o=1800){let l=X.createOscillator(),c=X.createGain(),h=X.createBiquadFilter();h.type="lowpass",h.frequency.value=o,h.Q.value=2,l.type=a,l.frequency.setValueAtTime(e,n),l.frequency.linearRampToValueAtTime(t,n+s*.35),l.frequency.linearRampToValueAtTime(i,n+s),An(c,n,.03,r,s),l.connect(h).connect(c).connect(Jt),l.start(n),l.stop(n+s+.1)}var le={bark(n=2){if(!X)return;let e=X.currentTime;for(let t=0;t<n;t++){let i=e+t*.26+Math.random()*.04;ma(i,420,560,300,.13,.16,"sawtooth",1300),Kt(i,.1,.08,"bandpass",900,1.5).frequency.setValueAtTime(700,i)}},meow(){if(!X)return;let n=X.currentTime;ma(n,520,820,480,.55,.09,"triangle",2400),ma(n,1040,1640,960,.55,.025,"sine",3e3)},hiss(){X&&Kt(X.currentTime,.5,.08,"highpass",3e3,.7)},whine(){X&&ma(X.currentTime,700,900,560,.6,.05,"sine",1600)},purr(){if(!X)return;let n=X.currentTime;for(let e=0;e<6;e++)Kt(n+e*.09,.07,.05,"lowpass",160,1)},happy(n){if(X)if(n)this.purr();else{let e=X.currentTime;ma(e,600,900,820,.2,.08,"triangle",2e3),ma(e+.22,650,950,880,.2,.07,"triangle",2e3)}},thunder(n=1){if(!X)return;let e=X.currentTime+n*.3;n<.6&&Kt(e,.25,.25,"bandpass",1200,.8),Kt(e+.05,2.6,.32,"lowpass",160),Kt(e+.4,1.8,.18,"lowpass",90)},flap(){if(!X)return;let n=X.currentTime;for(let e=0;e<3;e++)Kt(n+e*.07,.08,.12,"bandpass",500+e*120,1.2)},creak(){if(!X)return;let n=X.currentTime,e=X.createOscillator(),t=X.createGain(),i=X.createBiquadFilter();i.type="bandpass",i.frequency.value=900,i.Q.value=6,e.type="sawtooth",e.frequency.setValueAtTime(70,n),e.frequency.linearRampToValueAtTime(95,n+.35),An(t,n,.05,.06,.35),e.connect(i).connect(t).connect(Jt),e.start(n),e.stop(n+.5)},scrape(){if(!X)return;Kt(X.currentTime,.5,.12,"bandpass",700,2).frequency.linearRampToValueAtTime(300,X.currentTime+.5)},bump(){if(!X)return;let n=X.currentTime;Kt(n,.4,.25,"lowpass",300),this.knock()},whoosh(n=1){if(!X)return;let e=X.currentTime,t=xa(.45),i=X.createBiquadFilter();i.type="bandpass",i.Q.value=1.2,i.frequency.setValueAtTime(400,e),i.frequency.exponentialRampToValueAtTime(1600+800*n,e+.25);let s=X.createGain();An(s,e,.06,.16*(.6+n*.4),.35),t.connect(i).connect(s).connect(Jt)},splash(n=1){if(!X)return;let e=X.currentTime,t=xa(.7),i=X.createBiquadFilter();i.type="lowpass",i.frequency.setValueAtTime(2400,e),i.frequency.exponentialRampToValueAtTime(300,e+.6);let s=X.createGain();An(s,e,.01,.22*n,.6),t.connect(i).connect(s).connect(Jt);for(let r=0;r<3;r++){let a=X.createOscillator(),o=X.createGain(),l=e+.08+r*.07+Math.random()*.05;a.type="sine",a.frequency.setValueAtTime(500+Math.random()*300,l),a.frequency.exponentialRampToValueAtTime(900,l+.06),An(o,l,.005,.025*n,.06),a.connect(o).connect(Jt),a.start(l),a.stop(l+.12)}},pop(){if(!X)return;let n=X.currentTime,e=X.createOscillator(),t=X.createGain(),i=X.createBiquadFilter();i.type="lowpass",i.frequency.value=1400,e.type="triangle",e.frequency.setValueAtTime(620,n),e.frequency.exponentialRampToValueAtTime(260,n+.09),An(t,n,.005,.12,.12),e.connect(i).connect(t).connect(Jt),e.start(n),e.stop(n+.2)},knock(){if(!X)return;let n=X.currentTime,e=xa(.15),t=X.createBiquadFilter();t.type="bandpass",t.frequency.value=700,t.Q.value=3;let i=X.createGain();An(i,n,.003,.3,.1),e.connect(t).connect(i).connect(Jt);let s=X.createOscillator(),r=X.createGain();s.type="sine",s.frequency.setValueAtTime(190,n),s.frequency.exponentialRampToValueAtTime(120,n+.1),An(r,n,.003,.14,.12),s.connect(r).connect(Jt),s.start(n),s.stop(n+.2)},reel(){if(!X)return;let n=X.currentTime,e=xa(.12),t=X.createBiquadFilter();t.type="bandpass",t.frequency.value=2200,t.Q.value=2;let i=X.createGain();An(i,n,.02,.035,.09),e.connect(t).connect(i).connect(Jt)},step(){if(!X)return;let n=X.currentTime,e=xa(.1),t=X.createBiquadFilter();t.type="bandpass",t.frequency.value=420+Math.random()*120,t.Q.value=2.5;let i=X.createGain();An(i,n,.004,.07,.07),e.connect(t).connect(i).connect(Jt)},sharkPulse(n=2){if(!X)return;let e=X.currentTime;for(let t=0;t<n;t++)xs(55,e+t*.42,.34,.22,"sawtooth",180),xs(58,e+t*.42+.21,.3,.17,"sawtooth",160)},chomp(){if(!X)return;let n=X.currentTime;Kt(n,.18,.32,"bandpass",1100,1.5),Kt(n+.05,.12,.18,"bandpass",2400,3);let e=X.createOscillator(),t=X.createGain();e.type="sine",e.frequency.setValueAtTime(140,n),e.frequency.exponentialRampToValueAtTime(60,n+.2),An(t,n,.004,.25,.22),e.connect(t).connect(Jt),e.start(n),e.stop(n+.3)},crack(){if(!X)return;let n=X.currentTime;for(let e=0;e<4;e++)Kt(n+e*.035+Math.random()*.02,.05,.22,"bandpass",1800+Math.random()*1500,4);Kt(n,.35,.12,"lowpass",600)},hurt(){if(!X)return;let n=X.currentTime;Kt(n,.25,.3,"lowpass",500);let e=X.createOscillator(),t=X.createGain();e.type="sine",e.frequency.setValueAtTime(110,n),e.frequency.exponentialRampToValueAtTime(45,n+.25),An(t,n,.004,.3,.28),e.connect(t).connect(Jt),e.start(n),e.stop(n+.35)},heartbeat(){if(!X)return;let n=X.currentTime;for(let e of[0,.22]){let t=X.createOscillator(),i=X.createGain();t.type="sine",t.frequency.setValueAtTime(62,n+e),t.frequency.exponentialRampToValueAtTime(40,n+e+.12),An(i,n+e,.01,e?.12:.18,.13),t.connect(i).connect(Jt),t.start(n+e),t.stop(n+e+.2)}},eat(){if(!X)return;let n=X.currentTime;for(let e=0;e<3;e++)Kt(n+e*.16,.08,.14,"bandpass",1500+Math.random()*600,2)},drink(){if(!X)return;let n=X.currentTime;for(let e=0;e<3;e++){let t=X.createOscillator(),i=X.createGain(),s=n+e*.22;t.type="sine",t.frequency.setValueAtTime(260,s),t.frequency.exponentialRampToValueAtTime(420,s+.08),An(i,s,.01,.09,.1),t.connect(i).connect(Jt),t.start(s),t.stop(s+.16)}},craft(){if(!X)return;this.knock(),setTimeout(()=>this.knock(),140);let n=X.currentTime+.3;xs(523,n,.25,.06),xs(784,n+.09,.3,.05)},stab(){if(!X)return;let n=X.currentTime,e=Kt(n,.18,.14,"bandpass",900,1.4);e.frequency.setValueAtTime(700,n),e.frequency.exponentialRampToValueAtTime(2600,n+.15)},sharkHit(){if(!X)return;this.splash(1.4);let n=X.currentTime,e=X.createOscillator(),t=X.createGain();e.type="sine",e.frequency.setValueAtTime(180,n),e.frequency.exponentialRampToValueAtTime(70,n+.25),An(t,n,.004,.3,.3),e.connect(t).connect(Jt),e.start(n),e.stop(n+.4)},crackle(){X&&Kt(X.currentTime,.03,.05+Math.random()*.05,"highpass",2500+Math.random()*2e3,1)},sizzle(){X&&Kt(X.currentTime,.6,.05,"highpass",4e3,.8)},radio(){if(!X)return;let n=X.currentTime;Kt(n,.5,.09,"bandpass",1800,.9),Kt(n+.55,.25,.06,"bandpass",2600,1.2)},rumble(){if(!X)return;let n=X.currentTime;Kt(n,2.2,.35,"lowpass",220),Kt(n+.15,1,.2,"lowpass",900),setTimeout(()=>this.splash(2),1600)},jingle(){if(!X)return;let n=X.currentTime;[392,494,587,784].forEach((e,t)=>xs(e,n+t*.13,.5,.08,"triangle",2200)),xs(392,n+.55,1.2,.05,"triangle",1200),xs(587,n+.55,1.2,.04,"triangle",1400)},goal(){if(!X)return;let n=X.currentTime;xs(659,n,.3,.07,"triangle",2e3),xs(988,n+.1,.4,.06,"triangle",2200)},denied(){X&&Kt(X.currentTime,.1,.1,"bandpass",300,2)}};var zn=(n,e,t)=>new Qe(n,e,t),pr=je("sharkTop"),df=je("sharkBelly"),Vm=je("sharkGill"),Bm=new Tn({color:16513778,emissive:3815988}),Hm=new Tn({color:8003366,emissive:2753800}),JM=new pt({color:461067}),$M=new pt({color:16777215}),QM=[pr,df,Vm];function Xn(n,e,t,i,s,r){let a=new Ce(e,t);return a.position.set(i,s,r),a.castShadow=!0,n.add(a),a}function xo(n,e,t,i,s,r=0){Xn(n,zn(e,t*.62,i),pr,0,r+t*.19,s),Xn(n,zn(e*.9,t*.42,i*.96),df,0,r-t*.27,s)}function eb(){let n=new me,e=new me,t=new me,i=new me;n.add(e),xo(e,.42,.34,.45,1.62,-.02),xo(e,.72,.62,.7,1.08),xo(e,.92,.82,1.05,.22);for(let s of[-1,1])for(let r=0;r<3;r++)Xn(e,zn(.02,.26,.04),Vm,s*.37,.02,.72-r*.1);for(let s of[-1,1])Xn(e,zn(.06,.09,.11),JM,s*.34,.13,1.28),Xn(e,zn(.065,.03,.03),$M,s*.345,.16,1.31);for(let s=0;s<7;s++){let r=(s/6-.5)*2.2,a=Math.sin(r)*.27,o=1.42+Math.cos(r)*.2-.12;Xn(e,zn(.065,.11,.06),Bm,a,-.22,o)}Xn(e,zn(.46,.04,.5),Hm,0,-.17,1.28),i.position.set(0,-.21,1.02),e.add(i),Xn(i,zn(.46,.1,.56),df,0,-.05,.3),Xn(i,zn(.4,.03,.46),Hm,0,.01,.28);for(let s=0;s<6;s++){let r=(s/5-.5)*2,a=Math.sin(r)*.2,o=.32+Math.cos(r)*.2;Xn(i,zn(.06,.1,.055),Bm,a,.05,o)}for(let s=0;s<7;s++){let r=.08+.78*(1-s/7),a=.13-s*.008;Xn(e,zn(a,.13,r),pr,0,.47+s*.13,-.12+r/2)}for(let s of[-1,1]){let r=Xn(e,zn(.62,.05,.32),pr,s*.62,-.26,.55);r.rotation.z=s*-.35,r.rotation.y=s*.35}t.position.z=-.3,e.add(t),xo(t,.66,.56,.8,-.42),xo(t,.36,.32,.6,-1.1);for(let[s,r,a,o]of[[.28,.3,.26,-1.42],[.26,.24,.48,-1.56],[.2,.18,.66,-1.68]])Xn(t,zn(.09,s,r),pr,0,a,o);for(let[s,r,a,o]of[[.24,.26,-.26,-1.45],[.2,.18,-.46,-1.58]])Xn(t,zn(.09,s,r),pr,0,a,o);return Xn(t,zn(.07,.22,.3),pr,0,-.32,-.62),n.userData={body:e,tail:t,jaw:i},n}var tb=2.2,ff=(n,e)=>{let t=(e-n)%(Math.PI*2);return t>Math.PI&&(t-=Math.PI*2),t<-Math.PI&&(t+=Math.PI*2),t},fc=class{constructor(e){this.mesh=eb(),e.add(this.mesh),this.pos=new P(-9,0,4),this.heading=0,this.speed=3,this.state="circle",this.timer=0,this.circleA=2.6,this.biteT=75,this.flash=0,this.target=null,this.chomp=0,this.chomps=0,this.atkT=0,this.lunge=0,this.y=-.55,this.pitch=0,this.jawOpen=0,this.wake=[],this.wakeT=0;let t=new pt({color:16055295,transparent:!0,opacity:.8,depthWrite:!1});for(let i=0;i<18;i++){let s=new Ce(zn(.13,.03,.13),t.clone());s.visible=!1,s.userData.age=9,e.add(s),this.wake.push(s)}}head(e=new P){return e.set(this.pos.x+Math.sin(this.heading)*1.2,this.mesh.position.y+.1,this.pos.z+Math.cos(this.heading)*1.2)}get visibleFin(){return this.y>-.9}hit(){return this.state==="flee"?!1:(this.state="flee",this.timer=40+Math.random()*15,this.flash=.6,this.target=null,!0)}steer(e,t,i,s){let r=Math.atan2(e-this.pos.x,t-this.pos.z),a=Math.hypot(e-this.pos.x,t-this.pos.z),o=Math.abs(ff(this.heading,r)),l=tb*(a<4?2.2:1);return a<5&&(i=Math.min(i,1+a*.8)*(o>1.2?.45:1)),this.heading+=Math.max(-l*s,Math.min(l*s,ff(this.heading,r))),this.speed+=(i-this.speed)*Math.min(1,s*2),this.pos.x+=Math.sin(this.heading)*this.speed*s,this.pos.z+=Math.cos(this.heading)*this.speed*s,Math.hypot(e-this.pos.x,t-this.pos.z)}update(e,t){this.flash=Math.max(0,this.flash-e),this.atkT-=e,this.lunge=Math.max(0,this.lunge-e);let i=-.55,s=0,r=0,a=3,o=t.center.x,l=t.center.z;switch(t.swimmer&&this.state!=="flee"&&this.state!=="bite"&&(this.state="hunt",this.target=null),this.state){case"circle":{let d=t.radius+4.5;if(this.circleA+=e*(this.speed/d),this.steer(o+Math.cos(this.circleA+.5)*d,l+Math.sin(this.circleA+.5)*d,3.2,e),this.biteT-=e,this.biteT<=0){let g=t.pickBlock(this.pos);g?(this.state="approach",this.target=g,t.onApproach(g)):this.biteT=8}break}case"approach":{let d=this.target;if(!t.blockAt(d.x,d.z)){this.state="circle",this.biteT=10;break}let g=this.steer(d.x+d.nx*2.4,d.z+d.nz*2.4,4.6,e);i=-.4,r=.15,g<.9&&(this.state="bite",this.chomp=0,this.chomps=0);break}case"bite":{let d=this.target;if(!t.blockAt(d.x,d.z)){this.state="circle",this.biteT=40+Math.random()*25;break}let g=Math.atan2(-d.nx,-d.nz);this.heading+=ff(this.heading,g)*Math.min(1,e*6),this.pos.x+=(d.x+d.nx*2.4-this.pos.x)*Math.min(1,e*4),this.pos.z+=(d.z+d.nz*2.4-this.pos.z)*Math.min(1,e*4),this.speed=.5,this.chomp+=e;let x=this.chomp%1.6/1.6;i=.02,s=-.5,r=x<.72?1:0,this.chomp>=(this.chomps+1)*1.6-.65&&(this.chomps++,t.onChomp(d,this.chomps),this.chomps>=3&&(t.onBreak(d),this.state="circle",this.biteT=45+Math.random()*30,this.target=null));break}case"hunt":{if(!t.swimmer){this.state="circle",this.biteT=Math.max(this.biteT,20);break}let d=t.swimmer,g=this.steer(d.x,d.z,this.atkT>.6?3.5:6.8*(t.aggro||1),e);i=g<6?-.3:-.5,r=g<6?.35:0,g<2.1&&this.atkT<=0&&(this.lunge=.55,this.atkT=1.7,t.onLunge()),this.lunge>0?(i=.05,s=-.45,r=this.lunge>.3?.9:0,this.lunge<.3&&!this.bitThis&&(this.bitThis=!0,g<2.6&&t.onBitePlayer())):this.bitThis=!1,a=6;break}case"flee":{this.timer-=e;let d=this.pos.x-o,g=this.pos.z-l,x=Math.hypot(d,g)||1;this.steer(o+d/x*34,l+g/x*34,this.timer>30?7.5:2.5,e),i=this.timer>3?-1.7:-.6,this.timer<=0&&(this.state="circle",this.biteT=Math.max(this.biteT,25+Math.random()*20),this.circleA=Math.atan2(g,d)-.5);break}}this.y+=(i-this.y)*Math.min(1,e*3),this.pitch+=(s-this.pitch)*Math.min(1,e*5),this.jawOpen+=(r-this.jawOpen)*Math.min(1,e*12);let c=Tt(this.pos.x,this.pos.z,t.t),h=this.mesh,f=h.userData;h.position.set(this.pos.x,c+this.y,this.pos.z),h.rotation.y=this.heading,f.body.rotation.x=this.pitch,f.body.rotation.y=Math.sin(t.t*(2+this.speed*.6))*.05,f.tail.rotation.y=Math.sin(t.t*(2+this.speed*.6)-.8)*(.25+this.speed*.03),f.jaw.rotation.x=this.jawOpen*.85;let u=this.flash>0?Math.min(1,this.flash*3):0;for(let d of QM)d.emissive.setRGB(u*.8,0,0);if(this.wakeT-=e,this.wakeT<=0&&this.visibleFin&&this.speed>1){this.wakeT=.09;let d=this.wake.find(g=>g.userData.age>1.3);d&&(d.userData.age=0,d.position.set(this.pos.x-Math.sin(this.heading)*.1+(Math.random()-.5)*.3,0,this.pos.z-Math.cos(this.heading)*.1+(Math.random()-.5)*.3))}for(let d of this.wake){d.userData.age+=e;let g=d.userData.age;d.visible=g<1.3,d.visible&&(d.position.y=Tt(d.position.x,d.position.z,t.t)+.03,d.scale.setScalar(1+g*1.5),d.material.opacity=.6*(1-g/1.3))}}};var J=(n,e,t)=>new Qe(n,e,t);function ee(n,e,t,i,s,r){let a=new Ce(n,e);return a.position.set(t,i,s),a.castShadow=!0,a.receiveShadow=!0,r&&r.add(a),a}var Le={planks:je("planks"),log:je("log"),stone:je("rock"),metal:je("metal"),leaf:je("palmLeaf"),rope:je("rope"),chest:je("chest"),fishRaw:je("fishRaw",{emissive:16777215,emissiveMap:ms("fishRaw"),emissiveIntensity:.3}),fishCooked:je("fishCooked"),stick:je("stick"),paint:je("planePaint")},_n=(n,e={})=>new Tn({color:n,...e});function vo(n=!1,e=1){let t=new me,i=n?Le.fishCooked:Le.fishRaw;ee(J(.34*e,.15*e,.09*e),i,0,0,0,t),ee(J(.12*e,.11*e,.07*e),i,.2*e,-.005*e,0,t);let s=new me;s.position.x=-.17*e,t.add(s),ee(J(.08*e,.07*e,.05*e),i,-.04*e,0,0,s),ee(J(.06*e,.2*e,.03*e),i,-.1*e,0,0,s),ee(J(.12*e,.05*e,.03*e),i,.02*e,.1*e,0,t);let r=_n(n?15984592:1054748);return ee(J(.025*e,.025*e,.1*e),r,.24*e,.025*e,0,t),t.userData.tail=s,t}function Wm(){let n=new me;return ee(J(.035,.035,1.5),Le.stick,0,0,0,n),ee(J(.05,.05,.08),Le.rope,0,0,-.68,n),ee(J(.03,.06,.16),Le.metal,0,0,-.8,n),ee(J(.02,.03,.08),Le.metal,0,0,-.91,n),n}function Xm(){let n=new me;return ee(J(.04,.045,.13),Le.rope,0,0,.02,n),ee(J(.012,.05,.17),Le.metal,0,.005,-.13,n),ee(J(.012,.03,.04),Le.metal,0,0,-.23,n),n}function gf(n=!1){let e=new me,t=.16,i=.16,s=.022;ee(J(t,s,t),Le.metal,0,-i/2,0,e),ee(J(t,i,s),Le.metal,0,0,t/2,e),ee(J(t,i,s),Le.metal,0,0,-t/2,e),ee(J(s,i,t),Le.metal,t/2,0,0,e),ee(J(s,i,t),Le.metal,-t/2,0,0,e),ee(J(.03,.08,.02),Le.metal,t/2+.03,.01,0,e);let r=ee(J(t-s,.01,t-s),new Tn({color:5945560,emissive:1788506}),0,.03,0,e);return r.visible=n,e.userData.water=r,e}function qm(){let n=new me;return ee(J(.11,.24,.11),new Tn({color:10475758,transparent:!0,opacity:.75}),0,0,0,n),ee(J(.06,.05,.06),new Tn({color:10475758,transparent:!0,opacity:.8}),0,.14,0,n),ee(J(.065,.03,.065),_n(3047376),0,.18,0,n),ee(J(.115,.07,.115),_n(15921898),0,0,0,n),n}function Ym(){let n=new me;return ee(J(.8,.06,.55),Math.random()<.5?Le.paint:Le.metal,0,0,0,n),ee(J(.3,.05,.25),Le.metal,.22,.04,.1,n),n}var _o=null;function nb(){if(_o)return _o;let n=document.createElement("canvas");n.width=n.height=64;let e=n.getContext("2d"),t=e.createRadialGradient(32,32,2,32,32,32);return t.addColorStop(0,"rgba(255,200,110,0.85)"),t.addColorStop(.35,"rgba(255,140,50,0.35)"),t.addColorStop(1,"rgba(255,110,30,0)"),e.fillStyle=t,e.fillRect(0,0,64,64),_o=new ps(n),_o.colorSpace=pn,_o}var dc=[new De(16773544),new De(16765786),new De(16751162),new De(16738858),new De(15222302)];function pc(){let n=new me,e=J(.16,.12,.16);for(let h=0;h<9;h++){let f=h/9*Math.PI*2,u=ee(e,Le.stone,Math.cos(f)*.33,.06,Math.sin(f)*.33,n);u.rotation.y=f}let t=J(.56,.09,.09);for(let h of[.3,-.5,1.4]){let f=ee(t,Le.log,0,.07,0,n);f.rotation.y=h}let i=new pt({color:16742954});for(let[h,f]of[[.08,.05],[-.07,-.06],[.02,-.1],[-.1,.08]]){let u=new Ce(J(.07,.04,.07),i);u.position.set(h,.1,f),n.add(u)}let s=[];for(let[h,f,u,d]of[[0,0,.22,1],[0,0,.12,0],[.09,.05,.15,2],[-.09,-.04,.14,2],[.03,-.09,.11,3],[-.05,.09,.1,3],[.01,.02,.08,1]]){let g=new pt({color:dc[d],transparent:!0,opacity:.95,depthWrite:d>1}),x=new Ce(J(u,u*1.3,u),g);x.position.set(h,.13+u*.65,f),n.add(x),s.push({m:x,base:x.position.y,s:u,k:d,ph:Math.random()*6})}for(let h of[-.34,.34])ee(J(.04,.62,.04),Le.metal,h,.31,0,n);for(let h of[-.07,.07])ee(J(.72,.025,.025),Le.metal,0,.62,h,n);let r=[new me,new me];r[0].position.set(-.16,.67,0),r[1].position.set(.16,.67,0),n.add(...r);let a=[],o=new pt({color:14278112,transparent:!0,opacity:.2,depthWrite:!1});for(let h=0;h<6;h++){let f=new Ce(J(.08,.08,.08),o.clone());f.userData.t=h/6,n.add(f),a.push(f)}let l=[];for(let h=0;h<10;h++){let f=new Ce(J(.03,.03,.03),new pt({color:16756800,transparent:!0,depthWrite:!1,blending:ja}));f.userData={t:Math.random(),sp:.5+Math.random()*.6,dx:(Math.random()-.5)*.5,dz:(Math.random()-.5)*.5,ph:Math.random()*6},n.add(f),l.push(f)}let c=new ra(new hr({map:nb(),transparent:!0,depthWrite:!1,blending:ja,fog:!1}));return c.position.set(0,.32,0),c.scale.setScalar(1.3),n.add(c),n.userData={flames:s,slots:r,smoke:a,embers:l,glow:c},n}var ib=new De;function Zm(n,e,t,i=0){for(let r of n.userData.flames){let a=.75+.3*Math.sin(e*9+r.ph)+.15*Math.sin(e*23+r.ph*2)+.1*Math.sin(e*37+r.ph*3);r.m.scale.set(a,.75+.55*Math.abs(Math.sin(e*7+r.ph))+.15*Math.sin(e*19+r.ph),a),r.m.position.y=r.base+.035*Math.sin(e*11+r.ph),r.m.rotation.y=Math.sin(e*3+r.ph)*.4;let o=.5+.5*Math.sin(e*13+r.ph*4);r.m.material.color.copy(dc[r.k]).lerp(dc[Math.min(4,r.k+1)],o*.7)}for(let r of n.userData.smoke){r.userData.t=(r.userData.t+t*.35)%1;let a=r.userData.t;r.position.set(Math.sin(a*6+e)*.1,.75+a*.95,Math.cos(a*5)*.08),r.scale.setScalar(.6+a*1.4),r.material.opacity=.22*(1-a)*Math.min(1,a*6)}for(let r of n.userData.embers){let a=r.userData;a.t+=t*a.sp*.8,a.t>1&&(a.t=0,a.dx=(Math.random()-.5)*.5,a.dz=(Math.random()-.5)*.5,a.sp=.5+Math.random()*.6);let o=a.t;r.position.set(a.dx*o+Math.sin(e*4+a.ph)*.05*o,.25+o*1.3,a.dz*o+Math.cos(e*3+a.ph)*.05*o),r.material.opacity=(1-o)*(.6+.4*Math.sin(e*20+a.ph)),r.material.color.copy(ib.setHex(16765024)).lerp(dc[4],o)}let s=n.userData.glow;s.material.opacity=(.35+.5*i)*(.85+.15*Math.sin(e*13)+.08*Math.sin(e*31)),s.scale.setScalar(1.2+.6*i+.06*Math.sin(e*9))}function mc(){let n=new me,e=.72,t=.32,i=.06;ee(J(e,i,e),Le.planks,0,i/2,0,n),ee(J(e,t,i),Le.planks,0,t/2,e/2-i/2,n),ee(J(e,t,i),Le.planks,0,t/2,-e/2+i/2,n),ee(J(i,t,e-2*i),Le.planks,e/2-i/2,t/2,0,n),ee(J(i,t,e-2*i),Le.planks,-e/2+i/2,t/2,0,n);for(let[r,a]of[[1,1],[1,-1],[-1,1],[-1,-1]])ee(J(.05,.95,.05),Le.stick,r*.38,.48,a*.38,n);for(let r=0;r<4;r++){let a=new me;a.rotation.y=r*Math.PI/2,n.add(a);let o=ee(J(.86,.03,.4),Le.leaf,0,.82,.24,a);o.rotation.x=-.5}let s=ee(J(e-2*i,.02,e-2*i),new Tn({color:5817062,emissive:1923698,transparent:!0,opacity:.9}),0,.08,0,n);return s.castShadow=!1,n.userData={water:s},n}function jm(n,e){let t=n.userData.water;t.visible=e>.01,t.position.y=.08+.2*Math.min(1,e)}function gc(){let n=new me;ee(J(.8,.46,.56),Le.chest,0,.23,0,n);let e=ee(J(.84,.16,.6),Le.chest,0,.54,0,n);return ee(J(.12,.14,.04),_n(15123290),0,.42,.3,n),n.userData={lid:e},n}function Km(){let n=new me,e=_n(3883591);for(let t=0;t<6;t++){let i=1.9-t*.22,s=1.7-t*.2;ee(J(i,s,1.05),Le.paint,0,-t*.12,-t*1,n)}ee(J(1.5,1.3,.05),e,0,0,.53,n);for(let[t,i,s,r]of[[-.7,.55,.4,.5],[.5,.7,.6,.3],[.8,-.3,.3,.6],[-.4,-.75,.7,.2]])ee(J(s,r,.35),Le.paint,t,i,.68,n);for(let t=0;t<3;t++)for(let i of[-1,1])ee(J(.04,.22,.26),_n(2766400),i*(.96-t*.11),.3-t*.1,-.3-t*1,n);for(let t=0;t<10;t++){let i=-5.6-.06*t,s=-2.9-.22*t;ee(J(.18,.25,s-i),Le.paint,0,.2+t*.24,(s+i)/2,n)}for(let t of[-1,1])for(let i=0;i<3;i++)ee(J(.8,.12,1.1-i*.25),Le.paint,t*(.9+i*.75),-.15,-4.4-i*.28,n);return ee(J(.2,.14,.24),new pt({color:16730682}),0,2.55,-5.95,n),n}var uw=je("cloth",{side:on}),Gm=je("sailcloth",{side:on});function xf(){let n=new me;ee(J(.44,.22,.44),Le.planks,0,.11,0,n);let e=ee(J(.16,4.3,.16),Le.log,0,2.25,0,n),t=new me;n.add(t),ee(J(2.3,.1,.1),Le.log,0,4.05,-.12,t),ee(J(2.1,.09,.09),Le.log,0,1.85,-.12,t);let i=[],s=7,r=2.1;for(let h=0;h<s;h++){let f=new Ce(J(r/s+.05,1,.035),Gm);f.castShadow=!0,f.userData.x=-r/2+(h+.5)*(r/s),f.userData.i=h,t.add(f),i.push(f)}let a=ee(J(2.15,.2,.2),Gm,0,3.88,-.12,t);for(let h of[-.7,0,.7])ee(J(.05,.24,.24),Le.rope,h,3.88,-.12,t);for(let h of[-1,1]){let f=ee(J(.025,3.9,.025),Le.rope,h*.62,2.05,-.06,t);f.rotation.z=h*.3}let o=new me;o.position.set(0,4.45,0),n.add(o);let l=_n(15222863,{emissive:3803144}),c=[];for(let h=0;h<4;h++)c.push(ee(J(.03,.18-h*.035,.18),l,0,0,.1+h*.18,o));return n.userData={rig:t,strips:i,bundle:a,pennant:o,pp:c,mast:e},_f(n,0,0,0,0,0),n}function _f(n,e,t,i,s,r){let a=n.userData,o=3.98,l=2.08,c=Math.max(.02,l*e);a.rig.rotation.y=i,a.bundle.visible=e<.92,a.bundle.scale.y=a.bundle.scale.z=1-.5*e;let h=a.strips.length;for(let f of a.strips){let u=f.userData.i/(h-1),d=Math.sin(u*Math.PI)*t*.55*e+Math.sin(r*9+u*5)*.03*(1-t*.5)*e;f.visible=e>.03,f.scale.y=c,f.position.set(f.userData.x,o-c/2,-.12-d),f.rotation.y=0}a.pennant.rotation.y=s+Math.PI,a.pp.forEach((f,u)=>{f.position.x=Math.sin(r*12-u*1.3)*.04*u,f.rotation.y=Math.sin(r*12-u*1.3)*.25})}function yf(){let n=new me;ee(J(.16,.95,.16),Le.log,0,.42,.42,n);let e=new me;return e.position.set(0,0,.42),n.add(e),ee(J(.1,1.15,.12),Le.log,0,-.35,.12,e),ee(J(.07,.95,.62),Le.planks,0,-.75,.45,e),ee(J(.08,.08,.95),Le.log,0,.82,-.4,e),ee(J(.11,.11,.16),Le.rope,0,.82,-.82,e),n.userData={pivot:e},n}function Jm(){let n=new me;ee(J(1,.12,2),je("door"),0,0,0,n),ee(J(.09,.08,.09),_n(15123290,{emissive:3811848}),.36,.09,.05,n);for(let e of[-.7,.7])ee(J(.06,.05,.2),Le.metal,-.49,.05,e,n);return n}var mf=(n,e,t={})=>je(n,{emissive:16777215,emissiveMap:ms(n),emissiveIntensity:e,...t}),pf={},ya=mf("furCream",.3);function $m(n){pf.dog??=mf("furDog",.32),pf.cat??=mf("furCat",.32);let e=new me,t=new me,i=new me,s=new me,r=new me,a=pf[n],o=n==="cat";e.add(t);let l=o?.24:.3,c=o?.22:.27,h=o?.5:.56,f=o?.2:.22;t.position.y=f+c/2,ee(J(l,c,h),a,0,0,0,t),ee(J(l*.8,c*.5,h*.55),ya,0,-c*.3,h*.12,t),ee(J(l+.03,.05,.07),_n(o?3833824:14698575),0,c*.25,h/2-.02,t),ee(J(.05,.06,.02),_n(15910474,{emissive:4206602}),0,c*.05,h/2+.02,t);let u=o?.25:.28;i.position.set(0,c*.45,h/2+u*.25),t.add(i),ee(J(u,u*.92,u*.9),a,0,u*.3,u*.2,i);let d=o?.07:.14;ee(J(u*.55,u*.34,d),ya,0,u*.12,u*.65+d/2-.02,i),ee(J(.06,.045,.04),_n(2759704),0,u*.26,u*.65+d-.005,i),r.position.set(0,0,u*.62),i.add(r),ee(J(u*.48,.045,d*.9),ya,0,-.02,d*.45,r),ee(J(u*.3,.02,d*.5),_n(14180458),0,.006,d*.5,r);for(let m of[-1,1])ee(J(.055,.065,.02),_n(1119256),m*u*.26,u*.42,u*.66,i),ee(J(.022,.022,.01),new pt({color:16777215}),m*u*.26+.012,u*.45,u*.675,i);let g=[];for(let m of[-1,1]){let p=new me;p.position.set(m*u*.36,u*.72,u*.12),i.add(p),o?(ee(J(.09,.1,.05),a,0,.05,0,p),ee(J(.045,.06,.02),_n(15769768),0,.04,.03,p),ee(J(.05,.04,.05),a,0,.12,0,p)):ee(J(.07,.19,.13),je("furDog",{color:10117184}),m*.04,-.07,0,p),p.userData.sx=m,g.push(p)}let x=[];for(let[m,p]of[[-1,1],[1,1],[-1,-1],[1,-1]]){let w=new me;w.position.set(m*(l/2-.05),f,p*(h/2-.08)),e.add(w),ee(J(.085,f,.085),a,0,-f/2,0,w),ee(J(.09,.05,.1),ya,0,-f+.025,.01,w),w.userData.front=p>0,w.userData.sx=m,x.push(w)}if(s.position.set(0,c*.25,-h/2),t.add(s),o)ee(J(.06,.06,.24),a,0,.06,-.1,s),ee(J(.06,.24,.06),a,0,.2,-.22,s),ee(J(.065,.06,.065),ya,0,.34,-.22,s);else{let m=ee(J(.07,.07,.3),a,0,.06,-.12,s);m.rotation.x=-.7,ee(J(.075,.075,.08),ya,0,.17,-.24,s)}return e.userData={kind:n,body:t,head:i,tail:s,jaw:r,ears:g,legs:x,bh:c,legH:f,walk:0,sit:0,sad:0},e}function xc(n,e,t,i){let s=n.userData;s.walk+=i*e.speed*9,s.sit+=((e.sit?1:0)-s.sit)*Math.min(1,i*6),s.sad+=((e.sad?1:0)-s.sad)*Math.min(1,i*2);let r=e.speed>.15;for(let c of s.legs){let h=r?Math.sin(s.walk+(c.userData.front?0:Math.PI)+(c.userData.sx>0?Math.PI:0))*.6:0;c.rotation.x=h*(1-s.sit)+(c.userData.front?0:s.sit*-1.3)}s.body.rotation.x=-s.sit*.55,s.body.position.y=s.legH+s.bh/2-s.sit*.06+(r?Math.abs(Math.sin(s.walk))*.02:0),s.body.position.z=-s.sit*.06;let a=e.happy?22:s.sad>.5?2:11,o=e.happy?.8:.5*(1-s.sad);s.tail.rotation.y=Math.sin(t*a)*o,s.tail.rotation.x=s.sad*.9;let l=e.bark||0;s.jaw.rotation.x=l*.55+(e.pant?.12+Math.sin(t*14)*.05:0),s.head.rotation.x=s.sad*.45-l*.25+s.sit*.45-(e.lookUp||0)*.3+Math.sin(t*1.7)*.03,s.head.rotation.y=Math.sin(t*.6)*.18*(1-l)+(e.headYaw||0);for(let c of s.ears)c.rotation.z=c.userData.sx*(s.kind==="cat"?-s.sad*.6:.15+s.sad*.35+Math.sin(t*3)*.05)}function yo(n,e,t,i){let s=Math.round(n),r=Math.round(e),a=Math.hypot(s/t,r/i);return a>=1?null:a<.55?.75:.35}var sb=[[-1.2,.6],[-.6,-1.1],[1.4,.9],[-1.8,-.3]];function Qm(n,e){let t=new me,i=je("sand"),s=je("sand",{color:14205066}),r=je("coconut");for(let u=-Math.ceil(n);u<=Math.ceil(n);u++)for(let d=-Math.ceil(e);d<=Math.ceil(e);d++){let g=yo(u,d,n,e);if(g===null)continue;let x=g+2;ee(J(1,x,1),g>.5?i:s,u,g-x/2,d,t)}let a=new me;a.position.set(.3,.75,-.2),t.add(a);let o=0,l=0;for(let u=0;u<6;u++){let d=.42-u*.03;ee(J(d,.75,d),Le.log,o,l+.37,0,a),o+=.1+u*.03,l+=.72}let c=new me;c.position.set(o,l+.1,0),a.add(c),ee(J(.7,.4,.7),Le.leaf,0,0,0,c);for(let u=0;u<7;u++){let d=new me;d.rotation.y=u/7*Math.PI*2+.3,c.add(d);let g=ee(J(1.2,.1,.5),Le.leaf,.75,.05,0,d);g.rotation.z=-.25;let x=ee(J(.9,.1,.38),Le.leaf,1.6,-.3,0,d);x.rotation.z=-.6}for(let u=0;u<3;u++)ee(J(.26,.26,.26),r,Math.cos(u*2.1)*.3,-.3,Math.sin(u*2.1)*.3,c);let h=[];for(let[u,d]of sb){let g=ee(J(.3,.3,.3),r,u,yo(u,d,n,e)+.15,d,t);g.rotation.y=u*2,h.push(g)}ee(J(.12,.04,.1),_n(16176840),1.1,.77,-.7,t);let f=new me;f.position.set(-.4,.37,1.9),t.add(f);for(let u=0;u<5;u++){let d=new me;d.rotation.y=u*1.2566,ee(J(.22,.04,.07),_n(15764042),.11,0,0,d),f.add(d)}return t.userData={coconuts:h},t}function e0(){let n=new me;for(let e=0;e<4;e++)ee(J(1.2,.22-e*.03,2.2-e*.35),Le.paint,e*1.15,0,-e*.25,n);return ee(J(.8,.6,1.1),Le.metal,1.4,-.3,.5,n),ee(J(.6,.06,.2),_n(15222863),3.3,.1,-.6,n),n}function t0(){let n=new me;ee(J(.8,.7,.8),je("crate"),0,0,0,n),ee(J(.82,.14,.82),_n(14174778),0,.12,0,n);for(let e of[-.25,.25])ee(J(.06,.72,.82),Le.metal,e,0,0,n);return n}function n0(){let n=new me;ee(J(.2,.2,.2),je("coconut"),0,0,0,n);for(let[e,t]of[[-.04,.03],[.04,.03],[0,-.03]])ee(J(.035,.035,.01),_n(2759184),e,t,.1,n);return n}function i0(){let n=new me;for(let e=0;e<4;e++){let t=new me;t.position.x=(e-1.5)*.035,t.rotation.z=(e-1.5)*.25,n.add(t),ee(J(.015,.11,.015),Le.metal,0,0,0,t),ee(J(.04,.012,.04),Le.metal,0,.055,0,t)}return n}function s0(){let n=new me;return ee(J(.025,.025,.95),Le.stick,0,0,-.38,n),ee(J(.06,.07,.07),Le.metal,0,-.045,.02,n),ee(J(.02,.02,.02),Le.metal,0,.015,-.84,n),n}var vf=null;function r0(n,e){let t=n.getContext("2d"),i=n.width,s=n.height,r=e.isle.x-160,a=170,o=Math.min(e.isle.z,0)-230,l=Math.max(e.isle.z,0)+170,c=Math.min((i-60)/(a-r),(s-70)/(l-o)),h=(i-(a-r)*c)/2,f=(s-(l-o)*c)/2+8,u=E=>h+(E-r)*c,d=E=>f+(E-o)*c;t.clearRect(0,0,i,s),t.save(),t.beginPath();let g=(E,O)=>10+7*Math.abs(Math.sin(E*12.9898+O*3.1)),x=22;for(let E=0;E<=x;E++)t.lineTo(g(E,1)+(i-20)*(E/x),g(E,2));for(let E=0;E<=x;E++)t.lineTo(i-g(E,3),g(E,4)+(s-20)*(E/x));for(let E=x;E>=0;E--)t.lineTo(g(E,5)+(i-20)*(E/x),s-g(E,6));for(let E=x;E>=0;E--)t.lineTo(g(E,7),g(E,8)+(s-20)*(E/x));t.closePath(),t.fillStyle="#ead6aa",t.fill(),t.clip();for(let E=0;E<240;E++){let O=Math.abs(Math.sin(E*78.233)*43758.5453)%1,F=Math.abs(Math.sin(E*12.9898)*23421.631)%1;t.fillStyle=E%3?"rgba(150,110,60,0.10)":"rgba(255,250,230,0.25)",t.fillRect(Math.floor(O*i/6)*6,Math.floor(F*s/6)*6,6,6)}t.strokeStyle="rgba(60,110,140,0.22)",t.lineWidth=1;for(let E=30;E<s-20;E+=18){t.beginPath();for(let O=20;O<i-20;O+=12)t.lineTo(O,E+Math.sin(O*.15+E)*2);t.stroke()}if(!vf){let E=e.half*2,O=document.createElement("canvas");O.width=O.height=E;let F=O.getContext("2d");for(let W=0;W<E;W++)for(let j=0;j<E;j++){let q=j-e.half,ae=W-e.half;if(!e.landAt(q,ae))continue;let Y=e.landAt(q+2,ae)&&e.landAt(q-2,ae)&&e.landAt(q,ae+2)&&e.landAt(q,ae-2);F.fillStyle=Y?"#6da84a":"#e8c77e",F.fillRect(j,W,1,1)}vf=O}t.save(),t.translate(u(e.isle.x),d(e.isle.z)),t.rotate(-e.isle.yaw),t.scale(c*4,c*4),t.imageSmoothingEnabled=!1,t.drawImage(vf,-e.half,-e.half),t.restore();let m=Math.cos(-e.isle.yaw),p=Math.sin(-e.isle.yaw),w=c*4,v=u(e.isle.x)+(m*e.campL.x-p*e.campL.z)*w,M=d(e.isle.z)+(p*e.campL.x+m*e.campL.z)*w;t.strokeStyle="#c0322e",t.lineWidth=3,t.beginPath(),t.moveTo(v-6,M-6),t.lineTo(v+6,M+6),t.moveTo(v+6,M-6),t.lineTo(v-6,M+6),t.stroke(),t.fillStyle="#7a2a1a",t.font="800 13px Georgia, serif",t.textAlign="center",t.fillText(e.tr("mapCamp"),v,M-11);for(let E of e.pois){let O=u(E.x),F=d(E.z);t.fillStyle=E.kind==="bank"?"#e8c77e":E.kind==="door"?"#4aa39b":"#8a8f94",t.fillRect(O-4,F-4,8,8),t.strokeStyle="#5a3a1f",t.lineWidth=1,t.strokeRect(O-4.5,F-4.5,9,9),t.fillStyle="#5a3a1f",t.font="600 italic 11px Georgia, serif",t.fillText(e.tr(E.kind==="bank"?"mapBank":E.kind==="door"?"mapDoor":"mapWreck"),O,F+16)}t.fillStyle="#7a4f29",e.trail.forEach(([E,O],F)=>{F%2===0&&t.fillRect(u(E)-1.5,d(O)-1.5,3,3)});let D=u(e.pos.x),R=d(e.pos.z),C=e.pos.h;t.save(),t.translate(D,R),t.rotate(-C);let I=1+.15*Math.sin(e.t*5);t.scale(I,I),t.fillStyle="#e8484f",t.strokeStyle="#5a1010",t.lineWidth=1.5,t.beginPath(),t.moveTo(0,-11),t.lineTo(7,8),t.lineTo(0,4),t.lineTo(-7,8),t.closePath(),t.fill(),t.stroke(),t.restore(),t.fillStyle="#5a1010",t.font="700 12px system-ui",t.fillText(e.tr("mapYou"),D,R+22);let S=i-52,y=58;t.strokeStyle="#5a3a1f",t.fillStyle="#5a3a1f",t.lineWidth=2,t.beginPath(),t.moveTo(S,y-24),t.lineTo(S+6,y),t.lineTo(S,y+24),t.lineTo(S-6,y),t.closePath(),t.stroke(),t.beginPath(),t.moveTo(S,y-24),t.lineTo(S+6,y),t.lineTo(S-6,y),t.closePath(),t.fillStyle="#c0322e",t.fill(),t.fillStyle="#5a3a1f",t.font="800 13px Georgia, serif",t.fillText(e.tr("cN"),S,y-29),t.restore(),t.fillStyle="#3b2a12",t.font="800 italic 18px Georgia, serif",t.textAlign="left",t.fillText(e.tr("mapTitle"),30,40)}function Ct(n){let e=document.createElement("canvas");e.width=e.height=16;let t=e.getContext("2d");return n((r,a,o)=>{t.fillStyle=o,t.fillRect(r,a,1,1)},(r,a,o,l,c)=>{t.fillStyle=c,t.fillRect(r,a,o,l)}),e}var qn=(n,e,t,i,s,r,a=1)=>{let o=Math.max(Math.abs(i-e),Math.abs(s-t));for(let l=0;l<=o;l++){let c=Math.round(e+(i-e)*l/o),h=Math.round(t+(s-t)*l/o);n(c,h,r),a>1&&n(c+1,h,r)}};function Mf(n,e,t){e(4,6,8,5,t[1]),e(5,5,6,1,t[1]),e(5,11,6,1,t[0]),e(4,9,8,2,t[0]),e(12,6,2,4,t[1]),n(14,7,t[1]),n(14,8,t[1]),e(1,5,2,2,t[2]),e(2,7,2,3,t[2]),e(1,10,2,2,t[2]),e(6,4,4,1,t[2]),n(12,7,"#10181c"),qn(n,8,6,9,10,t[3])}var gt=ge.metal,ki=ge.wood,_s=ge.rope,bf={hook:Ct(n=>{for(let[e,t]of[[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[9,8],[9,9],[9,10],[8,11],[7,12],[6,12],[5,12],[4,11],[3,10],[3,9],[4,8],[8,1],[10,1]])n(e,t,gt[1]),n(e+1,t,gt[3]);for(let e=0;e<3;e++)n(9,e,_s[1])}),spear:Ct((n,e)=>{qn(n,2,14,11,5,ki[3],2),qn(n,3,14,11,6,ki[4]),e(6,9,2,2,_s[1]),qn(n,11,4,14,1,gt[1],2),n(12,5,gt[3]),n(13,3,gt[0])}),knife:Ct((n,e)=>{qn(n,2,14,6,10,_s[2],2),qn(n,7,9,13,3,gt[1],2),qn(n,8,9,14,3,gt[3]),e(6,9,2,2,gt[3])}),plank:fa.planks,leaf:fa.frond,rope:Ct(n=>{for(let e=0;e<64;e++){let t=5+(e%3===0?1:0);n(Math.round(8+Math.cos(e/10)*t),Math.round(8+Math.sin(e/10)*t),e%4<2?_s[1]:_s[2])}for(let e=0;e<40;e++)n(Math.round(8+Math.cos(e/6.4)*3),Math.round(8+Math.sin(e/6.4)*3),_s[3])}),scrap:Ct((n,e)=>{e(1,4,14,9,gt[1]),e(1,9,14,2,"#25a69e"),e(1,12,14,1,gt[3]),e(14,4,1,9,gt[3]);for(let t of[3,7,11])n(t,6,gt[3]);n(2,3,gt[0]),e(9,2,4,2,gt[2])}),barrel:fa.barrel,campfire:Ct((n,e)=>{e(1,13,14,2,ge.stone[1]);for(let t of[2,6,10,13])e(t,12,2,1,ge.stone[0]);qn(n,2,12,13,9,ge.log[1],2),qn(n,2,9,13,12,ge.log[2],2),e(6,5,4,5,"#ff9a3a"),e(7,2,2,4,"#ffd35a"),e(5,7,1,3,"#ff6a2a"),e(10,6,1,4,"#ff6a2a"),e(7,7,2,2,"#ffe9a0")}),catcher:Ct((n,e)=>{e(3,9,10,6,ki[2]),e(3,9,10,1,ki[1]),e(4,10,8,3,"#58c2e6"),e(3,14,10,1,ki[4]),qn(n,1,2,7,8,ge.palm[1],2),qn(n,14,2,8,8,ge.palm[2],2),e(1,2,1,12,ki[3]),e(14,2,1,12,ki[3])}),chest:fa.chest,fish:Ct((n,e)=>Mf(n,e,ge.fish)),cooked:Ct((n,e)=>Mf(n,e,ge.cooked)),cup:Ct((n,e)=>{e(4,5,8,9,gt[1]),e(4,5,8,1,gt[3]),e(11,5,1,9,gt[2]),e(12,7,2,1,gt[2]),e(13,7,1,4,gt[2]),e(12,10,2,1,gt[2]),e(4,13,8,1,gt[3])}),cupWater:Ct((n,e)=>{e(4,5,8,9,gt[1]),e(5,5,6,2,"#58c2e6"),e(11,5,1,9,gt[2]),e(12,7,2,1,gt[2]),e(13,7,1,4,gt[2]),e(12,10,2,1,gt[2]),e(4,13,8,1,gt[3]),n(7,3,"#b8e6f6"),n(9,2,"#b8e6f6")}),bottle:Ct((n,e)=>{e(5,5,6,10,"#9fd8ee"),e(6,2,4,3,"#9fd8ee"),e(6,1,4,1,"#2e7fd0"),e(5,8,6,3,"#f2f2ea"),e(6,9,4,1,"#2e7fd0"),e(10,5,1,10,"#7cc0dc")}),heart:Ct((n,e)=>{e(2,4,5,5,"#e8484f"),e(9,4,5,5,"#e8484f"),e(3,3,3,1,"#e8484f"),e(10,3,3,1,"#e8484f"),e(3,9,10,2,"#e8484f"),e(5,11,6,2,"#d23a42"),e(7,13,2,1,"#b8323a"),e(4,5,2,2,"#ff9da2")}),food:Ct((n,e)=>Mf(n,e,ge.cooked)),drop:Ct((n,e)=>{e(7,2,2,2,"#58c2e6"),e(6,4,4,2,"#58c2e6"),e(5,6,6,3,"#58c2e6"),e(4,9,8,3,"#3aa0d0"),e(5,12,6,2,"#2e86b8"),n(6,7,"#d8f2fb"),n(6,8,"#d8f2fb")}),radio:Ct((n,e)=>{e(2,6,12,8,"#3b4247"),e(3,7,6,6,"#555e64");for(let t=8;t<13;t+=2)e(3,t,6,1,"#2a2f33");e(10,8,3,3,"#ffd37a"),e(10,12,3,1,"#a9b2b7"),qn(n,11,5,14,1,"#a9b2b7")}),diary:Ct((n,e)=>{e(3,2,10,13,"#8a5a32"),e(4,3,8,11,"#f4ecd6"),e(3,2,2,13,"#6f4526");for(let t=5;t<13;t+=2)e(6,t,5,1,"#cbbd98");e(10,1,2,5,"#e8484f")}),sun:Ct((n,e)=>{e(5,5,6,6,"#ffd35a"),e(6,6,4,4,"#ffe9a0");for(let[t,i]of[[7,1],[7,13],[1,7],[13,7],[3,3],[11,3],[3,11],[11,11]])e(t,i,2,2,"#ffb43a")}),moon:Ct((n,e)=>{e(4,3,8,10,"#e8ecff"),e(3,5,1,6,"#e8ecff"),e(12,5,1,6,"#e8ecff"),e(6,5,2,2,"#c4cbe6"),e(9,9,2,2,"#c4cbe6")}),shark:Ct((n,e)=>{e(1,11,14,2,"#3aa0d0");for(let t=0;t<6;t++)e(5+t,10-t*1.4|0,6-t,1,ge.shark[2]);e(4,10,8,1,ge.shark[3]),e(0,13,16,1,"#2e86b8")}),sail:Ct((n,e)=>{e(7,1,2,14,ge.log[1]),e(2,3,12,1,ge.log[2]),e(3,4,10,8,ge.cloth[0]),e(3,10,10,2,ge.cloth[2]),e(12,4,1,8,ge.cloth[1]),e(9,0,4,2,"#e8484f"),e(4,14,8,2,ki[2])}),rudder:Ct((n,e)=>{e(7,1,2,10,ge.log[1]),e(2,2,6,2,ge.log[2]),e(1,2,2,2,_s[1]),e(8,8,6,7,ki[2]),e(8,8,6,1,ki[1]),e(13,8,1,7,ki[4]),e(0,12,8,1,"#3aa0d0"),e(0,13,16,3,"#2e86b8")}),nails:Ct((n,e)=>{for(let[t,i]of[[3,3],[7,2],[11,4]])e(t-1,i,4,1,gt[0]),e(t,i+1,2,9,gt[1]),n(t+1,i+1,gt[3]),n(t,i+10,gt[2]);e(1,14,14,1,gt[3])}),coconut:Ct((n,e)=>{e(4,4,8,8,ge.coconut[1]),e(5,3,6,10,ge.coconut[1]),e(3,5,10,6,ge.coconut[1]),e(5,4,3,2,ge.coconut[0]),e(6,7,1,1,"#2a1a10"),e(9,7,1,1,"#2a1a10"),e(7,9,2,1,"#2a1a10"),e(10,11,2,1,ge.coconut[2])}),cloth:Ct((n,e)=>{e(2,4,12,8,ge.cloth[0]),e(2,9,12,3,ge.cloth[1]),e(2,11,12,1,ge.cloth[2]),e(4,3,2,10,_s[1]),e(10,3,2,10,_s[1])}),map:Ct((n,e)=>{e(1,2,14,12,"#ecd9b2"),e(1,2,14,1,"#cbb68a"),e(1,13,14,1,"#b9a074"),e(8,5,5,4,"#7ccb45"),e(7,6,7,2,"#f3d99a"),qn(n,2,11,6,7,"#9a6838"),n(10,6,"#e8484f"),n(11,7,"#e8484f"),n(11,6,"#e8484f"),n(10,7,"#e8484f")}),dog:Ct((n,e)=>{e(3,4,10,9,"#d89c4e"),e(1,4,3,7,"#a86d2e"),e(12,4,3,7,"#a86d2e"),e(5,9,6,4,"#fbf2de"),e(7,9,2,2,"#2a1c18"),e(5,6,2,2,"#111418"),e(9,6,2,2,"#111418"),n(5,6,"#fff"),n(9,6,"#fff"),e(7,12,2,2,"#d8606a")}),cat:Ct((n,e)=>{e(3,5,10,8,"#f0a050"),e(3,2,3,3,"#f0a050"),e(10,2,3,3,"#f0a050"),n(4,3,"#f0a0a8"),n(11,3,"#f0a0a8"),e(3,7,10,1,"#c8702a"),e(6,10,4,3,"#fbf2de"),e(5,7,2,2,"#111418"),e(9,7,2,2,"#111418"),n(5,7,"#fff"),n(9,7,"#fff"),e(7,10,2,1,"#d8606a")}),rod:Ct((n,e)=>{qn(n,2,14,13,2,ge.log[1],2),e(3,11,3,3,gt[2]),n(4,12,gt[0]),qn(n,14,2,14,12,"#f4ecd6"),e(13,12,2,2,gt[1])}),compass:Ct((n,e)=>{e(3,2,10,12,"#b9834a"),e(2,3,12,10,"#b9834a"),e(4,4,8,8,"#f4ecd6"),e(7,4,2,4,"#e8484f"),e(7,8,2,4,"#555e64")})},_c=n=>bf[n].toDataURL();var Sf={title:"Plank to Paradise",menuSub:"Hoofdstuk 1 \u2014 Op het vlot",menuSave:"Opgeslagen spel: dag {d}",continue:"Verder spelen",resume:"Verder spelen",newGame:"Nieuw spel",newConfirm:"Zeker? Klik nog eens: oud spel wissen",ctrl1:"[W][A][S][D] / [Z][Q][S][D] lopen \xB7 [Spatie] springen / zwemmen",ctrl2:"Muis kijken \xB7 [F] of klik: gebruiken (ingedrukt: binnenhalen) \xB7 [R] of rechts ingedrukt: blok weghalen",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) of [1]\u2013[9]: kies \xB7 [C] maken \xB7 [P] instellingen",keysHud:"[Q]/[E] kiezen \xB7 [F] gebruiken \xB7 [C] maken \xB7 [P] instellingen",settings:"Instellingen",sens:"Muisgevoeligheid",smooth:"Vloeiend kijken",invy:"Omhoog/omlaag omkeren",language:"Taal",done:"Klaar",openWith:"Open met [P] of het tandwiel",loading:"Laden\u2026",goals:"Doelen",intro1:"Ergens boven de oceaan. Vlucht PP-714 schudt.",intro2:"Een knal. Gegil. Dan water \u2014 koud, overal.",intro3:"Je klampt je vast aan een plank\u2026",introSkip:"Druk op een toets om over te slaan",it_hook:"Haak",it_plank:"Plank",it_leaf:"Palmblad",it_rope:"Touw",it_scrap:"Schroot",it_spear:"Speer",it_knife:"Mes",it_campfire:"Kampvuur",it_catcher:"Regenvanger",it_chest:"Kist",it_fish:"Rauwe vis",it_cooked:"Gebakken vis",it_cup:"Beker",it_cupWater:"Beker water",it_bottle:"Fles water",the_plank:"plank",the_leaf:"palmblad",the_scrap:"schroot",the_barrel:"ton",the_crate:"kist",the_lost:"ton met je spullen",the_sail:"grote kist",d_rope:"Gevlochten uit palmbladeren",d_knife:"Kort, snel. Steek de haai van dichtbij",d_spear:"Lang bereik: vissen en de haai wegjagen",d_campfire:"Bak vis, kook zeewater in een beker",d_cup:"Kook er zeewater in op het vuur",d_catcher:"Vangt regen op om te drinken",d_chest:"Wat erin zit, raak je nooit kwijt",needs:"nodig",craftTitle:"Maken",craftKeys:"[W]/[S] of muis kiezen \xB7 [F] / [Enter] / klik maken \xB7 [1]\u2013[7] direct \xB7 [C] sluiten",chestTitle:"Kist",chestYou:"Bij je",chestIn:"In kist",chestEmpty:"Nog niets om op te bergen",chestKeys:"[W]/[S] kiezen \xB7 [D]/[\u2192] opbergen \xB7 [A]/[\u2192\u2190] pakken \xB7 [1] alles opbergen \xB7 [2] alles pakken \xB7 [C] sluiten",crafted:"{x} gemaakt!",cupHint:"Zet de beker op het kampvuur: kook zeewater",actTakeFish:"pak de gebakken vis",actTakeCup:"pak de beker met kookwater",actGrill:"leg de vis op het vuur",actBoil:"zet de beker met zeewater op het vuur",actCooking:"Aan het garen\u2026 {p}%",actFireIdle:"Leg een rauwe vis of een beker op het vuur",actFillCup:"vul je beker",actDrinkCatcher:"drink regenwater",actCatcherEmpty:"Regenvanger: wacht op regen ({p}%)",actChest:"open de kist",clickDo:"[F] / klik: {a}",grillTip:"Even wachten\u2026 de vis bakt",boilTip:"Het zeewater kookt: het zout blijft achter",fishDone:"De vis is gaar!",cupDone:"Het water is gekookt",ateCooked:"Heerlijk. Gebakken vis.",ateRaw:"Rauwe vis\u2026 bah. Liever bakken.",drank:"Ahh, water.",hAim:"Richt op drijfhout: het licht op",hHookTo:"[F] / klik: haak naar de {x}",hRelease:"Loslaten om te gooien",hReleaseTo:"Loslaten: haak naar de {x}",hReel:"Houd [F] / de muis ingedrukt om binnen te halen",hGotSome:"Beet! Houd [F] ingedrukt om binnen te halen",hReeling:"Binnenhalen\u2026 ({n} vast)",hReelingEmpty:"Binnenhalen\u2026",hWait:"Wacht\u2026 misschien bijt er een vis",hFishOn:"Een vis! Houd [F] ingedrukt om binnen te halen",fishBite:"Beet! Een vis!",hRemoving:"Ingedrukt houden om weg te halen\u2026",hPlace:"[F] / klik: plank op de gele + leggen",hLookPlus:"Kijk naar een + naast het vlot",hPlaceObj:"[F] / klik: {x} neerzetten",hLookCell:"Kijk naar een + op het vlot",hStabShark:"[F] / klik: steek de haai!",hStabFish:"[F] / klik: steek de vis",hSwitchWeapon:"De haai! Pak je speer of mes ([Q]/[E]) en steek!",hNoWeapon:"De haai! Maak een mes ([C]) om hem weg te jagen",hEatRaw:"[F] / klik: rauw eten (beter: bakken op het vuur)",hEat:"[F] / klik: opeten",hDrink:"[F] / klik: drinken",noPlanks:"Geen planken: haak er eerst een paar uit zee",placeWhere:"Kijk naar een vrij blok op het vlot",sharkComing:"De haai komt op het vlot af!",sharkBiting:"Hij bijt in het vlot! Raak hem!",blockLost:"Een blok is weg!",sharkFled:"Raak! De haai vlucht.",spearFish:"Gevangen met de speer!",splashShark:"In het water! De haai\u2026 snel terug op het vlot!",splashSafe:"Plons! De haai is weg: zwem snel terug",thirsty:"Je hebt dorst\u2026",hungry:"Je hebt honger\u2026",rainStarts:"Het regent",barrelSank:"Je ton met spullen is gezonken",deathTxt:"Alles wordt zwart\u2026",dayN:"Dag {n}",goalsStart:"Wakker worden",goalsCh1:"Hoofdstuk 1 \u2014 Op het vlot",gCrate:"Haak de drijvende kist",gSurvive:"Overleef 2 dagen (dag {d}/2)",gRaft:"Bouw een vlot van 3\xD73 ({n}/9)",g_spear:"Maak een speer",g_scared:"Jaag de haai \xE9\xE9n keer weg",g_cooked:"Bak een vis",g_survive_s:"2 dagen overleven",g_raft_s:"vlot van 3\xD73",g_spear_s:"speer",g_scared_s:"haai weggejaagd",g_cooked_s:"vis gebakken",goalDone:"Doel gehaald: {g}",tipCrate:"Richt op de kist en klik of druk [F]",tipBuild:"Kies de plank en klik op een + om je vlot groter te maken",tipKnife:"Druk [C]: maak een mes (1 schroot, 1 plank)",tipSpear:"Druk [C]: maak een speer, de haai komt",tipRaft:"Maak het vlot 3\xD73 groot",tipFire:"Druk [C]: maak een kampvuur",tipCook:"Vang een vis (haak in open water of speer) en leg hem op het vuur",tipScare:"Steek de haai als hij bijt",tipCatcher:"Een regenvanger ([C]) vangt water op bij regen",tipChest:"Een kist ([C]) houdt je spullen veilig",tipSurvive:"Houd het vol tot zonsondergang op dag 2",tipThirst:"Dorst! Maak een beker of een regenvanger ([C])",tipBoil:"Kook zeewater: zet de beker op het kampvuur",tipRain:"Wacht op regen bij je regenvanger",tipHungry:"Honger! Vang een vis met de haak of de speer",tipFinish:"Nog te doen: {list}",tipSail:"Haak de grote kist!",rCrash:"\u2026kzzt\u2026 zijn er nog\u2026 overlevenden? \u2026een eiland\u2026 volg de zon\u2026 kzzt\u2026",rMorning:"\u2026kzzt\u2026 we hebben vuur\u2026 op het strand\u2026 we wachten op jullie\u2026 kzzt\u2026",dWake:"Ik leef nog. Overal wrakstukken\u2026 en daar drijft een kist.",dGoal:"Iemand heeft het gehaald. Ik moet het volhouden tot ik ze vind.",dFin:"Een vin. Hij zwemt rondjes om me heen. Niet het water in.",dSharkBite:"Hij bijt in het vlot! Raak hem met een speer of mes. Druk [C] om te maken.",dScared:"Hij is weg\u2026 voor even. Hij komt terug.",dRain:"Regen! Met een regenvanger kan ik dit opvangen.",dFire:"Vuur. Warmte. Nu iets om te bakken.",dDusk:"De zon zakt in het westen. Volg de zon, zei de stem.",dNight:"Nacht. De sterren zijn zo helder hier. Blijf op het vlot.",dMorning:"Dag 2. Ze wachten op ons!",dSurvived:"Twee dagen. Ik ben er nog.",dSail:"Daar drijft iets groots\u2026 een kist met een zeil erop!",dMap:"Een zeildoek en een stuk kaart. Er staat een eiland op, met een kruisje: KAMP.",dRespawn:"Ik word wakker op het vlot. Mijn spullen drijven in een ton vlakbij. Snel, voor hij zinkt!",dRespawnEmpty:"Ik word wakker op het vlot. Dat was op het nippertje.",dGotBarrel:"Mijn spullen! Gelukkig.",dWelcomeBack:"Dag {d}. Nog steeds op het vlot.",cardKicker:"Plank to Paradise",cardTitle:"Hoofdstuk 1 voltooid",cardLead:"Je hebt het overleefd op het vlot. Met het zeildoek kun je eindelijk sturen.",stDays:"Dagen overleefd",stRaft:"Blokken vlot",stFish:"Vissen gevangen",stScared:"Haai weggejaagd",stDeaths:"Keer flauwgevallen",teaserHead:"Volgende keer \u2014 Hoofdstuk 2: Zeilen",teaserTxt:"Zet het zeil op en volg de kaart naar het westen. Onderweg drijft een deur voorbij\u2026 met daarop iets dat blaft. Of miauwt?",cardGo:"Verder dobberen"},yc={title:"Plank to Paradise",menuSub:"Chapter 1 \u2014 On the raft",menuSave:"Saved game: day {d}",continue:"Continue",resume:"Continue",newGame:"New game",newConfirm:"Sure? Click again: erase the old game",ctrl1:"[W][A][S][D] / arrows move \xB7 [Space] jump / swim",ctrl2:"Mouse to look \xB7 [F] or click: use (hold: reel in) \xB7 [R] or hold right: remove a block",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) or [1]\u2013[9]: pick \xB7 [C] craft \xB7 [P] settings",keysHud:"[Q]/[E] pick \xB7 [F] use \xB7 [C] craft \xB7 [P] settings",settings:"Settings",sens:"Mouse sensitivity",smooth:"Smooth look",invy:"Invert up/down",language:"Language",done:"Done",openWith:"Open with [P] or the gear",loading:"Loading\u2026",goals:"Goals",intro1:"Somewhere above the ocean. Flight PP-714 shakes.",intro2:"A bang. Screams. Then water \u2014 cold, everywhere.",intro3:"You cling to a plank\u2026",introSkip:"Press any key to skip",it_hook:"Hook",it_plank:"Plank",it_leaf:"Palm leaf",it_rope:"Rope",it_scrap:"Scrap",it_spear:"Spear",it_knife:"Knife",it_campfire:"Campfire",it_catcher:"Rain catcher",it_chest:"Chest",it_fish:"Raw fish",it_cooked:"Cooked fish",it_cup:"Cup",it_cupWater:"Cup of water",it_bottle:"Water bottle",the_plank:"plank",the_leaf:"palm leaf",the_scrap:"scrap",the_barrel:"barrel",the_crate:"crate",the_lost:"barrel with your things",the_sail:"big crate",d_rope:"Braided from palm leaves",d_knife:"Short and quick. Stab the shark up close",d_spear:"Long reach: fishing and scaring the shark",d_campfire:"Cook fish, boil seawater in a cup",d_cup:"Boil seawater in it over the fire",d_catcher:"Catches rain to drink",d_chest:"What's inside is never lost",needs:"needed",craftTitle:"Craft",craftKeys:"[W]/[S] or mouse to pick \xB7 [F] / [Enter] / click to craft \xB7 [1]\u2013[7] direct \xB7 [C] close",chestTitle:"Chest",chestYou:"Carried",chestIn:"In chest",chestEmpty:"Nothing to store yet",chestKeys:"[W]/[S] pick \xB7 [D]/[\u2192] store \xB7 [A]/[\u2190] take \xB7 [1] store all \xB7 [2] take all \xB7 [C] close",crafted:"{x} crafted!",cupHint:"Put the cup on the campfire: boil seawater",actTakeFish:"take the cooked fish",actTakeCup:"take the cup of boiled water",actGrill:"put the fish on the fire",actBoil:"put the cup of seawater on the fire",actCooking:"Cooking\u2026 {p}%",actFireIdle:"Put a raw fish or a cup on the fire",actFillCup:"fill your cup",actDrinkCatcher:"drink rainwater",actCatcherEmpty:"Rain catcher: wait for rain ({p}%)",actChest:"open the chest",clickDo:"[F] / click: {a}",grillTip:"Wait a moment\u2026 the fish is cooking",boilTip:"The seawater boils: the salt stays behind",fishDone:"The fish is done!",cupDone:"The water has boiled",ateCooked:"Delicious. Cooked fish.",ateRaw:"Raw fish\u2026 yuck. Better cook it.",drank:"Ahh, water.",hAim:"Aim at floating debris: it lights up",hHookTo:"[F] / click: hook the {x}",hRelease:"Release to throw",hReleaseTo:"Release: hook the {x}",hReel:"Hold [F] / the mouse to reel in",hGotSome:"Got it! Hold [F] to reel in",hReeling:"Reeling in\u2026 ({n} hooked)",hReelingEmpty:"Reeling in\u2026",hWait:"Wait\u2026 maybe a fish bites",hFishOn:"A fish! Hold [F] to reel in",fishBite:"A bite! A fish!",hRemoving:"Keep holding to remove\u2026",hPlace:"[F] / click: put a plank on the yellow +",hLookPlus:"Look at a + next to the raft",hPlaceObj:"[F] / click: place the {x}",hLookCell:"Look at a + on the raft",hStabShark:"[F] / click: stab the shark!",hStabFish:"[F] / click: spear the fish",hSwitchWeapon:"The shark! Pick your spear or knife ([Q]/[E]) and stab!",hNoWeapon:"The shark! Make a knife ([C]) to scare it off",hEatRaw:"[F] / click: eat it raw (better: cook it)",hEat:"[F] / click: eat",hDrink:"[F] / click: drink",noPlanks:"No planks: hook a few out of the sea first",placeWhere:"Look at a free block on the raft",sharkComing:"The shark is heading for the raft!",sharkBiting:"It's biting the raft! Hit it!",blockLost:"A block is gone!",sharkFled:"Hit! The shark flees.",spearFish:"Caught with the spear!",splashShark:"In the water! The shark\u2026 get back on the raft!",splashSafe:"Splash! The shark is away: swim back fast",thirsty:"You're thirsty\u2026",hungry:"You're hungry\u2026",rainStarts:"It's raining",barrelSank:"Your barrel of things has sunk",deathTxt:"Everything goes dark\u2026",dayN:"Day {n}",goalsStart:"Waking up",goalsCh1:"Chapter 1 \u2014 On the raft",gCrate:"Hook the floating crate",gSurvive:"Survive 2 days (day {d}/2)",gRaft:"Build a 3\xD73 raft ({n}/9)",g_spear:"Make a spear",g_scared:"Scare off the shark once",g_cooked:"Cook a fish",g_survive_s:"survive 2 days",g_raft_s:"3\xD73 raft",g_spear_s:"spear",g_scared_s:"shark scared off",g_cooked_s:"fish cooked",goalDone:"Goal done: {g}",tipCrate:"Aim at the crate and click or press [F]",tipBuild:"Pick the plank and click a + to grow your raft",tipKnife:"Press [C]: make a knife (1 scrap, 1 plank)",tipSpear:"Press [C]: make a spear, the shark is coming",tipRaft:"Grow the raft to 3\xD73",tipFire:"Press [C]: make a campfire",tipCook:"Catch a fish (hook in open water or spear) and put it on the fire",tipScare:"Stab the shark when it bites",tipCatcher:"A rain catcher ([C]) collects water when it rains",tipChest:"A chest ([C]) keeps your things safe",tipSurvive:"Hold on until sunset on day 2",tipThirst:"Thirsty! Make a cup or a rain catcher ([C])",tipBoil:"Boil seawater: put the cup on the campfire",tipRain:"Wait for rain at your rain catcher",tipHungry:"Hungry! Catch a fish with the hook or the spear",tipFinish:"Still to do: {list}",tipSail:"Hook the big crate!",rCrash:"\u2026kzzt\u2026 any other\u2026 survivors? \u2026an island\u2026 follow the sun\u2026 kzzt\u2026",rMorning:"\u2026kzzt\u2026 we've got a fire\u2026 on the beach\u2026 we're waiting for you\u2026 kzzt\u2026",dWake:"I'm alive. Wreckage everywhere\u2026 and there's a crate floating.",dGoal:"Someone made it. I have to hold on until I find them.",dFin:"A fin. It's circling me. Stay out of the water.",dSharkBite:"It's biting the raft! Hit it with a spear or a knife. Press [C] to craft.",dScared:"It's gone\u2026 for now. It will be back.",dRain:"Rain! A rain catcher could collect this.",dFire:"Fire. Warmth. Now something to cook.",dDusk:"The sun sinks in the west. Follow the sun, the voice said.",dNight:"Night. The stars are so bright out here. Stay on the raft.",dMorning:"Day 2. They're waiting for us!",dSurvived:"Two days. I'm still here.",dSail:"Something big is floating there\u2026 a crate with a sail on it!",dMap:"Sail cloth and a piece of a map. It shows an island, with a cross: CAMP.",dRespawn:"I wake up on the raft. My things float in a barrel nearby. Quick, before it sinks!",dRespawnEmpty:"I wake up on the raft. That was close.",dGotBarrel:"My things! Thank goodness.",dWelcomeBack:"Day {d}. Still on the raft.",cardKicker:"Plank to Paradise",cardTitle:"Chapter 1 complete",cardLead:"You survived on the raft. With the sail cloth you can finally steer.",stDays:"Days survived",stRaft:"Raft blocks",stFish:"Fish caught",stScared:"Shark scared off",stDeaths:"Times passed out",teaserHead:"Next time \u2014 Chapter 2: Sailing",teaserTxt:"Raise the sail and follow the map west. On the way a door drifts by\u2026 with something on it that barks. Or meows?",cardGo:"Keep drifting"};Sf.chestKeys="[W]/[S] kiezen \xB7 [D]/[\u2192] opbergen \xB7 [A]/[\u2190] pakken \xB7 [1] alles opbergen \xB7 [2] alles pakken \xB7 [C] sluiten";Object.assign(Sf,{menuSub2:"Hoofdstuk 2 \u2014 Zeilen",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) of [1]\u2013[9]: kies \xB7 [C] maken \xB7 [M] kaart \xB7 [P] instellingen",keysHud2:"[Q]/[E] kiezen \xB7 [F] gebruiken \xB7 [C] maken \xB7 [M] kaart \xB7 [P] instellingen",craftKeys:"[W]/[S] of muis kiezen \xB7 [F] / [Enter] / klik maken \xB7 [1]\u2013[9] direct \xB7 [C] sluiten",it_sail:"Zeil",it_rudder:"Roer",it_nails:"Spijkers",it_coconut:"Kokosnoot",it_cloth:"Zeildoek",it_rod:"Hengel",the_wreck:"kist met de rode band",the_obj_campfire:"kampvuur",the_obj_catcher:"regenvanger",the_obj_chest:"kist",d_sail:"Mast, ra en je zeildoek. Vangt de wind",d_rudder:"Op de achterrand. Daarmee stuur je",pet_dog:"hond",pet_cat:"kat",pet_animal:"dier",actSteer:"pak het roer (sturen)",actNail:"spijker de {x} vast",actNailed:"{x} zit vastgespijkerd",actPet:"aai de {x}",actFeed:"geef de {x} de vis",actRescue:"red de {x}!",actCoconut:"raap de kokosnoot op",hPlaceRudder:"[F] / klik: roer op de achterrand zetten",hLookBack:"Kijk naar een + op de achterrand van het vlot",hSteer:"[A]/[D] of [\u2190]/[\u2192] sturen \xB7 [W]/[S] zeil op/neer \xB7 [F] loslaten",hSteerNoSail:"Nog geen zeil: [A]/[D] draait traag \xB7 [F] loslaten",hEatCoco:"[F] / klik: kokosnoot drinken en eten",hNails:"Kijk naar een kampvuur, regenvanger of kist en spijker hem vast",hDoorFar:"Zeil dichter naar de deur",sailUp:"Zeil op!",sailDown:"Zeil neer",noSailYet:"Er staat nog geen zeil op het vlot",steerOn:"Je hebt het roer",steerOff:"Roer losgelaten",petWarnDog:"Waf! Waf! De hond waarschuwt: de haai komt eraan!",petWarnCat:"Ksssh! De kat waarschuwt: de haai komt eraan!",petHungry:"Je {x} heeft honger. Geef hem een vis.",petFed:"Smak smak. Je {x} is blij.",petPetted:"Je {x} vindt dat heerlijk.",petRescued:"Je hebt de {x} gered!",cocoGot:"+1 kokosnoot",ateCoco:"Zoet kokoswater. Heerlijk.",nailed:"Vastgespijkerd: dit schuift niet weg in een storm",slid:"Je {x} schuift over het vlot!",slidOff:"Je {x} is in zee gegleden! Haak hem terug.",bumpSand:"Het vlot loopt op het zand",sharkSwimWarn:"De haai beet je! Uit het water \u2014 de volgende beet is erger.",stormWarn:"Er komt een storm aan!",stormOver:"De storm is voorbij.",gotRod:"Een hengel! Vissen bijten nu sneller.",goalsCh2:"Hoofdstuk 2 \u2014 Zeilen",g_sail:"Maak een zeil",g_rudder:"Maak een roer",g_pet:"Red de {x}",g_storm:"Overleef de storm",g_island:"Bereik het eiland",g_islandD:"Bereik het eiland ({d} m)",g_sail_s:"zeil",g_rudder_s:"roer",g_pet_s:"dier gered",g_storm_s:"storm overleefd",g_island_s:"eiland",tipCraftSail:"Druk [C]: maak een zeil (zeildoek, 2 touw, 3 planken)",tipCraftRudder:"Druk [C]: maak een roer (3 planken, 1 touw)",tipMoreMats:"Voor zeil en roer: haak planken en palmbladeren uit zee (touw = 2 bladeren)",tipPlaceSail:"Kies het zeil en zet het op een vrij blok",tipPlaceRudder:"Kies het roer en zet het op de achterrand (+)",tipSteer:"Ga naar het roer en druk [F] om te sturen",tipSailUp:"Aan het roer: [W] hijst het zeil, [A]/[D] sturen",tipFollow:"Stuur naar het eiland-teken op het kompas ([M] kaart)",tipDoor:"Een deur met een dier! Zeil erheen en druk [F]",tipStormPrep:"Storm op komst! Spijker je spullen vast (kies spijkers, [F])",tipStorm:"Hou vol! Blijf op het vlot",tipPetHungry:"Je {x} heeft honger: geef hem een vis ([F] met een vis)",tipLand:"Zeil het strand op!",tipWreck:"Wrakstukken: haak de kist met de rode band",tipBank:"Een zandbank: daar ben je veilig voor de haai",intro2_1:"Hoofdstuk 2 \u2014 Zeilen",intro2_2:"De nacht gaat voorbij. Bij zonsopgang is de zee glad als glas.",intro2_3:"De stroming die je meevoerde, is weg.",dCh2Start:"De stroming is gaan liggen. Zonder zeil kom ik nergens. Ik heb het zeildoek\u2026 nu een mast en een roer.",rCh2:"\u2026kzzt\u2026 kamp op het strand\u2026 in het westen\u2026 volg de zon\u2026 kzzt\u2026",dMapLook:"Op de kaart ligt het eiland in het west-noordwesten. Kijken met [M].",dSailPlaced:"De mast staat! Nu een roer achteraan, dan kan ik sturen.",dRudderPlaced:"Het roer zit erop. Ga erbij staan, druk [F] en hijs het zeil met [W].",dSetSail:"We varen! De wind vult het zeil.",dWreck:"Wrakstukken van het vliegtuig\u2026 een kist met een rode band. Misschien gereedschap!",dRod:"Een echte hengel! En spijkers: daarmee zet ik alles vast.",dDoorDog:"Een hond! Op een deur, midden op zee. Hou vol, maatje!",dDoorCat:"Een kat! Kletsnat en woedend. Hou vol, kleintje!",dPetSaved:"Hij schudt het water uit zijn vacht en wijkt niet van mijn zij. We zijn een bemanning.",dBank:"Zand! Een piepklein eilandje met \xE9\xE9n palm. Daar kan de haai me niet pakken.",dStormWarn:"Zwarte wolken achter ons. De wind draait. Er komt storm \u2014 zet alles vast!",rStorm:"\u2026kzzt\u2026 storm\u2026 hou vol\u2026 kzzt\u2026",dStormOver:"Voorbij. Doorweekt, maar we drijven nog.",dIslandSeen:"Land! Een vorm aan de horizon\u2026 het eiland!",rIsland:"\u2026kzzt\u2026 we zien je zeil! \u2026stuur naar het strand\u2026 kzzt\u2026",dNight3:"Nacht op zee. Het vuur houdt ons warm. De haai is onrustig in het donker.",dWelcomeBack2:"Dag {d}. Op weg naar het westen.",cardGo:"Op naar hoofdstuk 2",cardTitle2:"Hoofdstuk 2 voltooid",cardLead2:"Je bent over de open zee gezeild en hebt het eiland bereikt.",stDist:"Meter gezeild",stCrew:"Bemanning",crewNone:"\u2014",crewDog:"Hond",crewCat:"Kat",teaserHead2:"Volgende keer \u2014 Hoofdstuk 3: Het eiland",teaserTxt2:"Aan land, een kamp bouwen\u2026 en de radio wordt duidelijker. Wie stookte dat vuur op het strand?",cardGo2:"Nog even blijven",choiceKicker:"Op een drijvende deur",choiceTitle:"Wie heeft je hulp nodig?",choiceLead:"Er zit iets op die deur, en het roept om hulp. Wat zie je?",choiceDog:"Een hond",choiceCat:"Een kat",choiceKeys:"[1] / [2], pijltjes + [Enter] of klik",mapTitle:"Stuk kaart",mapCamp:"KAMP",mapYou:"Jij",mapClose:"[M] sluiten",mapWreck:"wrak",mapBank:"zandbank",mapDoor:"deur",cN:"N",cE:"O",cS:"Z",cW:"W",wind:"Wind",speed:"snelheid",knots:"{v} kn"});Object.assign(yc,{menuSub2:"Chapter 2 \u2014 Sailing",ctrl3:"[Q] / [E] (AZERTY: [A] / [E]) or [1]\u2013[9]: pick \xB7 [C] craft \xB7 [M] map \xB7 [P] settings",keysHud2:"[Q]/[E] pick \xB7 [F] use \xB7 [C] craft \xB7 [M] map \xB7 [P] settings",craftKeys:"[W]/[S] or mouse to pick \xB7 [F] / [Enter] / click to craft \xB7 [1]\u2013[9] direct \xB7 [C] close",it_sail:"Sail",it_rudder:"Rudder",it_nails:"Nails",it_coconut:"Coconut",it_cloth:"Sail cloth",it_rod:"Fishing rod",the_wreck:"crate with the red band",the_obj_campfire:"campfire",the_obj_catcher:"rain catcher",the_obj_chest:"chest",d_sail:"Mast, yard and your sail cloth. Catches the wind",d_rudder:"On the back edge. You steer with it",pet_dog:"dog",pet_cat:"cat",pet_animal:"animal",actSteer:"take the tiller (steer)",actNail:"nail down the {x}",actNailed:"the {x} is nailed down",actPet:"pet the {x}",actFeed:"give the {x} the fish",actRescue:"rescue the {x}!",actCoconut:"pick up the coconut",hPlaceRudder:"[F] / click: put the rudder on the back edge",hLookBack:"Look at a + on the back edge of the raft",hSteer:"[A]/[D] or [\u2190]/[\u2192] steer \xB7 [W]/[S] sail up/down \xB7 [F] let go",hSteerNoSail:"No sail yet: [A]/[D] turns slowly \xB7 [F] let go",hEatCoco:"[F] / click: drink and eat the coconut",hNails:"Look at a campfire, rain catcher or chest to nail it down",hDoorFar:"Sail closer to the door",sailUp:"Sail up!",sailDown:"Sail down",noSailYet:"There's no sail on the raft yet",steerOn:"You have the tiller",steerOff:"Tiller let go",petWarnDog:"Woof! Woof! The dog warns you: the shark is coming!",petWarnCat:"Hsss! The cat warns you: the shark is coming!",petHungry:"Your {x} is hungry. Give it a fish.",petFed:"Nom nom. Your {x} is happy.",petPetted:"Your {x} loves that.",petRescued:"You rescued the {x}!",cocoGot:"+1 coconut",ateCoco:"Sweet coconut water. Lovely.",nailed:"Nailed down: it won't slide off in a storm",slid:"Your {x} slides across the raft!",slidOff:"Your {x} slid into the sea! Hook it back.",bumpSand:"The raft runs onto the sand",sharkSwimWarn:"The shark bit you! Get out of the water \u2014 the next bite is worse.",stormWarn:"A storm is coming!",stormOver:"The storm has passed.",gotRod:"A fishing rod! Fish bite faster now.",goalsCh2:"Chapter 2 \u2014 Sailing",g_sail:"Craft a sail",g_rudder:"Craft a rudder",g_pet:"Rescue the {x}",g_storm:"Survive the storm",g_island:"Reach the island",g_islandD:"Reach the island ({d} m)",g_sail_s:"sail",g_rudder_s:"rudder",g_pet_s:"animal rescued",g_storm_s:"storm survived",g_island_s:"island",tipCraftSail:"Press [C]: make a sail (sail cloth, 2 rope, 3 planks)",tipCraftRudder:"Press [C]: make a rudder (3 planks, 1 rope)",tipMoreMats:"For the sail and rudder: hook planks and palm leaves (rope = 2 leaves)",tipPlaceSail:"Pick the sail and place it on a free block",tipPlaceRudder:"Pick the rudder and place it on the back edge (+)",tipSteer:"Go to the rudder and press [F] to steer",tipSailUp:"At the rudder: [W] raises the sail, [A]/[D] steer",tipFollow:"Steer for the island mark on the compass ([M] map)",tipDoor:"A door with an animal! Sail close and press [F]",tipStormPrep:"Storm coming! Nail your things down (pick nails, [F])",tipStorm:"Hold on! Stay on the raft",tipPetHungry:"Your {x} is hungry: feed it a fish ([F] with a fish)",tipLand:"Sail onto the beach!",tipWreck:"Wreckage: hook the crate with the red band",tipBank:"A sandbank: you're safe from the shark there",intro2_1:"Chapter 2 \u2014 Sailing",intro2_2:"The night passes. At dawn the sea is as flat as glass.",intro2_3:"The current that carried you is gone.",dCh2Start:"The current has died down. Without a sail I'm going nowhere. I have the sail cloth\u2026 now a mast and a rudder.",rCh2:"\u2026kzzt\u2026 camp on the beach\u2026 to the west\u2026 follow the sun\u2026 kzzt\u2026",dMapLook:"The map shows the island to the west-north-west. Look with [M].",dSailPlaced:"The mast stands! Now a rudder at the back so I can steer.",dRudderPlaced:"The rudder is on. Stand at it, press [F] and raise the sail with [W].",dSetSail:"We're moving! The wind fills the sail.",dWreck:"Wreckage from the plane\u2026 a crate with a red band. Tools, maybe!",dRod:"A real fishing rod! And nails: I can fix everything down with these.",dDoorDog:"A dog! On a door, in the middle of the ocean. Hold on, buddy!",dDoorCat:"A cat! Soaked and furious. Hold on, little one!",dPetSaved:"It shakes the water out of its fur and won't leave my side. We're a crew now.",dBank:"Sand! A tiny island with one palm. The shark can't get me there.",dStormWarn:"Black clouds behind us. The wind is turning. A storm is coming \u2014 tie everything down!",rStorm:"\u2026kzzt\u2026 storm\u2026 hold on\u2026 kzzt\u2026",dStormOver:"It's over. Soaked, but still afloat.",dIslandSeen:"Land! A shape on the horizon\u2026 the island!",rIsland:"\u2026kzzt\u2026 we see your sail! \u2026steer for the beach\u2026 kzzt\u2026",dNight3:"Night at sea. The fire keeps us warm. The shark is restless in the dark.",dWelcomeBack2:"Day {d}. Sailing west.",cardGo:"On to chapter 2",cardTitle2:"Chapter 2 complete",cardLead2:"You sailed across the open sea and reached the island.",stDist:"Metres sailed",stCrew:"Crew",crewNone:"\u2014",crewDog:"Dog",crewCat:"Cat",teaserHead2:"Next time \u2014 Chapter 3: The island",teaserTxt2:"Land, build a camp\u2026 and the radio gets clearer. Who lit that fire on the beach?",cardGo2:"Stay a while",choiceKicker:"On a drifting door",choiceTitle:"Who needs your help?",choiceLead:"Something is sitting on that door, calling for help. What do you see?",choiceDog:"A dog",choiceCat:"A cat",choiceKeys:"[1] / [2], arrows + [Enter] or click",mapTitle:"Map fragment",mapCamp:"CAMP",mapYou:"You",mapClose:"[M] close",mapWreck:"wreck",mapBank:"sandbank",mapDoor:"door",cN:"N",cE:"E",cS:"S",cW:"W",wind:"Wind",speed:"speed",knots:"{v} kn"});var wf={nl:Sf,en:yc},Mo=(navigator.language||"en").toLowerCase().startsWith("nl")?"nl":"en",Ef=()=>Mo;function Tf(n){wf[n]&&(Mo=n,document.documentElement.lang=n)}function K(n,e){let t=wf[Mo][n]??yc[n]??n;return e&&(t=t.replace(/\{(\w+)\}/g,(i,s)=>e[s]??"")),t.replace(/\[([^\]]+)\]/g,"$1")}function ys(n,e){n.replaceChildren();for(let t of e.split(/(\[[^\]]+\])/))if(t)if(t.startsWith("[")){let i=document.createElement("kbd");i.textContent=t.slice(1,-1),n.appendChild(i)}else n.appendChild(document.createTextNode(t))}var re=(n,e)=>{let t=wf[Mo][n]??yc[n]??n;return e&&(t=t.replace(/\{(\w+)\}/g,(i,s)=>e[s]??"")),t};function Af(){document.documentElement.lang=Mo;for(let n of document.querySelectorAll("[data-t]"))ys(n,re(n.dataset.t))}var vr=new URLSearchParams(location.search),Ki=vr.has("debug"),_0=vr.has("manual"),sd=vr.get("chapter")==="2",Tc=Ki?"ptp3d.save.debug":"ptp3d.save.v2",rb="ptp3d.save.v1",y0=2,Bo=360,Ho=.06,v0=1.6,ab=100/430,ob=100/310,Io={fish:8,cup:10},lb=180,cb=2.04,Ht={x:-1080,z:-330},yi=Math.atan2(-Ht.x,-Ht.z),hb=Math.hypot(Ht.x,Ht.z),M0=yi-.8,b0=3.3,Xs=[4.3,3.2],Rf=40,ub=80,Qn=new Vl({antialias:!0,powerPreference:"high-performance",preserveDrawingBuffer:Ki});Qn.setPixelRatio(Math.min(window.devicePixelRatio||1,2));Qn.setSize(window.innerWidth,window.innerHeight);Qn.shadowMap.enabled=!0;Qn.shadowMap.type=Zu;document.getElementById("game").appendChild(Qn.domElement);var ut=new Wl;ut.fog=new Gl(16777215,oe.fogNear,oe.fogFar);var Je=new Un(72,window.innerWidth/window.innerHeight,.05,1500);Je.rotation.order="YXZ";ut.add(Je);var bc=new Jl(16777215,3381674,1),Ni=new ec(16777215,2);Ni.castShadow=!0;Ni.shadow.mapSize.set(2048,2048);Object.assign(Ni.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:90});Ni.shadow.bias=-4e-4;Ni.shadow.normalBias=.03;ut.add(bc,Ni,Ni.target);var bo=new Ql(16751178,0,11,1.4);ut.add(bo);var ba=Dm();ut.add(ba);var Mr=Lm();ut.add(Mr);var ko=Nm();ut.add(ko);var Ac=Um();ut.add(Ac);var In=km();ut.add(In);var S0=zm();ut.add(S0);In.material.uniforms.uIsleC.value.set(1e5,1e5);var Cf=new De(16777215),fb={hook:1,plank:0,leaf:0,rope:0,scrap:0,spear:0,knife:0,campfire:0,catcher:0,chest:0,fish:0,cooked:0,cup:0,cupWater:0,bottle:0,sail:0,rudder:0,nails:0,coconut:0,cloth:0};function Hf(){return{frame:{x:0,z:0,h:0},v:0,omega:0,level:0,sailT:0,dist:0,trail:[],started:A.time,wind:{yaw:M0,s:1},storm:{phase:"none",t:0,k:0},pet:{kind:null,state:"none",x:0,z:0,food:80},door:null,wrecks:[],bank:null,seen:{}}}function rd(){return{v:y0,chapter:1,time:0,stats:{hp:100,food:85,water:78},inv:{...fb},flags:{},goals:{raft:!1,spear:!1,scared:!1,cooked:!1,survive:!1,sail:!1,rudder:!1,pet:!1,storm:!1,island:!1},count:{fish:0,scared:0,deaths:0,cooked:0,caught:0,crafted:0,barks:0},rain:{k:0,until:-1,next:105},ch2:null}}var A=rd(),fe=A.inv,Te=0,Oc=()=>Ho+A.time/Bo,Ra=()=>Math.floor(Oc())+1,Rc=()=>Oc()%1,ci=0,un=0,Xi=0,db=new P,pb=new P,w0=new P;In.material.uniforms.uSunDir.value=w0;var Pf=(n,e)=>e.set(ot.c*n.x-ot.s*n.z,n.y,ot.s*n.x+ot.c*n.z);function Sr(){uf(Rc(),Math.min(1,ci),un),Pf(oe.sunPos,db),Pf(oe.moonPos,pb),Pf(oe.sunDir,w0),ba.rotation.y=-ot.h,Ac.rotation.y=-ot.h;let n=Xi*Xi;Xi>0&&(oe.horizon.lerp(Cf,n*.3),oe.zenith.lerp(Cf,n*.2)),ut.fog.color.copy(oe.horizon),bc.color.copy(oe.hemiSky),bc.groundColor.copy(oe.hemiGround),bc.intensity=oe.hemi+n*1.8,Ni.color.copy(oe.sun),Ni.intensity=oe.light,ba.material.uniforms.uGlow.value=oe.glow,ba.material.uniforms.uNight.value=oe.night*(1-un),In.material.uniforms.uFogColor.value.copy(oe.horizon),In.material.uniforms.uLight.value=oe.light/2.4,Mr.userData.core.material.color.copy(oe.sun).lerp(new De(16777215),.55),Mr.visible=oe.sunUp>.02,Mr.userData.halo.material.color.copy(oe.sun),Mr.userData.halo.material.opacity=(.18+oe.glow*.2)*oe.sunUp,ko.visible=oe.moonUp>.02,ko.traverse(e=>{e.material&&(e.material.opacity=(e.material.userData.base??=e.material.opacity)*oe.moonUp)}),Ac.children[0].children[0].material.emissive.copy(oe.horizon).lerp(Cf,Math.max(0,.45-.3*oe.night-.4*un)),Fb()}var mb=new Qe(1,1,1),ad=je("planks"),gb=new Qe(1.006,1.006,1.006),Ft=new me;ut.add(Ft);var it=new Map,kt=(n,e)=>`${n},${e}`,Do=-.15,qt=.35;function Zs(n,e){let t=new Ce(mb,ad);return t.position.set(n,Do,e),t.castShadow=t.receiveShadow=!0,t.userData={cell:[n,e],shake:0,crack:null},Ft.add(t),it.set(kt(n,e),t),T0(),t}function E0(n,e){let t=it.get(kt(n,e));t&&(Ft.remove(t),it.delete(kt(n,e)),T0())}function xb(n,e){if(!n.userData.crack){let t=new Ce(gb,new pt({map:ms("crack"),transparent:!0,depthWrite:!1}));n.add(t),n.userData.crack=t}n.userData.crack.material.opacity=[0,.55,.85,1][e]??1,n.userData.crack.rotation.y=e*Math.PI/2}var hn={x:0,z:0,half:.5};function T0(){let n=1/0,e=-1/0,t=1/0,i=-1/0;for(let s of it.values()){let[r,a]=s.userData.cell;n=Math.min(n,r),e=Math.max(e,r),t=Math.min(t,a),i=Math.max(i,a)}Object.assign(Ut,{minX:n-.5,maxX:e+.5,minZ:t-.5,maxZ:i+.5}),Object.assign(hn,{x:(n+e)/2,z:(t+i)/2,half:Math.max(e-n,i-t)/2+.5}),In.material.uniforms.uRaft.value.set(Ut.minX,Ut.minZ,Ut.maxX,Ut.maxZ)}function _b(){for(let n of it.values()){let[e,t]=n.userData.cell,i=!0;for(let s=0;s<3&&i;s++)for(let r=0;r<3&&i;r++)it.has(kt(e+s,t+r))||(i=!1);if(i)return!0}return!1}var Lo=new Set(["campfire","catcher","chest","sail","rudder"]),yb={campfire:.62,catcher:.95,chest:.7,sail:4.4},vb=new Qe(.06,.03,.06),Qt=new Map,Mb=new Qe(.9,1,.9);function Sa(n,e,t,i){let s=n==="campfire"?pc():n==="catcher"?mc():n==="chest"?gc():n==="sail"?xf():yf();s.position.set(e,qt,t),s.traverse(o=>{o.isMesh&&(o.castShadow=!0)});let r=new Ce(Mb);r.visible=!1,r.position.set(e,qt+.5,t),n==="sail"&&r.scale.set(.6,2.2,.6),Ft.add(s,r);let a={type:n,x:e,z:t,mesh:s,hit:r,data:i??(n==="campfire"?{grill:[null,null]}:n==="catcher"?{water:0}:n==="chest"?{items:{}}:{})};if(r.userData.obj=a,n==="campfire")for(let o=0;o<2;o++)a.data.grill[o]&&Bc(a,o);return a.data.nailed&&A0(a),Qt.set(kt(e,t),a),a}function A0(n){for(let[e,t]of[[1,1],[1,-1],[-1,1],[-1,-1]]){let i=new Ce(vb,cd);i.position.set(e*.36,.015,t*.36),n.mesh.add(i)}}function Bc(n,e){let t=n.mesh.userData.slots[e],i=n.data.grill[e];if(t.clear(),!i)return;let s=i.t>=Io[i.kind];if(i.kind==="fish"){let r=vo(s,.8),a=new me;r.rotation.x=Math.PI/2,a.rotation.y=Math.PI/2,a.position.y=.02,a.add(r),t.add(a)}else{let r=gf(!0);r.position.y=.06,t.add(r)}t.userData.done=s}var k={pos:new P(0,qt,0),vel:new P,yaw:.35,pitch:-.15,onGround:!0,inWater:!1,wall:!1,walkT:0,stepT:0,waterT:0},Cn={yaw:k.yaw,pitch:k.pitch},bb=1.62,Fn=.3,If=1.8,rn=0,On=0,So=null;function va(n,e,t){let i=Math.floor(n-Fn+.5),s=Math.floor(n+Fn+.5),r=Math.floor(t-Fn+.5),a=Math.floor(t+Fn+.5),o=rn+Do-.5,l=rn+qt;if(So=null,e<l&&e+If>o){for(let c=i;c<=s;c++)for(let h=r;h<=a;h++)if(it.has(kt(c,h)))return So="raft",l}for(let c of Qt.values()){if(c.type==="rudder")continue;let h=c.type==="sail"?.22:.38,f=rn+qt+yb[c.type];if(Math.abs(n-c.x)<Fn+h&&Math.abs(t-c.z)<Fn+h&&e<f&&e+If>rn+qt)return So="obj",f}if(A.ch2&&(A.ch2.bank||cn)){let c=null;for(let[h,f]of[[-Fn,-Fn],[Fn,-Fn],[-Fn,Fn],[Fn,Fn]]){let u=pa(n+h,t+f,dd),d=Ob(u.x,u.z);d!==null&&e<d&&e+If>d-3&&(c===null||d>c)&&(c=d)}if(c!==null)return So="land",c}return null}var Zi=new me;Je.add(Zi);var od=new Ce(new Qe(.1,.1,.42),je("sleeve"));od.position.set(.035,-.07,.13);od.rotation.x=.28;var ld=new Ce(new Qe(.105,.105,.11),je("skin"));ld.position.set(.035,-.005,-.1);ld.rotation.x=.28;Zi.add(od,ld);var Ma=new me;Ma.position.set(.03,.03,-.13);Zi.add(Ma);var Hc=new ln;Zi.add(Hc);var cd=je("metal");function R0(n){let e=new me,t=new Qe(n,n,n);for(let[i,s]of[[0,0],[0,1],[0,2],[0,3],[0,4],[0,-1],[1,-2],[2,-2],[3,-1],[3,0],[2,1]]){let r=new Ce(t,cd);r.position.set(i*n,s*n,0),r.castShadow=!0,e.add(r)}return e}var C0=je("rope",{emissive:3812888,emissiveIntensity:.6}),P0=new Ce(new Qe(.024,.15,.024),C0);P0.position.set(0,.05,0);var I0=new Ce(new Qe(.03,.03,.03),cd);I0.position.set(0,.13,0);var Cc=R0(.015);Cc.position.set(0,.14,0);Cc.rotation.set(0,.35,0);var To=new me;To.add(P0,I0);To.rotation.set(-.25,0,-.15);var k0=[je("barrel"),je("barrel"),je("barrelTop"),je("barrelTop"),je("barrel"),je("barrel")],kf={};function Sb(n){if(kf[n])return kf[n];let e,t=(i,s)=>(i.scale.setScalar(s),i);switch(n){case"spear":e=Wm(),e.position.set(.02,.03,-.12),e.rotation.set(.22,-.06,0),e.scale.setScalar(.5);break;case"knife":e=Xm(),e.position.set(0,.05,-.04),e.rotation.set(.35,0,0);break;case"plank":e=new Ce(new Qe(.12,.12,.12),ad),e.position.set(0,.05,-.04),e.rotation.set(.2,.6,0);break;case"campfire":e=t(pc(),.16),e.position.set(0,0,-.05);break;case"catcher":e=t(mc(),.13),e.position.set(0,0,-.05);break;case"chest":e=t(gc(),.15),e.position.set(0,.01,-.05),e.rotation.y=.5;break;case"fish":case"cooked":e=vo(n==="cooked",.55),e.position.set(0,.06,-.06),e.rotation.set(0,1.2,.3);break;case"cup":case"cupWater":e=t(gf(n==="cupWater"),.55),e.position.set(0,.06,-.04);break;case"bottle":e=t(qm(),.5),e.position.set(0,.07,-.04);break;case"sail":e=t(xf(),.07),e.position.set(0,-.02,-.06);break;case"rudder":e=t(yf(),.16),e.position.set(0,0,-.08),e.rotation.y=.6;break;case"nails":e=i0(),e.position.set(0,.07,-.05),e.rotation.set(.3,.4,0);break;case"coconut":e=n0(),e.position.set(0,.07,-.05),e.rotation.y=.4;break;default:e=new me}return kf[n]=e}var hd=["hook","spear","knife","plank","campfire","catcher","chest","sail","rudder","nails","fish","cooked","coconut","cup","cupWater","bottle"],Pc=["leaf","rope","scrap","cloth"],wb=()=>A.chapter===2?Pc:Pc.slice(0,3),ke="hook",Vo=()=>hd.filter(n=>n==="hook"||fe[n]>0),wr=n=>K("it_"+(n==="hook"&&A.flags.rod?"rod":n)),Vc=s0();Vc.rotation.x=.55;Vc.position.set(0,.02,0);var ud=new ln;ud.position.set(0,.02,-.85);Vc.add(ud);function fn(){Ma.clear(),ke==="hook"?(Ma.add(To),A.flags.rod&&Ma.add(Vc),H.state==="held"||H.state==="charging"?To.add(Cc):To.remove(Cc)):fe[ke]>0&&Ma.add(Sb(ke))}function D0(){ke!=="hook"&&!(fe[ke]>0)&&(ke="hook")}var H={state:"held",pos:new P,vel:new P,charge:0,reeling:!1,carry:[],biteT:1/0,fish:!1,nibble:0,aimed:null},qi=R0(.065);qi.visible=!1;ut.add(qi);var Es=vo(!1,1.1);Es.position.set(.05,-.35,0);Es.rotation.z=-1.2;Es.visible=!1;qi.add(Es);var Vf=32,Ts=new aa(new Qe(1,1,1),C0,Vf);Ts.visible=!1;Ts.frustumCulled=!1;Ts.castShadow=!0;ut.add(Ts);var a0=new vt,o0=new Nn,Eb=new P,wa=new P,Df=new P,Tb=new P(0,0,1);function Ab(n,e,t){let i=null;for(let s=0;s<=Vf;s++){let r=s/Vf,a=new P().lerpVectors(n,e,r);if(a.y-=Math.sin(r*Math.PI)*t,r>.85&&H.state!=="flying"&&(a.y=Math.max(a.y,Tt(a.x,a.z,Te)+.02)),i){wa.subVectors(a,i);let o=wa.length();o0.setFromUnitVectors(Tb,wa.normalize()),Df.addVectors(a,i).multiplyScalar(.5);let l=.008+.026*Math.min(1,Df.distanceTo(n)/2.5);a0.compose(Df,o0,Eb.set(l,l,o+.01)),Ts.setMatrixAt(s-1,a0)}i=a}Ts.instanceMatrix.needsUpdate=!0}var fd=[],Rb=new Qe(.08,.08,.08);for(let n=0;n<90;n++){let e=new Ce(Rb,new pt({color:16777215,transparent:!0}));e.visible=!1,ut.add(e),fd.push({m:e,v:new P,life:0})}function Ic(n,e,t,i,s=10,r=2.5,a=1){for(let o=0;o<s;o++){let l=fd.find(c=>c.life<=0);if(!l)return;l.life=.6+Math.random()*.5,l.m.visible=!0,l.m.position.set(n,e,t),l.m.material.color.set(i),l.m.scale.setScalar(a*(.6+Math.random()*.8)),l.v.set((Math.random()-.5)*r,1.5+Math.random()*r,(Math.random()-.5)*r)}}function Cb(n){for(let e of fd)e.life<=0||(e.life-=n,e.v.y-=9*n,e.m.position.addScaledVector(e.v,n),e.m.material.opacity=Math.min(1,e.life*2),e.life<=0&&(e.m.visible=!1))}var fi=(n,e,t=10,i=2)=>Ic(n,Tt(n,e,Te)+.05,e,15398911,t,i),Mn=[],Uo=new P(.75,0,.12),vs=0,L0={plank:{geo:new Qe(1,.12,.36),mat:ad,sink:0},leaf:{geo:new ai(1.1,1.1),mat:je("frond",{transparent:!1,alphaTest:.5,side:on}),sink:-.03},scrap:{make:Ym,sink:0},barrel:{geo:new Qe(.62,.8,.62),mat:k0,sink:.12},crate:{geo:new Qe(.66,.66,.66),mat:je("crate"),sink:.18},lost:{make:Ib,sink:.1},sail:{make:kb,sink:.25},wreck:{make:t0,sink:.22},obj:{make:n=>Pb(n.objType),sink:.15}};function Pb(n){let e=n==="campfire"?pc():n==="catcher"?mc():gc();return n==="campfire"&&(e.userData.flames.forEach(t=>{t.m.visible=!1}),e.userData.glow.visible=!1,e.userData.embers.forEach(t=>{t.visible=!1})),e}function Ib(){let n=new me,e=new Ce(L0.barrel.geo,k0);e.castShadow=!0,n.add(e);let t=new Ce(new Qe(.04,.9,.04),je("stick"));t.position.set(0,.8,0),n.add(t);let i=new Ce(new Qe(.02,.22,.34),new Tn({color:15222863,emissive:5246992}));return i.position.set(0,1.12,.17),n.add(i),n}function kb(){let n=new me,e=new Ce(new Qe(1.1,.9,1.1),je("crate"));e.castShadow=!0,n.add(e);let t=new Ce(new Qe(1.2,.32,.32),je("cloth"));t.position.set(0,.6,0),n.add(t);for(let i of[-.35,.35]){let s=new Ce(new Qe(.06,.36,.36),je("rope"));s.position.set(i,.6,0),n.add(s)}return n}var Sc={};function $t(n,e,t,i={}){let s=L0[n],r=s.make?s.make(i):new Ce(s.geo,s.mat);r.traverse(l=>{l.isMesh&&(l.castShadow=!0)}),n==="leaf"&&(r.rotation.x=-Math.PI/2);let a=n==="obj"?"obj_"+i.objType:n;if(!Sc[a]&&n!=="leaf")if(s.geo)Sc[a]=s.geo;else{let l=new Ci().setFromObject(r).getSize(new P);Sc[a]=new Qe(l.x,l.y,l.z)}let o={type:n,mesh:r,x:e,z:t,spin:(Math.random()-.5)*.4,yaw:Math.random()*6,caught:!1,sink:s.sink,off:new P,...i};return ut.add(r),Mn.push(o),o}var l0=["plank","plank","plank","plank","leaf","leaf","leaf","scrap","scrap","barrel"];function Db(){let n=[{plank:2},{scrap:2},{rope:1},{leaf:2},{fish:1},{bottle:1},{plank:1,scrap:1},{bottle:1}],e={};for(let t=0;t<2;t++)for(let[i,s]of Object.entries(n[Math.floor(Math.random()*n.length)]))e[i]=(e[i]||0)+s;return e}function js(n){ut.remove(n.mesh);let e=Mn.indexOf(n);e>=0&&Mn.splice(e,1)}var Ui=Km();ut.add(Ui);var Gi={x:10,z:-15,age:0},Lb=new pt({color:15924223,transparent:!0,opacity:.3,depthWrite:!1,side:on}),Ca=[];for(let n=0;n<4;n++){let e=vo(!1,1.5);ut.add(e);let t=new Ce(new ao(.3,.36,4).rotateX(-Math.PI/2).rotateY(Math.PI/4),Lb.clone());ut.add(t),Ca.push({mesh:e,ripple:t,a:n/4*Math.PI*2+Math.random(),r:1.6+Math.random()*2.6,w:(Math.random()<.5?-1:1)*(.5+Math.random()*.3),jumpT:3+Math.random()*8,jump:0,away:0,x:0,z:0,y:0})}function U0(n){for(let e of Ca){if(e.away>0){e.away-=n,e.mesh.visible=e.ripple.visible=!1;continue}e.mesh.visible=!0,e.ripple.visible=!1;let t=hn.half+e.r;e.a+=e.w*n*1.6/t,e.x=hn.x+Math.cos(e.a)*t,e.z=hn.z+Math.sin(e.a)*t;let i=Tt(e.x,e.z,Te);e.jumpT-=n,e.jumpT<=0&&e.jump<=0&&(e.jump=1,fi(e.x,e.z,5,1.2));let s=i-.07,r=0;if(e.jump>0){let o=1-e.jump;e.jump-=n/.9,s+=Math.sin(o*Math.PI)*.9,r=(.5-o)*1.6,e.jump<=0&&(e.jumpT=6+Math.random()*9,fi(e.x,e.z,6,1.4))}e.y=s,e.mesh.position.set(e.x,s,e.z),e.mesh.rotation.set(0,-e.a-Math.PI/2+(e.w>0?0:Math.PI),r,"YZX"),e.mesh.userData.tail.rotation.y=Math.sin(Te*9+e.a*5)*.5,e.ripple.position.set(e.x,i+.03,e.z);let a=(Te*.6+e.a)%1;e.ripple.scale.setScalar(.7+a*.9),e.ripple.material.opacity=.35*(1-a)}}var He=new fc(ut);function Ub(n){let e=null,t=1/0;for(let i of it.values()){let[s,r]=i.userData.cell;if(!(s===0&&r===0||Qt.has(kt(s,r))))for(let[a,o]of[[1,0],[-1,0],[0,1],[0,-1]]){if(it.has(kt(s+a,r+o)))continue;let l=Math.hypot(s+a*1.75-n.x,r+o*1.75-n.z);l<t&&(t=l,e={x:s,z:r,nx:a,nz:o})}}return e}var gr={t:0,center:hn,radius:1,swimmer:null,pickBlock:Ub,blockAt:(n,e)=>it.has(kt(n,e)),onApproach:()=>{le.sharkPulse(3),et(K("sharkComing"),2.2),A.flags.firstApproach||(A.flags.firstApproach=!0,mt("diary","dSharkBite"))},onChomp:(n,e)=>{let t=it.get(kt(n.x,n.z));if(!t)return;t.userData.shake=1,xb(t,e),le.chomp(),e>=2&&le.crack();let i=Ft.localToWorld(new P(n.x+n.nx*.5,qt,n.z+n.nz*.5));Ic(i.x,i.y,i.z,13605724,8,2.2),fi(n.x+n.nx*1.2,n.z+n.nz*1.2,8,2.5);let s=Math.hypot(k.pos.x-n.x,k.pos.z-n.z);On=Math.max(On,s<3?.5:.25),e===1&&et(K("sharkBiting"),2)},onBreak:n=>{E0(n.x,n.z),le.crack(),le.splash(1.3),Ic(n.x,rn+qt,n.z,12157770,16,3.5,1.4),$t("plank",n.x+n.nx*1.4,n.z+n.nz*1.4),et(K("blockLost"),2.4),A.count.lostBlocks=(A.count.lostBlocks||0)+1},onLunge:()=>{le.chomp()},onBitePlayer:()=>{let n=!A.flags.swimBit;TS(n?15:30),fi(k.pos.x,k.pos.z,14,3),n&&(A.flags.swimBit=!0,et(K("sharkSwimWarn"),3.6),Po=1.4)}},ei=new me;ut.add(ei);var pe={x:0,z:0,h:0};function Ss(){Im(pe.x,pe.z,pe.h),ei.rotation.y=-pe.h,ei.position.set(-(ot.c*pe.x-ot.s*pe.z),0,-(ot.s*pe.x+ot.c*pe.z)),In.material.uniforms.uFrame.value.set(pe.x,pe.z,ot.c,ot.s)}var dd={},Tr={},N0={},z0=(n,e,t={})=>{let i=n-Ht.x,s=e-Ht.z,r=Math.cos(yi),a=Math.sin(yi);return t.x=r*i-a*s,t.z=a*i+r*s,t},wo={x:-4,z:9},ws=()=>Math.hypot(Ht.x-pe.x,Ht.z-pe.z),pd=()=>A.ch2?Math.max(0,Math.min(1,1-(ws()-30)/(hb-30))):0,cn=null,qs=new me,Nb=new pt({color:15133422,transparent:!0,depthWrite:!1,fog:!1});for(let n=0;n<26;n++){let e=new Ce(new Qe(1,1,1),Nb.clone());e.userData.k=n/26,e.userData.r=Math.random()*6,qs.add(e)}qs.visible=!1;ei.add(qs);function zb(n){if(!cn){qs.visible=!1;return}qs.visible=!0;let e=Math.cos(yi),t=Math.sin(yi);qs.position.set(Ht.x+e*wo.x+t*wo.z,.5,Ht.z-t*wo.x+e*wo.z);let i=ws(),s=oi.smoothstep(i,300,1500),r=-Math.sin(A.ch2.wind.yaw),a=-Math.cos(A.ch2.wind.yaw),o=Math.max(.35,Math.min(1,oe.light/2.2+.25));for(let l of qs.children){let c=l.userData;c.k=(c.k+n*.018)%1;let h=c.k,f=1.4+h*7;l.position.set(r*h*h*30+Math.sin(c.r+h*5)*1.5,h*75,a*h*h*30+Math.cos(c.r+h*4)*1.5),l.scale.setScalar(f),l.rotation.y=c.r+h,l.material.color.setRGB(.9*o,.92*o,.94*o).lerp(oe.horizon,s*.8),l.material.opacity=.5*(1-h)*Math.min(1,h*10)*(1-s*.75)*(1-un*.7)}}function F0(){if(!cn){cn=Am(),cn.position.set(Ht.x,0,Ht.z),cn.rotation.y=yi;for(let e of cn.children)e.material.fog=!1,e.material.emissive=new De(0),e.material.needsUpdate=!0,e.castShadow=!1,e.receiveShadow=!0;ei.add(cn)}cn.visible=!0;let n=In.material.uniforms;n.uIsleC.value.set(Ht.x,Ht.z),n.uIsleRot.value.set(Math.cos(yi),Math.sin(yi))}function Fb(){if(!cn)return;let n=oi.smoothstep(ws()-30,150,Math.max(380,Math.min(1060,oe.fogFar*2.1)));cn.visible=n<.995;for(let e of cn.children)e.material.color.setScalar(1-n),e.material.emissive.copy(oe.horizon).multiplyScalar(n*.97)}function Ob(n,e){let t=A.ch2;if(!t)return null;if(t.bank){let i=yo(n-t.bank.x,e-t.bank.z,Xs[0],Xs[1]);if(i!==null)return i}if(cn){let i=z0(n,e,N0);if(oc(i.x,i.z))return Math.max(.15,Hs(i.x,i.z))}return null}function Gf(n,e){let t=A.ch2;if(t?.bank&&yo(n-t.bank.x,e-t.bank.z,Xs[0],Xs[1])!==null)return"bank";if(cn){let i=z0(n,e,N0);if(oc(i.x,i.z))return"island"}return null}function Ws(n,e){let t=-Math.sin(pe.h),i=-Math.cos(pe.h),s=Ht.x-pe.x,r=Ht.z-pe.z,a=Math.hypot(s,r)||1,o=t*.5+s/a*.5,l=i*.5+r/a*.5,c=Math.hypot(o,l)||1;return o/=c,l/=c,{x:pe.x+o*n-l*e,z:pe.z+l*n+o*e}}var Li=null,Jn=null,kc=[];function md(){let n=A.ch2.bank;Li&&ei.remove(Li),Li=Qm(Xs[0],Xs[1]),Li.position.set(n.x,0,n.z),ei.add(Li),Li.userData.coconuts.forEach((e,t)=>{e.visible=!!n.coco[t],e.userData.idx=t}),In.material.uniforms.uBank.value.set(n.x,n.z,Xs[0]+.6,Xs[1]+.6)}function Gc(){Jn&&ei.remove(Jn),Jn=Jm(),ei.add(Jn);let n=A.ch2.pet;n.kind&&n.state==="door"&&(H0(n.kind),ie.mesh.position.set(0,.06,.25),ie.mesh.rotation.y=0,Jn.add(ie.mesh))}function Dc(n){let e=e0();e.position.set(n.x+2,-.05,n.z-1.5),e.rotation.y=n.x*.37,e.userData.w=n,ei.add(e),kc.push(e)}function Lc(n){let e=Ii(n.x,n.z,Tr);$t("wreck",e.x,e.z,{special:!0,slow:!0,loot:n.kind})}function c0(n,e,t,i=1,s=0){let r=Ii(e,t,Tr),a=Tt(r.x,r.z,Te);n.position.y=a-s,n.rotation.x=(Tt(r.x,r.z+.6,Te)-Tt(r.x,r.z-.6,Te))*.6*i,n.rotation.z=-(Tt(r.x+.6,r.z,Te)-Tt(r.x-.6,r.z,Te))*.6*i}function Bb(n){let e=A.ch2;if(!e)return;let t=pd(),i=e.sailT,s=!!A.flags.setSail;if(s&&!e.wrecks.some(r=>r.kind==="A")&&(t>.16||i>70)){let r={kind:"A",...Ws(70,9),looted:!1};e.wrecks.push(r),Dc(r),Lc(r),mt("diary","dWreck")}if(s&&!e.door&&(t>.3||i>125)&&(e.door=Ws(85,-11),Gc()),s&&!e.bank&&(t>.43||i>190)&&(e.bank={...Ws(95,16),coco:[1,1,1,1]},e.bank.x=Math.round(e.bank.x),e.bank.z=Math.round(e.bank.z),md()),s&&!e.wrecks.some(r=>r.kind==="B")&&(t>.72||i>360)){let r={kind:"B",...Ws(70,-8),looted:!1};e.wrecks.push(r),Dc(r),Lc(r)}if(e.door&&Jn){let r=Ii(e.door.x,e.door.z,Tr),a=Math.hypot(r.x,r.z);e.pet.state!=="raft"&&a>170&&r.z>0&&Object.assign(e.door,Ws(90,-10)),Jn.position.x=e.door.x,Jn.position.z=e.door.z,Jn.rotation.y=.4,c0(Jn,e.door.x,e.door.z,1,.02),!e.pet.kind&&a<60&&!bn.open&&zS(),!e.seen.door&&a<200&&(e.seen.door=!0)}for(let r of kc){let a=r.userData.w;c0(r,a.x+2,a.z-1.5,.5,.06),!e.seen["w"+a.kind]&&Math.hypot(a.x-pe.x,a.z-pe.z)<160&&(e.seen["w"+a.kind]=!0)}if(e.bank){let r=Math.hypot(e.bank.x-pe.x,e.bank.z-pe.z);!e.seen.bank&&r<120&&(e.seen.bank=!0,mt("diary","dBank"))}!e.seen.island&&ws()<760&&(e.seen.island=!0,mt("diary","dIslandSeen"),mt("radio","rIsland"),le.goal())}var Rn=null,Ao={turn:0,tiller:0};function Hb(){let n=A.ch2,e=n.wind,t=A.time,i=M0+.45*Math.sin(t/95)+.2*Math.sin(t/33+1),s=.9+.12*Math.sin(t/51),r=un;return r>0&&(i+=r*(1.1*Math.sin(t/6.5)+.5*Math.sin(t*.9)),s+=r*(.8+.35*Math.sin(t*1.7))),e.yaw=i,e.s=s,e}var Wc=(n,e)=>{let t=(e-n)%(Math.PI*2);return t>Math.PI&&(t-=Math.PI*2),t<-Math.PI&&(t+=Math.PI*2),t},Yn=n=>[...Qt.values()].find(e=>e.type===n),Lf=0,Uf=0,Di={x:0,z:0,c:1,s:0},mr={x:0,z:0,c:1,s:0};function Vb(n){let e=A.ch2;if(!e)return;let t=Hb(),i=Yn("sail"),s=Yn("rudder"),r=0;Rn&&!Ye.panel&&!vn&&(r=(Wi("KeyA","ArrowLeft")?1:0)-(Wi("KeyD","ArrowRight")?1:0),Wi("KeyW","ArrowUp")&&i&&e.levelT!==1&&(e.levelT=1,le.flap(),et(K("sailUp"),1.2)),Wi("KeyS","ArrowDown")&&i&&e.levelT!==0&&(e.levelT=0,le.flap(),et(K("sailDown"),1.2)),Wi("KeyW","ArrowUp")&&!i&&!e.noSailToast&&(e.noSailToast=!0,et(K("noSailYet"),2))),i||(e.levelT=0),e.level+=Math.sign((e.levelT||0)-e.level)*Math.min(Math.abs((e.levelT||0)-e.level),n*.6),Ao.turn+=(r-Ao.turn)*Math.min(1,n*4);let a=Wc(pe.h,t.yaw),o=Math.max(.14,.5+.5*Math.cos(a)),l=!(k.inWater||k.onLand),c=e.level*o*t.s*b0;l||(c=0),e.v+=(c-e.v)*Math.min(1,n*(c<e.v&&!l?.6:.3)),e.v<.01&&c===0&&(e.v=0);let h=s?Ao.turn*.2*(.5+.5*Math.min(1,Math.abs(e.v)/2.5)):0;e.omega+=(h-e.omega)*Math.min(1,n*1.4),Math.abs(r)>0&&Math.abs(e.omega)>.05&&(Lf-=n,Lf<=0&&(le.creak(),Lf=1.4+Math.random()));let f=hn;Object.assign(Di,{x:pe.x,z:pe.z,c:Math.cos(pe.h),s:Math.sin(pe.h)});let u=pe.x+Di.c*f.x+Di.s*f.z,d=pe.z-Di.s*f.x+Di.c*f.z,g=e.v*n,x=pe.h+e.omega*n,m=u-Math.sin(pe.h)*g,p=d-Math.cos(pe.h)*g,w=Math.cos(x),v=Math.sin(x),M=m-(w*f.x+v*f.z),D=p-(-v*f.x+w*f.z),R=null;if(g>0||e.omega!==0)for(let I of it.values()){let[S,y]=I.userData.cell;for(let[E,O]of[[0,0],[0,-.5],[.45,0],[-.45,0],[0,.5]]){let F=S+E,W=y+O,j=Gf(M+w*F+v*W,D-v*F+w*W);if(j){R=j;break}}if(R)break}if(R){if(R==="island"){e.v>.4&&!A.flags.chapter2Done&&(le.bump(),On=Math.max(On,.45)),e.v=0,e.omega=0,lg();return}e.v>.4&&(le.bump(),On=Math.max(On,.45),et(K("bumpSand"),2)),e.v=g>0?-.7:.7;let I=Math.cos(x),S=Math.sin(x),y=u-(I*f.x+S*f.z),E=d-(-S*f.x+I*f.z),O=!0;for(let F of it.values()){let[W,j]=F.userData.cell;if(Gf(y+I*W+S*j,E-S*W+I*j)){O=!1;break}}O?(pe.x=y,pe.z=E,pe.h=x,Ss()):e.omega=0;return}pe.x=M,pe.z=D,pe.h=x,Object.assign(mr,{x:pe.x,z:pe.z,c:w,s:v}),Ss(),e.dist+=Math.abs(g),e.v>.6&&(e.sailT+=n),e.level>.5&&e.v>.8&&!A.flags.setSail&&(A.flags.setSail=!0,mt("diary","dSetSail"));let C=(I,S)=>{let y=Di.x+Di.c*I.x+Di.s*I.z,E=Di.z-Di.s*I.x+Di.c*I.z,O=y-mr.x,F=E-mr.z;I.x=mr.c*O-mr.s*F,I.z=mr.s*O+mr.c*F};for(let I of Mn)I.caught||C(I);if(H.state==="water"&&C(H.pos),(k.inWater||k.onLand)&&(C(k.pos),k.yaw-=e.omega*n,Cn.yaw-=e.omega*n),(!e.trailT||A.time-e.trailT>6)&&(e.trailT=A.time,e.trail.push([Math.round(pe.x),Math.round(pe.z)]),e.trail.length>500&&e.trail.splice(0,1)),Uf-=n*e.v,Uf<=0&&e.v>.4){Uf=.35;for(let I=0;I<2;I++)Wb(Ut.minX+Math.random()*(Ut.maxX-Ut.minX),Ut.maxZ+.3)}e.v>2.2&&Math.random()<n*e.v*.5&&fi(Ut.minX+Math.random()*(Ut.maxX-Ut.minX),Ut.minZ-.3,4,1.4)}var gd=[],Gb=new pt({color:16055295,transparent:!0,depthWrite:!1});for(let n=0;n<48;n++){let e=new Ce(new Qe(.22,.03,.22),Gb.clone());e.visible=!1,ut.add(e),gd.push({m:e,wx:0,wz:0,age:9})}function Wb(n,e){let t=gd.find(s=>s.age>2.6);if(!t)return;let i=pa(n,e,dd);t.wx=i.x,t.wz=i.z,t.age=0,t.m.visible=!0,t.m.rotation.y=Math.random()}function Xb(n){for(let e of gd){if(e.age>2.6){e.m.visible=!1;continue}e.age+=n;let t=Ii(e.wx,e.wz,Tr);e.m.position.set(t.x,Tt(t.x,t.z,Te)+.03,t.z),e.m.scale.setScalar(1+e.age*.7),e.m.material.opacity=.55*(1-e.age/2.6)}}function O0(n){Rn=n,A.flags.steered=!0,ji.clear(),Cn.yaw=Math.round(Cn.yaw/(Math.PI*2))*Math.PI*2,Cn.pitch=-.12,et(K("steerOn"),1.4),le.creak()}function Go(n){Rn&&(Rn=null,ji.clear(),n||et(K("steerOff"),1.2))}var Yi=new me;{let n=new pt({color:16054527,fog:!1}),e=new pt({color:12111103,fog:!1,transparent:!0,opacity:.35,depthWrite:!1}),t=(r,a,o,l,c)=>{let h=Math.hypot(o-r,l-a),f=Math.atan2(-(o-r),l-a);for(let[u,d]of[[n,1],[e,3.5]]){let g=new Ce(new Qe(c*d,h,c*d),u);g.position.set((r+o)/2,(a+l)/2,0),g.rotation.z=f,Yi.add(g)}},i=0,s=75;for(;s>0;){let r=Math.max(0,s-6-Math.random()*6),a=i+(Math.random()-.5)*10;t(i,s,a,r,1.1),s<55&&s>30&&Math.random()<.4&&t(i,s,i+(Math.random()<.5?-1:1)*12,s-14,.6),i=a,s=r}Yi.visible=!1,ut.add(Yi)}var Nf=0,zf=0,br=[];function qb(n){let e=A.ch2;if(!e){un=0;return}let t=e.storm;t.phase==="none"&&A.flags.setSail&&(pd()>.52||e.sailT>245)&&(t.phase="warn",t.t=0,le.thunder(1),mt("diary","dStormWarn"),mt("radio","rStorm"),et(K("stormWarn"),3)),t.phase!=="none"&&t.phase!=="done"&&(t.t+=n),t.phase==="warn"&&t.t>Rf&&(t.phase="on",t.t=0),t.phase==="on"&&t.t>ub&&(t.phase="after",t.t=0,Uc("storm"),mt("diary","dStormOver"),et(K("stormOver"),2.4)),t.phase==="after"&&t.t>18&&(t.phase="done");let i=t.phase==="warn"?.35+.15*Math.min(1,t.t/Rf):t.phase==="on"?1:0;if(t.k+=(i-t.k)*Math.min(1,n/5),un=t.k,ot.amp=1+1.7*un,In.material.uniforms.uAmp.value=ot.amp,Xi=Math.max(0,Xi-n*4),Yi.visible=Xi>.2,(t.phase==="on"||t.phase==="warn"&&t.t>Rf*.6)&&(Nf-=n,Nf<=0)){Nf=t.phase==="on"?3+Math.random()*5:9,Xi=1;let s=Math.random()*Math.PI*2,r=70+Math.random()*90;Yi.position.set(Math.cos(s)*r,0,Math.sin(s)*r),Yi.rotation.y=-s+Math.PI/2,Yi.scale.setScalar(.8+Math.random()*.5),le.thunder(r/160),e.storm.bolts=(e.storm.bolts||0)+1}t.phase==="on"&&(zf-=n,zf<=0&&(zf=7+Math.random()*5,B0()));for(let s=br.length-1;s>=0;s--){let r=br[s];r.t+=n/.6;let a=Math.min(1,r.t);r.mesh.position.x=r.fx+(r.tx-r.fx)*a,r.mesh.position.z=r.fz+(r.tz-r.fz)*a,r.off&&(r.mesh.position.y=qt-a*a*1.2,r.mesh.rotation.z=a*.9),a>=1&&(r.off&&Ft.remove(r.mesh),br.splice(s,1))}}function B0(n){let e=[...Qt.values()].filter(f=>(f.type==="campfire"||f.type==="catcher"||f.type==="chest")&&!f.data.nailed);if(!e.length)return null;let t=e[Math.floor(Math.random()*e.length)],i=Ft.rotation.z,s=Ft.rotation.x,r=[[1,0,-i],[-1,0,i],[0,1,s],[0,-1,-s]].sort((f,u)=>f[2]-u[2]),[a,o]=n?[n[0],n[1]]:r[0].slice(0,2),l=t.x+a,c=t.z+o,h=kt(l,c);return le.scrape(),On=Math.max(On,.25),it.has(h)&&!Qt.has(h)?(Qt.delete(kt(t.x,t.z)),t.x=l,t.z=c,Qt.set(h,t),br.push({mesh:t.mesh,fx:t.mesh.position.x,fz:t.mesh.position.z,tx:l,tz:c,t:0}),t.hit.position.set(l,qt+.5,c),et(K("slid",{x:K("the_obj_"+t.type)}),2),"slid"):it.has(h)?null:(Qt.delete(kt(t.x,t.z)),Ft.remove(t.hit),br.push({mesh:t.mesh,fx:t.mesh.position.x,fz:t.mesh.position.z,tx:l,tz:c,t:0,off:!0}),setTimeout(()=>fi(l,c,12,2.5),400),$t("obj",l+a*1.2,c+o*1.2,{objType:t.type,objData:t.data,slow:!0,special:!0}),et(K("slidOff",{x:K("the_obj_"+t.type)}),3),A.count.slidOff=(A.count.slidOff||0)+1,"off")}var ie={mesh:null,hit:null,speed:0,still:0,happyT:0,barkT:0,warnT:0,warned:!1,whineT:20,callT:0,jump:null,eatT:0,yaw:0,huntT:0},Wo=()=>K("pet_"+(A.ch2?.pet.kind||"animal"));function H0(n){ie.mesh&&ie.mesh.parent&&ie.mesh.parent.remove(ie.mesh),ie.mesh=$m(n),ie.hit=new Ce(new Qe(.6,.75,.9)),ie.hit.visible=!1,ie.hit.position.set(0,.38,.05),ie.mesh.add(ie.hit),ie.mesh.traverse(e=>{e.castShadow=!0})}var xd=new ps(bf.heart);xd.magFilter=mn;xd.colorSpace=pn;var _d=[];for(let n=0;n<6;n++){let e=new ra(new hr({map:xd,transparent:!0,depthWrite:!1}));e.scale.setScalar(.22),e.visible=!1,Ft.add(e),_d.push({s:e,age:9})}function yd(n=3){if(ie.mesh)for(let e=0;e<n;e++){let t=_d.find(i=>i.age>1.4);if(!t)return;t.age=-e*.18,t.s.position.set(ie.mesh.position.x+(Math.random()-.5)*.3,qt+.7,ie.mesh.position.z+(Math.random()-.5)*.3)}}function bs(n){let e=A.ch2.pet;e.kind=n,e.state="door",Fo(),Gc(),mt("diary",n==="dog"?"dDoorDog":"dDoorCat"),n==="dog"?le.bark(3):le.meow(),ti(),vi()}function V0(){let n=A.ch2,e=n.pet;if(e.state!=="door")return;e.state="raft",Uc("pet");let t=Ii(n.door.x,n.door.z,Tr),i=null,s=1/0;for(let r of it.values()){let[a,o]=r.userData.cell;if(Qt.has(kt(a,o))&&Qt.get(kt(a,o)).type!=="rudder")continue;let l=Math.hypot(a-t.x,o-t.z);l<s&&(s=l,i=[a,o])}Jn.remove(ie.mesh),Ft.add(ie.mesh),ie.jump={t:0,fx:t.x,fz:t.z,tx:i[0],tz:i[1]},e.x=i[0],e.z=i[1],e.food=Math.min(e.food,60),le.splash(.6),e.kind==="dog"?le.bark(2):le.meow(),et(K("petRescued",{x:Wo()}),2.6),mt("diary","dPetSaved"),le.goal(),Ks(),vi()}function Yb(n){let e=A.ch2.pet;fe[n]--,e.food=100,ie.eatT=1.4,ie.happyT=2.5,yd(3),le.eat(),et(K("petFed",{x:Wo()}),2),dn(),fn(),vi()}function Zb(){ie.happyT=2.5,yd(2),le.happy(A.ch2.pet.kind==="cat"),et(K("petPetted",{x:Wo()}),1.6),A.count.petted=(A.count.petted||0)+1}var xr=(n,e)=>{if(!it.has(kt(Math.round(n),Math.round(e))))return!1;for(let t of Qt.values())if(t.type!=="rudder"&&Math.abs(n-t.x)<.42&&Math.abs(e-t.z)<.42)return!1;return!0};function Ff(n,e){let t=null,i=1/0;for(let s of it.values()){let[r,a]=s.userData.cell;if(!xr(r,a))continue;let o=Math.hypot(r-n,a-e);o<i&&(i=o,t={x:r,z:a})}if(t){let s=n-t.x,r=e-t.z,a=Math.hypot(s,r)||1,o=t.x+s/a*.32,l=t.z+r/a*.32;xr(o,l)&&(t.x=o,t.z=l)}return t}function jb(n){let e=A.ch2;for(let v of _d)v.age+=n,v.s.visible=v.age>=0&&v.age<1.4,v.s.visible&&(v.s.position.y+=n*.6,v.s.material.opacity=1-v.age/1.4);if(!e||!ie.mesh)return;let t=e.pet;ie.barkT=Math.max(0,ie.barkT-n),ie.happyT=Math.max(0,ie.happyT-n),ie.eatT=Math.max(0,ie.eatT-n);let i=ie.barkT>0?Math.max(0,Math.sin(ie.barkT*24)):0,s=(v=2)=>{t.kind==="dog"?le.bark(v):v>2?le.hiss():le.meow(),ie.barkT=.3*v};if(t.state==="door"){let v=Ii(e.door.x,e.door.z,Tr),M=Math.hypot(v.x,v.z);ie.callT-=n,ie.callT<=0&&M<90&&(ie.callT=2.6+Math.random()*2,s(2)),xc(ie.mesh,{speed:0,sit:!0,bark:i,headYaw:Math.sin(Te*.8)*.4},Te,n);return}if(t.state!=="raft")return;if(ie.jump){let v=ie.jump;v.t+=n/.7;let M=Math.min(1,v.t);ie.mesh.position.set(v.fx+(v.tx-v.fx)*M,qt-.3+Math.sin(M*Math.PI)*1.4+M*.3,v.fz+(v.tz-v.fz)*M),ie.mesh.rotation.y=Math.atan2(v.tx-v.fx,v.tz-v.fz),xc(ie.mesh,{speed:2,sit:!1,bark:0},Te,n),M>=1&&(ie.jump=null,fi(v.tx,v.tz,8,1.5),yd(3),ie.happyT=3);return}t.food=Math.max(0,t.food-n*(100/640));let r=t.food<30;r?(ie.whineT-=n,ie.whineT<=0&&(ie.whineT=22,le.whine(),e.hungryToast||(e.hungryToast=!0,et(K("petHungry",{x:Wo()}),2.6)))):e.hungryToast=!1,He.state==="circle"&&He.biteT<5&&He.biteT>0&&!ie.warned&&(ie.warned=!0,ie.warnT=5,s(3),A.count.barks++,et(K(t.kind==="dog"?"petWarnDog":"petWarnCat"),2.8),le.sharkPulse(1)),He.state==="circle"&&He.biteT>9&&(ie.warned=!1),ie.warnT=Math.max(0,ie.warnT-n),(He.state==="approach"||He.state==="bite")&&(ie.warnT=Math.max(ie.warnT,.5)),He.state==="hunt"&&(ie.huntT-=n,ie.huntT<=0&&(ie.huntT=1.6,s(2),A.count.barks++));let a=k.pos.x,o=k.pos.z,l=k.inWater||k.onLand||vn,c=Yn("campfire"),h=t.x,f=t.z,u=null,d=!1;if(ie.warnT>0){let v=Ff(He.pos.x,He.pos.z);v&&(h=v.x,f=v.z),u=Math.atan2(He.pos.x-t.x,He.pos.z-t.z),ie.barkT<=0&&Math.random()<n*2.5&&s(1)}else if(l){let v=Ff(a,o);v&&(h=v.x,f=v.z),u=Math.atan2(a-t.x,o-t.z),ie.callT-=n,ie.callT<=0&&(ie.callT=4+Math.random()*2,s(1))}else if(c&&(Rn||oe.night>.5||ie.still>6)){let v=a-c.x,M=o-c.z,D=Math.hypot(v,M)||1;for(let R of[0,.7,-.7,1.5,-1.5,Math.PI]){let C=Math.atan2(M,v)+R,I=c.x+Math.cos(C)*.72,S=c.z+Math.sin(C)*.72;if(xr(I,S)&&Math.hypot(I-a,S-o)>.5){h=I,f=S;break}}u=Math.atan2(a-h,o-f)+.5,d=!0}else{let v=Math.hypot(a-t.x,o-t.z);v>1.7&&(h=a-(a-t.x)/v*1.1,f=o-(o-t.z)/v*1.1),u=Math.atan2(a-t.x,o-t.z)}if(ie.eatT>0&&(h=t.x,f=t.z),!it.has(kt(Math.round(t.x),Math.round(t.z)))){let v=Ff(t.x,t.z);v&&(t.x=v.x,t.z=v.z,le.splash(.4))}let g=h-t.x,x=f-t.z,m=Math.hypot(g,x),p=0;if(m>.12){d=!1;let v=Math.min(m*4,ie.warnT>0||l?3.2:2.3),M=g/m*v*n,D=x/m*v*n;xr(t.x+M,t.z+D)?(t.x+=M,t.z+=D):xr(t.x+M,t.z)?t.x+=M:xr(t.x,t.z+D)&&(t.z+=D),p=v,u=Math.atan2(g,x)}let w=Math.hypot(t.x-a,t.z-o);if(!l&&w<.45&&w>.001){let v=t.x+(t.x-a)/w*n*1.5,M=t.z+(t.z-o)/w*n*1.5;xr(v,M)&&(t.x=v,t.z=M)}ie.speed+=(p-ie.speed)*Math.min(1,n*8),ie.still=ie.speed<.2?ie.still+n:0,u!==null&&(ie.yaw+=Wc(ie.yaw,u)*Math.min(1,n*7)),ie.mesh.position.set(t.x,qt,t.z),ie.mesh.rotation.y=ie.yaw,xc(ie.mesh,{speed:ie.speed,sit:ie.still>.6&&!ie.warnT||d&&ie.speed<.2,bark:i,sad:r&&!ie.happyT,happy:ie.happyT>0,pant:!r&&ie.speed>1,lookUp:ie.happyT>0?1:0},Te,n),ie.eatT>0&&(ie.mesh.userData.head.rotation.x=.7+Math.sin(Te*16)*.15)}var Kb=oi.degToRad(26),Jb=8.5;function $b(){let n=document.createElement("canvas");n.width=n.height=64;let e=n.getContext("2d");e.fillStyle="rgba(255,255,255,0.22)",e.fillRect(4,4,56,56),e.strokeStyle="#fff",e.lineWidth=5,e.strokeRect(6,6,52,52),e.fillStyle="#fff",e.fillRect(28,16,8,32),e.fillRect(16,28,32,8);let t=new ps(n);return t.colorSpace=pn,t.anisotropy=4,t}var Qb=$b(),eS=new ai(.86,.86).rotateX(-Math.PI/2),Ea=[];function tS(n){if(!Ea[n]){let e=new Ce(eS,new pt({map:Qb,transparent:!0,depthWrite:!1,fog:!1,color:16777215}));e.renderOrder=4,Ft.add(e),Ea[n]=e}return Ea[n]}var Ys=new me,G0=new Ce(new Qe(1.002,1.002,1.002),new pt({color:16769952,transparent:!0,opacity:.35,depthWrite:!1,fog:!1})),nS=new io(new ro(new Qe(1.01,1.01,1.01)),new oa({color:16765818,transparent:!0,opacity:.95,fog:!1}));Ys.add(G0,nS);Ys.visible=!1;Ys.renderOrder=5;Ft.add(Ys);var _r=new io(new ro(new Qe(1.03,1.03,1.03)),new oa({color:16738906,transparent:!0,opacity:.9,fog:!1}));_r.visible=!1;Ft.add(_r);var Ms=new tc,Ge={place:null,spots:[],remove:null,obj:null,onTop:!1};function iS(){let n=new Map;for(let e of it.values()){let[t,i]=e.userData.cell;for(let[s,r]of[[1,0],[-1,0],[0,1],[0,-1]])it.has(kt(t+s,i+r))||n.set(kt(t+s,i+r),[t+s,i+r])}return[...n.values()]}function sS(){return[...it.values()].map(n=>n.userData.cell).filter(([n,e])=>!Qt.has(kt(n,e))&&(ke!=="rudder"||!it.has(kt(n,e+1))))}var hi=new P,gi=new P;function vd(){Ge={place:null,spots:[],remove:null,obj:null,onTop:!1,pet:!1,door:!1,coco:null},Je.updateMatrixWorld(!0),Ft.updateMatrixWorld(!0),Je.getWorldDirection(hi);let n=ke==="plank"&&fe.plank>0,e=Lo.has(ke)&&fe[ke]>0;if(n||e){Ge.onTop=e;let r=e?qt+.02:.12,a=null,o=Kb;for(let[l,c]of n?iS():sS()){Ft.localToWorld(gi.set(l,r,c));let h=Math.abs(k.pos.x-l)<.5+Fn&&Math.abs(k.pos.z-c)<.5+Fn,f=n?h&&k.pos.y<rn+qt-.05:h,u={x:l,z:c,blocked:f,angle:0,y:r};gi.sub(Je.position);let d=gi.length();u.angle=hi.angleTo(gi),!f&&d<Jb&&u.angle<o&&(o=u.angle,a=u),Ge.spots.push(u)}a&&(Ge.place=[a.x,a.z])}Ms.setFromCamera({x:0,y:0},Je),Ms.far=4.2;let t=Ms.intersectObjects([...Qt.values()].map(r=>r.hit),!1);t.length&&(Ge.obj=t[0].object.userData.obj),Ms.far=5.5;let i=Ms.intersectObjects([...it.values()],!1);i.length&&(Ge.remove=i[0].object.userData.cell);let s=A.ch2;if(s){if(ie.mesh&&s.pet.state==="raft"&&!ie.jump&&(Ms.far=3.6,Ms.intersectObject(ie.hit,!1).length&&(Ge.pet=!0)),s.pet.state==="door"&&s.door){let r=Ii(s.door.x,s.door.z,Tr);gi.set(r.x,Tt(r.x,r.z,Te)+.3,r.z).sub(Je.position),gi.length()<6.5&&hi.angleTo(gi)<.5&&(Ge.door=!0)}if(Li&&s.bank){Ms.far=3.4;let r=Li.userData.coconuts.filter(o=>o.visible);ei.updateMatrixWorld(!0);let a=Ms.intersectObjects(r,!1);a.length&&(Ge.coco={mesh:a[0].object,idx:a[0].object.userData.idx})}(Ge.pet||Ge.door||Ge.coco)&&(Ge.obj=null)}}function W0(){let n=A.ch2;if(!n)return null;let e=re("pet_"+(n.pet.kind||"animal"));if(Ge.coco){let t=Ge.coco;return{label:re("actCoconut"),run:()=>{n.bank.coco[t.idx]=0,t.mesh.visible=!1,Pa({coconut:1}),le.pop()}}}if(Ge.door)return{label:re("actRescue",{x:e}),run:V0};if(Ge.pet){if((ke==="fish"||ke==="cooked")&&fe[ke]>0){let t=ke;return{label:re("actFeed",{x:e}),run:()=>Yb(t)}}return{label:re("actPet",{x:e}),run:Zb}}return null}function rS(n){let e=0;if(n)for(let t of Ge.spots){let i=tS(e++),s=Ge.place&&Ge.place[0]===t.x&&Ge.place[1]===t.z;i.visible=!0,i.position.set(t.x,t.y+(s?.04:0),t.z);let r=.5+.5*Math.sin(Te*4+t.x+t.z);i.scale.setScalar(s?1.04+r*.06:.92),i.material.color.set(t.blocked?16747130:s?16765818:16777215),i.material.opacity=t.blocked?.35:s?1:.5+r*.2}for(;e<Ea.length;e++)Ea[e].visible=!1}var sn={cell:null,t:0,done:!1},aS=1,oS=oi.degToRad(20),lS=30,cS=2.3,yn=null,Md=new Ce(new ao(.95,1.2,4,1).rotateX(-Math.PI/2).rotateY(Math.PI/4),new pt({color:16765818,transparent:!0,opacity:.9,depthWrite:!1,fog:!1,side:on}));Md.renderOrder=4;var Wf=new Ce(new so(.22,.4,4).rotateX(Math.PI).rotateY(Math.PI/4),new pt({color:16765818,fog:!1})),X0=new pt({color:16769162,side:wn,fog:!1}),Vs=new Ce(new Qe(1,1,1),X0),No=new me;No.add(Md,Wf);No.visible=!1;ut.add(No);var yr=new Ce(new so(.3,.55,4).rotateX(Math.PI).rotateY(Math.PI/4),new pt({color:16765818,fog:!1}));yr.visible=!1;ut.add(yr);function q0(){if(ke!=="hook"||!(H.state==="held"||H.state==="charging"))return null;Je.getWorldDirection(hi);let n=null,e=1/0;for(let t of Mn){if(t.caught)continue;gi.set(t.x,Tt(t.x,t.z,Te),t.z).sub(Je.position);let i=gi.length();if(i>lS||i<1.2)continue;let s=hi.angleTo(gi);if(s>oS*(t.special?1.4:1))continue;let r=s+i*.003-(t.special?.1:0);r<e&&(e=r,n=t)}return n}function hS(){if(Vs.parent&&(!yn||Vs.parent!==yn.mesh)&&Vs.parent.remove(Vs),No.visible=!!yn,!yn)return;let n=yn;n.type!=="leaf"&&Vs.parent!==n.mesh&&(Vs.geometry=Sc[n.type==="obj"?"obj_"+n.objType:n.type],Vs.scale.setScalar(1.14),n.mesh.add(Vs));let e=.5+.5*Math.sin(Te*6);No.position.set(n.x,Tt(n.x,n.z,Te)+.04,n.z),Md.scale.setScalar((n.type==="sail"?1.4:1)+e*.12),Wf.position.y=1.3+e*.18,Wf.rotation.y=Te*1.5,X0.color.setRGB(1,.86+e*.1,.45+e*.2)}var Se=n=>document.getElementById(n),Ee=(n,e,t)=>{let i=document.createElement(n);return e&&(i.className=e),t!=null&&(i.textContent=t),i},xi=n=>{let e=document.createElement("img");return e.src=_c(n),e.alt="",e},Ta=0;function et(n,e=1.8){let t=Se("toast");t.textContent=n,t.classList.add("show"),Ta=e}var As=[],tn=null;function mt(n,e,t){As.push({kind:n,text:K(e,t),key:e})}function uS(n){let e=Se("radio");if(!tn&&As.length&&(tn={...As.shift(),t:0},e.replaceChildren(xi(tn.kind==="radio"?"radio":"diary"),Ee("span","txt","")),e.classList.toggle("isradio",tn.kind==="radio"),e.classList.add("show"),tn.kind==="radio"?le.radio():le.pop(),A.flags.lastMsg=tn.key),!tn)return;tn.t+=n;let t=Math.min(tn.text.length,Math.floor(tn.t*38)),i=e.querySelector(".txt");i.textContent.length!==t&&(i.textContent=tn.text.slice(0,t));let s=3.2+tn.text.length*.045;tn.t>tn.text.length/38+s&&(e.classList.remove("show"),tn=null)}var h0=Se("hotbar"),u0=Se("bag");function dn(){D0(),h0.replaceChildren(),Vo().forEach((n,e)=>{let t=Ee("div","slot"+(n===ke?" sel":""));t.append(xi(n),Ee("span","count",n==="hook"?"":String(fe[n])),Ee("span","key",String(e+1))),t.addEventListener("click",()=>Xc(n)),h0.appendChild(t)}),u0.replaceChildren();for(let n of wb()){let e=Ee("div","mat"+(fe[n]?"":" empty"));e.title=wr(n),e.append(xi(n),Ee("span","count",String(fe[n]||0))),u0.appendChild(e)}}function fS(){let n=Se("itemname");n.textContent=wr(ke),n.classList.remove("show"),n.offsetWidth,n.classList.add("show")}function Xc(n){ke=n,D0(),fn(),dn(),fS()}function Ro(n){let e=Vo();e.length&&Xc(e[(n%e.length+e.length)%e.length])}var Xf=()=>Vo().indexOf(ke);function Pa(n,e){for(let[t,i]of Object.entries(n))fe[t]=(fe[t]||0)+i;dn(),fn(),e||et(Object.entries(n).map(([t,i])=>`+${i} ${wr(t)}`).join("   "))}function Ji(){let n=A.stats;for(let[s,r]of[["hp",n.hp],["food",n.food],["water",n.water]]){let a=Se("bar_"+s);a.querySelector(".track i").style.width=`${Math.max(0,Math.min(100,r))}%`,a.classList.toggle("low",r<25)}let e=Rc()>.7,t=Se("day"),i=K("dayN",{n:Math.min(Ra(),9)});t.dataset.txt!==i+e&&(t.dataset.txt=i+e,t.replaceChildren(xi(e?"moon":"sun"),Ee("span","",i),Ee("i","track","")),t.lastChild.append(Ee("b"))),t.querySelector(".track b").style.width=`${Math.round(Rc()*100)}%`}var bd=["survive","raft","spear","scared","cooked"],dS=["sail","rudder","pet","storm","island"],Sd=()=>A.chapter===2?dS:bd;function Y0(n){return n==="survive"?K("gSurvive",{d:Math.min(2,Ra())}):n==="raft"?K("gRaft",{n:Math.min(9,it.size)}):n==="pet"?K("g_pet",{x:Wo()}):n==="island"?A.goals.island||!A.ch2?K("g_island"):K("g_islandD",{d:Math.round(Math.max(0,ws()-25)/10)*10}):K("g_"+n)}function ti(){let n=Se("goal");if(n.replaceChildren(),Se("goalhead").textContent=A.chapter===2?K("goalsCh2"):A.flags.radio?K("goalsCh1"):K("goalsStart"),A.flags.radio)for(let e of Sd()){let t=Ee("li",A.goals[e]?"done":"",Y0(e));n.appendChild(t)}else{let e=Ee("li","",K("gCrate"));n.appendChild(e)}ys(Se("keys"),re(A.chapter===2?"keysHud2":"keysHud")),document.body.classList.toggle("ch2",A.chapter===2),qf=null,Z0()}var qf=null;function Z0(){let n=mS();n!==qf&&(qf=n,ys(Se("tip"),n))}function pS(){let n=A.ch2,e=A.stats,t=Yn("sail"),i=Yn("rudder"),s=n.storm.phase;return A.flags.chapter2Done?"":e.water<25&&!(fe.bottle||fe.cupWater||fe.coconut)?Eo("catcher").length?re("tipRain"):fe.cup?re("tipBoil"):re("tipThirst"):e.food<25&&!(fe.fish||fe.cooked||fe.coconut)?re("tipHungry"):!t&&!fe.sail?fe.plank>=3&&fe.rope>=2||A.goals.sail?re("tipCraftSail"):re("tipMoreMats"):!i&&!fe.rudder?fe.plank>=3&&fe.rope>=1?re("tipCraftRudder"):re("tipMoreMats"):t?i?s==="warn"?re("tipStormPrep"):s==="on"?re("tipStorm"):A.flags.steered?A.flags.setSail?n.pet.state==="door"?re("tipDoor"):n.pet.state==="raft"&&n.pet.food<30?re("tipPetHungry",{x:re("pet_"+n.pet.kind)}):ws()<140?re("tipLand"):n.wrecks.find(a=>!a.looted&&Math.hypot(a.x-pe.x,a.z-pe.z)<90)?re("tipWreck"):n.bank&&n.bank.coco.some(a=>a)&&Math.hypot(n.bank.x-pe.x,n.bank.z-pe.z)<60?re("tipBank"):re("tipFollow"):Rn?re("tipSailUp"):re("tipSteer"):re("tipSteer"):re("tipPlaceRudder"):re("tipPlaceSail")}function mS(){let n=A.flags,e=A.stats;return A.chapter===2&&A.ch2?pS():n.radio?A.goals.survive&&!A.flags.chapterDone?n.sailOut?re("tipSail"):re("tipFinish",{list:bd.filter(t=>!A.goals[t]).map(t=>re("g_"+t+"_s")).join(", ")}):e.water<30&&!(fe.bottle||fe.cupWater)?Eo("catcher").length?re("tipRain"):fe.cup?re("tipBoil"):re("tipThirst"):e.food<30&&!(fe.fish||fe.cooked)?re("tipHungry"):it.size<4?re("tipBuild"):!fe.knife&&!fe.spear&&!A.goals.spear?re("tipKnife"):A.goals.spear?A.goals.raft?Eo("campfire").length?A.goals.cooked?A.goals.scared?Eo("catcher").length?Eo("chest").length?re("tipSurvive"):re("tipChest"):re("tipCatcher"):re("tipScare"):re("tipCook"):re("tipFire"):re("tipRaft"):re("tipSpear"):re("tipCrate")}var Eo=n=>[...Qt.values()].filter(e=>e.type===n);function Uc(n){A.goals[n]||(A.goals[n]=!0,le.goal(),et(K("goalDone",{g:K("g_"+n+"_s")}),2.4),ti())}function Ks(){let n=A.goals,e={...n};it.size>=9&&_b()&&(n.raft=!0),Oc()>=v0&&(n.survive=!0);for(let t of Sd())n[t]&&!e[t]&&(le.goal(),et(K("goalDone",{g:K("g_"+t+"_s")}),2.4));ti()}var wd=[{id:"rope",gives:{rope:1},cost:{leaf:2}},{id:"knife",gives:{knife:1},cost:{scrap:1,plank:1}},{id:"spear",gives:{spear:1},cost:{plank:2,scrap:1,rope:1},needs:"knife"},{id:"campfire",gives:{campfire:1},cost:{plank:2,leaf:2,scrap:1}},{id:"cup",gives:{cup:1},cost:{scrap:2}},{id:"catcher",gives:{catcher:1},cost:{plank:2,leaf:3,rope:1}},{id:"chest",gives:{chest:1},cost:{plank:4,rope:1}},{id:"sail",gives:{sail:1},cost:{cloth:1,rope:2,plank:3},ch:2,one:!0},{id:"rudder",gives:{rudder:1},cost:{plank:3,rope:1},ch:2,one:!0}],j0=()=>wd.filter(n=>!n.ch||A.chapter>=n.ch),K0=n=>(fe[n]||0)>0||!!Yn(n),J0=n=>Object.entries(n.cost).every(([e,t])=>(fe[e]||0)>=t)&&(!n.needs||fe[n.needs]>0||n.needs==="knife"&&fe.spear>0)&&!(n.one&&K0(n.id));function Nc(n){let e=wd.find(t=>t.id===n);if(!e||!J0(e))return le.denied(),gS(),!1;for(let[t,i]of Object.entries(e.cost))fe[t]-=i;return Pa(e.gives,!0),le.craft(),A.count.crafted++,et(K("crafted",{x:wr(Object.keys(e.gives)[0])})),n==="spear"&&(A.goals.spear=!0),n==="sail"&&Uc("sail"),n==="rudder"&&Uc("rudder"),A.flags["made_"+n]||(A.flags["made_"+n]=!0,["spear","campfire","catcher","chest","sail","rudder"].includes(n)&&Xc(n)),Ks(),Js(),vi(),!0}var Ye={panel:null,row:0,my:0,chest:null};function gS(){let n=Se("panel");n.classList.remove("nope"),n.offsetWidth,n.classList.add("nope")}function Ed(n,e){Ye.panel=n,Ye.row=0,Ye.my=0,Ye.chest=e||null,ji.clear(),Yt.l=Yt.r=!1,jc(!1),H.reeling=!1,n==="chest"&&e&&(e.mesh.userData.lid.rotation.x=-.9),Se("panel").classList.add("open"),document.body.classList.add("inpanel"),Js(),le.pop()}function Ia(){Ye.chest&&(Ye.chest.mesh.userData.lid.rotation.x=0),Ye.panel=null,Ye.chest=null,Se("panel").classList.remove("open"),document.body.classList.remove("inpanel"),le.pop()}function $0(){let n=Ye.chest.data.items;return[...hd.filter(e=>e!=="hook"),...Pc].filter(e=>(fe[e]||0)>0||(n[e]||0)>0)}function Js(){if(!Ye.panel)return;let n=Se("panel"),e=Ee("div","rows");if(Ye.panel==="craft"){let t=j0();Ye.row=Math.max(0,Math.min(t.length-1,Ye.row)),t.forEach((s,r)=>{let a=J0(s),o=Ee("div","row"+(r===Ye.row?" sel":"")+(a?" ok":"")),l=Ee("div","cost");for(let[h,f]of Object.entries(s.cost)){let u=Ee("span",(fe[h]||0)>=f?"have":"lack");u.append(xi(h),document.createTextNode(`${fe[h]||0}/${f}`)),l.appendChild(u)}if(s.needs){let h=Ee("span",fe[s.needs]||fe.spear?"have":"lack");h.append(xi(s.needs),document.createTextNode(K("needs"))),l.appendChild(h)}if(s.one&&K0(s.id)){let h=Ee("span","have");h.append(xi(s.id),document.createTextNode("\u2713")),l.appendChild(h)}let c=Ee("div","txt");c.append(Ee("b","",wr(s.id)),Ee("small","",K("d_"+s.id))),o.append(Ee("span","num",String(r+1)),xi(s.id),c,l),o.addEventListener("click",()=>{Ye.row=r,Nc(s.id)}),e.appendChild(o)});let i=Ee("div","foot");ys(i,re("craftKeys")),n.replaceChildren(Ee("h2","",K("craftTitle")),e,i)}else{let t=$0(),i=Ye.chest.data.items;Ye.row=Math.max(0,Math.min(t.length-1,Ye.row));let s=Ee("div","row head");s.append(Ee("span"),Ee("span","c",K("chestYou")),Ee("span","c",K("chestIn"))),e.appendChild(s),t.length||e.appendChild(Ee("div","row empty",K("chestEmpty"))),t.forEach((a,o)=>{let l=Ee("div","row two"+(o===Ye.row?" sel":"")),c=Ee("span","nm");c.append(xi(a),document.createTextNode(wr(a))),l.append(c,Ee("span","c",String(fe[a]||0)),Ee("span","c",String(i[a]||0))),l.addEventListener("click",()=>{Ye.row=o,wc(a,(fe[a]||0)>0?"store":"take")}),e.appendChild(l)});let r=Ee("div","foot");ys(r,re("chestKeys")),n.replaceChildren(Ee("h2","",K("chestTitle")),e,r)}}function wc(n,e){let t=Ye.chest.data.items;if(e==="store"&&fe[n]>0)t[n]=(t[n]||0)+fe[n],fe[n]=0;else if(e==="take"&&t[n]>0)fe[n]=(fe[n]||0)+t[n],delete t[n];else{le.denied();return}le.knock(),dn(),fn(),Js(),vi()}function f0(n){let e=Ye.chest.data.items;for(let t of[...hd,...Pc])t!=="hook"&&(n==="store"&&fe[t]>0&&(e[t]=(e[t]||0)+fe[t],fe[t]=0),n==="take"&&e[t]>0&&(fe[t]=(fe[t]||0)+e[t],delete e[t]));le.knock(),dn(),fn(),Js(),vi()}function Yf(n){let e=n==="KeyW"||n==="ArrowUp",t=n==="KeyS"||n==="ArrowDown";if(e&&Ye.row--,t&&Ye.row++,n==="KeyC"||n==="KeyR"||n==="Tab"){Ia();return}if(Ye.panel==="craft"){let i=j0();(n==="Enter"||n==="Space"||n==="KeyF")&&Nc(i[Math.max(0,Math.min(i.length-1,Ye.row))].id);let s=/^Digit([1-9])$/.exec(n);s&&i[+s[1]-1]&&(Ye.row=+s[1]-1,Nc(i[Ye.row].id))}else{let i=$0(),s=i[Math.max(0,Math.min(i.length-1,Ye.row))];s&&["KeyD","KeyE","ArrowRight"].includes(n)&&wc(s,"store"),s&&["KeyA","KeyQ","ArrowLeft"].includes(n)&&wc(s,"take"),s&&["Enter","Space","KeyF"].includes(n)&&wc(s,(fe[s]||0)>0?"store":"take"),n==="Digit1"&&f0("store"),n==="Digit2"&&f0("take")}Js()}var ji=new Set,Yt={l:!1,r:!1},$n=!1,Pn=!1,zo=Se("overlay");function qc(){go(),Xo(!1);let n;try{n=Qn.domElement.requestPointerLock?.({unadjustedMovement:!0})}catch{n=null}n&&n.catch&&n.catch(()=>{let e=Qn.domElement.requestPointerLock?.();e&&e.catch&&e.catch(()=>{})})}var xS=.0014,Bn={sens:1,smooth:!0,invertY:!1},Q0=!Ki;try{Q0&&Object.assign(Bn,JSON.parse(localStorage.getItem("p3d.settings")||"{}"))}catch{}Bn.lang&&Tf(Bn.lang);function Yc(){try{Q0&&localStorage.setItem("p3d.settings",JSON.stringify(Bn))}catch{}}var Zf=Se("sens"),_S=Se("sensval"),jf=Se("smooth"),Kf=Se("invy"),Zc=Se("settings");function Td(){Zf.value=String(Bn.sens),_S.textContent=Bn.sens.toFixed(2)+"\xD7",jf.checked=Bn.smooth,Kf.checked=Bn.invertY;for(let n of document.querySelectorAll("[data-lang]"))n.classList.toggle("on",n.dataset.lang===Ef())}Zf.addEventListener("input",()=>{Bn.sens=Number(Zf.value),Td(),Yc()});jf.addEventListener("change",()=>{Bn.smooth=jf.checked,Yc()});Kf.addEventListener("change",()=>{Bn.invertY=Kf.checked,Yc()});for(let n of document.querySelectorAll("[data-lang]"))n.addEventListener("click",e=>{e.stopPropagation(),eg(n.dataset.lang)});function eg(n){Tf(n),Bn.lang=n,Yc(),Td(),Af(),Oo(),dn(),ti(),Js(),Ji()}function Xo(n){Zc.classList.toggle("open",n),n&&$n&&document.exitPointerLock?.()}Se("gear").addEventListener("click",n=>{n.stopPropagation(),Xo(!Zc.classList.contains("open"))});Se("closeset").addEventListener("click",n=>{n.stopPropagation(),Xo(!1)});Zc.addEventListener("click",n=>n.stopPropagation());Td();document.addEventListener("pointerlockchange",()=>{$n=document.pointerLockElement===Qn.domElement,zo.classList.toggle("hidden",$n||bn.open),document.body.classList.toggle("paused",!$n),$n||(ji.clear(),Yt.l=Yt.r=!1,jc(!1),H.reeling=!1,Ye.panel&&Ia(),Oo(),zi())});document.addEventListener("mousemove",n=>{if(!$n)return;let e=Math.max(-180,Math.min(180,n.movementX)),t=Math.max(-180,Math.min(180,n.movementY));if(Ye.panel){Ye.my+=t,Math.abs(Ye.my)>38&&(Ye.row+=Math.sign(Ye.my),Ye.my=0,Js());return}let i=xS*Bn.sens;Cn.yaw-=e*i,Cn.pitch=Math.max(-1.5,Math.min(1.5,Cn.pitch-t*i*(Bn.invertY?-1:1)))});Qn.domElement.addEventListener("mousedown",n=>{if($n){if(Ye.panel){n.button===0&&Yf(Ye.panel==="craft"?"Enter":"KeyD"),n.button===2&&(Ye.panel==="craft"?Ia():Yf("KeyA"));return}n.button===0&&(Yt.l=!0,zc()),n.button===2&&(Yt.r=!0,ng())}});document.addEventListener("mouseup",n=>{n.button===0&&(Yt.l=!1,Ad()),n.button===2&&ig(),!Yt.l&&!Yt.r&&(H.reeling=!1)});document.addEventListener("contextmenu",n=>n.preventDefault());document.addEventListener("wheel",n=>{$n&&(Ye.panel?(Ye.row+=n.deltaY>0?1:-1,Js()):Ro(Xf()+(n.deltaY>0?1:-1)))},{passive:!0});document.addEventListener("keydown",n=>{if(["Space","Tab","ArrowUp","ArrowDown"].includes(n.code)&&n.preventDefault(),zt.on){JS();return}if(bn.open){bn.keys?bn.keys[n.code]?.():["Enter","Space","KeyF"].includes(n.code)&&Se("cardGo")?.click();return}if(n.code==="KeyP"){Xo(!Zc.classList.contains("open"));return}if($n){if(Ye.panel){(!n.repeat||/Arrow|Key[WS]/.test(n.code))&&Yf(n.code);return}ji.add(n.code),/^Digit[1-9]$/.test(n.code)&&Number(n.code.slice(5))<=Vo().length&&Ro(Number(n.code.slice(5))-1),n.code==="KeyQ"&&!n.repeat&&Ro(Xf()-1),n.code==="KeyE"&&!n.repeat&&Ro(Xf()+1),n.code==="KeyC"&&!n.repeat&&!vn&&Ed("craft"),n.code==="KeyM"&&!n.repeat&&Cd(),n.code==="KeyF"&&!n.repeat&&(Yt.l=!0,zc()),n.code==="KeyR"&&!n.repeat&&(Yt.r=!0,ng()),Ki&&n.code==="KeyT"&&(A.time+=30)}});document.addEventListener("keyup",n=>{ji.delete(n.code),n.code==="KeyF"&&(Yt.l=!1,Ad()),n.code==="KeyR"&&ig(),!Yt.l&&!Yt.r&&(H.reeling=!1)});var Wi=(...n)=>n.some(e=>ji.has(e)),_i=0,Co=0,Jf=!1;function tg(n,e){if(!n)return null;if(e==="nails"&&(n.type==="campfire"||n.type==="catcher"||n.type==="chest"))return n.data.nailed?{label:re("actNailed",{x:re("the_obj_"+n.type)}),run:null}:{label:re("actNail",{x:re("the_obj_"+n.type)}),run:()=>{n.data.nailed=!0,fe.nails--,A0(n),le.knock(),setTimeout(()=>le.knock(),120),et(K("nailed"),2.2),dn(),fn()}};if(n.type==="campfire"){let t=n.data.grill,i=t.findIndex(l=>l&&l.t>=Io[l.kind]);if(i>=0)return{label:re(t[i].kind==="fish"?"actTakeFish":"actTakeCup"),run:()=>yS(n,i)};let s=t.findIndex(l=>!l),r=t.find(l=>l),a=r?re("actCooking",{p:Math.floor(100*r.t/Io[r.kind])}):"",o=a?` \xB7 ${a}`:"";return e==="fish"&&s>=0?{label:re("actGrill")+o,run:()=>d0(n,s,"fish")}:e==="cup"&&s>=0?{label:re("actBoil")+o,run:()=>d0(n,s,"cup")}:r?{label:a,run:null}:{label:re("actFireIdle"),run:null}}return n.type==="catcher"?n.data.water>=1?e==="cup"?{label:re("actFillCup"),run:()=>{n.data.water-=1,fe.cup--,fe.cupWater++,le.drink(),dn(),fn()}}:{label:re("actDrinkCatcher"),run:()=>{n.data.water-=1,sg(30)}}:{label:re("actCatcherEmpty",{p:Math.floor(n.data.water*100)}),run:null}:n.type==="chest"?{label:re("actChest"),run:()=>Ed("chest",n)}:n.type==="rudder"?{label:re("actSteer"),run:()=>O0(n)}:null}function d0(n,e,t){fe[t]--,n.data.grill[e]={kind:t,t:0},Bc(n,e),le.sizzle(),dn(),fn(),A.flags.grilled||(A.flags.grilled=!0,et(K(t==="fish"?"grillTip":"boilTip"),2.4))}function yS(n,e){let t=n.data.grill[e];n.data.grill[e]=null,Bc(n,e),Pa(t.kind==="fish"?{cooked:1}:{cupWater:1}),le.pop()}function zc(){if(vn||!Pn)return;if(Rn){Go();return}let n=Ge.obj?tg(Ge.obj,ke):null;if(n&&n.run&&H.state==="held"){n.run(),_i=1,vi();return}let e=W0();if(e&&e.run&&H.state==="held"){e.run(),_i=1,vi();return}switch(ke){case"hook":H.state==="held"?(H.state="charging",H.charge=0):H.state==="water"&&(H.reeling=!0);break;case"spear":case"knife":MS();break;case"plank":rg();break;case"campfire":case"catcher":case"chest":$f(ke);break;case"fish":case"cooked":p0(ke);break;case"cupWater":case"bottle":vS(ke);break;case"coconut":p0("coconut");break;case"nails":et(K("hNails"),2.2),le.denied();break;case"sail":case"rudder":$f(ke);break;case"cup":et(K("cupHint"),2.2),le.denied();break}}function Ad(){H.state==="charging"&&jc(!0)}function ng(){Yt.r=!0,ke==="hook"&&H.state==="water"&&(H.reeling=!0),sn.t=0,sn.done=!1,sn.cell=null}function ig(){Yt.r=!1,sn.cell=null,sn.t=0,sn.done=!1}function p0(n){if(!(fe[n]>0))return;fe[n]--,le.eat(),_i=1;let e=A.stats;n==="cooked"?(e.food=Math.min(100,e.food+38),e.water=Math.min(100,e.water+4),et(K("ateCooked"))):n==="coconut"?(e.food=Math.min(100,e.food+16),e.water=Math.min(100,e.water+24),le.drink(),et(K("ateCoco"))):(e.food=Math.min(100,e.food+12),e.water=Math.max(0,e.water-5),et(K("ateRaw"),2.4)),dn(),fn(),Ji()}function sg(n){A.stats.water=Math.min(100,A.stats.water+n),le.drink(),et(K("drank")),Ji()}function vS(n){fe[n]>0&&(fe[n]--,n==="cupWater"&&fe.cup++,sg(n==="bottle"?35:40),_i=1,dn(),fn())}function MS(){Co>0||(Co=.4,Jf=!1,le.stab())}var Rd=new P,bS=new P;function SS(){let n=ke==="spear"?4.8:2.7,e=oi.degToRad(ke==="spear"?22:30);if(Je.getWorldDirection(hi),He.state!=="flee"){let a=[He.head(Rd).clone(),bS.set(He.pos.x,He.mesh.position.y+.3,He.pos.z).clone(),new P(He.pos.x,He.mesh.position.y+1,He.pos.z)];for(let o of a){let l=o.sub(Je.position),c=l.length();if(c<n+.6&&(hi.angleTo(l)<e||c<1.6)){wS();return}}}let t=null,i=1/0;for(let a of Ca){if(a.away>0)continue;let o=new P(a.x,a.y+.1,a.z).sub(Je.position),l=o.length();l<n+.3&&hi.angleTo(o)<e&&l<i&&(i=l,t=a)}if(t){t.away=12+Math.random()*10,fi(t.x,t.z,10,2),A.count.fish++,Pa({fish:1}),le.pop(),le.splash(.6),A.flags.spearFish||(A.flags.spearFish=!0,et(K("spearFish"),2.4));return}let s=Je.position.x+hi.x*n,r=Je.position.z+hi.z*n;hi.y<-.2&&!it.has(kt(Math.round(s),Math.round(r)))&&(fi(s,r,5,1.2),le.splash(.3))}function wS(){He.hit()&&(le.sharkHit(),fi(He.pos.x,He.pos.z,18,3.5),Ic(He.pos.x,He.mesh.position.y+.6,He.pos.z,14239567,6,2,.8),On=Math.max(On,.35),A.count.scared++,A.goals.scared||(A.goals.scared=!0),et(K("sharkFled"),2.4),A.flags.scaredOnce||(A.flags.scaredOnce=!0,mt("diary","dScared")),Ks(),vi())}function rg(){return vd(),Ge.place?(Zs(Ge.place[0],Ge.place[1]),fe.plank--,le.knock(),le.splash(.35),_i=1,A.flags.built=!0,dn(),fn(),Ks(),vi(),!0):(fe.plank||et(K("noPlanks")),!1)}function $f(n){return vd(),Ge.place?(Sa(n,Ge.place[0],Ge.place[1]),fe[n]--,le.knock(),_i=1,n==="campfire"&&!A.flags.fireTip&&(A.flags.fireTip=!0,mt("diary","dFire")),n==="sail"&&!A.flags.sailPlaced&&(A.flags.sailPlaced=!0,mt("diary",Yn("rudder")?"dRudderPlaced":"dSailPlaced")),n==="rudder"&&!A.flags.rudderPlaced&&(A.flags.rudderPlaced=!0,mt("diary",Yn("sail")?"dRudderPlaced":"dSailPlaced")),dn(),fn(),ti(),vi(),!0):(et(K("placeWhere")),le.denied(),!1)}function ES(n){let e=Se("ring"),i=Yt.r&&ke==="plank"&&!sn.done?Ge.remove:null;if(i&&(i[0]===0&&i[1]===0||Qt.has(kt(i[0],i[1])))&&(i=null),!i||it.size<=1){sn.done||(sn.t=0),sn.cell=null,e.style.opacity="0",_r.visible=!1;return}(!sn.cell||sn.cell[0]!==i[0]||sn.cell[1]!==i[1])&&(sn.cell=i,sn.t=0),sn.t+=n;let s=Math.min(1,sn.t/aS);e.style.opacity="1",e.querySelector(".fg").style.strokeDashoffset=String(113.1*(1-s)),_r.visible=!0,_r.position.set(i[0],Do,i[1]),_r.material.opacity=.5+.5*s,s>=1&&(E0(i[0],i[1]),fe.plank++,le.knock(),_i=1,dn(),fn(),sn.done=!0,sn.cell=null,e.style.opacity="0",_r.visible=!1)}function jc(n){if(H.state!=="charging")return;if(!n){H.state="held";return}let e=Math.max(.15,H.charge);Je.updateMatrixWorld(!0),Hc.getWorldPosition(H.pos);let t=yn??q0();if(t){let i=Math.hypot(t.x-H.pos.x,t.z-H.pos.z),s=oi.clamp(.45+i*.035,.5,1.5),r=t.slow?.25:1,a=t.x+Uo.x*s*r,o=t.z+Uo.z*s*r;H.vel.set((a-H.pos.x)/s,(0-H.pos.y)/s+6*s,(o-H.pos.z)/s),H.aimed=t}else{let i=Math.min(1.2,k.pitch+.4),s=new P(-Math.sin(k.yaw)*Math.cos(i),Math.sin(i),-Math.cos(k.yaw)*Math.cos(i));H.vel.copy(s).multiplyScalar(6+14*e),H.aimed=null}H.state="flying",H.carry=[],H.fish=!1,H.biteT=1/0,Es.visible=!1,qi.visible=!0,Ts.visible=!0,le.whoosh(e),_i=1,fn()}var vn=null,Po=0,vc=0,Of=0;function TS(n){vn||(A.stats.hp-=n,Po=1,On=Math.max(On,.6),le.hurt(),Ji())}function AS(n){let e=A.stats;e.food=Math.max(0,e.food-n*ab),e.water=Math.max(0,e.water-n*ob*(k.inWater?.6:1)),e.food<=0&&(e.hp-=n*1),e.water<=0&&(e.hp-=n*1.3),e.food>40&&e.water>40&&e.hp<100&&(e.hp=Math.min(100,e.hp+n*.5)),vc-=n,vc<=0&&(e.water<20?(et(K("thirsty"),2),vc=25):e.food<20&&(et(K("hungry"),2),vc=25)),Of-=n,e.hp<30&&Of<=0&&(le.heartbeat(),Of=1.1),e.hp<=0&&!vn&&RS()}function RS(){Go(!0),vn={t:0,x:k.pos.x,z:k.pos.z},A.count.deaths++,jc(!1),H.reeling=!1,Ye.panel&&Ia(),Se("death").classList.add("show"),Se("deathTxt").textContent=K("deathTxt"),le.hurt()}function CS(){let n={};for(let[i,s]of Object.entries(fe))i!=="hook"&&s>0&&(n[i]=s,fe[i]=0);let e=Mn.find(i=>i.type==="lost");if(e){for(let[i,s]of Object.entries(e.items))n[i]=(n[i]||0)+s;js(e)}if(Object.keys(n).length){let i=vn.x-hn.x,s=vn.z-hn.z;Math.hypot(i,s)<.5&&(i=1,s=.3);let a=hn.half+3.5,o=Math.hypot(i,s);$t("lost",hn.x+i/o*a,hn.z+s/o*a,{items:n,life:lb,slow:!0,special:!0})}k.pos.set(0,rn+qt+.05,0),k.vel.set(0,0,0),k.onGround=!1,k.inWater=!1,k.waterT=0;let t=A.stats;t.hp=70,t.food=Math.max(t.food,45),t.water=Math.max(t.water,45),(He.state==="hunt"||He.state==="bite")&&(He.hit(),He.flash=0),vn=null,Se("death").classList.remove("show"),ke="hook",fn(),dn(),Ji(),ti(),mt("diary",Object.keys(n).length?"dRespawn":"dRespawnEmpty"),zi()}function PS(n){let e=A.rain;A.time>=e.next&&e.until<A.time&&(e.until=A.time+40+Math.random()*20,e.next=e.until+150+Math.random()*110,A.flags.rain1?et(K("rainStarts"),2):(A.flags.rain1=!0,mt("diary","dRain")));let t=Math.max(A.time<e.until?1:0,un>.3?2*un:0);ci+=(t-ci)*Math.min(1,n/4),e.k=ci,Om(Math.min(1.8,ci)),S0.userData.update(n,Je.position,ci);for(let i of Qt.values())i.type==="catcher"&&(ci>.3&&(i.data.water=Math.min(4,i.data.water+n/9*ci)),jm(i.mesh,i.data.water/4))}function IS(n){let e=A.ch2,t=e.wind,i=Yn("sail"),s=Yn("rudder"),r=Wc(pe.h,t.yaw),a=Math.max(0,Math.cos(r))*.7+.3;if(i){let o=Math.min(1,a*t.s)*(.85+.15*Math.sin(Te*2.3))*(1+un*.2*Math.sin(Te*11));_f(i.mesh,e.level,o,oi.clamp(r*.45,-.8,.8),t.yaw-pe.h,Te),i.mesh.rotation.z=Math.sin(Te*1.3)*.02*(1+un*3),i.mesh.rotation.x=Math.sin(Te*1.1+1)*.015*(1+un*3)}if(s&&(s.mesh.userData.pivot.rotation.y=-Ao.turn*.45),k.onLand&&!A.flags.chapter2Done){let o=pa(k.pos.x,k.pos.z,dd);Gf(o.x,o.z)==="island"&&lg()}}var ui={marks:null,mapOpen:!1},kS=[["cN",0],["cE",90],["cS",180],["cW",270]];function DS(){let n=Se("compass").querySelector(".strip");n.replaceChildren(),ui.marks=[];for(let t=0;t<360;t+=15){let i=kS.find(r=>r[1]===t),s=Ee("span",i?"card":t%45?"tick":"tick big",i?K(i[0]):"");s.dataset.deg=String(t),n.appendChild(s),ui.marks.push(s)}let e=Ee("span","isle");e.append(xi("map")),n.appendChild(e),ui.isle=e}function LS(n){let e=A.ch2;if(Fm(e?.2+e.v/b0*.6+un*1.7:0),!e)return;ui.marks||DS();let t=k.yaw+pe.h,i=Se("compass").clientWidth||360,s=i/2.2,r=(d,g)=>{let x=Wc(t,g),m=i/2-x*s;d.style.transform=`translateX(${m.toFixed(1)}px)`,d.style.opacity=Math.abs(x)<1.05?"1":"0"};for(let d of ui.marks)r(d,-+d.dataset.deg*Math.PI/180);r(ui.isle,Math.atan2(-(Ht.x-pe.x),-(Ht.z-pe.z)));let a=e.wind,o=Se("windbox");o.querySelector(".arrow").style.transform=`rotate(${(-(a.yaw-t)*180/Math.PI).toFixed(1)}deg)`;let l=Math.round(e.v*1.94*10)/10,c=l>.05?`${K("wind")} \xB7 ${K("speed")} ${K("knots",{v:l.toFixed(1)})}`:K("wind"),h=o.querySelector(".lbl");h.textContent!==c&&(h.textContent=c),o.querySelector(".fill").style.width=`${Math.round(Math.min(1,a.s/1.6)*100)}%`,o.classList.toggle("sailing",!!Rn||e.v>.3);let f=Se("bar_pet"),u=e.pet.state==="raft";f.style.display=u?"":"none",u&&(f.dataset.kind!==e.pet.kind&&(f.dataset.kind=e.pet.kind,f.querySelector("img").src=_c(e.pet.kind)),f.querySelector(".track i").style.width=`${Math.round(e.pet.food)}%`,f.classList.toggle("low",e.pet.food<30)),ui.mapOpen&&ag()}function ag(){let n=A.ch2,e=[];for(let t of n.wrecks)n.seen["w"+t.kind]&&e.push({kind:"wreck",x:t.x,z:t.z});n.bank&&n.seen.bank&&e.push({kind:"bank",x:n.bank.x,z:n.bank.z}),n.door&&n.seen.door&&n.pet.state!=="raft"&&e.push({kind:"door",x:n.door.x,z:n.door.z}),r0(Se("mapc"),{tr:K,isle:{x:Ht.x,z:Ht.z,yaw:yi},landAt:oc,half:li,pos:{x:pe.x,z:pe.z,h:pe.h},trail:n.trail,campL:wo,pois:e,t:Te})}function Cd(n=!ui.mapOpen){A.ch2&&(ui.mapOpen=n,Se("mapbox").classList.toggle("open",n),n&&(ys(Se("mapbox").querySelector(".foot"),re("mapClose")),ag()),le.pop())}function US(n){let e=A.flags,t=Oc();if(A.chapter===2){!e.night3&&t>=2.74&&(e.night3=!0,mt("diary","dNight3"));return}if(e.radio&&!e.fin&&A.time>(e.radioAt||0)+14&&(e.fin=!0,mt("diary","dFin")),!e.dusk1&&t>=.6&&(e.dusk1=!0,mt("diary","dDusk")),!e.night1&&t>=.74&&(e.night1=!0,mt("diary","dNight")),!e.morning2&&t>=1.04&&(e.morning2=!0,mt("radio","rMorning"),mt("diary","dMorning")),!A.goals.survive&&t>=v0&&(Ks(),mt("diary","dSurvived")),A.goals.survive&&bd.every(i=>A.goals[i])&&!e.sailOut&&!e.chapterDone){e.sailOut=!0;let i=Math.atan2(-.3,-1);$t("sail",hn.x+Math.cos(i)*16,hn.z+Math.sin(i)*16,{special:!0,slow:!0}),le.goal(),mt("diary","dSail"),ti()}e.sailOut&&!e.chapterDone&&!Mn.some(i=>i.type==="sail")&&!H.carry.some(i=>i.type==="sail")&&$t("sail",hn.x-14,hn.z-4,{special:!0,slow:!0}),e.radio&&!e.sharkSeen&&A.time>(e.radioAt||0)+6&&(e.sharkSeen=!0,le.sharkPulse(2))}var bn={open:!1,kind:null,keys:null};function Fo(){bn.open=!1,bn.kind=null,bn.keys=null,Se("card").classList.remove("show","choice"),zo.classList.toggle("hidden",$n),!$n&&Pn&&qc()}function Pd(n,e,t){bn.open=!0,bn.kind=n,bn.keys=t||null,Ta=0,Se("toast").classList.remove("show");let i=Se("card");i.querySelector(".inner").replaceChildren(...e),i.classList.toggle("choice",n==="choice"),i.classList.add("show"),$n&&!Ki&&document.exitPointerLock?.()}function og(n){let e=Ee("ul","stats");for(let[t,i]of n){let s=Ee("li");s.append(Ee("span","",t),Ee("b","",i)),e.appendChild(s)}return e}function Id(){A.flags.chapterDone=!0,Se("radio").classList.remove("show"),As.length=0,tn=null,le.jingle();let n=[[K("stDays"),String(Math.min(Ra(),9))],[K("stRaft"),String(it.size)],[K("stFish"),String(A.count.fish)],[K("stScared"),String(A.count.scared)],[K("stDeaths"),String(A.count.deaths)]],e=Ee("div","teaser");e.append(Ee("b","",K("teaserHead")),Ee("p","",K("teaserTxt")));let t=Ee("button","btn",K("cardGo"));t.id="cardGo";let i=Ee("button","btn ghost",K("newGame"));t.addEventListener("click",r=>{r.stopPropagation(),Fo(),kd(!0)}),i.addEventListener("click",r=>{r.stopPropagation(),Fo(),Er(!0)});let s=Ee("div","btns");s.append(t,i),Pd("ch1",[Ee("small","",K("cardKicker")),Ee("h1","",K("cardTitle")),Ee("p","lead",K("cardLead")),og(n),e,s]),zi()}function NS(){if(A.flags.chapter2Done)return;A.flags.chapter2Done=!0,A.goals.island=!0,Go(!0),Se("radio").classList.remove("show"),As.length=0,tn=null,le.jingle();let n=A.ch2,e=n.pet.state==="raft"?n.pet.kind:null,t=[[K("stDays"),String(Math.min(Ra(),9))],[K("stDist"),String(Math.round(n.dist))],[K("stFish"),String(A.count.fish)],[K("stCrew"),e?K(e==="dog"?"crewDog":"crewCat"):K("crewNone")],[K("stDeaths"),String(A.count.deaths)]],i=Ee("div","teaser");i.append(Ee("b","",K("teaserHead2")),Ee("p","",K("teaserTxt2")));let s=Ee("button","btn",K("cardGo2"));s.id="cardGo";let r=Ee("button","btn ghost",K("newGame"));s.addEventListener("click",o=>{o.stopPropagation(),Fo()}),r.addEventListener("click",o=>{o.stopPropagation(),Fo(),Er(!0)});let a=Ee("div","btns");a.append(s,r),Pd("ch2",[Ee("small","",K("cardKicker")),Ee("h1","",K("cardTitle2")),Ee("p","lead",K("cardLead2")),og(t),i,a]),ti(),zi()}function lg(){A.flags.chapter2Done||NS()}var Gs=0;function zS(){Gs=0;let n=[["dog","choiceDog"],["cat","choiceCat"]],e=Ee("div","choices"),t=n.map(([a,o],l)=>{let c=Ee("button","pick"+(l===Gs?" sel":""));c.dataset.kind=a;let h=xi(a);return c.append(h,Ee("b","",K(o)),Ee("kbd","",String(l+1))),c.addEventListener("click",f=>{f.stopPropagation(),bs(a)}),e.appendChild(c),c}),i=()=>t.forEach((a,o)=>a.classList.toggle("sel",o===Gs)),s=Ee("p","foot");ys(s,re("choiceKeys"));let r=a=>{Gs=(Gs+a+2)%2,i()};Pd("choice",[Ee("small","",K("choiceKicker")),Ee("h1","",K("choiceTitle")),Ee("p","lead",K("choiceLead")),e,s],{Digit1:()=>bs("dog"),Digit2:()=>bs("cat"),Numpad1:()=>bs("dog"),Numpad2:()=>bs("cat"),ArrowLeft:()=>r(-1),ArrowRight:()=>r(1),KeyA:()=>r(-1),KeyD:()=>r(1),KeyQ:()=>r(-1),KeyE:()=>r(1),Enter:()=>bs(n[Gs][0]),Space:()=>bs(n[Gs][0]),KeyF:()=>bs(n[Gs][0])}),le.pop()}function kd(n){A.chapter=2,A.ch2=Hf(),pe=A.ch2.frame,Ss(),A.flags.map=!0,fe.cloth||(fe.cloth=1),A.time=Math.max(A.time,(cb-Ho)*Bo),A.rain.until=-1,A.rain.next=A.time+200,ci=0;for(let t of[...Mn])t.type!=="lost"&&js(t);Ui.visible=!1;for(let t of["sail","rudder","pet","storm","island"])A.goals[t]=!1;F0(),document.body.classList.add("ch2"),fn(),dn(),ti(),Ji(),Sr();let e=()=>{mt("diary","dCh2Start"),mt("radio","rCh2"),mt("diary","dMapLook")};n?ug(["intro2_1","intro2_2","intro2_3"],e):e(),zi()}function FS(n,e){if(k.onGround&&!k.onLand&&(k.pos.y+=rn-e),Rn){k.pos.x=Rn.x,k.pos.z=Rn.z+.08,k.pos.y=rn+qt,k.vel.set(0,0,0),k.onGround=!0,k.inWater=!1,k.onLand=!1,Qt.has(kt(Rn.x,Rn.z))||Go(!0);return}let t=Ye.panel||vn,i=t?0:(Wi("KeyW","ArrowUp")?1:0)-(Wi("KeyS","ArrowDown")?1:0),s=t?0:(Wi("KeyD","ArrowRight")?1:0)-(Wi("KeyA","ArrowLeft")?1:0),r=-Math.sin(k.yaw),a=-Math.cos(k.yaw),o=r*i+Math.cos(k.yaw)*s,l=a*i-Math.sin(k.yaw)*s,c=Math.hypot(o,l)||1,h=Tt(k.pos.x,k.pos.z,Te);k.inWater=!k.onGround&&k.pos.y<h-.35,k.waterT=k.inWater?k.waterT+n:0;let f=k.inWater?2.3:3.9,u=k.onGround?14:k.inWater?5:4;k.vel.x+=(o/c*f*(i||s?1:0)-k.vel.x)*Math.min(1,u*n),k.vel.z+=(l/c*f*(i||s?1:0)-k.vel.z)*Math.min(1,u*n);let d=!t&&Wi("Space");if(k.inWater){let D=h-1.3;k.vel.y+=(D-k.pos.y)*9*n-k.vel.y*2.5*n,d&&(k.vel.y+=9*n)}else k.vel.y-=20*n,k.onGround&&d&&(k.vel.y=6.4,k.onGround=!1);k.wall&&(i>0||d)&&!k.onGround&&k.pos.y<rn+qt+.05&&k.pos.y>rn+qt-2.4&&(k.vel.y=4.2);let g=k.pos.y>h-.2;k.wall=!1;let x=(D,R)=>{let C=va(D,k.pos.y,R);return C===null?!0:k.onGround&&C-k.pos.y<.52&&C-k.pos.y>0&&va(D,C+.001,R)===null?(k.pos.y=C,!0):!1},m=k.pos.x+k.vel.x*n;x(m,k.pos.z)?k.pos.x=m:(k.vel.x=0,k.wall=!0);let p=k.pos.z+k.vel.z*n;x(k.pos.x,p)?k.pos.z=p:(k.vel.z=0,k.wall=!0);let w=k.pos.y+k.vel.y*n,v=va(k.pos.x,w,k.pos.z);v===null?(k.pos.y=w,k.onGround=!1):k.vel.y<=0&&k.pos.y>=v-.45?(k.pos.y=v,k.vel.y=0,k.onGround=!0):k.vel.y=Math.min(0,k.vel.y),k.onGround&&va(k.pos.x,k.pos.y+.001,k.pos.z)!==null&&(k.pos.y=va(k.pos.x,k.pos.y,k.pos.z)),k.onGround&&va(k.pos.x,k.pos.y-.06,k.pos.z)===null&&(k.onGround=!1),k.onGround&&(k.onLand=So==="land"),k.inWater&&(k.onLand=!1),g&&k.pos.y<h-.2&&k.vel.y<-2&&(le.splash(1.2),fi(k.pos.x,k.pos.z,14,3),et(He.state==="flee"?K("splashSafe"):K("splashShark"),2.4),He.state!=="flee"&&le.sharkPulse(3)),(i||s)&&(k.onGround||k.inWater)&&(k.walkT+=n*(k.inWater?5:9),k.stepT-=n,k.stepT<=0&&k.onGround&&(le.step(),k.stepT=.42)),k.onLand||(k.pos.x=oi.clamp(k.pos.x,-60,60),k.pos.z=oi.clamp(k.pos.z,-60,60))}var Bf=0;function OS(n){let e=new P;if(Je.updateMatrixWorld(!0),H.state==="water"&&(Yt.l||Yt.r)&&ke==="hook"&&(H.reeling=!0),(A.flags.rod&&ke==="hook"?ud:Hc).getWorldPosition(e),H.state==="charging"&&(H.charge=Math.min(1,H.charge+n/1.1)),H.state==="flying"){H.vel.y-=12*n,H.pos.addScaledVector(H.vel,n);let t=Tt(H.pos.x,H.pos.z,Te),i=it.has(kt(Math.round(H.pos.x),Math.round(H.pos.z)))&&H.pos.y<rn+qt+.05;if(H.pos.y<t||i){H.state="water",i?le.knock():(le.splash(.7),fi(H.pos.x,H.pos.z,6,1.4));let s=!i&&BS(H.pos.x,H.pos.z)>2.2,r=A.flags.rod;H.biteT=s&&(id.alwaysBite||r||Math.random()<.7)?id.alwaysBite?1.2:r?1+Math.random()*1.6:2+Math.random()*3.5:1/0}qi.rotation.set(-Math.atan2(H.vel.y,Math.hypot(H.vel.x,H.vel.z)),Math.atan2(H.vel.x,H.vel.z),0)}if(H.state==="water"){let t=Tt(H.pos.x,H.pos.z,Te);if(H.pos.y=t+.02,(H.carry.length||H.reeling)&&(H.biteT=H.fish?H.biteT:1/0),!H.fish&&H.biteT<1/0&&(H.biteT-=n,H.biteT<1&&(H.pos.y-=Math.max(0,Math.sin(H.biteT*18))*.12),H.biteT<=0&&(H.fish=!0,Es.visible=!0,le.splash(.6),le.pop(),fi(H.pos.x,H.pos.z,8,1.6),et(K("fishBite"),2))),H.reeling){wa.set(k.pos.x-H.pos.x,0,k.pos.z-H.pos.z);let s=wa.length();H.pos.addScaledVector(wa.normalize(),Math.min(s,(A.flags.rod?9:6.5)*n)),Bf-=n,Bf<=0&&(le.reel(),Bf=.14)}else H.pos.addScaledVector(Uo,n*.4*cg());if(Math.hypot(H.pos.x-k.pos.x,H.pos.z-k.pos.z)>42&&(H.reeling=!0),qi.rotation.set(.3*Math.sin(Te*2),qi.rotation.y,.2*Math.sin(Te*1.6)),H.fish&&(Es.rotation.y=Math.sin(Te*14)*.5),!H.fish)for(let s of Mn)!s.caught&&Math.hypot(s.x-H.pos.x,s.z-H.pos.z)<cS*(s.type==="sail"||s.type==="wreck"?1.3:1)&&(s.caught=!0,s.off.set(s.x-H.pos.x,0,s.z-H.pos.z).multiplyScalar(.5),H.carry.push(s),le.pop());let i=it.has(kt(Math.round(H.pos.x),Math.round(H.pos.z)));(Math.hypot(k.pos.x-H.pos.x,k.pos.z-H.pos.z)<1.4||i&&H.reeling)&&VS()}for(let t of H.carry)t.x=H.pos.x+t.off.x,t.z=H.pos.z+t.off.z;if(qi.position.copy(H.pos),H.state==="flying"||H.state==="water"){let t=e.distanceTo(H.pos),i=H.state==="flying"?.05*t:H.reeling?.02*t:.12*t;Ab(e,H.pos,i)}}function BS(n,e){let t=Math.max(Ut.minX-n,0,n-Ut.maxX),i=Math.max(Ut.minZ-e,0,e-Ut.maxZ);return Math.hypot(t,i)}var HS={plank:{plank:1},leaf:{leaf:1},scrap:{scrap:1}};function VS(){let n={},e=!1,t=i=>{for(let[s,r]of Object.entries(i))n[s]=(n[s]||0)+r};for(let i of H.carry)if(js(i),A.count.caught++,i.type==="barrel")t(Db());else if(i.type==="crate")t({plank:2,rope:1,bottle:1}),A.flags.radio||GS();else if(i.type==="lost")t(i.items),mt("diary","dGotBarrel");else if(i.type==="sail")e=!0;else if(i.type==="wreck"){let s=A.ch2?.wrecks.find(r=>r.kind===i.loot);s&&(s.looted=!0),i.loot==="A"?(t({nails:6,scrap:2,plank:2,rope:1}),A.flags.rod||(A.flags.rod=!0,setTimeout(()=>{et(K("gotRod"),2.8),mt("diary","dRod")},900))):t({nails:4,plank:3,rope:2,scrap:2,bottle:1})}else i.type==="obj"?(t({[i.objType]:1}),i.objType==="chest"&&i.objData?.items&&t(i.objData.items)):t(HS[i.type]);H.fish&&(t({fish:1}),A.count.fish++),Object.keys(n).length&&(le.pop(),setTimeout(()=>le.pop(),90),Pa(n)),H.carry=[],H.state="held",H.reeling=!1,H.fish=!1,H.biteT=1/0,Es.visible=!1,qi.visible=!1,Ts.visible=!1,fn(),dn(),ti(),e&&(mt("diary","dMap"),Id()),vi()}function GS(){A.flags.radio=!0,A.flags.radioAt=A.time,mt("radio","rCrash"),mt("diary","dGoal"),ti()}var cg=()=>A.chapter===2?.06:1,Mc=["plank","plank","plank","leaf","leaf","scrap","barrel"];function WS(n){vs-=n;let e=Mn.filter(t=>!t.caught&&!t.special).length;if(A.chapter===2){let t=Yn("sail")&&Yn("rudder");if(vs<=0&&!t&&e<7){let i=Math.random()*Math.PI*2,s=13+Math.random()*9;$t(Mc[Math.floor(Math.random()*Mc.length)],hn.x+Math.cos(i)*s,hn.z+Math.sin(i)*s),vs=5+Math.random()*3}else vs<=0&&t&&A.ch2.v>1&&e<4?($t(Mc[Math.floor(Math.random()*Mc.length)],hn.x+(Math.random()-.5)*24,hn.z-45-Math.random()*15),vs=18+Math.random()*14):vs<=0&&(vs=3)}else vs<=0&&e<11&&A.flags.radio&&($t(l0[Math.floor(Math.random()*l0.length)],-38-Math.random()*6,-16+Math.random()*26),vs=2.6+Math.random()*2.2);yr.visible=!1;for(let t=Mn.length-1;t>=0;t--){let i=Mn[t],s=(i.slow?.22:1)*cg();i.caught||(i.x+=Uo.x*n*s,i.z+=Uo.z*n*s+Math.sin(Te*.3+i.yaw)*.05*n,i.yaw+=i.spin*n),!i.caught&&i.x>Ut.minX-.6&&i.x<Ut.maxX+.6&&i.z>Ut.minZ-.6&&i.z<Ut.maxZ+.6&&(i.z+=(i.z<(Ut.minZ+Ut.maxZ)/2?-1:1)*1.2*n);let r=Tt(i.x,i.z,Te),a=Tt(i.x+.5,i.z,Te)-Tt(i.x-.5,i.z,Te),o=Tt(i.x,i.z+.5,Te)-Tt(i.x,i.z-.5,Te),l=i.sink;if(i.type==="lost"&&!i.caught&&(i.life-=n,i.life<20&&(l+=(20-i.life)*.05),i.life<=0)){js(i),et(K("barrelSank"),2.4);continue}i.mesh.position.set(i.x,r-l,i.z),i.type==="leaf"?i.mesh.rotation.set(-Math.PI/2+o*.6,0,i.yaw):i.mesh.rotation.set(o*.8,i.yaw,-a*.8),i.special&&!i.caught&&!yr.visible&&i!==yn&&(yr.visible=!0,yr.position.set(i.x,r+2.2+Math.sin(Te*3)*.2,i.z),yr.rotation.y=Te*2),(A.chapter===2?!i.special&&Math.hypot(i.x,i.z)>160:i.x>45)&&js(i)}if(Ui.visible){Gi.age+=n,Gi.x+=.12*n;let t=-.6-Math.max(0,Gi.age-40)*.05;Ui.position.set(Gi.x,Tt(Gi.x,Gi.z,Te)*.5+t,Gi.z),Ui.rotation.set(.1+Math.sin(Te*.5)*.03,.98,.32+Math.sin(Te*.4)*.02),t<-6&&(Ui.visible=!1)}}var m0="";function XS(){let n="",e=Ge.obj?tg(Ge.obj,ke):null,t=e?null:W0();if(vn||!Pn)n="";else if(Rn)n=Yn("sail")?re("hSteer"):re("hSteerNoSail");else if((He.state==="bite"||He.state==="hunt")&&ke!=="spear"&&ke!=="knife"&&H.state==="held")n=fe.spear||fe.knife?re("hSwitchWeapon"):re("hNoWeapon");else if(e&&H.state==="held")n=e.run?re("clickDo",{a:e.label}):e.label;else if(t&&H.state==="held")n=re("clickDo",{a:t.label});else if(ke==="hook"){let i=yn?re("the_"+(yn.type==="obj"?"obj_"+yn.objType:yn.type)):"";H.state==="charging"?n=yn?re("hReleaseTo",{x:i}):re("hRelease"):H.state==="held"?n=yn?re("hHookTo",{x:i}):A.count.caught<3?re("hAim"):"":H.state==="flying"?n="":H.fish?n=re("hFishOn"):H.reeling?n=H.carry.length?re("hReeling",{n:H.carry.length}):re("hReelingEmpty"):H.biteT<1/0?n=re("hWait"):n=H.carry.length?re("hGotSome"):re("hReel")}else ke==="plank"?Yt.r&&sn.cell?n=re("hRemoving"):Ge.place?n=A.flags.built?"":re("hPlace"):n=re("hLookPlus"):Lo.has(ke)?n=Ge.place?ke==="rudder"?re("hPlaceRudder"):re("hPlaceObj",{x:wr(ke)}):ke==="rudder"?re("hLookBack"):re("hLookCell"):ke==="coconut"?n=re("hEatCoco"):ke==="nails"?n=re("hNails"):ke==="spear"||ke==="knife"?n=qS()?re("hStabShark"):YS()?re("hStabFish"):"":ke==="fish"?n=re("hEatRaw"):ke==="cooked"?n=re("hEat"):ke==="cupWater"||ke==="bottle"?n=re("hDrink"):ke==="cup"&&(n=re("cupHint"));n!==m0&&(m0=n,ys(Se("reelhint"),n)),Se("reelhint").style.opacity=n?"1":"0"}function qS(){return He.state!=="flee"&&He.head(Rd).distanceTo(Je.position)<(ke==="spear"?5.3:3.3)}function YS(){return Je.getWorldDirection(hi),Ca.some(n=>n.away<=0&&gi.set(n.x,n.y,n.z).sub(Je.position).length()<5&&hi.angleTo(gi)<.4)}function ZS(){let n=Se("sharkarrow");if(!(Pn&&(He.state==="approach"||He.state==="bite"||He.state==="hunt"))){n.style.opacity="0";return}let t=He.head(Rd).clone().project(Je),i=t.z<1&&Math.abs(t.x)<.85&&Math.abs(t.y)<.85,s=He.pos.x-k.pos.x,r=He.pos.z-k.pos.z,a=Math.atan2(s,r)-Math.atan2(-Math.sin(k.yaw),-Math.cos(k.yaw));n.style.opacity=i?"0":"1";let o=Math.min(innerWidth,innerHeight)*.3;n.style.transform=`translate(${-Math.sin(a)*o}px, ${-Math.cos(a)*o}px) rotate(${-a}rad)`}var g0=performance.now(),x0=new P,zt={on:!1,t:0};function Qf(n){let e=Math.min(Ki?.3:.1,(n-g0)/1e3);if(g0=n,_0){requestAnimationFrame(Qf);return}if(zt.on&&fg(),Pn&&($n||Ki)&&!bn.open&&!(zt.on&&zt.t<6.4))for(;e>1e-4;){let i=Math.min(e,.03333333333333333);td(i),e-=i}Qn.render(ut,Je),requestAnimationFrame(Qf)}var ed=0,Aa=-1;function td(n){Te+=n,!vn&&!bn.open&&(A.time+=n),gr.t=Te,A.ch2&&(qb(n),Vb(n)),Sr();let e=rn;if(rn=Tt(0,0,Te)*.9,Ft.position.y=rn,Ft.rotation.z=(Tt(1.5,0,Te)-Tt(-1.5,0,Te))*.12,Ft.rotation.x=-(Tt(0,1.5,Te)-Tt(0,-1.5,Te))*.12,FS(n,e),Bn.smooth){let u=1-Math.exp(-n*24);k.yaw+=(Cn.yaw-k.yaw)*u,k.pitch+=(Cn.pitch-k.pitch)*u}else k.yaw=Cn.yaw,k.pitch=Cn.pitch;On=Math.max(0,On-n*1.6);let t=On*On*.08;Je.position.set(k.pos.x+(Math.random()-.5)*t,k.pos.y+bb+(k.onGround?Math.sin(k.walkT*2)*.03:0)+(Math.random()-.5)*t,k.pos.z),Je.rotation.set(k.pitch,k.yaw,Ft.rotation.z*.5+Math.sin(Te*.8)*.004);let i=H.state==="charging"?H.charge:0;_i=Math.max(0,_i-n*4);let s=0;if(Co>0){Co-=n;let u=1-Co/.4;s=Math.sin(Math.min(1,u)*Math.PI),!Jf&&u>.35&&(Jf=!0,SS())}Zi.position.set(.3+Math.sin(k.walkT)*.01,-.3+Math.abs(Math.cos(k.walkT))*.01-i*.04+Math.sin(Te*1.3)*.003+s*.06,-.5+i*.12-_i*.1-s*(ke==="spear"?.75:.35)),Zi.rotation.set(i*.6-_i*.5-s*.15,.08-s*.08,0),Hc.position.set(.03,.16,-.15),Zi.visible=Pn&&!Rn,OS(n),WS(n),U0(n),Cb(n),gr.radius=hn.half,gr.swimmer=k.inWater&&k.waterT>.6&&!vn?k.pos:null;let r=oe.night>.5?1:0;He.state==="circle"&&(He.biteT-=n*(.6*r+1.2*un)),gr.aggro=1+.2*r+.25*un,He.update(n,gr),A.ch2&&(jb(n),Bb(n),Xb(n),IS(n),zb(n));for(let u of it.values()){let d=u.userData;d.shake>0&&(d.shake=Math.max(0,d.shake-n*2.2),u.position.x=d.cell[0]+(Math.random()-.5)*.1*d.shake,u.position.z=d.cell[1]+(Math.random()-.5)*.1*d.shake,u.position.y=Do+(Math.random()-.5)*.06*d.shake)}let a=null;for(let u of Qt.values())u.type==="campfire"&&(Zm(u.mesh,Te,n,Math.max(oe.night,un*.6)),a=a||u,u.data.grill.forEach((d,g)=>{if(!d)return;let x=d.t>=Io[d.kind];d.t+=n,!x&&d.t>=Io[d.kind]&&(Bc(u,g),le.sizzle(),le.pop(),d.kind==="fish"?(A.count.cooked++,A.goals.cooked||(A.goals.cooked=!0),Ks(),et(K("fishDone"),2)):et(K("cupDone"),2))}),Math.random()<n*3&&u.mesh.getWorldPosition(x0).distanceTo(Je.position)<8&&le.crackle());a?(a.mesh.getWorldPosition(bo.position),bo.position.y+=.6,bo.intensity=(1.2+oe.night*5)*(.85+.15*Math.sin(Te*13)+.1*Math.sin(Te*29))):bo.intensity=0,PS(n),vd();let o=(ke==="plank"||Lo.has(ke))&&fe[ke]>0;if(rS(o&&!Yt.r&&!Ge.obj),Ys.visible=o&&!!Ge.place&&!Yt.r&&!Ge.obj,Ys.visible){let u=Lo.has(ke);Ys.scale.set(u?.8:1,u?.8:1,u?.8:1),Ys.position.set(Ge.place[0],u?qt+.4:Do,Ge.place[1]),G0.material.opacity=.26+Math.sin(Te*5)*.08}ES(n),yn=q0(),hS(),vn?(vn.t+=n,vn.t>2.8&&CS()):AS(n),Po=Math.max(0,Po-n*1.5),Se("hurt").style.opacity=String(Math.max(Po,A.stats.hp<30?.25+.1*Math.sin(Te*5):0)),US(n),uS(n),ba.position.copy(Je.position),Mr.position.copy(Je.position).addScaledVector(oe.sunPos,800),Mr.lookAt(Je.position),ko.position.copy(Je.position).addScaledVector(oe.moonPos,800),ko.lookAt(Je.position),Ni.position.copy(x0.set(k.pos.x,0,k.pos.z)).addScaledVector(oe.sunDir,40),Ni.target.position.set(k.pos.x,0,k.pos.z);let l=A.ch2?A.ch2.v*.35:0;for(let u of Ac.children)u.position.x+=(1.4+Math.sin(pe.h)*l)*n,u.position.z+=Math.cos(pe.h)*l*n,u.position.x>420&&(u.position.x-=840),u.position.x<-420&&(u.position.x+=840),u.position.z>420&&(u.position.z-=840),u.position.z<-420&&(u.position.z+=840);let c=In.material.uniforms;c.uTime.value=Te;let h=Je.position.y<Tt(Je.position.x,Je.position.z,Te)-.02;c.uUnder.value=h?1:0,document.body.classList.toggle("under",h),h?(ut.fog.near=.5,ut.fog.far=22,ut.fog.color.copy(oe.deep).multiplyScalar(1.4),c.uFogNear.value=.5,c.uFogFar.value=22,c.uFogColor.value.copy(ut.fog.color)):(ut.fog.near=oe.fogNear,ut.fog.far=oe.fogFar,ut.fog.color.copy(oe.horizon),c.uFogNear.value=oe.fogNear,c.uFogFar.value=oe.fogFar,c.uFogColor.value.copy(oe.horizon));let f=Se("charge");if(f.style.opacity=i>0?"1":"0",f.firstElementChild.style.width=`${Math.round(i*100)}%`,XS(),ZS(),Ta>0&&(Ta-=n,Ta<=0&&Se("toast").classList.remove("show")),Ji(),Z0(),Math.floor(A.time)!==Math.floor(A.time-n)&&A.flags.radio){let u=Se("goal").children,d=Sd();for(let g=0;g<d.length&&g<u.length;g++){let x=Y0(d[g]);u[g].textContent!==x&&(u[g].textContent=x)}}LS(n),ed+=n,Aa>=0&&(Aa-=n,Aa<0&&zi()),ed>15&&zi()}function vi(){Aa<0&&(Aa=.5)}function jS(){let n=Mn.find(t=>t.type==="lost")||H.carry.find(t=>t.type==="lost"),e=Mn.filter(t=>t.type==="obj").map(t=>({type:t.objType,data:t.objData,...pa(t.x,t.z,{})}));return{v:y0,chapter:A.chapter,time:A.time,stats:A.stats,inv:fe,flags:A.flags,goals:A.goals,count:A.count,rain:{until:A.rain.until,next:A.rain.next},cells:[...it.values()].map(t=>t.userData.cell),objs:[...Qt.values()].map(t=>({type:t.type,x:t.x,z:t.z,data:t.data})),pos:[k.pos.x,k.pos.z],yaw:k.yaw,sel:ke,tail:Ui.visible?Gi:null,lost:n?{x:n.x,z:n.z,items:n.items,life:n.life}:null,shark:{biteT:He.biteT},ch2:A.ch2?{...A.ch2,frame:{...pe},floating:e}:null}}function zi(){if(ed=0,Aa=-1,!!Pn)try{localStorage.setItem(Tc,JSON.stringify(jS()))}catch{}}function KS(n){return!n||!Array.isArray(n.cells)?null:n.v===1?{...n,v:2,chapter:1,ch2:null,migratedFrom:1}:n.v===2?n:null}function Dd(){try{let n=localStorage.getItem(Tc);return!n&&!Ki&&(n=localStorage.getItem(rb)),KS(JSON.parse(n||"null"))}catch{return null}}function hg(){for(let n of[...it.values()])Ft.remove(n);it.clear();for(let n of Qt.values())Ft.remove(n.mesh,n.hit);Qt.clear();for(let n of[...Mn])js(n);H.carry=[],H.state="held",H.reeling=!1,H.fish=!1,H.biteT=1/0,qi.visible=Ts.visible=Es.visible=!1,As.length=0,tn=null,Se("radio").classList.remove("show"),vn=null,Se("death").classList.remove("show"),Ye.panel&&Ia(),bn.open=!1,bn.keys=null,Se("card").classList.remove("show","choice"),Object.assign(He,{state:"circle",biteT:60,flash:0,target:null,y:-.55}),He.pos.set(-8,0,5);for(let n of Ca)n.away=0;ci=0,zt.on=!1,Se("intro").classList.remove("show","fade"),Rn=null,Ao.turn=0,k.onLand=!1,ie.mesh&&ie.mesh.parent&&ie.mesh.parent.remove(ie.mesh),ie.mesh=null,ie.jump=null,ie.warned=!1,ie.warnT=0,Li&&(ei.remove(Li),Li=null),Jn&&(ei.remove(Jn),Jn=null);for(let n of kc)ei.remove(n);kc.length=0;for(let n of br)n.off&&Ft.remove(n.mesh);br.length=0,In.material.uniforms.uBank.value.set(1e5,1e5,4,3),pe={x:0,z:0,h:0},Ss(),un=0,Xi=0,ot.amp=1,In.material.uniforms.uAmp.value=1,cn&&(cn.visible=!1),qs.visible=!1,In.material.uniforms.uIsleC.value.set(1e5,1e5),ui.mapOpen&&Cd(!1),document.body.classList.remove("ch2")}function Er(n){hg(),A=rd(),fe=A.inv,ke="hook",Zs(0,0),k.pos.set(0,qt+rn,0),k.vel.set(0,0,0),Cn.yaw=k.yaw=.35,Cn.pitch=k.pitch=-.15,Object.assign(Gi,{x:10,z:-15,age:0}),Ui.visible=!0,$t("crate",-2.2,-6.5,{special:!0,slow:!0}),$t("plank",4,-8),$t("scrap",7,-11),$t("leaf",-7,-4),$t("plank",-10,-9),$t("scrap",12,-6),$t("leaf",3,6),$t("plank",-5,8),$t("barrel",-14,-2),Pn=!0,Zi.visible=!0,document.body.classList.remove("menu"),fn(),dn(),ti(),Ji(),Sr(),n?ug():mt("diary","dWake"),zi()}function Fc(n){Er(!1),As.length=0,tn=null;for(let e of[...Mn])js(e);for(let e=-1;e<=1;e++)for(let t=-1;t<=2;t++)(e||t)&&Zs(e,t);Sa("campfire",-1,-1),Sa("chest",1,-1),Sa("catcher",1,0),Object.assign(A.inv,{spear:1,knife:1,plank:7,rope:3,leaf:2,scrap:2,fish:2,cup:1,bottle:1}),Object.assign(A.flags,{radio:!0,radioAt:-100,fin:!0,sharkSeen:!0,built:!0,dusk1:!0,night1:!0,morning2:!0,firstApproach:!0,scaredOnce:!0,fireTip:!0,chapterDone:!0,sailOut:!0}),Object.assign(A.goals,{raft:!0,spear:!0,scared:!0,cooked:!0,survive:!0}),Object.assign(A.count,{fish:4,scared:1,cooked:2,caught:30,crafted:6}),A.time=(1.62-Ho)*Bo,Ui.visible=!1,kd(n)}function nd(n=Dd()){if(!n)return!1;try{hg(),A=rd(),Object.assign(A.stats,n.stats),Object.assign(A.inv,n.inv),Object.assign(A.flags,n.flags),Object.assign(A.goals,n.goals),Object.assign(A.count,n.count),Object.assign(A.rain,n.rain||{}),A.time=n.time||0,fe=A.inv,A.chapter=n.chapter===2&&n.ch2?2:1;for(let[s,r]of n.cells)Zs(s,r);it.has("0,0")||Zs(0,0);for(let s of n.objs||[])it.has(kt(s.x,s.z))&&Lo.has(s.type)&&Sa(s.type,s.x,s.z,s.data);if(n.tail&&A.chapter===1?(Object.assign(Gi,n.tail),Ui.visible=!0):Ui.visible=!1,A.chapter===2){let s=Object.assign(Hf(),n.ch2);s.pet=Object.assign(Hf().pet,n.ch2.pet||{}),s.storm=Object.assign({phase:"none",t:0,k:0},n.ch2.storm||{}),A.ch2=s,pe=s.frame,Ss(),un=s.storm.k||0,F0(),s.bank&&md();for(let r of s.wrecks)Dc(r),r.looted||Lc(r);s.door&&Gc(),s.pet.state==="raft"&&s.pet.kind&&(H0(s.pet.kind),Ft.add(ie.mesh),it.has(kt(Math.round(s.pet.x),Math.round(s.pet.z)))||(s.pet.x=0,s.pet.z=0));for(let r of s.floating||[]){let a=Ii(r.x,r.z,{});$t("obj",a.x,a.z,{objType:r.type,objData:r.data,slow:!0,special:!0})}delete s.floating}n.lost&&$t("lost",n.lost.x,n.lost.z,{items:n.lost.items,life:n.lost.life,slow:!0,special:!0}),A.flags.radio||$t("crate",-2.2,-6.5,{special:!0,slow:!0}),A.chapter===1&&A.flags.sailOut&&!A.flags.chapterDone&&$t("sail",-12,-4,{special:!0,slow:!0}),He.biteT=n.shark?.biteT??60;let[e,t]=n.pos||[0,0],i=it.has(kt(Math.round(e),Math.round(t)));return k.pos.set(i?e:0,qt+rn+.05,i?t:0),k.vel.set(0,0,0),Cn.yaw=k.yaw=n.yaw??.35,Cn.pitch=k.pitch=-.15,ke=n.sel||"hook",ci=A.time<A.rain.until?1:0,Pn=!0,Zi.visible=!0,document.body.classList.remove("menu"),fn(),dn(),ti(),Ji(),Sr(),mt("diary",A.chapter===2?"dWelcomeBack2":"dWelcomeBack",{d:Ra()}),A.chapter===1&&A.flags.chapterDone&&!Ki&&setTimeout(()=>{A.chapter===1&&!bn.open&&Id()},600),!0}catch(e){return console.warn("save could not be loaded, starting fresh",e&&e.message),!1}}window.addEventListener("pagehide",zi);document.addEventListener("visibilitychange",()=>{document.hidden&&zi()});function ug(n=["intro1","intro2","intro3"],e=()=>mt("diary","dWake")){zt.on=!0,zt.t=0,zt.start=performance.now(),zt.after=e,zt.crash=n[0]==="intro1";let t=Se("intro");t.classList.add("show"),t.classList.remove("fade"),t.querySelector(".lines").replaceChildren(...n.map((i,s)=>Ee("p",s===0&&!zt.crash?"title":"",K(i)))),Se("introSkip").textContent=K("introSkip"),zt.sounds=0}function fg(){zt.t=(performance.now()-zt.start)/1e3,Se("intro").querySelectorAll(".lines p").forEach((e,t)=>e.classList.toggle("on",zt.t>.4+t*2.1)),zt.sounds===0&&zt.t>2.4&&(zt.sounds=1,zt.crash?le.rumble():le.goal()),zt.t>6.3&&Se("intro").classList.add("fade"),zt.t>7.4&&(zt.on=!1,Se("intro").classList.remove("show"),zt.after?.())}function JS(){zt.t<6.3&&(zt.start=performance.now()-6300)}var Ec=!1;function Oo(){let n=Dd(),e=Se("btnContinue"),t=Se("btnNew");e.style.display=Pn||n?"":"none",e.textContent=Pn?K("resume"):K("continue"),t.textContent=Ec?K("newConfirm"):K("newGame"),t.classList.toggle("primary",!Pn&&!n),Se("menuSub").textContent=n&&!Pn?`${K(n.chapter===2?"menuSub2":"menuSub")} \xB7 ${K("menuSave",{d:Math.floor(Ho+(n.time||0)/Bo)+1})}`:K(A.chapter===2?"menuSub2":"menuSub")}Se("btnContinue").addEventListener("click",n=>{n.stopPropagation(),go(),!Pn&&!nd()&&(sd?Fc(!0):Er(!0)),qc()});Se("btnNew").addEventListener("click",n=>{if(n.stopPropagation(),go(),(Pn||Dd())&&!Ec){Ec=!0,Oo();return}Ec=!1,sd?Fc(!0):Er(!0),qc(),Oo()});zo.addEventListener("click",()=>{Pn&&qc()});window.addEventListener("resize",()=>{Je.aspect=window.innerWidth/window.innerHeight,Je.updateProjectionMatrix(),Qn.setSize(window.innerWidth,window.innerHeight)});var id={alwaysBite:!1};Zi.visible=!1;document.body.classList.add("menu");Af();for(let[n,e]of[["hp","heart"],["food","food"],["water","drop"]])Se("ic_"+n).src=_c(e);Se("sharkarrow").replaceChildren(xi("shark"));Zs(0,0);for(let[n,e]of[[1,0],[0,1],[-1,0],[1,1]])Zs(n,e);Ss();Sr();fn();dn();ti();Ji();Oo();Se("loading").remove();requestAnimationFrame(Qf);(function n(){Pn||(Te+=1/60,gr.t=Te,rn=Tt(0,0,Te)*.9,Ft.position.y=rn,k.pos.y=rn+qt,Je.position.set(-3.2,rn+2.4,4.6),Je.rotation.set(-.22,-.55,0),He.update(1/60,{...gr,swimmer:null,pickBlock:()=>null}),In.material.uniforms.uTime.value=Te,U0(1/60),_0||requestAnimationFrame(n))})();Ki&&(zo.classList.add("hidden"),vr.has("menu")||vr.has("continue")&&nd()||(sd?Fc(vr.has("intro")):Er(vr.has("intro"))),window.__p3d={P:k,hook:H,debris:Mn,cells:it,objs:Qt,keys:ji,shark:He,fishes:Ca,cfg:id,RECIPES:wd,get G(){return A},get inv(){return fe},look:(n,e)=>{k.yaw=Cn.yaw=n,k.pitch=Cn.pitch=e},fov:n=>{Je.fov=n,Je.updateProjectionMatrix()},hideItemName:()=>Se("itemname").classList.remove("show"),hints:n=>{Se("reelhint").style.visibility=n?"":"hidden"},forceLock:n=>{$n=n,zo.classList.toggle("hidden",!0),document.body.classList.toggle("paused",!n)},settings:Bn,showSettings:Xo,switchLang:eg,lang:Ef,mouseMove:(n,e)=>document.dispatchEvent(new MouseEvent("mousemove",{movementX:n,movementY:e})),markers:()=>(Je.updateMatrixWorld(!0),Ge.spots.map(n=>{let e=Ft.localToWorld(new P(n.x,n.y,n.z)).project(Je);return{x:n.x,z:n.z,sx:(e.x+1)/2*innerWidth,sy:(1-e.y)/2*innerHeight,visible:!!Ea.find(t=>t.visible&&t.position.x===n.x&&t.position.z===n.z),selected:!!Ge.place&&Ge.place[0]===n.x&&Ge.place[1]===n.z,deg:n.angle*180/Math.PI}})),target:()=>yn?{type:yn.type,x:yn.x,z:yn.z,idx:Mn.indexOf(yn)}:null,hint:()=>({hint:Se("reelhint").textContent,tip:Se("tip").textContent}),select:n=>typeof n=="number"?Ro(n):Xc(n),sel:()=>ke,owned:Vo,give:n=>Pa(n,!0),craft:Nc,panel:()=>Ye.panel,panelRow:()=>Ye.row,openPanel:Ed,closePanel:Ia,charge:()=>{Yt.l=!0,zc()},release:()=>{Yt.l=!1,Ad()},reel:n=>{H.reeling=n},place:()=>ke==="plank"?rg():$f(ke),use:()=>zc(),spawn:(n,e,t,i)=>$t(n,e,t,i),clearDebris:()=>{for(let n of[...Mn])js(n)},addBlock:(n,e)=>{Zs(n,e),Ks()},addObj:(n,e,t)=>Sa(n,e,t),audio:()=>go(),advance:n=>{let e=n;for(;e>1e-4;){let t=Math.min(e,.03333333333333333);td(t),e-=t}Qn.render(ut,Je)},fast:n=>{let e=n;for(;e>1e-4;){let t=Math.min(e,.1);td(t),e-=t}Qn.render(ut,Je)},render:()=>Qn.render(ut,Je),key:(n,e)=>e?ji.add(n):ji.delete(n),setTime:n=>{A.time=n,Sr()},setPhase:n=>{A.time=(n-Ho)*Bo,Sr()},rain:n=>{A.rain.until=n?A.time+60:-1,ci=n?1:0},save:()=>(zi(),localStorage.getItem(Tc)),clearSave:()=>localStorage.removeItem(Tc),newGame:Er,loadGame:()=>nd(),card:()=>bn.open,completeChapter:Id,sharkTo:(n,e,t)=>{He.pos.set(n,0,e),t&&(He.state=t)},sharkBite:()=>{He.biteT=0,He.state="circle"},isleMap:()=>In.material.uniforms.uIsleC.value.toArray(),farMeshes:()=>{let n=[];return ut.traverse(e=>{if(e.isMesh&&e.visible&&e!==In&&e!==ba){let t=e.getWorldPosition(new P);Math.hypot(t.x,t.z)>46&&Math.hypot(t.x,t.z)<400&&t.y>-2&&t.y<40&&n.push(e.geometry?.type||e.type)}}),n},quiet:()=>{As.length=0,tn=null,Se("radio").classList.remove("show"),Ta=0,Se("toast").classList.remove("show")},checkGoals:Ks,ch2Game:n=>Fc(!!n),endIntro:()=>{zt.on&&(zt.start=performance.now()-8e3,fg())},startChapter2:kd,get ch2(){return A.ch2},get Fr(){return pe},PET:ie,objOf:Yn,steering:()=>!!Rn,steer:n=>{n?O0(Yn("rudder")):Go(!0)},sail:()=>({v:A.ch2.v,level:A.ch2.level,h:pe.h,x:pe.x,z:pe.z,omega:A.ch2.omega,wind:{...A.ch2.wind},progress:pd(),isle:ws()}),setFrame:(n,e,t)=>{pe.x=n,pe.z=e,t!==void 0&&(pe.h=t),Ss()},toIslandFront:(n,e=-4)=>{let t=Math.cos(yi),i=Math.sin(yi);pe.x=Ht.x+t*e+i*n,pe.z=Ht.z-i*e+t*n,pe.h=yi,Ss()},toIsland:n=>{let e=(pe.x-Ht.x)/ws(),t=(pe.z-Ht.z)/ws();pe.x=Ht.x+e*n,pe.z=Ht.z+t*n,pe.h=Math.atan2(e,t),Ss()},stormPhase:(n,e=0)=>{A.ch2.storm.phase=n,A.ch2.storm.t=e},storm:()=>({...A.ch2.storm,stormK:un,amp:ot.amp,rainK:ci,flash:Xi,bolts:A.ch2.storm.bolts||0}),slide:n=>B0(n),lightning:(n,e)=>{Xi=1,Yi.position.set(n,0,e),Yi.rotation.y=Math.atan2(n,e),Yi.visible=!0},placeDoor:(n,e=0)=>{A.ch2.door=Ws(n,e),Gc()},choose:n=>bs(n),choiceOpen:()=>bn.open&&bn.kind==="choice",rescue:V0,pet:()=>A.ch2?{...A.ch2.pet,mesh:!!ie.mesh,onRaft:ie.mesh?.parent===Ft,jump:!!ie.jump,warnT:ie.warnT,still:ie.still}:null,placeBank:(n,e=0)=>{A.ch2.bank={...Ws(n,e),coco:[1,1,1,1]},md()},bankLocal:()=>Ii(A.ch2.bank.x,A.ch2.bank.z,{}),placeWreck:(n,e)=>{let t={kind:n,...Ws(e,0),looted:!1};A.ch2.wrecks.push(t),Dc(t),Lc(t)},toLocalW:(n,e)=>Ii(n,e,{}),toWorldL:(n,e)=>pa(n,e,{}),map:n=>Cd(n),mapOpen:()=>ui.mapOpen,aim:()=>({pet:Ge.pet,door:Ge.door,coco:!!Ge.coco,obj:Ge.obj?Ge.obj.type:null}),islandVisible:()=>!!cn&&cn.visible,islandHaze:()=>cn?1-cn.children[0].material.color.r:1,compass:()=>({isle:ui.isle?.style.transform,op:ui.isle?.style.opacity}),msg:()=>tn?tn.key:null,msgs:()=>As.map(n=>n.key),state:()=>({chapter:A.chapter,hook:H.state,carry:H.carry.length,carryTypes:H.carry.map(n=>n.type),fishOn:H.fish,inv:{...fe},blocks:it.size,cells:[...it.keys()],pos:k.pos.toArray(),place:Ge.place,remove:Ge.remove,removeT:sn.t,t:Te,stats:{...A.stats},shark:He.state,day:Ra(),phase:Rc(),goals:{...A.goals},obj:Ge.obj?Ge.obj.type:null,dead:!!vn,sel:ke})});
