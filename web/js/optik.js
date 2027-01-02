'use strict';
// ===============================================================
// Optik: Farbwelten der Inseln, Licht, Dunst, Himmel, ferne Inseln und Wasser.
// Grundregel: Alles passiert im Material selbst, es gibt keinen zusätzlichen Bildschirm-Durchgang.
// ===============================================================

// ---- Gemeinsame Werte für alle Materialien (eine Instanz, per Referenz geteilt)
const OU = {
  uOSonne: { value: new THREE.Vector3(0, 1, 0) }, uOWarm: { value: C('#fff') }, uOFuell: { value: C('#000') }, uOFv: { value: new THREE.Vector3(0, 0, 1) }, uOLv: { value: new THREE.Vector3(0, 0, 1) },
  uOGegen: { value: C('#000') }, uODunst: { value: new THREE.Vector3(0, .1, .01) }, uOTief: { value: C('#fff') }, uOHoch: { value: C('#fff') }, uOSat: { value: 1 }, uOZeit: uTime
};
// Jedes Material bekommt diese Werte, egal ob es selbst am Shader schraubt oder nicht
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true, set(f) { if (f !== optikVor) this._obc = f; }, get() { return optikVor; } });
function optikVor(s, r) { if (this.fog) Object.assign(s.uniforms, OU); if (this._obc) this._obc.call(this, s, r); }
THREE.Material.prototype.customProgramCacheKey = function () { return this._obc ? this._obc.toString() : ''; };
for (const m of [terrainMat, treeMat, stiffMat, glowMat, grassMat, leuchtMat, pilzMat, grasMat2]) if (Object.hasOwn(m, 'onBeforeCompile')) { m._obc = m.onBeforeCompile; delete m.onBeforeCompile; }
// Baumkronen vor der Kamera und zwischen Kamera und Figur werden löchrig, statt das Bild zu verdecken
const uSicht = { value: 0 }; { const alt = treeMat._obc; treeMat._obc = s => { alt(s); s.uniforms.uSicht = uSicht; s.fragmentShader = 'uniform float uSicht;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  { float sN=length(vViewPosition); if(sN<max(uSicht,1.6)){ float sK=smoothstep(1.,1.5,sN); if(sN<uSicht){ vec2 sQ=vViewPosition.xy/max(vViewPosition.z,.01); sQ.y*=.62; sK=min(sK,max(smoothstep(.15,.24,length(sQ)),smoothstep(uSicht-.5,uSicht-.1,sN))); }
  if(sK<.999&&sK<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; } }`); }; }
{ // Dunst, Farbkorrektur und Gegenlicht stecken in den Bausteinen von three.js
  const K = THREE.ShaderChunk;
  K.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vOW;\n#endif';
  K.fog_vertex = '#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vOW=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
  K.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor,uOSonne,uOWarm,uOTief,uOHoch,uODunst,uOFuell,uOFv,uOLv,uOGegen; uniform float fogNear,fogFar,uOSat; varying float vFogDepth; varying vec3 vOW;
 vec3 oFarbe(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,uOSat)*mix(uOTief,uOHoch,smoothstep(.02,.75,l)); c=max(c,0.); return mix(c,1.-exp(-1.9*(c-.62))*.38,step(.62,c)); }
#endif`;
  K.fog_fragment = `#ifdef USE_FOG
 { float oL=length(vOW); vec3 oD=vOW/max(oL,.001); float oF=smoothstep(fogNear,fogFar,vFogDepth);
 #ifdef OFERN
  oF*=.62;
 #endif
 float oH=uODunst.x*exp(-max(cameraPosition.y+vOW.y-12.,0.)*uODunst.y)*(1.-exp(-oL*uODunst.z)); oF=1.-(1.-oF)*(1.-oH);
 vec2 oS=normalize(uOSonne.xz+.0001); float oW=pow(max(dot(normalize(oD.xz+.0001),oS),0.),4.); vec3 oC=mix(fogColor,uOWarm,oW);
 gl_FragColor.rgb=mix(oFarbe(gl_FragColor.rgb),oC,oF); }
#endif`;
  K.lights_fragment_end += '\n#ifdef USE_FOG\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*uOFuell*max(dot(normal,uOFv),0.);\n#endif\n';
}

