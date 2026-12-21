(()=>{
// Original meshes for the three companion icons. Triangles carry flat normals.
function meshFor(kind) {
  const vertices=[], tau=2*Math.PI, sin=Math.sin,cos=Math.cos;
  const tri=(a,b,c)=>{
    const [x,y,z]=b.map((t,i)=>t-a[i]),[X,Y,Z]=c.map((t,i)=>t-a[i]);
    const n=[y*Z-z*Y,z*X-x*Z,x*Y-y*X], len=Math.hypot(...n);
    if(len<1e-7)return;
    for(const p of [a,b,c])vertices.push(...p,...n.map(d=>d/len));
  };
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(c,d,a)};
  function shell(n,m,point){
    for(let i=0;i<n;i++) for(let j=0;j<m;j++)
      quad(point(i/n,j/m),point((i+1)/n,j/m),point((i+1)/n,(j+1)/m),point(i/n,(j+1)/m));
  }
  function ball(x,y,z,w,h,d,angle=0){
    shell(28,16,(s,t)=>{
      const a=tau*s,b=(t-.5)*Math.PI,dx=w*cos(a)*cos(b),dy=h*sin(b);
      return [x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),z+d*sin(a)*cos(b)];
    });
  }
  function lathe(cx,cz,profile,n=32){
    shell(n,profile.length-1,(s,t)=>{
      const [y,r]=profile[Math.round(t*(profile.length-1))];
      return [cx+r*cos(s*tau),y,cz+r*sin(s*tau)];
    });
  }
  function slab(points,depth,transform){
    const edges=points.map(([x,y])=>[-1,1].map(s=>transform(x,y,s*depth/2)));
    for(let i=0;i<edges.length;i++){
      const [a,b]=edges[i], [c,d]=edges[(i+1)%edges.length];
      quad(a,c,d,b);
      if(i>0&&i<edges.length-1){tri(edges[0][0],a,c);tri(edges[0][1],d,b)}
    }
  }
  function block(x,y,z,w,h,d){
    slab([[-w,-h],[w,-h],[w,h],[-w,h]],2*d,(X,Y,Z)=>[x+X,y+Y,z+Z]);
  }
  if(kind==='game'){
    ball(0,.23,0,1.46,.69,.43);
    for(const s of [-1,1]){
      ball(s*1.14,-.13,0,.53,1.05,.46,s*.32);
      ball(s*1.01,.36,.04,.64,.66,.47);
      block(s*1.02,.94,-.04,.35,.11,.18);
      ball(s*.47,-.20,.44,.245,.245,.13);
      ball(s*.47,-.20,.54,.16,.16,.09);
    }
    block(-1.03,.36,.54,.37,.115,.105);
    block(-1.03,.36,.54,.115,.37,.105);
    for(let i=0;i<4;i++)ball(1.02+.29*cos(i*tau/4),.36+.29*sin(i*tau/4),.54,.135,.135,.115);
    block(0,.53,.415,.36,.13,.065);
  } else if(kind==='folder'){
    block(0,-.09,-.38,1.54,1.12,.065);
    slab([[-1.54,.98],[-1.54,1.36],[-1.45,1.45],[-.41,1.45],[-.07,.98]],.13,(x,y,z)=>[x,y,z-.38]);
    block(0,-1.18,0,1.54,.075,.4);
    for(let i=0;i<3;i++) slab([[-1.38,-1.13],[1.38,-1.13],[1.38,1.04-i*.13],[-1.38,1.04-i*.13]],.046,(x,y,z)=>[x,y,z-.22+i*.14+(y+1.13)*(.04+i*.04)]);
    slab([[-1.54,-1.24],[1.54,-1.24],[1.54,.48],[1.4,.62],[-1.4,.62],[-1.54,.48]],.12,(x,y,z)=>[x,y,.34+z+(y+1.24)*.28]);
    slab([[-1.20,.08],[-.19,.08],[-.19,.32],[-1.20,.32]],.08,(x,y,z)=>[x,y,.46+z+(y+1.24)*.28]);
  } else if(kind==='cap'){
    lathe(0,0,[[-.82,0],[-.82,.91],[-.74,1.01],[-.58,1.01],[-.54,.96],[.41,.91],[.42,0]]);
    slab([[-1.79,0],[0,1.79],[1.79,0],[0,-1.79]],.15,(x,z,y)=>[x,.5+y,z]);
    ball(0,.615,0,.17,.10,.17);
    block(.76,.613,0,.78,.038,.045);
    lathe(1.48,.35,[[-1.09,0],[-1.09,.17],[-.57,.08],[-.5,.12],[-.42,.06],[.5,.048],[.55,0]],16);
    ball(1.48,-.51,.35,.14,.14,.14);
    for(let i=0;i<vertices.length;i+=3){
      const y=vertices[i+1],z=vertices[i+2];
      vertices[i+1]=y*cos(.39)-z*sin(.39);
      vertices[i+2]=y*sin(.39)+z*cos(.39);
    }
  }
  return new Float32Array(vertices);
}

