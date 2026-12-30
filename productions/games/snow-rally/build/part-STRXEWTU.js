import{Ba as S,Ea as k,Fa as T,Na as W,Oa as R,Pa as A,T as D,b,v,w,wa as N,x as h,z as y}from"./part-ZL2RHPQN.js";function F(n,t){return T(new D({color:16777215}),{key:n,uniforms:A,vertPars:"attribute vec4 aSD; attribute float aAO; varying vec4 vSD; varying float vAO;",vertEnd:"vSD=aSD; vAO=aAO;",pars:`${R}
      uniform sampler2D uNoise; uniform vec2 uTorch; uniform float uDetail; uniform vec3 uZen,uHor; varying vec4 vSD; varying float vAO; vec3 gWN,gLamp,gOwn; float gRock,gWet;
      float groove(float d,float c,out float sl){ float a=(d-c-.76)/.19, b=(d-c+.76)/.19; float ga=exp(-a*a), gb=exp(-b*b); sl=(ga*a+gb*b)*2./.19; return max(ga,gb); }`,frag:{color_fragment:`
        vec2 wp=vWPos.xz; float dist=length(vWDir); float s=vSD.x, d=vSD.y, ad=abs(d); vec2 ax=vSD.zw;
        vec4 nA=texture2D(uNoise,wp*.017), nB=texture2D(uNoise,wp.yx*.11+.37), nC=texture2D(uNoise,wp*.61+.11);
        vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix); float steep=1.-gn.y; float nearF=1.-smoothstep(10.,60.,dist);
        gRock=smoothstep(${t.steep??".24,.42"},steep+(nB.b-.5)*.22); gWet=0.; gOwn=vec3(0.);
        float road=(1.-smoothstep(5.0,6.5,ad+(nB.b-.5)*2.4))*(1.-gRock);
        vec2 sl=(nA.rg-.5)*.5*(1.-road*.6)+(nB.rg-.5)*(.55+.2*road)+(nC.rg-.5)*(.55+.25*road)*nearF;
        vec3 alb, rd0, rk; ${t.land} ${t.road}
        float pud=road*smoothstep(.60,.68,texture2D(uNoise,vec2(s*.013,d*.05)+.21).b*.8+nA.b*.24)*${t.puddle??"0."};
        alb=mix(alb,rd0,road*.94);
        float wob=(nB.b-.5)*.18, g1s,g2s,g3s;
        float c1=1.3*sin(s*.019)+.7*sin(s*.047+2.), c2=-1.9*sin(s*.023+1.)+.5*sin(s*.061), c3=2.6*sin(s*.013+4.);
        float g1=groove(d+wob,c1,g1s), g2=groove(d+wob,c2,g2s)*.75, g3=groove(d+wob,c3,g3s)*.5;
        float rutK=road*(.5+.7*nA.b)*(1.-smoothstep(90.,190.,dist)*.6)*(1.-pud); float rut=max(g1,max(g2,g3))*rutK; float across=(g1s*.08+g2s*.06+g3s*.04)*rutK*(1.-smoothstep(25.,110.,dist));
        alb*=1.-rut*.34;
        float tf=tracksFade(vSD.xy); vec4 t0=vec4(0.); float along=0.;
        if(tf>0.){ t0=tracksAt(vSD.xy)*tf; float e=.085; vec4 t1=tracksAt(vSD.xy+vec2(0.,e))*tf, t2=tracksAt(vSD.xy+vec2(e*1.6,0.))*tf; float h0=t0.g*.6-t0.r; across+=(h0-(t1.g*.6-t1.r))*1.1; along+=(h0-(t2.g*.6-t2.r))*.55; }
        alb*=1.-t0.r*.36; alb=mix(alb,alb*1.22+.015,t0.g*.5);
        sl+=ax*vec2(1.,-1.)*across + vec2(ax.y,ax.x)*along;
        if(gRock>.01){ vec4 r1=texture2D(uNoise,vec2(wp.x+wp.y,vWPos.y)*vec2(.09,.035)), r2=texture2D(uNoise,vec2(wp.x-wp.y,vWPos.y)*vec2(.31,.17)); ${t.rock} alb=mix(alb,rk,gRock); sl=mix(sl,(r1.rg-.5)*1.5+(r2.rg-.5)*1.2,gRock); }
        gWet=max(gWet*(1.-gRock*.6),max(pud,max(rut,t0.r)*.35*${t.damp??"0."})); alb=mix(alb,alb*.42,pud); sl=mix(sl,vec2((nC.r-.5)*.03,(nC.g-.5)*.03),pud*.95);
        gWN=vec3(-sl.x,1.,-sl.y);
        float ao=vAO*(1.-.2*rut)*(1.-.25*t0.r)*(.84+.28*nB.b); alb*=mix(${t.shadeCol??"vec3(.36,.36,.44)"},vec3(1.),clamp(ao,0.,1.));
        gLamp=vec3(0.); if(s>uTorch.x&&s<uTorch.y&&ad<22.){ float k=floor(s/28.), q=s-(k+.5)*28.; float sd=mod(k,2.)<1.?1.:-1.; float r2=q*q+(d-sd*7.9)*(d-sd*7.9); float lw=clamp(1.-r2/190.,0.,1.); gLamp=vec3(1.,.52,.20)*uLamp*(1.7*lw*lw/(1.+r2*.10)); }
        ${t.glow??""}
        diffuseColor.rgb*=alb;`,normal_fragment_maps:"vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(wn+vec3(gWN.x,0.,gWN.z)*(1.-.3*gRock)); gWN=wn; normal=normalize((viewMatrix*vec4(wn,0.)).xyz);"},out:`
      vec3 rd=normalize(vWDir); vec3 hv=normalize(uSunDir-rd); float lit=clamp(reflectedLight.directDiffuse.g/max(1e-3,diffuseColor.g*uSunCol.g*max(dot(gWN,uSunDir),.03)*.3183),0.,1.);
      outgoingLight+=diffuseColor.rgb*uSunCol*vec3(1.,.8,.55)*pow(max(dot(rd,uSunDir),0.),6.)*.10*(.3+.7*lit);
      if(gWet>.02){ float fr=.04+.96*pow(1.-max(dot(gWN,-rd),0.),4.); vec3 rf=reflect(rd,gWN); vec3 sky=mix(uHor,uZen,pow(clamp(rf.y,0.,1.),.6)); outgoingLight=mix(outgoingLight,sky,clamp(fr*gWet,0.,.8)); outgoingLight+=uSunCol*lit*pow(max(dot(gWN,hv),0.),260.)*gWet*.9; }
      outgoingLight+=diffuseColor.rgb*gLamp*(.6+.4*gWN.y)+gOwn;`})}function H(n,t,E,{far:C=".80,.34",uniforms:c={}}={}){let z=N(n^23130),l=280,g=36,f=[],u=[],m=[];for(let o=0;o<=g;o++){let e=o/g,a=230+Math.pow(e,1.3)*1300;for(let r=0;r<=l;r++){let d=r%l/l*Math.PI*2,x=Math.sin(d)*a,p=Math.cos(d)*a;f.push(x,t(x,p,e,z),p),u.push(e)}}for(let o=g-1;o>=0;o--)for(let e=0;e<l;e++){let a=o*(l+1)+e,r=a+l+1;m.push(a,a+1,r,a+1,r+1,r)}let i=new w;i.setAttribute("position",new v(f,3)),i.setAttribute("aT",new v(u,1)),i.setIndex(m),i.computeVertexNormals();let s=new h(i,new y({uniforms:{...S,...c},side:b,depthWrite:!1,depthTest:!1,vertexShader:"attribute float aT; varying vec3 vP,vN; varying float vT; void main(){ vP=position; vN=normal; vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",fragmentShader:`uniform sampler2D uNoise; ${Object.keys(c).map(o=>`uniform vec4 ${o};`).join(" ")} ${k} varying vec3 vP,vN; varying float vT;
      void main(){ vec3 n=normalize(vN); vec4 a=texture2D(uNoise,vP.xz*.0042), b=texture2D(uNoise,vec2(vP.x+vP.z,vP.y*.6)*.013), c=texture2D(uNoise,vP.xz*.021);
        float steep=1.-n.y; n=normalize(n+vec3(b.r-.5,0.,b.g-.5)*.9+vec3(c.r-.5,0.,c.g-.5)*.7); vec3 alb, own=vec3(0.); ${E}
        float d=max(dot(n,uSunDir),0.); vec3 col=alb*(uSunCol*d*.40+uSkyAmb*(.75+.35*n.y));
        vec3 rd=normalize(vP); float g=pow(max(dot(rd,uGlowDir),0.),4.); float f=mix(${C},smoothstep(0.,.5,vT)); f=mix(f,.70,smoothstep(.55,1.,vT)); f*=1.-.25*smoothstep(20.,220.,vP.y);
        gl_FragColor=vec4(mix(col,mix(uFogCol,uFogSun,g),clamp(f,0.,1.))+own,1.); }`}));return s.renderOrder=-9,s.frustumCulled=!1,s.layers.enable(W),s}export{F as a,H as b};