// ===============================================================
// Farbwelten: [Tageszeit, Himmel oben, Mitte, Horizont, Horizont zur Sonne, Sonne, Stärke, Umgebung oben, Umgebung unten, Stärke, Gegenlicht im Schatten, Schattenton, Lichtton, Sättigung]
// ===============================================================
const FARBWELT = [
  [ // Kirschinsel: Frühling, Türkis und Rosa, violette Schatten
    [0, '#6d93dc', '#f3b9cf', '#ffd9b8', '#fff0c4', '#ffc08a', 2.3, '#b7b2ec', '#c49ab0', 1.5, '#6a5ab8', '#eee6ff', '#fff6e6', 1.06],
    [.08, '#3f8fdf', '#93d0f0', '#dcf3f0', '#fff3d4', '#fff0d0', 2.75, '#b4c8ff', '#b7a2c4', 1.5, '#5c58b0', '#ebe8ff', '#fffaf0', 1.08],
    [.48, '#2f86de', '#86ccf2', '#d6f1f2', '#fff0cc', '#fff1d4', 2.85, '#b0c6ff', '#b7a2c4', 1.5, '#5c58b0', '#ebe8ff', '#fffaf0', 1.08],
    [.585, '#5a7ed2', '#f2b7a4', '#ffd596', '#fff0ae', '#ffb65c', 3.1, '#b69ce4', '#d08f8f', 1.45, '#8a4aa0', '#efe0ff', '#fff2dc', 1.12],
    [.645, '#3a4aa4', '#d6739a', '#ff9f74', '#ffd27a', '#ff8a4e', 2.1, '#9a80dc', '#c07a94', 1.35, '#8a3f98', '#e6d6ff', '#ffeedd', 1.1],
    [.7, '#1b2363', '#6a4a9c', '#c8688e', '#f08a80', '#a98ae0', .8, '#7f78d8', '#7a5a9a', 1.35, '#4a3f98', '#d8d4ff', '#f6f0ff', 1.05],
    [.76, '#0b1240', '#1c2f74', '#3f62a8', '#7fa0dc', '#a9c4ff', 1.75, '#6f86e0', '#4c4a90', 1.42, '#2c4aa0', '#d4dcff', '#eef4ff', 1.04],
    [.93, '#0b1240', '#1c2f74', '#3f62a8', '#7fa0dc', '#a9c4ff', 1.75, '#6f86e0', '#4c4a90', 1.42, '#2c4aa0', '#d4dcff', '#eef4ff', 1.04]],
  [ // Sonnendüne: Aprikose und Terrakotta gegen Türkis, Schatten in Flieder
    [0, '#6a8fd0', '#f7b3a8', '#ffd3a0', '#fff0b8', '#ffb27a', 2.4, '#c0a4e6', '#d08a78', 1.4, '#8a4aa0', '#f2e0ff', '#fff4e0', 1.08],
    [.08, '#1f95c8', '#7ed2d8', '#ffeec6', '#fff6d8', '#ffedc4', 2.95, '#c2b4f2', '#d8a08a', 1.35, '#8a58b0', '#f0e2ff', '#fffaec', 1.1],
    [.48, '#1c8fc6', '#79cfd8', '#ffeabc', '#fff4cc', '#ffeec6', 3.05, '#c2b4f2', '#d8a08a', 1.35, '#8a58b0', '#f0e2ff', '#fffaec', 1.1],
    [.585, '#4a6ec0', '#f79f86', '#ffc67c', '#fff09c', '#ffa84c', 3.2, '#b890e0', '#d47a70', 1.35, '#9a3f98', '#f2dcff', '#fff0d4', 1.14],
    [.645, '#33409a', '#d85f82', '#ff8a58', '#ffc65e', '#ff7a40', 2.2, '#9c78d8', '#c06a80', 1.3, '#8a3490', '#e8d2ff', '#ffead6', 1.12],
    [.7, '#1a1f5c', '#6a3f8e', '#c45c74', '#f08262', '#a884d8', .8, '#8074d4', '#7c5690', 1.35, '#4a3a94', '#d8d2ff', '#f6f0ff', 1.05],
    [.76, '#0c1040', '#2a2c70', '#5a5c9c', '#9a9ad0', '#b8c4ff', 1.8, '#7c80dc', '#5c4a8a', 1.4, '#3a409c', '#d6d8ff', '#f0f2ff', 1.03],
    [.93, '#0c1040', '#2a2c70', '#5a5c9c', '#9a9ad0', '#b8c4ff', 1.8, '#7c80dc', '#5c4a8a', 1.4, '#3a409c', '#d6d8ff', '#f0f2ff', 1.03]],
  [ // Frostkap: Eisblau, Schatten in Lavendel, rosa Horizont
    [0, '#6f8ede', '#e8b4dc', '#ffdce0', '#fff0dc', '#ffc4b0', 2.1, '#aeb4f8', '#a8a4d8', 1.4, '#6a6ae0', '#e6e6ff', '#fff8f4', 1.1],
    [.08, '#3a78d2', '#92c0f2', '#f2e2f2', '#fff4ec', '#fff2e2', 2.35, '#a4b8ff', '#a0a4dc', 1.35, '#5c70e0', '#e2e8ff', '#fffcfa', 1.1],
    [.48, '#356fd0', '#8abcf2', '#f0dff2', '#fff2e8', '#fff2e2', 2.4, '#a4b8ff', '#a0a4dc', 1.35, '#5c70e0', '#e2e8ff', '#fffcfa', 1.1],
    [.585, '#5470cc', '#eaa6cc', '#ffcdb8', '#fff0c8', '#ffb48a', 2.75, '#a29af0', '#b48cc4', 1.35, '#7a58d0', '#e8deff', '#fff4ea', 1.14],
    [.645, '#3a479e', '#c070b4', '#ff9c98', '#ffcf9a', '#ff9080', 2, '#8f86e8', '#a07ac0', 1.3, '#6a48c0', '#e0d6ff', '#fff0ea', 1.12],
    [.7, '#19245e', '#4f4c9c', '#a870a8', '#d890a8', '#9a9af0', .9, '#7880e0', '#6a60a8', 1.35, '#4050b0', '#d6d8ff', '#f4f4ff', 1.06],
    [.76, '#081238', '#143468', '#2f6c9c', '#78b8dc', '#a4d0ff', 1.7, '#6a90e4', '#4a5a9c', 1.36, '#2c5cb0', '#d2e0ff', '#eef6ff', 1.06],
    [.93, '#081238', '#143468', '#2f6c9c', '#78b8dc', '#a4d0ff', 1.7, '#6a90e4', '#4a5a9c', 1.36, '#2c5cb0', '#d2e0ff', '#eef6ff', 1.06]],
  [ // Nebelmoor: Smaragd und Säuregrün, leuchtendes Violett
    [0, '#3c6f7c', '#8fae92', '#dcd8a0', '#fff0b0', '#ffe0a0', 1.9, '#8cc0b8', '#6a6a94', 1.6, '#7a4ab8', '#dcecf0', '#fdfbe4', 1.1],
    [.08, '#2c6a78', '#6cab9c', '#c2dca2', '#eef4b8', '#f4f0b4', 2.2, '#86c4be', '#64709a', 1.55, '#7048b8', '#d8eeec', '#fbfce4', 1.14],
    [.48, '#2a6676', '#68a898', '#bcd89c', '#ecf2b0', '#f4eeb0', 2.25, '#86c4be', '#64709a', 1.55, '#7048b8', '#d8eeec', '#fbfce4', 1.14],
    [.585, '#355c74', '#a89a84', '#eec684', '#ffe89a', '#ffc46c', 2.5, '#8ca8b8', '#7a6a90', 1.5, '#8a44b0', '#dfe4f4', '#fff6da', 1.14],
    [.645, '#2a4060', '#8a6a88', '#d8906c', '#ffc070', '#ff9a5c', 1.7, '#7a94b8', '#74608c', 1.5, '#7a3ca8', '#d8dcf4', '#fff0da', 1.12],
    [.7, '#122a40', '#34566a', '#6a8a80', '#a8a87c', '#90c0b4', .8, '#5c98a8', '#5a4c88', 1.5, '#5a3aa0', '#cfe2ee', '#f2fbf2', 1.1],
    [.76, '#061a2a', '#0f3c48', '#2a7468', '#6cc094', '#9af0d0', 1.45, '#4c9ca8', '#4c3c88', 1.5, '#6a34b8', '#c8e6ee', '#ecfff4', 1.16],
    [.93, '#061a2a', '#0f3c48', '#2a7468', '#6cc094', '#9af0d0', 1.45, '#4c9ca8', '#4c3c88', 1.5, '#6a34b8', '#c8e6ee', '#ecfff4', 1.16]],
  [ // Drachenschlund: Basaltviolett gegen Glut
    [0, '#3a2450', '#a83e54', '#ff9a58', '#ffe088', '#ffa868', 2.2, '#a080c8', '#c0523c', 1.5, '#b03a34', '#ecdcf4', '#fff0de', 1.1],
    [.08, '#33244e', '#8e3a5a', '#f88a54', '#ffd078', '#ffc08c', 2.5, '#a488d0', '#c4543a', 1.5, '#b8402c', '#ecdcf6', '#fff0de', 1.12],
    [.48, '#30224a', '#883654', '#f4804c', '#ffca6c', '#ffbc84', 2.5, '#a488d0', '#c4543a', 1.5, '#b8402c', '#ecdcf6', '#fff0de', 1.12],
    [.585, '#2a1c46', '#a03448', '#ff7434', '#ffd05c', '#ff9450', 2.8, '#9874c8', '#cc4a30', 1.45, '#c43c24', '#ecd6f4', '#ffead0', 1.16],
    [.645, '#1e153a', '#842a48', '#f0582c', '#ffb040', '#ff7038', 2, '#8868c0', '#c84428', 1.45, '#c03820', '#e4d0f2', '#ffe6cc', 1.14],
    [.7, '#140f30', '#4c1f44', '#b03c34', '#f07038', '#c070a0', .8, '#7060b8', '#b43c28', 1.5, '#a83020', '#dccef4', '#fbe8dc', 1.12],
    [.76, '#0b0a24', '#2a1440', '#7a2838', '#d85a34', '#b0a0f0', 1.4, '#6458b4', '#a83828', 1.5, '#a03020', '#d8cef6', '#f8ecec', 1.14],
    [.93, '#0b0a24', '#2a1440', '#7a2838', '#d85a34', '#b0a0f0', 1.4, '#6458b4', '#a83828', 1.5, '#a03020', '#d8cef6', '#f8ecec', 1.14]]
].map(L => { L.push([1, ...L[0].slice(1)]); return L.map(k => k.map(v => typeof v === 'string' ? C(v) : v)); });
// Dunst je Insel: [nah, fern, Bodennebel, Abfall mit der Höhe, Dichte]
const DUNST = [[60, 215, .3, .12, .012], [70, 225, .34, .09, .010], [45, 190, .42, .07, .013], [14, 92, .5, .16, .022], [34, 160, .5, .10, .016]];
// Wetter färbt alles ein: Regen kühl, Sand glühend, Schnee weiß, Nebel giftig, Asche rot
const WETTERC = [['#7f93b4', '#a4b6c8'], ['#d99a58', '#f0c080'], ['#a8bcdc', '#dfe6f4'], ['#5c8a78', '#a8c48c'], ['#5a2c40', '#c4583c']].map(p => p.map(C));
// Die Tiefe: Dunst, Licht oben, Licht unten, Gegenlicht
const TIEFLICHT = [['#1d2a20', '#b4c49a', '#6a5480', '#4a6a2c'], ['#33241a', '#dcbc8a', '#7a5a78', '#8a5a1c'], ['#142a48', '#a4ccf0', '#6468b8', '#2c6ab0'], ['#241740', '#b4a0e4', '#4a7a78', '#7a34b0'], ['#38121a', '#dc9a88', '#74486c', '#b03a1c']].map(p => p.map(C));
const _o1 = new THREE.Color(), _o2 = new THREE.Color(), _oh = { zen: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color() };
let oNacht = 0;