// Local preview adapted from PAYATHON 2026 / RewardTrophy.astro
function k(){const u=[],e=(l,o,t)=>{const r=o.map((c,f)=>c-l[f]),s=t.map((c,f)=>c-l[f]),i=[r[1]*s[2]-r[2]*s[1],r[2]*s[0]-r[0]*s[2],r[0]*s[1]-r[1]*s[0]],d=Math.hypot(...i)||1;for(const c of[l,o,t])u.push(...c,...i.map(f=>f/d))},v=(l,o,t,r)=>{e(l,o,t),e(l,t,r)},A=(l,o,t,r,s)=>{for(let i=0;i<s;i++){const d=i/s*Math.PI*2,c=(i+1)/s*Math.PI*2,f=(y,b,T)=>[Math.cos(y)*b,T,Math.sin(y)*b];v(f(d,t,l),f(c,t,l),f(c,r,o),f(d,r,o)),e([0,o,0],f(d,r,o),f(c,r,o))}};A(-1.78,-1.64,.76,.76,8),A(-1.64,-1.39,.68,.59,8),A(-1.39,-1.3,.62,.62,8),A(-1.3,-1.19,.3,.19,8),A(-1.19,-.57,.19,.17,8),A(-.57,-.43,.17,.29,8);const p=[[-.43,.26],[-.3,.48],[-.05,.69],[.3,.86],[.75,.97],[1.22,1.02],[1.29,1.07],[1.38,1.07],[1.4,.95],[1.25,.92],[.76,.87],[.32,.76],[-.02,.58],[-.2,.35],[-.23,0]],g=32;for(let l=0;l<p.length-1;l++){const[o,t]=p[l],[r,s]=p[l+1];for(let i=0;i<g;i++){const d=i/g*Math.PI*2,c=(i+1)/g*Math.PI*2;v([Math.cos(d)*t,o,Math.sin(d)*t],[Math.cos(c)*t,o,Math.sin(c)*t],[Math.cos(c)*s,r,Math.sin(c)*s],[Math.cos(d)*s,r,Math.sin(d)*s])}}for(const l of[-1,1]){const o=t=>{const r=1-t,s=r*r*r*.96+3*r*r*t*1.88+3*r*t*t*1.83+t*t*t*.57,i=r*r*r*1.13+3*r*r*t*1.4+3*r*t*t*-.22+t*t*t*-.16,d=3*r*r*(1.88-.96)+6*r*t*(1.83-1.88)+3*t*t*(.57-1.83),c=3*r*r*(1.4-1.13)+6*r*t*(-.22-1.4)+3*t*t*(-.16+.22),f=Math.hypot(d,c);return Array.from({length:8},(y,b)=>{const T=b/8*Math.PI*2,_=Math.cos(T)*.115;return[l*(s-c/f*_),i+d/f*_,Math.sin(T)*.115]})};for(let t=0;t<24;t++){const r=o(t/24),s=o((t+1)/24);for(let i=0;i<8;i++)v(r[i],r[(i+1)%8],s[(i+1)%8],s[i])}}return new Float32Array(u)}function z(u){const e=u.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0});if(!e)return null;const v=[],A=[],p=[],g=[],l=(a,R)=>{const E=e.createProgram();A.push(E);for(const[F,n]of[[e.VERTEX_SHADER,a],[e.FRAGMENT_SHADER,R]]){const w=e.createShader(F);if(v.push(w),e.shaderSource(w,n),e.compileShader(w),!e.getShaderParameter(w,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(w));e.attachShader(E,w)}if(e.linkProgram(E),!e.getProgramParameter(E,e.LINK_STATUS))throw Error(e.getProgramInfoLog(E));return E},o=l(`attribute vec3 position;attribute vec3 normal;uniform float angle;uniform float aspect;varying vec3 n;varying vec3 world;
    void main(){float c=cos(angle),s=sin(angle);mat3 turn=mat3(c,0.,-s,0.,1.,0.,s,0.,c);mat3 tilt=mat3(1.,0.,0.,0.,.985,.174,0.,-.174,.985);vec3 p=tilt*turn*position;n=tilt*turn*normal;world=p;float framing=max(2.05,1.85/aspect);gl_Position=vec4(p.x/(framing*aspect),p.y/framing,-p.z*.15,1.);}`,"precision mediump float;varying vec3 n;varying vec3 world;void main(){vec3 normal=normalize(n);if(!gl_FrontFacing)normal=-normal;vec3 light=normalize(vec3(-.8,1.2,1.4));float diffuse=max(0.,dot(normal,light));float rim=pow(1.-abs(normal.z),2.);float spec=pow(max(0.,dot(reflect(-light,normal),vec3(0.,0.,1.))),18.);float value=clamp(.18+.53*diffuse+.18*rim+.3*spec,0.,1.);gl_FragColor=vec4(vec3(value),1.);}"),t=l(`attribute vec4 position;attribute float energy;uniform vec2 viewport;uniform float dpr;varying vec2 home;varying float activation;
    void main(){home=position.zw;activation=energy;gl_Position=vec4(position.x/viewport.x*2.-1.,1.-position.y/viewport.y*2.,0.,1.);gl_PointSize=32.*dpr;}`,`precision mediump float;varying vec2 home;varying float activation;uniform sampler2D scene;uniform sampler2D atlas;uniform vec3 accent;
    void main(){vec4 sampleValue=texture2D(scene,home);if(sampleValue.a<.5)discard;float value=sampleValue.r;float glyph=min(9.,floor(value*10.));float ink=texture2D(atlas,vec2((glyph+gl_PointCoord.x)/10.,gl_PointCoord.y)).a;vec3 color=mix(mix(vec3(.48,.53,.61),accent,.58),accent,activation);gl_FragColor=vec4(color,ink*max(.3*(.32+.68*value),activation*.98));}`),r=u.dataset.art==="trophy"?k():meshFor(u.dataset.art),s=e.createBuffer();p.push(s),e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,r,e.STATIC_DRAW);const i=e.createBuffer();p.push(i);const d=()=>{const a=e.createTexture();g.push(a),e.bindTexture(e.TEXTURE_2D,a);for(const R of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,R,e.NEAREST);for(const R of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,R,e.CLAMP_TO_EDGE);return a},c=d(),f=d(),y=document.createElement("canvas");y.width=640,y.height=64;const b=y.getContext("2d");b.fillStyle="#fff",b.font="600 28px 'Courier New', monospace",b.textAlign="center",b.textBaseline="middle",[...".:-=+*01#█"].forEach((a,R)=>b.fillText(a,R*64+32,32)),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,y);const T=e.createFramebuffer(),_=e.createRenderbuffer(),m=(a,R)=>e.getUniformLocation(a,R),h={angle:m(o,"angle"),aspect:m(o,"aspect"),position:e.getAttribLocation(o,"position"),normal:e.getAttribLocation(o,"normal")},x={scene:m(t,"scene"),atlas:m(t,"atlas"),viewport:m(t,"viewport"),dpr:m(t,"dpr"),energy:e.getAttribLocation(t,"energy"),accent:m(t,"accent"),position:e.getAttribLocation(t,"position")};let P=1,B=1,M=1,U=1,I=1,L=[],N=new Float32Array(0);const X=()=>{P=u.clientWidth,B=u.clientHeight,I=Math.min(devicePixelRatio||1,2),u.width=Math.round(P*I),u.height=Math.round(B*I),M=Math.max(1,Math.ceil(P/16)),U=Math.max(1,Math.ceil(B/20)),L=Array.from({length:M*U},(a,R)=>{const E=(R%M+.5)*P/M,F=(Math.floor(R/M)+.5)*B/U;return{x:E,y:F,homeX:E,homeY:F,vx:0,vy:0,energy:0,quiet:0,armed:!0}}),N=new Float32Array(L.length*5),e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,N.byteLength,e.DYNAMIC_DRAW),e.bindTexture(e.TEXTURE_2D,c),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,M,U,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindFramebuffer(e.FRAMEBUFFER,T),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),e.bindRenderbuffer(e.RENDERBUFFER,_),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,M,U),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,_)},G=(a,R,E,F)=>{L.forEach((n,w)=>{if(E){n.vx+=(n.homeX-n.x)*35*E,n.vy+=(n.homeY-n.y)*35*E,n.vx*=Math.exp(-E*8),n.vy*=Math.exp(-E*8),n.x+=n.vx*E,n.y+=n.vy*E,n.energy*=Math.exp(-E*9);const Y=F?n.x-F.x:0,H=F?n.y-F.y:0,D=F?Math.hypot(Y,H):1/0;if(D<60){const S=60-D,V=D>.01?Y/D:1,q=D>.01?H/D:0;n.x+=V*S,n.y+=q*S,n.vx+=V*S*3,n.vy+=q*S*3,n.armed&&S>1&&(n.energy=1,n.armed=!1),n.quiet=0}else n.quiet+=E,n.quiet>.25&&(n.armed=!0)}N.set([n.x,n.y,n.homeX/P,1-n.homeY/B,n.energy],w*5)}),e.disable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,T),e.viewport(0,0,M,U),e.enable(e.DEPTH_TEST),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(o),e.bindBuffer(e.ARRAY_BUFFER,s),e.enableVertexAttribArray(h.position),e.vertexAttribPointer(h.position,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(h.normal),e.vertexAttribPointer(h.normal,3,e.FLOAT,!1,24,12),e.uniform1f(h.angle,a*.3+.45),e.uniform1f(h.aspect,P/B),e.drawArrays(e.TRIANGLES,0,r.length/6),e.disableVertexAttribArray(h.position),e.disableVertexAttribArray(h.normal),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,u.width,u.height),e.disable(e.DEPTH_TEST),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(t),e.bindBuffer(e.ARRAY_BUFFER,i),e.enableVertexAttribArray(x.position),e.bufferSubData(e.ARRAY_BUFFER,0,N),e.vertexAttribPointer(x.position,4,e.FLOAT,!1,20,0),e.enableVertexAttribArray(x.energy),e.vertexAttribPointer(x.energy,1,e.FLOAT,!1,20,16),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,c),e.uniform1i(x.scene,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,f),e.uniform1i(x.atlas,1),e.uniform2f(x.viewport,P,B),e.uniform1f(x.dpr,I),e.uniform3fv(x.accent,R),e.enable(e.BLEND),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),e.drawArrays(e.POINTS,0,L.length),e.disableVertexAttribArray(x.position),e.disableVertexAttribArray(x.energy)};return X(),u.dataset.renderer="webgl",{resize:X,draw:G,reset(){for(const a of L)a.x=a.homeX,a.y=a.homeY,a.vx=a.vy=a.energy=a.quiet=0,a.armed=!0},dispose(){p.forEach(a=>e.deleteBuffer(a)),g.forEach(a=>e.deleteTexture(a)),A.forEach(a=>e.deleteProgram(a)),v.forEach(a=>e.deleteShader(a)),e.deleteFramebuffer(T),e.deleteRenderbuffer(_)}}}for(const u of document.querySelectorAll("[data-reward-trophy]")){let C;function O(){C?.();if(!u)return;const e=u.querySelector("canvas"),v=new AbortController,A=matchMedia("(prefers-reduced-motion:reduce)");let p=null,g=null,l=!1,o=!1,t=0,r=0,s=e.dataset.art==="game"?-1.9:e.dataset.art==="cap"?1.6:e.dataset.art==="folder"?-2.85:0,i=[.7,.75,.85];const d=()=>{const m=getComputedStyle(u).getPropertyValue("--payathon-accent").trim();/^#[\da-f]{6}$/i.test(m)&&(i=[1,3,5].map(h=>parseInt(m.slice(h,h+2),16)/255))},c=m=>{if(t=0,!g||o||!l||document.hidden)return;const h=r?Math.min((m-r)/1e3,.05):0;s+=h,r=m,g.draw(s,i,h,p),A.matches||(t=requestAnimationFrame(c))},f=()=>{cancelAnimationFrame(t),t=0,r=0,(!l||document.hidden||A.matches)&&(p=null,g?.reset()),l&&!document.hidden&&!o&&g&&(t=requestAnimationFrame(c))},y=new IntersectionObserver(m=>{if(l=m[0].isIntersecting,l&&!g&&!o)try{g=z(e),d()}catch(h){console.warn("Reward trophy unavailable",h)}f()});y.observe(u);const b=new ResizeObserver(()=>{g?.resize(),d(),f()});b.observe(u);const T=()=>{p=null};u.parentElement.addEventListener("pointermove",m=>{if(A.matches||m.pointerType==="touch")return;const h=u.getBoundingClientRect();p={x:(m.clientX-h.left)*e.clientWidth/h.width,y:(m.clientY-h.top)*e.clientHeight/h.height}},{passive:!0,signal:v.signal}),u.parentElement.addEventListener("pointerleave",T,{signal:v.signal}),window.addEventListener("scroll",T,{passive:!0,signal:v.signal});const _=new MutationObserver(d);_.observe(document.documentElement,{attributes:!0,attributeFilter:["style"]}),document.addEventListener("visibilitychange",f,{signal:v.signal}),A.addEventListener("change",f,{signal:v.signal}),e.addEventListener("webglcontextlost",m=>{m.preventDefault(),o=!0,f()},{signal:v.signal}),e.addEventListener("webglcontextrestored",()=>{o=!1,g?.dispose(),g=z(e),d(),f()},{signal:v.signal}),C=()=>{v.abort(),_.disconnect(),y.disconnect(),b.disconnect(),cancelAnimationFrame(t),g?.dispose()}}O();document.addEventListener("astro:page-load",O);document.addEventListener("astro:before-swap",()=>C?.());window.addEventListener("pagehide",()=>C?.());window.addEventListener("pageshow",u=>{u.persisted&&O()});

}
})();