// ---- Himmel: Verlauf in drei Stufen, eckige Sonne, Milchstraße, zwei Monde
Object.assign(skyMat.uniforms, { mid: { value: C('#8cf') }, warm: { value: C('#fff') }, truebe: { value: 0 } });
skyMat.fragmentShader = `varying vec3 d; uniform vec3 top,mid,hor,warm,sd,sc; uniform float night,uTime,truebe;
float hs(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
float eck(vec2 p,float n,float dr){ float a=atan(p.y,p.x)+dr,s=6.2832/n; return length(p)*cos(mod(a,s)-s*.5)/cos(s*.5); }
void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec3 c=mix(hor,mid,smoothstep(0.,.24,h)); c=mix(c,top,smoothstep(.12,.72,h));
 float az=max(dot(normalize(v.xz+.0001),normalize(sd.xz+.0001)),0.),s=max(dot(v,sd),0.); c=mix(c,warm,pow(az,4.)*exp(-h*5.)*(1.-truebe)); c+=sc*(pow(s,7.)*.13+pow(s,40.)*.22)*mix(1.,.55,night)*(1.-truebe*.7);
 vec3 U=normalize(cross(vec3(0.,1.,0.),sd)),Q=cross(sd,U); vec2 p=vec2(dot(v,U),dot(v,Q)); float vorn=step(0.,dot(v,sd))*(1.-truebe);
 if(night<.99){ float r=eck(p,11.,.2); float st=pow(.5+.5*sin(atan(p.y,p.x)*11.+.7),3.)*smoothstep(.42,.05,length(p)); c+=warm*st*.07*vorn*(1.-night); c=mix(c,mix(vec3(1.,.98,.88),warm,.25),smoothstep(.058,.054,r)*vorn*(1.-night)); }
 if(night>.01){ float o=1.-truebe; vec3 ax=normalize(vec3(.45,.42,-.79)); float b=dot(v,ax),mw=exp(-b*b*14.); float w=vn(v*5.+2.)*.6+vn(v*13.)*.4; mw*=smoothstep(.25,.85,w); c+=night*o*mw*mix(vec3(.16,.2,.46),vec3(.5,.3,.52),w)*smoothstep(0.,.3,v.y);
  for(int i=0;i<2;i++){ float g=i==0?74.:150.; vec3 q=v*g,f=fract(q)-.5; float k=hs(floor(q)+float(i)*7.),gr=(k-(i==0?.988:.982-mw*.05))/.012; if(gr>0.) c+=night*o*smoothstep(i==0?.32:.42,.02,length(f))*min(gr,1.)*smoothstep(.0,.2,v.y)*(.65+.35*sin(uTime*(1.+k*2.)+k*900.))*mix(vec3(.75,.85,1.),vec3(1.,.86,.72),fract(k*317.)); }
  float r=eck(p,12.,.3); float kr=smoothstep(.012,.009,eck(p-vec2(-.016,.012),7.,0.))+smoothstep(.009,.007,eck(p-vec2(.02,-.014),6.,.4))+smoothstep(.006,.004,eck(p-vec2(.008,.024),6.,.9)); c=mix(c,mix(vec3(.96,.98,1.),vec3(.78,.84,.98),clamp(kr+smoothstep(-.01,.05,p.x)*.5,0.,1.)),smoothstep(.052,.049,r)*vorn*night);
  vec3 m2=normalize(vec3(-.62,.52,-.55)); vec2 z=vec2(dot(v,normalize(cross(vec3(0.,1.,0.),m2))),dot(v,vec3(0.,1.,0.))-m2.y); c=mix(c,vec3(1.,.8,.78),smoothstep(.021,.019,eck(z,9.,0.))*smoothstep(.016,.02,length(z-vec2(.012,.006)))*step(0.,dot(v,m2))*night*o*.9); }
 gl_FragColor=vec4(c+(hs(v*311.)-.5)*.008,1.); }`;

// ---- Wolken: ein einziges Netz statt sechzehn, unten flach, oben von der Sonne getroffen
const wolkMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sd: skyMat.uniforms.sd, hell: { value: C('#fff') }, dunkel: { value: C('#99a') }, hor: skyMat.uniforms.hor, warm: skyMat.uniforms.warm, dicht: { value: 1 } },
  vertexShader: 'attribute vec3 mitte; varying vec3 n,w; varying float u; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz-cameraPosition; u=mitte.x; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: `varying vec3 n,w; varying float u; uniform vec3 sd,hell,dunkel,hor,warm; uniform float dicht; void main(){ vec3 N=normalize(n),V=normalize(w); float l=clamp(dot(N,sd)*.55+.42+N.y*.18,0.,1.); vec3 c=mix(dunkel,hell,smoothstep(.12,.85,l)*(.35+.65*u)+.1); float g=pow(max(dot(V,sd),0.),5.); c=mix(c,warm,g*(.35+.4*u)); float f=exp(-max(V.y,0.)*9.); c=mix(c,mix(hor,warm,pow(max(dot(normalize(V.xz),normalize(sd.xz+.001)),0.),4.)),f*.72); gl_FragColor=vec4(c,smoothstep(.0,.05,V.y)*dicht); }` });
{ while (clouds.children.length) { const m = clouds.children[0]; clouds.remove(m); m.geometry.dispose(); }
  const r = rng(41), P = [], N = [], M = [], blob = (g, cx, cy, cz, sx, sy, sz, y0, hi) => { const p = g.attributes.position, v = []; for (let i = 0; i < p.count; i++) v.push([cx + p.getX(i) * sx, Math.max(y0 + (p.getX(i) * p.getZ(i)) * .6, cy + p.getY(i) * sy), cz + p.getZ(i) * sz]); for (let i = 0; i < v.length; i += 3) { const [a, b, c] = [v[i], v[i + 1], v[i + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx1 = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; let nx = uy * wz - uz * wy, ny = uz * wx1 - ux * wz, nz = ux * wy - uy * wx1; const l = Math.hypot(nx, ny, nz); if (l < .01) continue; for (const q of [a, b, c]) { P.push(...q); N.push(nx / l, ny / l, nz / l); M.push(clamp((q[1] - y0) / hi, 0, 1), 0, 0); } } };
  for (let i = 0; i < 19; i++) { const nah = i > 12, a = i * 2.4 + r() * .7, R0 = nah ? 130 + r() * 110 : 330 + r() * 170, X = Math.cos(a) * R0, Z = Math.sin(a) * R0, y0 = nah ? 112 + r() * 50 : 34 + r() * 74, br = nah ? 11 + r() * 9 : 26 + r() * 26, n = nah ? 4 : 6, ca = Math.cos(a + PI / 2), sa = Math.sin(a + PI / 2); for (let j = 0; j < n; j++) { const q = n > 1 ? j / (n - 1) * 2 - 1 : 0, gr = br * (.62 + (1 - q * q) * .55 + r() * .18), o = q * br * 1.75; blob(lumpy(ico(1, 1), .16, i * 9 + j), X + ca * o, y0 + gr * .22, Z + sa * o + (r() - .5) * br * .5, gr, gr * (nah ? .42 : .62), gr * .8, y0, br * .75); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('mitte', new THREE.Float32BufferAttribute(M, 3)); const m = new THREE.Mesh(g, wolkMat); m.frustumCulled = false; m.renderOrder = -8; clouds.add(m); clouds.userData.mat = wolkMat; }

// ---- Am Horizont liegen die anderen Inseln: wohin die Reise noch geht
const fernMat = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { sd: skyMat.uniforms.sd, hor: skyMat.uniforms.hor, mid: skyMat.uniforms.mid, warm: skyMat.uniforms.warm, isl: { value: 0 }, klar: { value: 1 }, li: { value: C('#fff') }, night: skyMat.uniforms.night },
  vertexShader: 'attribute vec3 color; attribute float nr; uniform float isl; varying vec3 c,w,n; varying float h,gl; void main(){ c=color; n=normal; gl=step(1.4,color.r); vec4 p=vec4(position,1.); if(abs(nr-isl)<.5) p.xyz=vec3(0.,-90.,0.); h=p.y-11.; w=p.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'varying vec3 c,w,n; varying float h,gl; uniform vec3 sd,hor,mid,warm,li; uniform float klar,night; void main(){ vec3 V=normalize(w); float s=max(dot(normalize(n),sd),0.); vec3 k=c*(li*(.3+.75*s)+mid*.25); vec3 H=mix(hor,warm,pow(max(dot(normalize(V.xz),normalize(sd.xz+.001)),0.),4.)); float f=mix(.4,.96,exp(-max(h,0.)*.055)); k=mix(k,mix(H,mid,.25),f); k=mix(k,vec3(1.,.42,.16),gl*(.35+.5*night)); gl_FragColor=vec4(mix(H,k,klar),1.); }' });
const ferne = (() => {
  const T = [], berg = (nr, a, R0, parts) => { const X = 128 + Math.sin(a) * R0, Z = 128 + Math.cos(a) * R0, ro = a + PI; for (const [g, c, x, y, z, sx, sy, sz, ry = 0] of parts) T.push([g, c, new THREE.Matrix4().makeRotationY(ro).setPosition(X, 10, Z).multiply(at(x, y, z, 0, ry, 0, sx, sy, sz)), nr]); }, k = (n, s) => lumpy(new THREE.ConeGeometry(1, 1, n, 2), .2, s), z = (n, o, s) => lumpy(new THREE.CylinderGeometry(o, 1, 1, n, 2), .12, s), b = s => lumpy(ico(1, 1), .22, s);
  berg(0, -.75, 330, [[b(1), '#6fb35c', 0, 0, 0, 52, 9, 24], [k(9, 2), '#7cbc66', 14, 9, 0, 28, 26, 20], [b(3), '#ffa8c6', 15, 24, 0, 12, 7, 10], [b(4), '#ff9cc0', -20, 9, 4, 13, 5, 9], [b(5), '#ffb8d0', -36, 6, 2, 9, 4, 7]]);
  berg(1, .72, 335, [[b(6), '#ecbb74', 0, 0, 0, 56, 6, 22], [z(8, .8, 7), '#cf7448', -14, 9, 0, 17, 20, 13], [z(7, .82, 8), '#d98254', 16, 6, 2, 12, 14, 10], [z(6, .7, 9), '#c0603c', 32, 5, 0, 5, 18, 5]]);
  berg(2, PI + .62, 345, [[b(10), '#c8d8f0', 0, 0, 0, 50, 7, 22], [k(6, 11), '#8fa4d8', -10, 22, 0, 24, 46, 18], [k(6, 12), '#f4f8ff', -10, 35, 0, 13, 24, 11], [k(6, 13), '#9cb0e0', 16, 15, 4, 18, 32, 14], [k(6, 14), '#f4f8ff', 16, 24, 4, 9.5, 17, 8]]);
  berg(3, PI - .95, 325, [[b(15), '#4f7c62', 0, 0, 0, 50, 5, 20], [z(6, .7, 16), '#a8a0b8', 8, 10, 0, 2.6, 22, 2.6], [b(17), '#8a58c0', 8, 22, 0, 15, 5.5, 12], [z(6, .7, 18), '#a8a0b8', -17, 6, 3, 1.8, 13, 1.8], [b(19), '#9c6ad0', -17, 13, 3, 9, 3.4, 8]]);
  berg(4, 1.75, 350, [[b(20), '#4a3a52', 0, 0, 0, 54, 6, 24], [z(9, .42, 21), '#4c3850', 0, 16, 0, 34, 36, 26], [z(9, .9, 22), '#ff5a24', 0, 33.4, 0, 14, 2.4, 11]]);
  berg(9, -1.9, 370, [[b(24), '#7a9a78', 0, 0, 0, 24, 6, 12], [k(6, 25), '#8a90a0', 4, 8, 0, 9, 17, 8]]); berg(9, .08, 380, [[b(26), '#8a9a88', 0, 0, 0, 17, 5, 9], [z(5, .6, 27), '#9a94a4', -4, 6, 0, 3.4, 15, 3.4], [z(5, .6, 28), '#9a94a4', 5, 5, 0, 3, 12, 3], [b(29), '#9a94a4', 0, 13, 0, 7, 2, 3]]);
  const g = merge(T, true), nr = []; T.forEach(([q, , , n]) => { const c = (q.index ? q.index.count : q.attributes.position.count); for (let i = 0; i < c; i++) nr.push(n); }); { const c = g.attributes.color, w = C('#ff5a24'); for (let i = 0; i < c.count; i++) if (Math.abs(c.getX(i) - w.r) < .01 && Math.abs(c.getY(i) - w.g) < .01) c.setX(i, 1.6); } g.setAttribute('nr', new THREE.Float32BufferAttribute(nr, 1)); const m = new THREE.Mesh(g, fernMat); m.frustumCulled = false; m.renderOrder = -7; scene.add(m); return m;
})();

// ---- Licht und Farbe für diesen Augenblick (wird pro Bild aufgerufen, legt nichts an)
function updateSky(t, focus, cam, open) {
  if (G.state === 'titel') t = .54; // Titelbild: goldene Stunde, der Weg führt den Blick hinauf zum Herzbaum
  const tief = W.isl === 5, F = FARBWELT[tief ? 0 : W.isl], u = skyMat.uniforms; let i = 0; while (i < F.length - 2 && F[i + 1][0] < t) i++; const a = F[i], b = F[i + 1], k = smooth(0, 1, clamp((t - a[0]) / (b[0] - a[0]), 0, 1)), w = W.wx * (W.isl === 4 ? .35 : .8), wc = WETTERC[tief ? 0 : W.isl], pur = (W.pur || 0);
  const n = u.night.value = oNacht = smooth(.685, .74, t) * (1 - smooth(.94, .99, t)), tag = t < .705 || t > .975, ph = tag ? (t > .9 ? t - 1 : t) / DAYEND : (t - .705) / .27, el = Math.max(.14, Math.sin(clamp(ph, .03, .97) * PI)), az = ph * PI; sunDir.set(Math.cos(az), Math.max(.4, el * 1.1), .45).normalize(); u.sd.value.set(Math.cos(az), el * 1.1, .45).normalize();
  u.top.value.copy(a[1]).lerp(b[1], k).lerp(_o1.copy(wc[0]).multiplyScalar(1 - n * .72), w); u.mid.value.copy(a[2]).lerp(b[2], k).lerp(_o1.copy(wc[0]).lerp(wc[1], .5).multiplyScalar(1 - n * .68), w); u.hor.value.copy(a[3]).lerp(b[3], k).lerp(_o1.copy(wc[1]).multiplyScalar(1 - n * .62), w); u.warm.value.copy(a[4]).lerp(b[4], k).lerp(u.hor.value, w); u.truebe.value = w;
  sunL.color.copy(a[5]).lerp(b[5], k); sunL.intensity = lerp(a[6], b[6], k) * (1 - W.wx * (W.isl === 4 ? .2 : .55)); hemi.color.copy(a[7]).lerp(b[7], k); hemi.groundColor.copy(a[8]).lerp(b[8], k); hemi.intensity = lerp(a[9], b[9], k) * lerp(.95, 1, open) * (1 + .4 * smooth(.5, .585, t) * (1 - smooth(.66, .74, t))); OU.uOFuell.value.copy(a[10]).lerp(b[10], k).multiplyScalar(lerp(.35, .55, open)); OU.uOTief.value.copy(a[11]).lerp(b[11], k); OU.uOHoch.value.copy(a[12]).lerp(b[12], k); OU.uOSat.value = lerp(a[13], b[13], k) * (1 - W.wx * .12);
  if (pur > 0) { u.top.value.lerp(_o1.set('#2a0c4a'), pur * .85); u.mid.value.lerp(_o1.set('#6a1a78'), pur * .8); u.hor.value.lerp(_o1.set('#c03a8a'), pur * .75); u.warm.value.lerp(_o1.set('#ff7ac0'), pur * .8); sunL.color.lerp(_o1.set('#ff7ad0'), pur * .7); hemi.color.lerp(_o1.set('#c070d0'), pur * .55); }
  u.sc.value.copy(sunL.color); OU.uOSonne.value.copy(u.sd.value);
  const d = DUNST[tief ? 0 : W.isl], fz = 1 - W.wx * (W.isl === 1 || W.isl === 2 ? .58 : .4), zu = lerp(.2, 1, open); scene.fog.color.copy(u.hor.value); OU.uOWarm.value.copy(u.warm.value);
  if (tief) { const hi = W.flug && W.rooms.length === 2, L = hi ? TRHIMMEL : W.floor >= 1000 ? TRFARB[W.thema].l : TIEFLICHT[W.thema]; scene.fog.color.copy(L[0]); OU.uOWarm.value.copy(L[0]); scene.fog.near = 14; scene.fog.far = 78; sunL.intensity = 0; hemi.color.copy(L[1]); hemi.groundColor.copy(L[2]); hemi.intensity = hi ? 2.6 : 1.55; if (hi) { scene.fog.near = 34; scene.fog.far = 118; } OU.uOFuell.value.copy(L[3]).multiplyScalar(.8); OU.uODunst.value.set(.34, .14, .035); OU.uOTief.value.set('#e2dcff'); OU.uOHoch.value.set('#fff8ee'); OU.uOSat.value = 1.12; }
  else { _o1.set('#141a38').lerp(u.mid.value, .16); scene.fog.color.lerp(_o1, 1 - zu); OU.uOWarm.value.lerp(_o1, 1 - zu); scene.fog.near = lerp(9, d[0] * fz, open); scene.fog.far = lerp(62, d[1] * fz, open); OU.uODunst.value.set(clamp(d[2] * (1 + n * .25 + smooth(.55, .62, t) * (1 - n) * .3) + W.wx * .12, 0, .85) * open, d[3], d[4] * (1 + W.wx)); }
  const st = 84 / 2048, fx = Math.round(focus.x / st) * st, fz1 = Math.round(focus.z / st) * st; sunL.target.position.set(fx, focus.y, fz1); sunL.position.copy(sunL.target.position).addScaledVector(sunDir, 95); sunL.shadow.autoUpdate = !tief;
  cam.updateMatrixWorld(); OU.uOLv.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); OU.uOFv.value.set(-sunDir.x, .12, -sunDir.z).normalize().transformDirection(cam.matrixWorldInverse); OU.uOGegen.value.copy(sunL.color).multiplyScalar(sunL.intensity * .16 * open);
  const q = waterMat.uniforms; q.fogC.value.copy(scene.fog.color); q.warm.value.copy(OU.uOWarm.value); q.sdir.value.copy(u.sd.value); q.himmel.value.copy(u.mid.value).lerp(u.hor.value, .45); q.near.value = scene.fog.near; q.far.value = scene.fog.far; q.sun.value.copy(sunL.color).multiplyScalar(sunL.intensity / 2.9); q.schatt.value.copy(hemi.color).multiplyScalar(hemi.intensity / 1.5); q.nacht.value = n;
  dome.position.copy(cam.position); clouds.visible = dome.visible = ferne.visible = !tief; clouds.position.set(cam.position.x, 0, cam.position.z); clouds.rotation.y = G.t * .0016; const c = wolkMat.uniforms; c.hell.value.copy(sunL.color).multiplyScalar(lerp(.99, .42, n)).lerp(u.hor.value, .22); c.dunkel.value.copy(hemi.color).multiplyScalar(lerp(.86, .42, n)).lerp(u.mid.value, .5); if (W.isl === 4) { c.hell.value.set('#ff8a50').multiplyScalar(lerp(.95, .7, n)); c.dunkel.value.set('#3a2038'); } c.dicht.value = W.isl === 3 ? .35 : .96; fernMat.uniforms.isl.value = W.isl; fernMat.uniforms.klar.value = clamp((W.isl === 3 ? .35 : 1) - W.wx * .9, 0, 1) * smooth(.2, .6, open); fernMat.uniforms.li.value.copy(sunL.color).multiplyScalar(lerp(1, .4, n));
}

// ===============================================================
// Meer: Farbstufen nach Tiefe, Facetten im Licht, Schaumkante, Glitzerbahn zur Sonne
// ===============================================================
Object.assign(waterMat.uniforms, { warm: { value: C('#fff') }, schatt: { value: C('#fff') }, nacht: { value: 0 }, c0: { value: C('#cff') } });
waterMat.fragmentShader = `uniform float uTime,near,far,lava,nacht; uniform vec3 c0,c1,c2,sdir,himmel,warm,schatt,fogC,sun; uniform sampler2D hm; varying vec3 w; varying float fd,tf;
float n(vec2 p){ return sin(p.x*1.7+sin(p.y*1.3+uTime*.6))*sin(p.y*1.9+sin(p.x*1.1-uTime*.5)); }
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
void main(){ vec3 N=normalize(cross(dFdx(w),dFdy(w))); if(N.y<0.) N=-N; vec3 V=normalize(cameraPosition-w); float d=(w.x<0.||w.z<0.||w.x>256.||w.z>256.)?9.8:12.-texture2D(hm,(w.xz+.5)/257.).r;
 vec3 S=normalize(sdir); float sl=dot(N,S),k=smoothstep(0.,7.5,d+N.x*1.2); vec3 c=mix(c0,c1,smoothstep(0.,1.5,d)); c=mix(c,c2,smoothstep(1.6,8.6,d+N.x*1.4)); float fern=smoothstep(170.,20.,fd);
 float wog=.9+.16*n(w.xz*.05); c*=wog*(1.+(N.x*1.1+N.z*.7)*fern);
 if(lava>.5){ float kr=smoothstep(.0,.55,n(w.xz*.2+uTime*.03)+N.x*1.8+.25*n(w.xz*.7)); vec3 ma=mix(vec3(.2,.07,.13),vec3(.34,.11,.13),clamp(N.x*3.+.5,0.,1.)); c=mix(mix(vec3(1.,.36,.08),vec3(1.,.78,.26),clamp(n(w.xz*.33-uTime*.05)*.5+.5+N.z,0.,1.)),ma,kr*.94); float ra=smoothstep(1.7,.2,d+.4*n(w.xz*.8)); c=mix(c,vec3(1.,.86,.42),ra*.85); }
 else { c*=schatt*.66+sun*(.44+.36*clamp(sl,0.,1.)); float fr=pow(1.-max(dot(N,V),0.),3.); vec3 Rf=reflect(-V,N); vec3 hi=mix(himmel,warm,pow(max(dot(normalize(Rf.xz+.0001),normalize(S.xz)),0.),6.)*.8); c=mix(c,hi,clamp(fr*.62,0.,.62));
  float sp=max(dot(Rf,S),0.); vec2 ce=floor(w.xz*1.4); float fu=step(.72,hs(ce+floor(uTime*1.6+hs(ce)*7.))); c+=warm*sun*(pow(sp,70.)*.75+pow(sp,14.)*fu*.55*fern);
  float f1=smoothstep(.62,.5,d+.26*sin(uTime*1.05+w.x*.35+w.z*.28)+.22*n(w.xz*1.3)); float f2=smoothstep(.09,.05,abs(fract(d*.38-uTime*.09+.06*n(w.xz*.6))-.5))*smoothstep(3.4,1.2,d)*smoothstep(.4,.8,d)*step(-.25,n(w.xz*.7)); vec3 sc=mix(vec3(1.),himmel,.18)*(schatt*.45+sun*.62); c=mix(c,sc,max(f1*.95,f2*.6)); k=max(k,max(f1,f2*.7)); }
 float a=mix(.5,.95,k); a=max(a,lava); float fo=smoothstep(near,far,fd); vec3 oD=normalize(w-cameraPosition); vec3 fc=mix(fogC,warm,pow(max(dot(normalize(oD.xz+.0001),normalize(S.xz)),0.),4.)); gl_FragColor=vec4(mix(c,fc,fo),mix(a,1.,fo)); }`;
const WASSER = [['#c4f6e2', '#56d6cc', '#1c86c6'], ['#d6fbe0', '#4fdccb', '#127f9e'], ['#dcf8ff', '#7cc8ee', '#2a55a8'], ['#a8c886', '#4a9a80', '#173c50'], ['#ffe08a', '#ff8a2a', '#e0431a']];
// Wird beim Bau des Meeres aufgerufen
function wasserFarbe() { const u = waterMat.uniforms, w = WASSER[W.isl]; u.c0.value.set(w[0]); u.c1.value.set(w[1]); u.c2.value.set(w[2]); }
