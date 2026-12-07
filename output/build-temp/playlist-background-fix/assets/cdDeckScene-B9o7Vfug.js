import{ac as ep,bP as gh,bH as Na,bQ as tp,bO as _h,b as np,bR as ip}from"./index-B0610AS9.js";import{d as Nf,e as rp,s as pl,a as sp,S as ap,f as op}from"./cdDiscArtwork-D3zbe3lQ.js";import"./vendor-react-CGZ1cZxm.js";/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const ou="183",lp=0,xh=1,cp=2,ra=1,up=2,Qs=3,Mr=0,Rn=1,Bn=2,$i=0,vs=1,vh=2,Mh=3,yh=4,hp=5,Ur=100,fp=101,dp=102,pp=103,mp=104,gp=200,_p=201,xp=202,vp=203,lc=204,cc=205,Mp=206,yp=207,Sp=208,bp=209,Ep=210,Tp=211,wp=212,Ap=213,Rp=214,uc=0,hc=1,fc=2,bs=3,dc=4,pc=5,mc=6,gc=7,Ff=0,Cp=1,Pp=2,Pi=0,Of=1,Bf=2,zf=3,lu=4,kf=5,Vf=6,Gf=7,Hf=300,Or=301,Es=302,ml=303,gl=304,ma=306,To=1e3,Yi=1001,_c=1002,tn=1003,Dp=1004,Fa=1005,fn=1006,_l=1007,Fr=1008,zn=1009,Wf=1010,Xf=1011,ua=1012,cu=1013,Di=1014,fi=1015,di=1016,uu=1017,hu=1018,Ts=1020,qf=35902,Yf=35899,$f=1021,Zf=1022,Kn=1023,Ki=1026,gr=1027,fu=1028,du=1029,ws=1030,pu=1031,mu=1033,xo=33776,vo=33777,Mo=33778,yo=33779,xc=35840,vc=35841,Mc=35842,yc=35843,Sc=36196,bc=37492,Ec=37496,Tc=37488,wc=37489,Ac=37490,Rc=37491,Cc=37808,Pc=37809,Dc=37810,Lc=37811,Ic=37812,Uc=37813,Nc=37814,Fc=37815,Oc=37816,Bc=37817,zc=37818,kc=37819,Vc=37820,Gc=37821,Hc=36492,Wc=36494,Xc=36495,qc=36283,Yc=36284,$c=36285,Zc=36286,Lp=3200,Kf=0,Ip=1,mr="",on="srgb",Br="srgb-linear",wo="linear",wt="srgb",Wi=7680,Sh=7681,xl=514,Ao=519,Up=512,Np=513,Fp=514,gu=515,Op=516,Bp=517,_u=518,zp=519,bh=35044,Eh="300 es",Ci=2e3,ha=2001;function kp(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Ro(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Vp(){const i=Ro("canvas");return i.style.display="block",i}const Th={};function wh(...i){const e="THREE."+i.shift();console.log(e,...i)}function jf(i){const e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function rt(...i){i=jf(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function vt(...i){i=jf(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function Co(...i){const e=i.join(" ");e in Th||(Th[e]=!0,rt(...i))}function Gp(i,e,t){return new Promise(function(n,r){function s(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:r();break;case i.TIMEOUT_EXPIRED:setTimeout(s,t);break;default:n()}}setTimeout(s,t)})}const Hp={[uc]:hc,[fc]:mc,[dc]:gc,[bs]:pc,[hc]:uc,[mc]:fc,[gc]:dc,[pc]:bs};class Ps{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const r=n[e];if(r!==void 0){const s=r.indexOf(t);s!==-1&&r.splice(s,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const r=n.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,e);e.target=null}}}const _n=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],vl=Math.PI/180,Kc=180/Math.PI;function Ds(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(_n[i&255]+_n[i>>8&255]+_n[i>>16&255]+_n[i>>24&255]+"-"+_n[e&255]+_n[e>>8&255]+"-"+_n[e>>16&15|64]+_n[e>>24&255]+"-"+_n[t&63|128]+_n[t>>8&255]+"-"+_n[t>>16&255]+_n[t>>24&255]+_n[n&255]+_n[n>>8&255]+_n[n>>16&255]+_n[n>>24&255]).toLowerCase()}function dt(i,e,t){return Math.max(e,Math.min(t,i))}function Wp(i,e){return(i%e+e)%e}function Ml(i,e,t){return(1-t)*i+t*e}function Xi(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Rt(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}class Ae{constructor(e=0,t=0){Ae.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=dt(this.x,e.x,t.x),this.y=dt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=dt(this.x,e,t),this.y=dt(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(dt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),r=Math.sin(t),s=this.x-e.x,a=this.y-e.y;return this.x=s*n-a*r+e.x,this.y=s*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Ls{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,s,a,o){let l=n[r+0],u=n[r+1],h=n[r+2],d=n[r+3],f=s[a+0],c=s[a+1],_=s[a+2],S=s[a+3];if(d!==S||l!==f||u!==c||h!==_){let g=l*f+u*c+h*_+d*S;g<0&&(f=-f,c=-c,_=-_,S=-S,g=-g);let p=1-o;if(g<.9995){const E=Math.acos(g),M=Math.sin(E);p=Math.sin(p*E)/M,o=Math.sin(o*E)/M,l=l*p+f*o,u=u*p+c*o,h=h*p+_*o,d=d*p+S*o}else{l=l*p+f*o,u=u*p+c*o,h=h*p+_*o,d=d*p+S*o;const E=1/Math.sqrt(l*l+u*u+h*h+d*d);l*=E,u*=E,h*=E,d*=E}}e[t]=l,e[t+1]=u,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,r,s,a){const o=n[r],l=n[r+1],u=n[r+2],h=n[r+3],d=s[a],f=s[a+1],c=s[a+2],_=s[a+3];return e[t]=o*_+h*d+l*c-u*f,e[t+1]=l*_+h*f+u*d-o*c,e[t+2]=u*_+h*c+o*f-l*d,e[t+3]=h*_-o*d-l*f-u*c,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,r=e._y,s=e._z,a=e._order,o=Math.cos,l=Math.sin,u=o(n/2),h=o(r/2),d=o(s/2),f=l(n/2),c=l(r/2),_=l(s/2);switch(a){case"XYZ":this._x=f*h*d+u*c*_,this._y=u*c*d-f*h*_,this._z=u*h*_+f*c*d,this._w=u*h*d-f*c*_;break;case"YXZ":this._x=f*h*d+u*c*_,this._y=u*c*d-f*h*_,this._z=u*h*_-f*c*d,this._w=u*h*d+f*c*_;break;case"ZXY":this._x=f*h*d-u*c*_,this._y=u*c*d+f*h*_,this._z=u*h*_+f*c*d,this._w=u*h*d-f*c*_;break;case"ZYX":this._x=f*h*d-u*c*_,this._y=u*c*d+f*h*_,this._z=u*h*_-f*c*d,this._w=u*h*d+f*c*_;break;case"YZX":this._x=f*h*d+u*c*_,this._y=u*c*d+f*h*_,this._z=u*h*_-f*c*d,this._w=u*h*d-f*c*_;break;case"XZY":this._x=f*h*d-u*c*_,this._y=u*c*d-f*h*_,this._z=u*h*_+f*c*d,this._w=u*h*d+f*c*_;break;default:rt("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],r=t[4],s=t[8],a=t[1],o=t[5],l=t[9],u=t[2],h=t[6],d=t[10],f=n+o+d;if(f>0){const c=.5/Math.sqrt(f+1);this._w=.25/c,this._x=(h-l)*c,this._y=(s-u)*c,this._z=(a-r)*c}else if(n>o&&n>d){const c=2*Math.sqrt(1+n-o-d);this._w=(h-l)/c,this._x=.25*c,this._y=(r+a)/c,this._z=(s+u)/c}else if(o>d){const c=2*Math.sqrt(1+o-n-d);this._w=(s-u)/c,this._x=(r+a)/c,this._y=.25*c,this._z=(l+h)/c}else{const c=2*Math.sqrt(1+d-n-o);this._w=(a-r)/c,this._x=(s+u)/c,this._y=(l+h)/c,this._z=.25*c}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(dt(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,r=e._y,s=e._z,a=e._w,o=t._x,l=t._y,u=t._z,h=t._w;return this._x=n*h+a*o+r*u-s*l,this._y=r*h+a*l+s*o-n*u,this._z=s*h+a*u+n*l-r*o,this._w=a*h-n*o-r*l-s*u,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,s=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,s=-s,a=-a,o=-o);let l=1-t;if(o<.9995){const u=Math.acos(o),h=Math.sin(u);l=Math.sin(l*u)/h,t=Math.sin(t*u)/h,this._x=this._x*l+n*t,this._y=this._y*l+r*t,this._z=this._z*l+s*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+r*t,this._z=this._z*l+s*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class B{constructor(e=0,t=0,n=0){B.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Ah.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Ah.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6]*r,this.y=s[1]*t+s[4]*n+s[7]*r,this.z=s[2]*t+s[5]*n+s[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,r=this.z,s=e.elements,a=1/(s[3]*t+s[7]*n+s[11]*r+s[15]);return this.x=(s[0]*t+s[4]*n+s[8]*r+s[12])*a,this.y=(s[1]*t+s[5]*n+s[9]*r+s[13])*a,this.z=(s[2]*t+s[6]*n+s[10]*r+s[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,r=this.z,s=e.x,a=e.y,o=e.z,l=e.w,u=2*(a*r-o*n),h=2*(o*t-s*r),d=2*(s*n-a*t);return this.x=t+l*u+a*d-o*h,this.y=n+l*h+o*u-s*d,this.z=r+l*d+s*h-a*u,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[4]*n+s[8]*r,this.y=s[1]*t+s[5]*n+s[9]*r,this.z=s[2]*t+s[6]*n+s[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=dt(this.x,e.x,t.x),this.y=dt(this.y,e.y,t.y),this.z=dt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=dt(this.x,e,t),this.y=dt(this.y,e,t),this.z=dt(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,r=e.y,s=e.z,a=t.x,o=t.y,l=t.z;return this.x=r*l-s*o,this.y=s*a-n*l,this.z=n*o-r*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return yl.copy(this).projectOnVector(e),this.sub(yl)}reflect(e){return this.sub(yl.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(dt(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const yl=new B,Ah=new Ls;class ut{constructor(e,t,n,r,s,a,o,l,u){ut.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,s,a,o,l,u)}set(e,t,n,r,s,a,o,l,u){const h=this.elements;return h[0]=e,h[1]=r,h[2]=o,h[3]=t,h[4]=s,h[5]=l,h[6]=n,h[7]=a,h[8]=u,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,r=t.elements,s=this.elements,a=n[0],o=n[3],l=n[6],u=n[1],h=n[4],d=n[7],f=n[2],c=n[5],_=n[8],S=r[0],g=r[3],p=r[6],E=r[1],M=r[4],b=r[7],P=r[2],A=r[5],I=r[8];return s[0]=a*S+o*E+l*P,s[3]=a*g+o*M+l*A,s[6]=a*p+o*b+l*I,s[1]=u*S+h*E+d*P,s[4]=u*g+h*M+d*A,s[7]=u*p+h*b+d*I,s[2]=f*S+c*E+_*P,s[5]=f*g+c*M+_*A,s[8]=f*p+c*b+_*I,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],u=e[7],h=e[8];return t*a*h-t*o*u-n*s*h+n*o*l+r*s*u-r*a*l}invert(){const e=this.elements,t=e[0],n=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],u=e[7],h=e[8],d=h*a-o*u,f=o*l-h*s,c=u*s-a*l,_=t*d+n*f+r*c;if(_===0)return this.set(0,0,0,0,0,0,0,0,0);const S=1/_;return e[0]=d*S,e[1]=(r*u-h*n)*S,e[2]=(o*n-r*a)*S,e[3]=f*S,e[4]=(h*t-r*l)*S,e[5]=(r*s-o*t)*S,e[6]=c*S,e[7]=(n*l-u*t)*S,e[8]=(a*t-n*s)*S,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,s,a,o){const l=Math.cos(s),u=Math.sin(s);return this.set(n*l,n*u,-n*(l*a+u*o)+a+e,-r*u,r*l,-r*(-u*a+l*o)+o+t,0,0,1),this}scale(e,t){return this.premultiply(Sl.makeScale(e,t)),this}rotate(e){return this.premultiply(Sl.makeRotation(-e)),this}translate(e,t){return this.premultiply(Sl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let r=0;r<9;r++)if(t[r]!==n[r])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const Sl=new ut,Rh=new ut().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ch=new ut().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Xp(){const i={enabled:!0,workingColorSpace:Br,spaces:{},convert:function(r,s,a){return this.enabled===!1||s===a||!s||!a||(this.spaces[s].transfer===wt&&(r.r=Zi(r.r),r.g=Zi(r.g),r.b=Zi(r.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===wt&&(r.r=Ms(r.r),r.g=Ms(r.g),r.b=Ms(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===mr?wo:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,a){return r.copy(this.spaces[s].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(r,s){return Co("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(r,s)},toWorkingColorSpace:function(r,s){return Co("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(r,s)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Br]:{primaries:e,whitePoint:n,transfer:wo,toXYZ:Rh,fromXYZ:Ch,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:on},outputColorSpaceConfig:{drawingBufferColorSpace:on}},[on]:{primaries:e,whitePoint:n,transfer:wt,toXYZ:Rh,fromXYZ:Ch,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:on}}}),i}const yt=Xp();function Zi(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Ms(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let ns;class qp{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ns===void 0&&(ns=Ro("canvas")),ns.width=e.width,ns.height=e.height;const r=ns.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),n=ns}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=Ro("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const r=n.getImageData(0,0,e.width,e.height),s=r.data;for(let a=0;a<s.length;a++)s[a]=Zi(s[a]/255)*255;return n.putImageData(r,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Zi(t[n]/255)*255):t[n]=Zi(t[n]);return{data:t,width:e.width,height:e.height}}else return rt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Yp=0;class xu{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Yp++}),this.uuid=Ds(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayHeight,t.displayWidth,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let a=0,o=r.length;a<o;a++)r[a].isDataTexture?s.push(bl(r[a].image)):s.push(bl(r[a]))}else s=bl(r);n.url=s}return t||(e.images[this.uuid]=n),n}}function bl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?qp.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(rt("Texture: Unable to serialize Texture."),{})}let $p=0;const El=new B;class dn extends Ps{constructor(e=dn.DEFAULT_IMAGE,t=dn.DEFAULT_MAPPING,n=Yi,r=Yi,s=fn,a=Fr,o=Kn,l=zn,u=dn.DEFAULT_ANISOTROPY,h=mr){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:$p++}),this.uuid=Ds(),this.name="",this.source=new xu(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=r,this.magFilter=s,this.minFilter=a,this.anisotropy=u,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Ae(0,0),this.repeat=new Ae(1,1),this.center=new Ae(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ut,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(El).x}get height(){return this.source.getSize(El).y}get depth(){return this.source.getSize(El).z}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){rt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const r=this[t];if(r===void 0){rt(`Texture.setValues(): property '${t}' does not exist.`);continue}r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Hf)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case To:e.x=e.x-Math.floor(e.x);break;case Yi:e.x=e.x<0?0:1;break;case _c:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case To:e.y=e.y-Math.floor(e.y);break;case Yi:e.y=e.y<0?0:1;break;case _c:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}dn.DEFAULT_IMAGE=null;dn.DEFAULT_MAPPING=Hf;dn.DEFAULT_ANISOTROPY=1;class At{constructor(e=0,t=0,n=0,r=1){At.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,r=this.z,s=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*s,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*s,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*s,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,s;const l=e.elements,u=l[0],h=l[4],d=l[8],f=l[1],c=l[5],_=l[9],S=l[2],g=l[6],p=l[10];if(Math.abs(h-f)<.01&&Math.abs(d-S)<.01&&Math.abs(_-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+S)<.1&&Math.abs(_+g)<.1&&Math.abs(u+c+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const M=(u+1)/2,b=(c+1)/2,P=(p+1)/2,A=(h+f)/4,I=(d+S)/4,y=(_+g)/4;return M>b&&M>P?M<.01?(n=0,r=.707106781,s=.707106781):(n=Math.sqrt(M),r=A/n,s=I/n):b>P?b<.01?(n=.707106781,r=0,s=.707106781):(r=Math.sqrt(b),n=A/r,s=y/r):P<.01?(n=.707106781,r=.707106781,s=0):(s=Math.sqrt(P),n=I/s,r=y/s),this.set(n,r,s,t),this}let E=Math.sqrt((g-_)*(g-_)+(d-S)*(d-S)+(f-h)*(f-h));return Math.abs(E)<.001&&(E=1),this.x=(g-_)/E,this.y=(d-S)/E,this.z=(f-h)/E,this.w=Math.acos((u+c+p-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=dt(this.x,e.x,t.x),this.y=dt(this.y,e.y,t.y),this.z=dt(this.z,e.z,t.z),this.w=dt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=dt(this.x,e,t),this.y=dt(this.y,e,t),this.z=dt(this.z,e,t),this.w=dt(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(dt(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class Zp extends Ps{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:fn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new At(0,0,e,t),this.scissorTest=!1,this.viewport=new At(0,0,e,t),this.textures=[];const r={width:e,height:t,depth:n.depth},s=new dn(r),a=n.count;for(let o=0;o<a;o++)this.textures[o]=s.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(e={}){const t={minFilter:fn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,s=this.textures.length;r<s;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const r=Object.assign({},e.textures[t].image);this.textures[t].source=new xu(r)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ln extends Zp{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Jf extends dn{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=tn,this.minFilter=tn,this.wrapR=Yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class Kp extends dn{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=tn,this.minFilter=tn,this.wrapR=Yi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class st{constructor(e,t,n,r,s,a,o,l,u,h,d,f,c,_,S,g){st.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,s,a,o,l,u,h,d,f,c,_,S,g)}set(e,t,n,r,s,a,o,l,u,h,d,f,c,_,S,g){const p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=r,p[1]=s,p[5]=a,p[9]=o,p[13]=l,p[2]=u,p[6]=h,p[10]=d,p[14]=f,p[3]=c,p[7]=_,p[11]=S,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new st().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinant()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinant()===0)return this.identity();const t=this.elements,n=e.elements,r=1/is.setFromMatrixColumn(e,0).length(),s=1/is.setFromMatrixColumn(e,1).length(),a=1/is.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*s,t[5]=n[5]*s,t[6]=n[6]*s,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,r=e.y,s=e.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(r),u=Math.sin(r),h=Math.cos(s),d=Math.sin(s);if(e.order==="XYZ"){const f=a*h,c=a*d,_=o*h,S=o*d;t[0]=l*h,t[4]=-l*d,t[8]=u,t[1]=c+_*u,t[5]=f-S*u,t[9]=-o*l,t[2]=S-f*u,t[6]=_+c*u,t[10]=a*l}else if(e.order==="YXZ"){const f=l*h,c=l*d,_=u*h,S=u*d;t[0]=f+S*o,t[4]=_*o-c,t[8]=a*u,t[1]=a*d,t[5]=a*h,t[9]=-o,t[2]=c*o-_,t[6]=S+f*o,t[10]=a*l}else if(e.order==="ZXY"){const f=l*h,c=l*d,_=u*h,S=u*d;t[0]=f-S*o,t[4]=-a*d,t[8]=_+c*o,t[1]=c+_*o,t[5]=a*h,t[9]=S-f*o,t[2]=-a*u,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){const f=a*h,c=a*d,_=o*h,S=o*d;t[0]=l*h,t[4]=_*u-c,t[8]=f*u+S,t[1]=l*d,t[5]=S*u+f,t[9]=c*u-_,t[2]=-u,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){const f=a*l,c=a*u,_=o*l,S=o*u;t[0]=l*h,t[4]=S-f*d,t[8]=_*d+c,t[1]=d,t[5]=a*h,t[9]=-o*h,t[2]=-u*h,t[6]=c*d+_,t[10]=f-S*d}else if(e.order==="XZY"){const f=a*l,c=a*u,_=o*l,S=o*u;t[0]=l*h,t[4]=-d,t[8]=u*h,t[1]=f*d+S,t[5]=a*h,t[9]=c*d-_,t[2]=_*d-c,t[6]=o*h,t[10]=S*d+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(jp,e,Jp)}lookAt(e,t,n){const r=this.elements;return In.subVectors(e,t),In.lengthSq()===0&&(In.z=1),In.normalize(),sr.crossVectors(n,In),sr.lengthSq()===0&&(Math.abs(n.z)===1?In.x+=1e-4:In.z+=1e-4,In.normalize(),sr.crossVectors(n,In)),sr.normalize(),Oa.crossVectors(In,sr),r[0]=sr.x,r[4]=Oa.x,r[8]=In.x,r[1]=sr.y,r[5]=Oa.y,r[9]=In.y,r[2]=sr.z,r[6]=Oa.z,r[10]=In.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,r=t.elements,s=this.elements,a=n[0],o=n[4],l=n[8],u=n[12],h=n[1],d=n[5],f=n[9],c=n[13],_=n[2],S=n[6],g=n[10],p=n[14],E=n[3],M=n[7],b=n[11],P=n[15],A=r[0],I=r[4],y=r[8],v=r[12],G=r[1],C=r[5],q=r[9],H=r[13],V=r[2],O=r[6],k=r[10],N=r[14],se=r[3],ae=r[7],me=r[11],ve=r[15];return s[0]=a*A+o*G+l*V+u*se,s[4]=a*I+o*C+l*O+u*ae,s[8]=a*y+o*q+l*k+u*me,s[12]=a*v+o*H+l*N+u*ve,s[1]=h*A+d*G+f*V+c*se,s[5]=h*I+d*C+f*O+c*ae,s[9]=h*y+d*q+f*k+c*me,s[13]=h*v+d*H+f*N+c*ve,s[2]=_*A+S*G+g*V+p*se,s[6]=_*I+S*C+g*O+p*ae,s[10]=_*y+S*q+g*k+p*me,s[14]=_*v+S*H+g*N+p*ve,s[3]=E*A+M*G+b*V+P*se,s[7]=E*I+M*C+b*O+P*ae,s[11]=E*y+M*q+b*k+P*me,s[15]=E*v+M*H+b*N+P*ve,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],r=e[8],s=e[12],a=e[1],o=e[5],l=e[9],u=e[13],h=e[2],d=e[6],f=e[10],c=e[14],_=e[3],S=e[7],g=e[11],p=e[15],E=l*c-u*f,M=o*c-u*d,b=o*f-l*d,P=a*c-u*h,A=a*f-l*h,I=a*d-o*h;return t*(S*E-g*M+p*b)-n*(_*E-g*P+p*A)+r*(_*M-S*P+p*I)-s*(_*b-S*A+g*I)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],u=e[7],h=e[8],d=e[9],f=e[10],c=e[11],_=e[12],S=e[13],g=e[14],p=e[15],E=t*o-n*a,M=t*l-r*a,b=t*u-s*a,P=n*l-r*o,A=n*u-s*o,I=r*u-s*l,y=h*S-d*_,v=h*g-f*_,G=h*p-c*_,C=d*g-f*S,q=d*p-c*S,H=f*p-c*g,V=E*H-M*q+b*C+P*G-A*v+I*y;if(V===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const O=1/V;return e[0]=(o*H-l*q+u*C)*O,e[1]=(r*q-n*H-s*C)*O,e[2]=(S*I-g*A+p*P)*O,e[3]=(f*A-d*I-c*P)*O,e[4]=(l*G-a*H-u*v)*O,e[5]=(t*H-r*G+s*v)*O,e[6]=(g*b-_*I-p*M)*O,e[7]=(h*I-f*b+c*M)*O,e[8]=(a*q-o*G+u*y)*O,e[9]=(n*G-t*q-s*y)*O,e[10]=(_*A-S*b+p*E)*O,e[11]=(d*b-h*A-c*E)*O,e[12]=(o*v-a*C-l*y)*O,e[13]=(t*C-n*v+r*y)*O,e[14]=(S*M-_*P-g*E)*O,e[15]=(h*P-d*M+f*E)*O,this}scale(e){const t=this.elements,n=e.x,r=e.y,s=e.z;return t[0]*=n,t[4]*=r,t[8]*=s,t[1]*=n,t[5]*=r,t[9]*=s,t[2]*=n,t[6]*=r,t[10]*=s,t[3]*=n,t[7]*=r,t[11]*=s,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),r=Math.sin(t),s=1-n,a=e.x,o=e.y,l=e.z,u=s*a,h=s*o;return this.set(u*a+n,u*o-r*l,u*l+r*o,0,u*o+r*l,h*o+n,h*l-r*a,0,u*l-r*o,h*l+r*a,s*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,s,a){return this.set(1,n,s,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){const r=this.elements,s=t._x,a=t._y,o=t._z,l=t._w,u=s+s,h=a+a,d=o+o,f=s*u,c=s*h,_=s*d,S=a*h,g=a*d,p=o*d,E=l*u,M=l*h,b=l*d,P=n.x,A=n.y,I=n.z;return r[0]=(1-(S+p))*P,r[1]=(c+b)*P,r[2]=(_-M)*P,r[3]=0,r[4]=(c-b)*A,r[5]=(1-(f+p))*A,r[6]=(g+E)*A,r[7]=0,r[8]=(_+M)*I,r[9]=(g-E)*I,r[10]=(1-(f+S))*I,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){const r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];const s=this.determinant();if(s===0)return n.set(1,1,1),t.identity(),this;let a=is.set(r[0],r[1],r[2]).length();const o=is.set(r[4],r[5],r[6]).length(),l=is.set(r[8],r[9],r[10]).length();s<0&&(a=-a),ai.copy(this);const u=1/a,h=1/o,d=1/l;return ai.elements[0]*=u,ai.elements[1]*=u,ai.elements[2]*=u,ai.elements[4]*=h,ai.elements[5]*=h,ai.elements[6]*=h,ai.elements[8]*=d,ai.elements[9]*=d,ai.elements[10]*=d,t.setFromRotationMatrix(ai),n.x=a,n.y=o,n.z=l,this}makePerspective(e,t,n,r,s,a,o=Ci,l=!1){const u=this.elements,h=2*s/(t-e),d=2*s/(n-r),f=(t+e)/(t-e),c=(n+r)/(n-r);let _,S;if(l)_=s/(a-s),S=a*s/(a-s);else if(o===Ci)_=-(a+s)/(a-s),S=-2*a*s/(a-s);else if(o===ha)_=-a/(a-s),S=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return u[0]=h,u[4]=0,u[8]=f,u[12]=0,u[1]=0,u[5]=d,u[9]=c,u[13]=0,u[2]=0,u[6]=0,u[10]=_,u[14]=S,u[3]=0,u[7]=0,u[11]=-1,u[15]=0,this}makeOrthographic(e,t,n,r,s,a,o=Ci,l=!1){const u=this.elements,h=2/(t-e),d=2/(n-r),f=-(t+e)/(t-e),c=-(n+r)/(n-r);let _,S;if(l)_=1/(a-s),S=a/(a-s);else if(o===Ci)_=-2/(a-s),S=-(a+s)/(a-s);else if(o===ha)_=-1/(a-s),S=-s/(a-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return u[0]=h,u[4]=0,u[8]=0,u[12]=f,u[1]=0,u[5]=d,u[9]=0,u[13]=c,u[2]=0,u[6]=0,u[10]=_,u[14]=S,u[3]=0,u[7]=0,u[11]=0,u[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let r=0;r<16;r++)if(t[r]!==n[r])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const is=new B,ai=new st,jp=new B(0,0,0),Jp=new B(1,1,1),sr=new B,Oa=new B,In=new B,Ph=new st,Dh=new Ls;class Li{constructor(e=0,t=0,n=0,r=Li.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const r=e.elements,s=r[0],a=r[4],o=r[8],l=r[1],u=r[5],h=r[9],d=r[2],f=r[6],c=r[10];switch(t){case"XYZ":this._y=Math.asin(dt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,c),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(f,u),this._z=0);break;case"YXZ":this._x=Math.asin(-dt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,c),this._z=Math.atan2(l,u)):(this._y=Math.atan2(-d,s),this._z=0);break;case"ZXY":this._x=Math.asin(dt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,c),this._z=Math.atan2(-a,u)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-dt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,c),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-a,u));break;case"YZX":this._z=Math.asin(dt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,u),this._y=Math.atan2(-d,s)):(this._x=0,this._y=Math.atan2(o,c));break;case"XZY":this._z=Math.asin(-dt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,u),this._y=Math.atan2(o,s)):(this._x=Math.atan2(-h,c),this._y=0);break;default:rt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Ph.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Ph,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Dh.setFromEuler(this),this.setFromQuaternion(Dh,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Li.DEFAULT_ORDER="XYZ";class vu{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Qp=0;const Lh=new B,rs=new Ls,zi=new st,Ba=new B,Gs=new B,em=new B,tm=new Ls,Ih=new B(1,0,0),Uh=new B(0,1,0),Nh=new B(0,0,1),Fh={type:"added"},nm={type:"removed"},ss={type:"childadded",child:null},Tl={type:"childremoved",child:null};class cn extends Ps{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Qp++}),this.uuid=Ds(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=cn.DEFAULT_UP.clone();const e=new B,t=new Li,n=new Ls,r=new B(1,1,1);function s(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(s),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new st},normalMatrix:{value:new ut}}),this.matrix=new st,this.matrixWorld=new st,this.matrixAutoUpdate=cn.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=cn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new vu,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return rs.setFromAxisAngle(e,t),this.quaternion.multiply(rs),this}rotateOnWorldAxis(e,t){return rs.setFromAxisAngle(e,t),this.quaternion.premultiply(rs),this}rotateX(e){return this.rotateOnAxis(Ih,e)}rotateY(e){return this.rotateOnAxis(Uh,e)}rotateZ(e){return this.rotateOnAxis(Nh,e)}translateOnAxis(e,t){return Lh.copy(e).applyQuaternion(this.quaternion),this.position.add(Lh.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ih,e)}translateY(e){return this.translateOnAxis(Uh,e)}translateZ(e){return this.translateOnAxis(Nh,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(zi.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Ba.copy(e):Ba.set(e,t,n);const r=this.parent;this.updateWorldMatrix(!0,!1),Gs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?zi.lookAt(Gs,Ba,this.up):zi.lookAt(Ba,Gs,this.up),this.quaternion.setFromRotationMatrix(zi),r&&(zi.extractRotation(r.matrixWorld),rs.setFromRotationMatrix(zi),this.quaternion.premultiply(rs.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(vt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Fh),ss.child=e,this.dispatchEvent(ss),ss.child=null):vt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(nm),Tl.child=e,this.dispatchEvent(Tl),Tl.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),zi.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),zi.multiply(e.parent.matrixWorld)),e.applyMatrix4(zi),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Fh),ss.child=e,this.dispatchEvent(ss),ss.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const r=this.children;for(let s=0,a=r.length;s<a;s++)r[s].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Gs,e,em),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Gs,tm,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,r=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*n-s[8]*r,s[13]+=n-s[1]*t-s[5]*n-s[9]*r,s[14]+=r-s[2]*t-s[6]*n-s[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const r=this.children;for(let s=0,a=r.length;s<a;s++)r[s].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const r={};r.uuid=this.uuid,r.type=this.type,this.name!==""&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function s(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(e.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let u=0,h=l.length;u<h;u++){const d=l[u];s(e.shapes,d)}else s(e.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,u=this.material.length;l<u;l++)o.push(s(e.materials,this.material[l]));r.material=o}else r.material=s(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];r.animations.push(s(e.animations,l))}}if(t){const o=a(e.geometries),l=a(e.materials),u=a(e.textures),h=a(e.images),d=a(e.shapes),f=a(e.skeletons),c=a(e.animations),_=a(e.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),u.length>0&&(n.textures=u),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),f.length>0&&(n.skeletons=f),c.length>0&&(n.animations=c),_.length>0&&(n.nodes=_)}return n.object=r,n;function a(o){const l=[];for(const u in o){const h=o[u];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),e.pivot!==null&&(this.pivot=e.pivot.clone()),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const r=e.children[n];this.add(r.clone())}return this}}cn.DEFAULT_UP=new B(0,1,0);cn.DEFAULT_MATRIX_AUTO_UPDATE=!0;cn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Yn extends cn{constructor(){super(),this.isGroup=!0,this.type="Group"}}const im={type:"move"};class wl{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Yn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Yn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new B,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new B),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Yn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new B,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new B),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,s=null,a=null;const o=this._targetRay,l=this._grip,u=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(u&&e.hand){a=!0;for(const S of e.hand.values()){const g=t.getJointPose(S,n),p=this._getHandJoint(u,S);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}const h=u.joints["index-finger-tip"],d=u.joints["thumb-tip"],f=h.position.distanceTo(d.position),c=.02,_=.005;u.inputState.pinching&&f>c+_?(u.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!u.inputState.pinching&&f<=c-_&&(u.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(s=t.getPose(e.gripSpace,n),s!==null&&(l.matrix.fromArray(s.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,s.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(s.linearVelocity)):l.hasLinearVelocity=!1,s.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(s.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&s!==null&&(r=s),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(im)))}return o!==null&&(o.visible=r!==null),l!==null&&(l.visible=s!==null),u!==null&&(u.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Yn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const Qf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ar={h:0,s:0,l:0},za={h:0,s:0,l:0};function Al(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class lt{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=on){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,yt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=yt.workingColorSpace){return this.r=e,this.g=t,this.b=n,yt.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=yt.workingColorSpace){if(e=Wp(e,1),t=dt(t,0,1),n=dt(n,0,1),t===0)this.r=this.g=this.b=n;else{const s=n<=.5?n*(1+t):n+t-n*t,a=2*n-s;this.r=Al(a,s,e+1/3),this.g=Al(a,s,e),this.b=Al(a,s,e-1/3)}return yt.colorSpaceToWorking(this,r),this}setStyle(e,t=on){function n(s){s!==void 0&&parseFloat(s)<1&&rt("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let s;const a=r[1],o=r[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,t);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:rt("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){const s=r[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(s,16),t);rt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=on){const n=Qf[e.toLowerCase()];return n!==void 0?this.setHex(n,t):rt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Zi(e.r),this.g=Zi(e.g),this.b=Zi(e.b),this}copyLinearToSRGB(e){return this.r=Ms(e.r),this.g=Ms(e.g),this.b=Ms(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=on){return yt.workingToColorSpace(xn.copy(this),e),Math.round(dt(xn.r*255,0,255))*65536+Math.round(dt(xn.g*255,0,255))*256+Math.round(dt(xn.b*255,0,255))}getHexString(e=on){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=yt.workingColorSpace){yt.workingToColorSpace(xn.copy(this),t);const n=xn.r,r=xn.g,s=xn.b,a=Math.max(n,r,s),o=Math.min(n,r,s);let l,u;const h=(o+a)/2;if(o===a)l=0,u=0;else{const d=a-o;switch(u=h<=.5?d/(a+o):d/(2-a-o),a){case n:l=(r-s)/d+(r<s?6:0);break;case r:l=(s-n)/d+2;break;case s:l=(n-r)/d+4;break}l/=6}return e.h=l,e.s=u,e.l=h,e}getRGB(e,t=yt.workingColorSpace){return yt.workingToColorSpace(xn.copy(this),t),e.r=xn.r,e.g=xn.g,e.b=xn.b,e}getStyle(e=on){yt.workingToColorSpace(xn.copy(this),e);const t=xn.r,n=xn.g,r=xn.b;return e!==on?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`}offsetHSL(e,t,n){return this.getHSL(ar),this.setHSL(ar.h+e,ar.s+t,ar.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ar),e.getHSL(za);const n=Ml(ar.h,za.h,t),r=Ml(ar.s,za.s,t),s=Ml(ar.l,za.l,t);return this.setHSL(n,r,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,r=this.b,s=e.elements;return this.r=s[0]*t+s[3]*n+s[6]*r,this.g=s[1]*t+s[4]*n+s[7]*r,this.b=s[2]*t+s[5]*n+s[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const xn=new lt;lt.NAMES=Qf;class Hs extends cn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Li,this.environmentIntensity=1,this.environmentRotation=new Li,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}const oi=new B,ki=new B,Rl=new B,Vi=new B,as=new B,os=new B,Oh=new B,Cl=new B,Pl=new B,Dl=new B,Ll=new At,Il=new At,Ul=new At;class hi{constructor(e=new B,t=new B,n=new B){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),oi.subVectors(e,t),r.cross(oi);const s=r.lengthSq();return s>0?r.multiplyScalar(1/Math.sqrt(s)):r.set(0,0,0)}static getBarycoord(e,t,n,r,s){oi.subVectors(r,t),ki.subVectors(n,t),Rl.subVectors(e,t);const a=oi.dot(oi),o=oi.dot(ki),l=oi.dot(Rl),u=ki.dot(ki),h=ki.dot(Rl),d=a*u-o*o;if(d===0)return s.set(0,0,0),null;const f=1/d,c=(u*l-o*h)*f,_=(a*h-o*l)*f;return s.set(1-c-_,_,c)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Vi)===null?!1:Vi.x>=0&&Vi.y>=0&&Vi.x+Vi.y<=1}static getInterpolation(e,t,n,r,s,a,o,l){return this.getBarycoord(e,t,n,r,Vi)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(s,Vi.x),l.addScaledVector(a,Vi.y),l.addScaledVector(o,Vi.z),l)}static getInterpolatedAttribute(e,t,n,r,s,a){return Ll.setScalar(0),Il.setScalar(0),Ul.setScalar(0),Ll.fromBufferAttribute(e,t),Il.fromBufferAttribute(e,n),Ul.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Ll,s.x),a.addScaledVector(Il,s.y),a.addScaledVector(Ul,s.z),a}static isFrontFacing(e,t,n,r){return oi.subVectors(n,t),ki.subVectors(e,t),oi.cross(ki).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return oi.subVectors(this.c,this.b),ki.subVectors(this.a,this.b),oi.cross(ki).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return hi.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return hi.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,r,s){return hi.getInterpolation(e,this.a,this.b,this.c,t,n,r,s)}containsPoint(e){return hi.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return hi.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,r=this.b,s=this.c;let a,o;as.subVectors(r,n),os.subVectors(s,n),Cl.subVectors(e,n);const l=as.dot(Cl),u=os.dot(Cl);if(l<=0&&u<=0)return t.copy(n);Pl.subVectors(e,r);const h=as.dot(Pl),d=os.dot(Pl);if(h>=0&&d<=h)return t.copy(r);const f=l*d-h*u;if(f<=0&&l>=0&&h<=0)return a=l/(l-h),t.copy(n).addScaledVector(as,a);Dl.subVectors(e,s);const c=as.dot(Dl),_=os.dot(Dl);if(_>=0&&c<=_)return t.copy(s);const S=c*u-l*_;if(S<=0&&u>=0&&_<=0)return o=u/(u-_),t.copy(n).addScaledVector(os,o);const g=h*_-c*d;if(g<=0&&d-h>=0&&c-_>=0)return Oh.subVectors(s,r),o=(d-h)/(d-h+(c-_)),t.copy(r).addScaledVector(Oh,o);const p=1/(g+S+f);return a=S*p,o=f*p,t.copy(n).addScaledVector(as,a).addScaledVector(os,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class kr{constructor(e=new B(1/0,1/0,1/0),t=new B(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(li.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(li.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=li.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const s=n.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0)for(let a=0,o=s.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,li):li.fromBufferAttribute(s,a),li.applyMatrix4(e.matrixWorld),this.expandByPoint(li);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),ka.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ka.copy(n.boundingBox)),ka.applyMatrix4(e.matrixWorld),this.union(ka)}const r=e.children;for(let s=0,a=r.length;s<a;s++)this.expandByObject(r[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,li),li.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ws),Va.subVectors(this.max,Ws),ls.subVectors(e.a,Ws),cs.subVectors(e.b,Ws),us.subVectors(e.c,Ws),or.subVectors(cs,ls),lr.subVectors(us,cs),Rr.subVectors(ls,us);let t=[0,-or.z,or.y,0,-lr.z,lr.y,0,-Rr.z,Rr.y,or.z,0,-or.x,lr.z,0,-lr.x,Rr.z,0,-Rr.x,-or.y,or.x,0,-lr.y,lr.x,0,-Rr.y,Rr.x,0];return!Nl(t,ls,cs,us,Va)||(t=[1,0,0,0,1,0,0,0,1],!Nl(t,ls,cs,us,Va))?!1:(Ga.crossVectors(or,lr),t=[Ga.x,Ga.y,Ga.z],Nl(t,ls,cs,us,Va))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,li).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(li).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Gi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Gi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Gi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Gi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Gi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Gi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Gi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Gi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Gi),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const Gi=[new B,new B,new B,new B,new B,new B,new B,new B],li=new B,ka=new kr,ls=new B,cs=new B,us=new B,or=new B,lr=new B,Rr=new B,Ws=new B,Va=new B,Ga=new B,Cr=new B;function Nl(i,e,t,n,r){for(let s=0,a=i.length-3;s<=a;s+=3){Cr.fromArray(i,s);const o=r.x*Math.abs(Cr.x)+r.y*Math.abs(Cr.y)+r.z*Math.abs(Cr.z),l=e.dot(Cr),u=t.dot(Cr),h=n.dot(Cr);if(Math.max(-Math.max(l,u,h),Math.min(l,u,h))>o)return!1}return!0}const qi=rm();function rm(){const i=new ArrayBuffer(4),e=new Float32Array(i),t=new Uint32Array(i),n=new Uint32Array(512),r=new Uint32Array(512);for(let l=0;l<256;++l){const u=l-127;u<-27?(n[l]=0,n[l|256]=32768,r[l]=24,r[l|256]=24):u<-14?(n[l]=1024>>-u-14,n[l|256]=1024>>-u-14|32768,r[l]=-u-1,r[l|256]=-u-1):u<=15?(n[l]=u+15<<10,n[l|256]=u+15<<10|32768,r[l]=13,r[l|256]=13):u<128?(n[l]=31744,n[l|256]=64512,r[l]=24,r[l|256]=24):(n[l]=31744,n[l|256]=64512,r[l]=13,r[l|256]=13)}const s=new Uint32Array(2048),a=new Uint32Array(64),o=new Uint32Array(64);for(let l=1;l<1024;++l){let u=l<<13,h=0;for(;!(u&8388608);)u<<=1,h-=8388608;u&=-8388609,h+=947912704,s[l]=u|h}for(let l=1024;l<2048;++l)s[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)a[l]=l<<23;a[31]=1199570944,a[32]=2147483648;for(let l=33;l<63;++l)a[l]=2147483648+(l-32<<23);a[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(o[l]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:r,mantissaTable:s,exponentTable:a,offsetTable:o}}function Un(i){Math.abs(i)>65504&&rt("DataUtils.toHalfFloat(): Value out of range."),i=dt(i,-65504,65504),qi.floatView[0]=i;const e=qi.uint32View[0],t=e>>23&511;return qi.baseTable[t]+((e&8388607)>>qi.shiftTable[t])}function Ha(i){const e=i>>10;return qi.uint32View[0]=qi.mantissaTable[qi.offsetTable[e]+(i&1023)]+qi.exponentTable[e],qi.floatView[0]}const Qt=new B,Wa=new Ae;let sm=0;class Cn{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:sm++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=bh,this.updateRanges=[],this.gpuType=fi,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Wa.fromBufferAttribute(this,t),Wa.applyMatrix3(e),this.setXY(t,Wa.x,Wa.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Qt.fromBufferAttribute(this,t),Qt.applyMatrix3(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Qt.fromBufferAttribute(this,t),Qt.applyMatrix4(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Qt.fromBufferAttribute(this,t),Qt.applyNormalMatrix(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Qt.fromBufferAttribute(this,t),Qt.transformDirection(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=Xi(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Rt(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Xi(t,this.array)),t}setX(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Xi(t,this.array)),t}setY(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Xi(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Xi(t,this.array)),t}setW(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array),r=Rt(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,s){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array),r=Rt(r,this.array),s=Rt(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==bh&&(e.usage=this.usage),e}}class ed extends Cn{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class td extends Cn{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class am extends Cn{constructor(e,t,n){super(new Uint16Array(e),t,n),this.isFloat16BufferAttribute=!0}getX(e){let t=Ha(this.array[e*this.itemSize]);return this.normalized&&(t=Xi(t,this.array)),t}setX(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize]=Un(t),this}getY(e){let t=Ha(this.array[e*this.itemSize+1]);return this.normalized&&(t=Xi(t,this.array)),t}setY(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+1]=Un(t),this}getZ(e){let t=Ha(this.array[e*this.itemSize+2]);return this.normalized&&(t=Xi(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+2]=Un(t),this}getW(e){let t=Ha(this.array[e*this.itemSize+3]);return this.normalized&&(t=Xi(t,this.array)),t}setW(e,t){return this.normalized&&(t=Rt(t,this.array)),this.array[e*this.itemSize+3]=Un(t),this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array)),this.array[e+0]=Un(t),this.array[e+1]=Un(n),this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array),r=Rt(r,this.array)),this.array[e+0]=Un(t),this.array[e+1]=Un(n),this.array[e+2]=Un(r),this}setXYZW(e,t,n,r,s){return e*=this.itemSize,this.normalized&&(t=Rt(t,this.array),n=Rt(n,this.array),r=Rt(r,this.array),s=Rt(s,this.array)),this.array[e+0]=Un(t),this.array[e+1]=Un(n),this.array[e+2]=Un(r),this.array[e+3]=Un(s),this}}class Gt extends Cn{constructor(e,t,n){super(new Float32Array(e),t,n)}}const om=new kr,Xs=new B,Fl=new B;class ga{constructor(e=new B,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):om.setFromPoints(e).getCenter(n);let r=0;for(let s=0,a=e.length;s<a;s++)r=Math.max(r,n.distanceToSquared(e[s]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Xs.subVectors(e,this.center);const t=Xs.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),r=(n-this.radius)*.5;this.center.addScaledVector(Xs,r/n),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Fl.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Xs.copy(e.center).add(Fl)),this.expandByPoint(Xs.copy(e.center).sub(Fl))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let lm=0;const Xn=new st,Ol=new cn,hs=new B,Nn=new kr,qs=new kr,an=new B;class wn extends Ps{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:lm++}),this.uuid=Ds(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(kp(e)?td:ed)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const s=new ut().getNormalMatrix(e);n.applyNormalMatrix(s),n.needsUpdate=!0}const r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return Xn.makeRotationFromQuaternion(e),this.applyMatrix4(Xn),this}rotateX(e){return Xn.makeRotationX(e),this.applyMatrix4(Xn),this}rotateY(e){return Xn.makeRotationY(e),this.applyMatrix4(Xn),this}rotateZ(e){return Xn.makeRotationZ(e),this.applyMatrix4(Xn),this}translate(e,t,n){return Xn.makeTranslation(e,t,n),this.applyMatrix4(Xn),this}scale(e,t,n){return Xn.makeScale(e,t,n),this.applyMatrix4(Xn),this}lookAt(e){return Ol.lookAt(e),Ol.updateMatrix(),this.applyMatrix4(Ol.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(hs).negate(),this.translate(hs.x,hs.y,hs.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let r=0,s=e.length;r<s;r++){const a=e[r];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Gt(n,3))}else{const n=Math.min(e.length,t.count);for(let r=0;r<n;r++){const s=e[r];t.setXYZ(r,s.x,s.y,s.z||0)}e.length>t.count&&rt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new kr);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){vt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new B(-1/0,-1/0,-1/0),new B(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,r=t.length;n<r;n++){const s=t[n];Nn.setFromBufferAttribute(s),this.morphTargetsRelative?(an.addVectors(this.boundingBox.min,Nn.min),this.boundingBox.expandByPoint(an),an.addVectors(this.boundingBox.max,Nn.max),this.boundingBox.expandByPoint(an)):(this.boundingBox.expandByPoint(Nn.min),this.boundingBox.expandByPoint(Nn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&vt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ga);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){vt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new B,1/0);return}if(e){const n=this.boundingSphere.center;if(Nn.setFromBufferAttribute(e),t)for(let s=0,a=t.length;s<a;s++){const o=t[s];qs.setFromBufferAttribute(o),this.morphTargetsRelative?(an.addVectors(Nn.min,qs.min),Nn.expandByPoint(an),an.addVectors(Nn.max,qs.max),Nn.expandByPoint(an)):(Nn.expandByPoint(qs.min),Nn.expandByPoint(qs.max))}Nn.getCenter(n);let r=0;for(let s=0,a=e.count;s<a;s++)an.fromBufferAttribute(e,s),r=Math.max(r,n.distanceToSquared(an));if(t)for(let s=0,a=t.length;s<a;s++){const o=t[s],l=this.morphTargetsRelative;for(let u=0,h=o.count;u<h;u++)an.fromBufferAttribute(o,u),l&&(hs.fromBufferAttribute(e,u),an.add(hs)),r=Math.max(r,n.distanceToSquared(an))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&vt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){vt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,r=t.normal,s=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Cn(new Float32Array(4*n.count),4));const a=this.getAttribute("tangent"),o=[],l=[];for(let y=0;y<n.count;y++)o[y]=new B,l[y]=new B;const u=new B,h=new B,d=new B,f=new Ae,c=new Ae,_=new Ae,S=new B,g=new B;function p(y,v,G){u.fromBufferAttribute(n,y),h.fromBufferAttribute(n,v),d.fromBufferAttribute(n,G),f.fromBufferAttribute(s,y),c.fromBufferAttribute(s,v),_.fromBufferAttribute(s,G),h.sub(u),d.sub(u),c.sub(f),_.sub(f);const C=1/(c.x*_.y-_.x*c.y);isFinite(C)&&(S.copy(h).multiplyScalar(_.y).addScaledVector(d,-c.y).multiplyScalar(C),g.copy(d).multiplyScalar(c.x).addScaledVector(h,-_.x).multiplyScalar(C),o[y].add(S),o[v].add(S),o[G].add(S),l[y].add(g),l[v].add(g),l[G].add(g))}let E=this.groups;E.length===0&&(E=[{start:0,count:e.count}]);for(let y=0,v=E.length;y<v;++y){const G=E[y],C=G.start,q=G.count;for(let H=C,V=C+q;H<V;H+=3)p(e.getX(H+0),e.getX(H+1),e.getX(H+2))}const M=new B,b=new B,P=new B,A=new B;function I(y){P.fromBufferAttribute(r,y),A.copy(P);const v=o[y];M.copy(v),M.sub(P.multiplyScalar(P.dot(v))).normalize(),b.crossVectors(A,v);const C=b.dot(l[y])<0?-1:1;a.setXYZW(y,M.x,M.y,M.z,C)}for(let y=0,v=E.length;y<v;++y){const G=E[y],C=G.start,q=G.count;for(let H=C,V=C+q;H<V;H+=3)I(e.getX(H+0)),I(e.getX(H+1)),I(e.getX(H+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Cn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,c=n.count;f<c;f++)n.setXYZ(f,0,0,0);const r=new B,s=new B,a=new B,o=new B,l=new B,u=new B,h=new B,d=new B;if(e)for(let f=0,c=e.count;f<c;f+=3){const _=e.getX(f+0),S=e.getX(f+1),g=e.getX(f+2);r.fromBufferAttribute(t,_),s.fromBufferAttribute(t,S),a.fromBufferAttribute(t,g),h.subVectors(a,s),d.subVectors(r,s),h.cross(d),o.fromBufferAttribute(n,_),l.fromBufferAttribute(n,S),u.fromBufferAttribute(n,g),o.add(h),l.add(h),u.add(h),n.setXYZ(_,o.x,o.y,o.z),n.setXYZ(S,l.x,l.y,l.z),n.setXYZ(g,u.x,u.y,u.z)}else for(let f=0,c=t.count;f<c;f+=3)r.fromBufferAttribute(t,f+0),s.fromBufferAttribute(t,f+1),a.fromBufferAttribute(t,f+2),h.subVectors(a,s),d.subVectors(r,s),h.cross(d),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)an.fromBufferAttribute(e,t),an.normalize(),e.setXYZ(t,an.x,an.y,an.z)}toNonIndexed(){function e(o,l){const u=o.array,h=o.itemSize,d=o.normalized,f=new u.constructor(l.length*h);let c=0,_=0;for(let S=0,g=l.length;S<g;S++){o.isInterleavedBufferAttribute?c=l[S]*o.data.stride+o.offset:c=l[S]*h;for(let p=0;p<h;p++)f[_++]=u[c++]}return new Cn(f,h,d)}if(this.index===null)return rt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new wn,n=this.index.array,r=this.attributes;for(const o in r){const l=r[o],u=e(l,n);t.setAttribute(o,u)}const s=this.morphAttributes;for(const o in s){const l=[],u=s[o];for(let h=0,d=u.length;h<d;h++){const f=u[h],c=e(f,n);l.push(c)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const u=a[o];t.addGroup(u.start,u.count,u.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const u in l)l[u]!==void 0&&(e[u]=l[u]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const l in n){const u=n[l];e.data.attributes[l]=u.toJSON(e.data)}const r={};let s=!1;for(const l in this.morphAttributes){const u=this.morphAttributes[l],h=[];for(let d=0,f=u.length;d<f;d++){const c=u[d];h.push(c.toJSON(e.data))}h.length>0&&(r[l]=h,s=!0)}s&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const r=e.attributes;for(const u in r){const h=r[u];this.setAttribute(u,h.clone(t))}const s=e.morphAttributes;for(const u in s){const h=[],d=s[u];for(let f=0,c=d.length;f<c;f++)h.push(d[f].clone(t));this.morphAttributes[u]=h}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let u=0,h=a.length;u<h;u++){const d=a[u];this.addGroup(d.start,d.count,d.materialIndex)}const o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}let cm=0;class _a extends Ps{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:cm++}),this.uuid=Ds(),this.name="",this.type="Material",this.blending=vs,this.side=Mr,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=lc,this.blendDst=cc,this.blendEquation=Ur,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new lt(0,0,0),this.blendAlpha=0,this.depthFunc=bs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Ao,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Wi,this.stencilZFail=Wi,this.stencilZPass=Wi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){rt(`Material: parameter '${t}' has value of undefined.`);continue}const r=this[t];if(r===void 0){rt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(n):r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==vs&&(n.blending=this.blending),this.side!==Mr&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==lc&&(n.blendSrc=this.blendSrc),this.blendDst!==cc&&(n.blendDst=this.blendDst),this.blendEquation!==Ur&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==bs&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Ao&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Wi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Wi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Wi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.allowOverride===!1&&(n.allowOverride=!1),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(s){const a=[];for(const o in s){const l=s[o];delete l.metadata,a.push(l)}return a}if(t){const s=r(e.textures),a=r(e.images);s.length>0&&(n.textures=s),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const r=t.length;n=new Array(r);for(let s=0;s!==r;++s)n[s]=t[s].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}const Hi=new B,Bl=new B,Xa=new B,cr=new B,zl=new B,qa=new B,kl=new B;class nd{constructor(e=new B,t=new B(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Hi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=Hi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Hi.copy(this.origin).addScaledVector(this.direction,t),Hi.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){Bl.copy(e).add(t).multiplyScalar(.5),Xa.copy(t).sub(e).normalize(),cr.copy(this.origin).sub(Bl);const s=e.distanceTo(t)*.5,a=-this.direction.dot(Xa),o=cr.dot(this.direction),l=-cr.dot(Xa),u=cr.lengthSq(),h=Math.abs(1-a*a);let d,f,c,_;if(h>0)if(d=a*l-o,f=a*o-l,_=s*h,d>=0)if(f>=-_)if(f<=_){const S=1/h;d*=S,f*=S,c=d*(d+a*f+2*o)+f*(a*d+f+2*l)+u}else f=s,d=Math.max(0,-(a*f+o)),c=-d*d+f*(f+2*l)+u;else f=-s,d=Math.max(0,-(a*f+o)),c=-d*d+f*(f+2*l)+u;else f<=-_?(d=Math.max(0,-(-a*s+o)),f=d>0?-s:Math.min(Math.max(-s,-l),s),c=-d*d+f*(f+2*l)+u):f<=_?(d=0,f=Math.min(Math.max(-s,-l),s),c=f*(f+2*l)+u):(d=Math.max(0,-(a*s+o)),f=d>0?s:Math.min(Math.max(-s,-l),s),c=-d*d+f*(f+2*l)+u);else f=a>0?-s:s,d=Math.max(0,-(a*f+o)),c=-d*d+f*(f+2*l)+u;return n&&n.copy(this.origin).addScaledVector(this.direction,d),r&&r.copy(Bl).addScaledVector(Xa,f),c}intersectSphere(e,t){Hi.subVectors(e.center,this.origin);const n=Hi.dot(this.direction),r=Hi.dot(Hi)-n*n,s=e.radius*e.radius;if(r>s)return null;const a=Math.sqrt(s-r),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,s,a,o,l;const u=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return u>=0?(n=(e.min.x-f.x)*u,r=(e.max.x-f.x)*u):(n=(e.max.x-f.x)*u,r=(e.min.x-f.x)*u),h>=0?(s=(e.min.y-f.y)*h,a=(e.max.y-f.y)*h):(s=(e.max.y-f.y)*h,a=(e.min.y-f.y)*h),n>a||s>r||((s>n||isNaN(n))&&(n=s),(a<r||isNaN(r))&&(r=a),d>=0?(o=(e.min.z-f.z)*d,l=(e.max.z-f.z)*d):(o=(e.max.z-f.z)*d,l=(e.min.z-f.z)*d),n>l||o>r)||((o>n||n!==n)&&(n=o),(l<r||r!==r)&&(r=l),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,Hi)!==null}intersectTriangle(e,t,n,r,s){zl.subVectors(t,e),qa.subVectors(n,e),kl.crossVectors(zl,qa);let a=this.direction.dot(kl),o;if(a>0){if(r)return null;o=1}else if(a<0)o=-1,a=-a;else return null;cr.subVectors(this.origin,e);const l=o*this.direction.dot(qa.crossVectors(cr,qa));if(l<0)return null;const u=o*this.direction.dot(zl.cross(cr));if(u<0||l+u>a)return null;const h=-o*cr.dot(kl);return h<0?null:this.at(h/a,s)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class fr extends _a{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Li,this.combine=Ff,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Bh=new st,Pr=new nd,Ya=new ga,zh=new B,$a=new B,Za=new B,Ka=new B,Vl=new B,ja=new B,kh=new B,Ja=new B;class vn extends cn{constructor(e=new wn,t=new fr){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const r=t[n[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=r.length;s<a;s++){const o=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=s}}}}getVertexPosition(e,t){const n=this.geometry,r=n.attributes.position,s=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);const o=this.morphTargetInfluences;if(s&&o){ja.set(0,0,0);for(let l=0,u=s.length;l<u;l++){const h=o[l],d=s[l];h!==0&&(Vl.fromBufferAttribute(d,e),a?ja.addScaledVector(Vl,h):ja.addScaledVector(Vl.sub(t),h))}t.add(ja)}return t}raycast(e,t){const n=this.geometry,r=this.material,s=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ya.copy(n.boundingSphere),Ya.applyMatrix4(s),Pr.copy(e.ray).recast(e.near),!(Ya.containsPoint(Pr.origin)===!1&&(Pr.intersectSphere(Ya,zh)===null||Pr.origin.distanceToSquared(zh)>(e.far-e.near)**2))&&(Bh.copy(s).invert(),Pr.copy(e.ray).applyMatrix4(Bh),!(n.boundingBox!==null&&Pr.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Pr)))}_computeIntersections(e,t,n){let r;const s=this.geometry,a=this.material,o=s.index,l=s.attributes.position,u=s.attributes.uv,h=s.attributes.uv1,d=s.attributes.normal,f=s.groups,c=s.drawRange;if(o!==null)if(Array.isArray(a))for(let _=0,S=f.length;_<S;_++){const g=f[_],p=a[g.materialIndex],E=Math.max(g.start,c.start),M=Math.min(o.count,Math.min(g.start+g.count,c.start+c.count));for(let b=E,P=M;b<P;b+=3){const A=o.getX(b),I=o.getX(b+1),y=o.getX(b+2);r=Qa(this,p,e,n,u,h,d,A,I,y),r&&(r.faceIndex=Math.floor(b/3),r.face.materialIndex=g.materialIndex,t.push(r))}}else{const _=Math.max(0,c.start),S=Math.min(o.count,c.start+c.count);for(let g=_,p=S;g<p;g+=3){const E=o.getX(g),M=o.getX(g+1),b=o.getX(g+2);r=Qa(this,a,e,n,u,h,d,E,M,b),r&&(r.faceIndex=Math.floor(g/3),t.push(r))}}else if(l!==void 0)if(Array.isArray(a))for(let _=0,S=f.length;_<S;_++){const g=f[_],p=a[g.materialIndex],E=Math.max(g.start,c.start),M=Math.min(l.count,Math.min(g.start+g.count,c.start+c.count));for(let b=E,P=M;b<P;b+=3){const A=b,I=b+1,y=b+2;r=Qa(this,p,e,n,u,h,d,A,I,y),r&&(r.faceIndex=Math.floor(b/3),r.face.materialIndex=g.materialIndex,t.push(r))}}else{const _=Math.max(0,c.start),S=Math.min(l.count,c.start+c.count);for(let g=_,p=S;g<p;g+=3){const E=g,M=g+1,b=g+2;r=Qa(this,a,e,n,u,h,d,E,M,b),r&&(r.faceIndex=Math.floor(g/3),t.push(r))}}}}function um(i,e,t,n,r,s,a,o){let l;if(e.side===Rn?l=n.intersectTriangle(a,s,r,!0,o):l=n.intersectTriangle(r,s,a,e.side===Mr,o),l===null)return null;Ja.copy(o),Ja.applyMatrix4(i.matrixWorld);const u=t.ray.origin.distanceTo(Ja);return u<t.near||u>t.far?null:{distance:u,point:Ja.clone(),object:i}}function Qa(i,e,t,n,r,s,a,o,l,u){i.getVertexPosition(o,$a),i.getVertexPosition(l,Za),i.getVertexPosition(u,Ka);const h=um(i,e,t,n,$a,Za,Ka,kh);if(h){const d=new B;hi.getBarycoord(kh,$a,Za,Ka,d),r&&(h.uv=hi.getInterpolatedAttribute(r,o,l,u,d,new Ae)),s&&(h.uv1=hi.getInterpolatedAttribute(s,o,l,u,d,new Ae)),a&&(h.normal=hi.getInterpolatedAttribute(a,o,l,u,d,new B),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const f={a:o,b:l,c:u,normal:new B,materialIndex:0};hi.getNormal($a,Za,Ka,f.normal),h.face=f,h.barycoord=d}return h}class Mu extends dn{constructor(e=null,t=1,n=1,r,s,a,o,l,u=tn,h=tn,d,f){super(null,a,o,l,u,h,r,s,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class jc extends Cn{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const fs=new st,Vh=new st,eo=[],Gh=new kr,hm=new st,Ys=new vn,$s=new ga;class Gl extends vn{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new jc(new Float32Array(n*16),16),this.previousInstanceMatrix=null,this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<n;r++)this.setMatrixAt(r,hm)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new kr),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,fs),Gh.copy(e.boundingBox).applyMatrix4(fs),this.boundingBox.union(Gh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ga),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,fs),$s.copy(e.boundingSphere).applyMatrix4(fs),this.boundingSphere.union($s)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.previousInstanceMatrix!==null&&(this.previousInstanceMatrix=e.previousInstanceMatrix.clone()),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,s=n.length+1,a=e*s+1;for(let o=0;o<n.length;o++)n[o]=r[a+o]}raycast(e,t){const n=this.matrixWorld,r=this.count;if(Ys.geometry=this.geometry,Ys.material=this.material,Ys.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),$s.copy(this.boundingSphere),$s.applyMatrix4(n),e.ray.intersectsSphere($s)!==!1))for(let s=0;s<r;s++){this.getMatrixAt(s,fs),Vh.multiplyMatrices(n,fs),Ys.matrixWorld=Vh,Ys.raycast(e,eo);for(let a=0,o=eo.length;a<o;a++){const l=eo[a];l.instanceId=s,l.object=this,t.push(l)}eo.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new jc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new Mu(new Float32Array(r*this.count),r,this.count,fu,fi));const s=this.morphTexture.source.data.data;let a=0;for(let u=0;u<n.length;u++)a+=n[u];const o=this.geometry.morphTargetsRelative?1:1-a,l=r*e;s[l]=o,s.set(n,l+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Hl=new B,fm=new B,dm=new ut;class dr{constructor(e=new B(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const r=Hl.subVectors(n,t).cross(fm.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(Hl),r=this.normal.dot(n);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const s=-(e.start.dot(this.normal)+this.constant)/r;return s<0||s>1?null:t.copy(e.start).addScaledVector(n,s)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||dm.getNormalMatrix(e),r=this.coplanarPoint(Hl).applyMatrix4(e),s=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(s),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const Dr=new ga,pm=new Ae(.5,.5),to=new B;class yu{constructor(e=new dr,t=new dr,n=new dr,r=new dr,s=new dr,a=new dr){this.planes=[e,t,n,r,s,a]}set(e,t,n,r,s,a){const o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(s),o[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ci,n=!1){const r=this.planes,s=e.elements,a=s[0],o=s[1],l=s[2],u=s[3],h=s[4],d=s[5],f=s[6],c=s[7],_=s[8],S=s[9],g=s[10],p=s[11],E=s[12],M=s[13],b=s[14],P=s[15];if(r[0].setComponents(u-a,c-h,p-_,P-E).normalize(),r[1].setComponents(u+a,c+h,p+_,P+E).normalize(),r[2].setComponents(u+o,c+d,p+S,P+M).normalize(),r[3].setComponents(u-o,c-d,p-S,P-M).normalize(),n)r[4].setComponents(l,f,g,b).normalize(),r[5].setComponents(u-l,c-f,p-g,P-b).normalize();else if(r[4].setComponents(u-l,c-f,p-g,P-b).normalize(),t===Ci)r[5].setComponents(u+l,c+f,p+g,P+b).normalize();else if(t===ha)r[5].setComponents(l,f,g,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Dr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Dr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Dr)}intersectsSprite(e){Dr.center.set(0,0,0);const t=pm.distanceTo(e.center);return Dr.radius=.7071067811865476+t,Dr.applyMatrix4(e.matrixWorld),this.intersectsSphere(Dr)}intersectsSphere(e){const t=this.planes,n=e.center,r=-e.radius;for(let s=0;s<6;s++)if(t[s].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const r=t[n];if(to.x=r.normal.x>0?e.max.x:e.min.x,to.y=r.normal.y>0?e.max.y:e.min.y,to.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(to)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class Hh extends dn{constructor(e,t){super({width:e,height:t}),this.isFramebufferTexture=!0,this.magFilter=tn,this.minFilter=tn,this.generateMipmaps=!1,this.needsUpdate=!0}}class id extends dn{constructor(e=[],t=Or,n,r,s,a,o,l,u,h){super(e,t,n,r,s,a,o,l,u,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class mm extends dn{constructor(e,t,n,r,s,a,o,l,u){super(e,t,n,r,s,a,o,l,u),this.isCanvasTexture=!0,this.needsUpdate=!0}}class As extends dn{constructor(e,t,n=Di,r,s,a,o=tn,l=tn,u,h=Ki,d=1){if(h!==Ki&&h!==gr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const f={width:e,height:t,depth:d};super(f,r,s,a,o,l,h,n,u),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new xu(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}class gm extends As{constructor(e,t=Di,n=Or,r,s,a=tn,o=tn,l,u=Ki){const h={width:e,height:e,depth:1},d=[h,h,h,h,h,h];super(e,e,t,n,r,s,a,o,l,u),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class rd extends dn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class Vr extends wn{constructor(e=1,t=1,n=1,r=1,s=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:s,depthSegments:a};const o=this;r=Math.floor(r),s=Math.floor(s),a=Math.floor(a);const l=[],u=[],h=[],d=[];let f=0,c=0;_("z","y","x",-1,-1,n,t,e,a,s,0),_("z","y","x",1,-1,n,t,-e,a,s,1),_("x","z","y",1,1,e,n,t,r,a,2),_("x","z","y",1,-1,e,n,-t,r,a,3),_("x","y","z",1,-1,e,t,n,r,s,4),_("x","y","z",-1,-1,e,t,-n,r,s,5),this.setIndex(l),this.setAttribute("position",new Gt(u,3)),this.setAttribute("normal",new Gt(h,3)),this.setAttribute("uv",new Gt(d,2));function _(S,g,p,E,M,b,P,A,I,y,v){const G=b/I,C=P/y,q=b/2,H=P/2,V=A/2,O=I+1,k=y+1;let N=0,se=0;const ae=new B;for(let me=0;me<k;me++){const ve=me*C-H;for(let Te=0;Te<O;Te++){const Ke=Te*G-q;ae[S]=Ke*E,ae[g]=ve*M,ae[p]=V,u.push(ae.x,ae.y,ae.z),ae[S]=0,ae[g]=0,ae[p]=A>0?1:-1,h.push(ae.x,ae.y,ae.z),d.push(Te/I),d.push(1-me/y),N+=1}}for(let me=0;me<y;me++)for(let ve=0;ve<I;ve++){const Te=f+ve+O*me,Ke=f+ve+O*(me+1),tt=f+(ve+1)+O*(me+1),Qe=f+(ve+1)+O*me;l.push(Te,Ke,Qe),l.push(Ke,tt,Qe),se+=6}o.addGroup(c,se,v),c+=se,f+=N}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Vr(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class sa extends wn{constructor(e=1,t=1,n=1,r=32,s=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:s,openEnded:a,thetaStart:o,thetaLength:l};const u=this;r=Math.floor(r),s=Math.floor(s);const h=[],d=[],f=[],c=[];let _=0;const S=[],g=n/2;let p=0;E(),a===!1&&(e>0&&M(!0),t>0&&M(!1)),this.setIndex(h),this.setAttribute("position",new Gt(d,3)),this.setAttribute("normal",new Gt(f,3)),this.setAttribute("uv",new Gt(c,2));function E(){const b=new B,P=new B;let A=0;const I=(t-e)/n;for(let y=0;y<=s;y++){const v=[],G=y/s,C=G*(t-e)+e;for(let q=0;q<=r;q++){const H=q/r,V=H*l+o,O=Math.sin(V),k=Math.cos(V);P.x=C*O,P.y=-G*n+g,P.z=C*k,d.push(P.x,P.y,P.z),b.set(O,I,k).normalize(),f.push(b.x,b.y,b.z),c.push(H,1-G),v.push(_++)}S.push(v)}for(let y=0;y<r;y++)for(let v=0;v<s;v++){const G=S[v][y],C=S[v+1][y],q=S[v+1][y+1],H=S[v][y+1];(e>0||v!==0)&&(h.push(G,C,H),A+=3),(t>0||v!==s-1)&&(h.push(C,q,H),A+=3)}u.addGroup(p,A,0),p+=A}function M(b){const P=_,A=new Ae,I=new B;let y=0;const v=b===!0?e:t,G=b===!0?1:-1;for(let q=1;q<=r;q++)d.push(0,g*G,0),f.push(0,G,0),c.push(.5,.5),_++;const C=_;for(let q=0;q<=r;q++){const V=q/r*l+o,O=Math.cos(V),k=Math.sin(V);I.x=v*k,I.y=g*G,I.z=v*O,d.push(I.x,I.y,I.z),f.push(0,G,0),A.x=O*.5+.5,A.y=k*.5*G+.5,c.push(A.x,A.y),_++}for(let q=0;q<r;q++){const H=P+q,V=C+q;b===!0?h.push(V,V+1,H):h.push(V+1,V,H),y+=3}u.addGroup(p,y,b===!0?1:2),p+=y}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new sa(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Ii{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){rt("Curve: .getPoint() not implemented.")}getPointAt(e,t){const n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let n,r=this.getPoint(0),s=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),s+=n.distanceTo(r),t.push(s),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){const n=this.getLengths();let r=0;const s=n.length;let a;t?a=t:a=e*n[s-1];let o=0,l=s-1,u;for(;o<=l;)if(r=Math.floor(o+(l-o)/2),u=n[r]-a,u<0)o=r+1;else if(u>0)l=r-1;else{l=r;break}if(r=l,n[r]===a)return r/(s-1);const h=n[r],f=n[r+1]-h,c=(a-h)/f;return(r+c)/(s-1)}getTangent(e,t){let r=e-1e-4,s=e+1e-4;r<0&&(r=0),s>1&&(s=1);const a=this.getPoint(r),o=this.getPoint(s),l=t||(a.isVector2?new Ae:new B);return l.copy(o).sub(a).normalize(),l}getTangentAt(e,t){const n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){const n=new B,r=[],s=[],a=[],o=new B,l=new st;for(let c=0;c<=e;c++){const _=c/e;r[c]=this.getTangentAt(_,new B)}s[0]=new B,a[0]=new B;let u=Number.MAX_VALUE;const h=Math.abs(r[0].x),d=Math.abs(r[0].y),f=Math.abs(r[0].z);h<=u&&(u=h,n.set(1,0,0)),d<=u&&(u=d,n.set(0,1,0)),f<=u&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),s[0].crossVectors(r[0],o),a[0].crossVectors(r[0],s[0]);for(let c=1;c<=e;c++){if(s[c]=s[c-1].clone(),a[c]=a[c-1].clone(),o.crossVectors(r[c-1],r[c]),o.length()>Number.EPSILON){o.normalize();const _=Math.acos(dt(r[c-1].dot(r[c]),-1,1));s[c].applyMatrix4(l.makeRotationAxis(o,_))}a[c].crossVectors(r[c],s[c])}if(t===!0){let c=Math.acos(dt(s[0].dot(s[e]),-1,1));c/=e,r[0].dot(o.crossVectors(s[0],s[e]))>0&&(c=-c);for(let _=1;_<=e;_++)s[_].applyMatrix4(l.makeRotationAxis(r[_],c*_)),a[_].crossVectors(r[_],s[_])}return{tangents:r,normals:s,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){const e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}}class Su extends Ii{constructor(e=0,t=0,n=1,r=1,s=0,a=Math.PI*2,o=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=s,this.aEndAngle=a,this.aClockwise=o,this.aRotation=l}getPoint(e,t=new Ae){const n=t,r=Math.PI*2;let s=this.aEndAngle-this.aStartAngle;const a=Math.abs(s)<Number.EPSILON;for(;s<0;)s+=r;for(;s>r;)s-=r;s<Number.EPSILON&&(a?s=0:s=r),this.aClockwise===!0&&!a&&(s===r?s=-r:s=s-r);const o=this.aStartAngle+e*s;let l=this.aX+this.xRadius*Math.cos(o),u=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){const h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),f=l-this.aX,c=u-this.aY;l=f*h-c*d+this.aX,u=f*d+c*h+this.aY}return n.set(l,u)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class _m extends Su{constructor(e,t,n,r,s,a){super(e,t,n,n,r,s,a),this.isArcCurve=!0,this.type="ArcCurve"}}function bu(){let i=0,e=0,t=0,n=0;function r(s,a,o,l){i=s,e=o,t=-3*s+3*a-2*o-l,n=2*s-2*a+o+l}return{initCatmullRom:function(s,a,o,l,u){r(a,o,u*(o-s),u*(l-a))},initNonuniformCatmullRom:function(s,a,o,l,u,h,d){let f=(a-s)/u-(o-s)/(u+h)+(o-a)/h,c=(o-a)/h-(l-a)/(h+d)+(l-o)/d;f*=h,c*=h,r(a,o,f,c)},calc:function(s){const a=s*s,o=a*s;return i+e*s+t*a+n*o}}}const no=new B,Wl=new bu,Xl=new bu,ql=new bu;class xm extends Ii{constructor(e=[],t=!1,n="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new B){const n=t,r=this.points,s=r.length,a=(s-(this.closed?0:1))*e;let o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/s)+1)*s:l===0&&o===s-1&&(o=s-2,l=1);let u,h;this.closed||o>0?u=r[(o-1)%s]:(no.subVectors(r[0],r[1]).add(r[0]),u=no);const d=r[o%s],f=r[(o+1)%s];if(this.closed||o+2<s?h=r[(o+2)%s]:(no.subVectors(r[s-1],r[s-2]).add(r[s-1]),h=no),this.curveType==="centripetal"||this.curveType==="chordal"){const c=this.curveType==="chordal"?.5:.25;let _=Math.pow(u.distanceToSquared(d),c),S=Math.pow(d.distanceToSquared(f),c),g=Math.pow(f.distanceToSquared(h),c);S<1e-4&&(S=1),_<1e-4&&(_=S),g<1e-4&&(g=S),Wl.initNonuniformCatmullRom(u.x,d.x,f.x,h.x,_,S,g),Xl.initNonuniformCatmullRom(u.y,d.y,f.y,h.y,_,S,g),ql.initNonuniformCatmullRom(u.z,d.z,f.z,h.z,_,S,g)}else this.curveType==="catmullrom"&&(Wl.initCatmullRom(u.x,d.x,f.x,h.x,this.tension),Xl.initCatmullRom(u.y,d.y,f.y,h.y,this.tension),ql.initCatmullRom(u.z,d.z,f.z,h.z,this.tension));return n.set(Wl.calc(l),Xl.calc(l),ql.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const r=e.points[t];this.points.push(new B().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function Wh(i,e,t,n,r){const s=(n-e)*.5,a=(r-t)*.5,o=i*i,l=i*o;return(2*t-2*n+s+a)*l+(-3*t+3*n-2*s-a)*o+s*i+t}function vm(i,e){const t=1-i;return t*t*e}function Mm(i,e){return 2*(1-i)*i*e}function ym(i,e){return i*i*e}function aa(i,e,t,n){return vm(i,e)+Mm(i,t)+ym(i,n)}function Sm(i,e){const t=1-i;return t*t*t*e}function bm(i,e){const t=1-i;return 3*t*t*i*e}function Em(i,e){return 3*(1-i)*i*i*e}function Tm(i,e){return i*i*i*e}function oa(i,e,t,n,r){return Sm(i,e)+bm(i,t)+Em(i,n)+Tm(i,r)}class sd extends Ii{constructor(e=new Ae,t=new Ae,n=new Ae,r=new Ae){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new Ae){const n=t,r=this.v0,s=this.v1,a=this.v2,o=this.v3;return n.set(oa(e,r.x,s.x,a.x,o.x),oa(e,r.y,s.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class wm extends Ii{constructor(e=new B,t=new B,n=new B,r=new B){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new B){const n=t,r=this.v0,s=this.v1,a=this.v2,o=this.v3;return n.set(oa(e,r.x,s.x,a.x,o.x),oa(e,r.y,s.y,a.y,o.y),oa(e,r.z,s.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class ad extends Ii{constructor(e=new Ae,t=new Ae){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ae){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ae){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Am extends Ii{constructor(e=new B,t=new B){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new B){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new B){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class od extends Ii{constructor(e=new Ae,t=new Ae,n=new Ae){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ae){const n=t,r=this.v0,s=this.v1,a=this.v2;return n.set(aa(e,r.x,s.x,a.x),aa(e,r.y,s.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Rm extends Ii{constructor(e=new B,t=new B,n=new B){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new B){const n=t,r=this.v0,s=this.v1,a=this.v2;return n.set(aa(e,r.x,s.x,a.x),aa(e,r.y,s.y,a.y),aa(e,r.z,s.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class ld extends Ii{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ae){const n=t,r=this.points,s=(r.length-1)*e,a=Math.floor(s),o=s-a,l=r[a===0?a:a-1],u=r[a],h=r[a>r.length-2?r.length-1:a+1],d=r[a>r.length-3?r.length-1:a+2];return n.set(Wh(o,l.x,u.x,h.x,d.x),Wh(o,l.y,u.y,h.y,d.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const r=e.points[t];this.points.push(r.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const r=this.points[t];e.points.push(r.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const r=e.points[t];this.points.push(new Ae().fromArray(r))}return this}}var Jc=Object.freeze({__proto__:null,ArcCurve:_m,CatmullRomCurve3:xm,CubicBezierCurve:sd,CubicBezierCurve3:wm,EllipseCurve:Su,LineCurve:ad,LineCurve3:Am,QuadraticBezierCurve:od,QuadraticBezierCurve3:Rm,SplineCurve:ld});class Cm extends Ii{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){const e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){const n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Jc[n](t,e))}return this}getPoint(e,t){const n=e*this.getLength(),r=this.getCurveLengths();let s=0;for(;s<r.length;){if(r[s]>=n){const a=r[s]-n,o=this.curves[s],l=o.getLength(),u=l===0?0:1-a/l;return o.getPointAt(u,t)}s++}return null}getLength(){const e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const e=[];let t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){const t=[];let n;for(let r=0,s=this.curves;r<s.length;r++){const a=s[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,l=a.getPoints(o);for(let u=0;u<l.length;u++){const h=l[u];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const r=e.curves[t];this.curves.push(r.clone())}return this.autoClose=e.autoClose,this}toJSON(){const e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){const r=this.curves[t];e.curves.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const r=e.curves[t];this.curves.push(new Jc[r.type]().fromJSON(r))}return this}}class la extends Cm{constructor(e){super(),this.type="Path",this.currentPoint=new Ae,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){const n=new ad(this.currentPoint.clone(),new Ae(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){const s=new od(this.currentPoint.clone(),new Ae(e,t),new Ae(n,r));return this.curves.push(s),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,s,a){const o=new sd(this.currentPoint.clone(),new Ae(e,t),new Ae(n,r),new Ae(s,a));return this.curves.push(o),this.currentPoint.set(s,a),this}splineThru(e){const t=[this.currentPoint.clone()].concat(e),n=new ld(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,s,a){const o=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+o,t+l,n,r,s,a),this}absarc(e,t,n,r,s,a){return this.absellipse(e,t,n,n,r,s,a),this}ellipse(e,t,n,r,s,a,o,l){const u=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+u,t+h,n,r,s,a,o,l),this}absellipse(e,t,n,r,s,a,o,l){const u=new Su(e,t,n,r,s,a,o,l);if(this.curves.length>0){const d=u.getPoint(0);d.equals(this.currentPoint)||this.lineTo(d.x,d.y)}this.curves.push(u);const h=u.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){const e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}}class cd extends la{constructor(e){super(e),this.uuid=Ds(),this.type="Shape",this.holes=[]}getPointsHoles(e){const t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const r=e.holes[t];this.holes.push(r.clone())}return this}toJSON(){const e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){const r=this.holes[t];e.holes.push(r.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const r=e.holes[t];this.holes.push(new la().fromJSON(r))}return this}}function Pm(i,e,t=2){const n=e&&e.length,r=n?e[0]*t:i.length;let s=ud(i,0,r,t,!0);const a=[];if(!s||s.next===s.prev)return a;let o,l,u;if(n&&(s=Nm(i,e,s,t)),i.length>80*t){o=i[0],l=i[1];let h=o,d=l;for(let f=t;f<r;f+=t){const c=i[f],_=i[f+1];c<o&&(o=c),_<l&&(l=_),c>h&&(h=c),_>d&&(d=_)}u=Math.max(h-o,d-l),u=u!==0?32767/u:0}return fa(s,a,t,o,l,u,0),a}function ud(i,e,t,n,r){let s;if(r===qm(i,e,t,n)>0)for(let a=e;a<t;a+=n)s=Xh(a/n|0,i[a],i[a+1],s);else for(let a=t-n;a>=e;a-=n)s=Xh(a/n|0,i[a],i[a+1],s);return s&&Rs(s,s.next)&&(pa(s),s=s.next),s}function zr(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(Rs(t,t.next)||Xt(t.prev,t,t.next)===0)){if(pa(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function fa(i,e,t,n,r,s,a){if(!i)return;!a&&s&&km(i,n,r,s);let o=i;for(;i.prev!==i.next;){const l=i.prev,u=i.next;if(s?Lm(i,n,r,s):Dm(i)){e.push(l.i,i.i,u.i),pa(i),i=u.next,o=u.next;continue}if(i=u,i===o){a?a===1?(i=Im(zr(i),e),fa(i,e,t,n,r,s,2)):a===2&&Um(i,e,t,n,r,s):fa(zr(i),e,t,n,r,s,1);break}}}function Dm(i){const e=i.prev,t=i,n=i.next;if(Xt(e,t,n)>=0)return!1;const r=e.x,s=t.x,a=n.x,o=e.y,l=t.y,u=n.y,h=Math.min(r,s,a),d=Math.min(o,l,u),f=Math.max(r,s,a),c=Math.max(o,l,u);let _=n.next;for(;_!==e;){if(_.x>=h&&_.x<=f&&_.y>=d&&_.y<=c&&ea(r,o,s,l,a,u,_.x,_.y)&&Xt(_.prev,_,_.next)>=0)return!1;_=_.next}return!0}function Lm(i,e,t,n){const r=i.prev,s=i,a=i.next;if(Xt(r,s,a)>=0)return!1;const o=r.x,l=s.x,u=a.x,h=r.y,d=s.y,f=a.y,c=Math.min(o,l,u),_=Math.min(h,d,f),S=Math.max(o,l,u),g=Math.max(h,d,f),p=Qc(c,_,e,t,n),E=Qc(S,g,e,t,n);let M=i.prevZ,b=i.nextZ;for(;M&&M.z>=p&&b&&b.z<=E;){if(M.x>=c&&M.x<=S&&M.y>=_&&M.y<=g&&M!==r&&M!==a&&ea(o,h,l,d,u,f,M.x,M.y)&&Xt(M.prev,M,M.next)>=0||(M=M.prevZ,b.x>=c&&b.x<=S&&b.y>=_&&b.y<=g&&b!==r&&b!==a&&ea(o,h,l,d,u,f,b.x,b.y)&&Xt(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;M&&M.z>=p;){if(M.x>=c&&M.x<=S&&M.y>=_&&M.y<=g&&M!==r&&M!==a&&ea(o,h,l,d,u,f,M.x,M.y)&&Xt(M.prev,M,M.next)>=0)return!1;M=M.prevZ}for(;b&&b.z<=E;){if(b.x>=c&&b.x<=S&&b.y>=_&&b.y<=g&&b!==r&&b!==a&&ea(o,h,l,d,u,f,b.x,b.y)&&Xt(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function Im(i,e){let t=i;do{const n=t.prev,r=t.next.next;!Rs(n,r)&&fd(n,t,t.next,r)&&da(n,r)&&da(r,n)&&(e.push(n.i,t.i,r.i),pa(t),pa(t.next),t=i=r),t=t.next}while(t!==i);return zr(t)}function Um(i,e,t,n,r,s){let a=i;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&Hm(a,o)){let l=dd(a,o);a=zr(a,a.next),l=zr(l,l.next),fa(a,e,t,n,r,s,0),fa(l,e,t,n,r,s,0);return}o=o.next}a=a.next}while(a!==i)}function Nm(i,e,t,n){const r=[];for(let s=0,a=e.length;s<a;s++){const o=e[s]*n,l=s<a-1?e[s+1]*n:i.length,u=ud(i,o,l,n,!1);u===u.next&&(u.steiner=!0),r.push(Gm(u))}r.sort(Fm);for(let s=0;s<r.length;s++)t=Om(r[s],t);return t}function Fm(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){const n=(i.next.y-i.y)/(i.next.x-i.x),r=(e.next.y-e.y)/(e.next.x-e.x);t=n-r}return t}function Om(i,e){const t=Bm(i,e);if(!t)return e;const n=dd(t,i);return zr(n,n.next),zr(t,t.next)}function Bm(i,e){let t=e;const n=i.x,r=i.y;let s=-1/0,a;if(Rs(i,t))return t;do{if(Rs(i,t.next))return t.next;if(r<=t.y&&r>=t.next.y&&t.next.y!==t.y){const d=t.x+(r-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(d<=n&&d>s&&(s=d,a=t.x<t.next.x?t:t.next,d===n))return a}t=t.next}while(t!==e);if(!a)return null;const o=a,l=a.x,u=a.y;let h=1/0;t=a;do{if(n>=t.x&&t.x>=l&&n!==t.x&&hd(r<u?n:s,r,l,u,r<u?s:n,r,t.x,t.y)){const d=Math.abs(r-t.y)/(n-t.x);da(t,i)&&(d<h||d===h&&(t.x>a.x||t.x===a.x&&zm(a,t)))&&(a=t,h=d)}t=t.next}while(t!==o);return a}function zm(i,e){return Xt(i.prev,i,e.prev)<0&&Xt(e.next,i,i.next)<0}function km(i,e,t,n){let r=i;do r.z===0&&(r.z=Qc(r.x,r.y,e,t,n)),r.prevZ=r.prev,r.nextZ=r.next,r=r.next;while(r!==i);r.prevZ.nextZ=null,r.prevZ=null,Vm(r)}function Vm(i){let e,t=1;do{let n=i,r;i=null;let s=null;for(e=0;n;){e++;let a=n,o=0;for(let u=0;u<t&&(o++,a=a.nextZ,!!a);u++);let l=t;for(;o>0||l>0&&a;)o!==0&&(l===0||!a||n.z<=a.z)?(r=n,n=n.nextZ,o--):(r=a,a=a.nextZ,l--),s?s.nextZ=r:i=r,r.prevZ=s,s=r;n=a}s.nextZ=null,t*=2}while(e>1);return i}function Qc(i,e,t,n,r){return i=(i-t)*r|0,e=(e-n)*r|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Gm(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function hd(i,e,t,n,r,s,a,o){return(r-a)*(e-o)>=(i-a)*(s-o)&&(i-a)*(n-o)>=(t-a)*(e-o)&&(t-a)*(s-o)>=(r-a)*(n-o)}function ea(i,e,t,n,r,s,a,o){return!(i===a&&e===o)&&hd(i,e,t,n,r,s,a,o)}function Hm(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Wm(i,e)&&(da(i,e)&&da(e,i)&&Xm(i,e)&&(Xt(i.prev,i,e.prev)||Xt(i,e.prev,e))||Rs(i,e)&&Xt(i.prev,i,i.next)>0&&Xt(e.prev,e,e.next)>0)}function Xt(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function Rs(i,e){return i.x===e.x&&i.y===e.y}function fd(i,e,t,n){const r=ro(Xt(i,e,t)),s=ro(Xt(i,e,n)),a=ro(Xt(t,n,i)),o=ro(Xt(t,n,e));return!!(r!==s&&a!==o||r===0&&io(i,t,e)||s===0&&io(i,n,e)||a===0&&io(t,i,n)||o===0&&io(t,e,n))}function io(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function ro(i){return i>0?1:i<0?-1:0}function Wm(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&fd(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function da(i,e){return Xt(i.prev,i,i.next)<0?Xt(i,e,i.next)>=0&&Xt(i,i.prev,e)>=0:Xt(i,e,i.prev)<0||Xt(i,i.next,e)<0}function Xm(i,e){let t=i,n=!1;const r=(i.x+e.x)/2,s=(i.y+e.y)/2;do t.y>s!=t.next.y>s&&t.next.y!==t.y&&r<(t.next.x-t.x)*(s-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function dd(i,e){const t=eu(i.i,i.x,i.y),n=eu(e.i,e.x,e.y),r=i.next,s=e.prev;return i.next=e,e.prev=i,t.next=r,r.prev=t,n.next=t,t.prev=n,s.next=n,n.prev=s,n}function Xh(i,e,t,n){const r=eu(i,e,t);return n?(r.next=n.next,r.prev=n,n.next.prev=r,n.next=r):(r.prev=r,r.next=r),r}function pa(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function eu(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function qm(i,e,t,n){let r=0;for(let s=e,a=t-n;s<t;s+=n)r+=(i[a]-i[s])*(i[s+1]+i[a+1]),a=s;return r}class Ym{static triangulate(e,t,n=2){return Pm(e,t,n)}}class xs{static area(e){const t=e.length;let n=0;for(let r=t-1,s=0;s<t;r=s++)n+=e[r].x*e[s].y-e[s].x*e[r].y;return n*.5}static isClockWise(e){return xs.area(e)<0}static triangulateShape(e,t){const n=[],r=[],s=[];qh(e),Yh(n,e);let a=e.length;t.forEach(qh);for(let l=0;l<t.length;l++)r.push(a),a+=t[l].length,Yh(n,t[l]);const o=Ym.triangulate(n,r);for(let l=0;l<o.length;l+=3)s.push(o.slice(l,l+3));return s}}function qh(i){const e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Yh(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}class Po extends wn{constructor(e=new cd([new Ae(.5,.5),new Ae(-.5,.5),new Ae(-.5,-.5),new Ae(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];const n=this,r=[],s=[];for(let o=0,l=e.length;o<l;o++){const u=e[o];a(u)}this.setAttribute("position",new Gt(r,3)),this.setAttribute("uv",new Gt(s,2)),this.computeVertexNormals();function a(o){const l=[],u=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,d=t.depth!==void 0?t.depth:1;let f=t.bevelEnabled!==void 0?t.bevelEnabled:!0,c=t.bevelThickness!==void 0?t.bevelThickness:.2,_=t.bevelSize!==void 0?t.bevelSize:c-.1,S=t.bevelOffset!==void 0?t.bevelOffset:0,g=t.bevelSegments!==void 0?t.bevelSegments:3;const p=t.extrudePath,E=t.UVGenerator!==void 0?t.UVGenerator:$m;let M,b=!1,P,A,I,y;if(p){M=p.getSpacedPoints(h),b=!0,f=!1;const ce=p.isCatmullRomCurve3?p.closed:!1;P=p.computeFrenetFrames(h,ce),A=new B,I=new B,y=new B}f||(g=0,c=0,_=0,S=0);const v=o.extractPoints(u);let G=v.shape;const C=v.holes;if(!xs.isClockWise(G)){G=G.reverse();for(let ce=0,ge=C.length;ce<ge;ce++){const fe=C[ce];xs.isClockWise(fe)&&(C[ce]=fe.reverse())}}function H(ce){const fe=10000000000000001e-36;let Re=ce[0];for(let R=1;R<=ce.length;R++){const ke=R%ce.length,De=ce[ke],Ye=De.x-Re.x,X=De.y-Re.y,T=Ye*Ye+X*X,x=Math.max(Math.abs(De.x),Math.abs(De.y),Math.abs(Re.x),Math.abs(Re.y)),L=fe*x*x;if(T<=L){ce.splice(ke,1),R--;continue}Re=De}}H(G),C.forEach(H);const V=C.length,O=G;for(let ce=0;ce<V;ce++){const ge=C[ce];G=G.concat(ge)}function k(ce,ge,fe){return ge||vt("ExtrudeGeometry: vec does not exist"),ce.clone().addScaledVector(ge,fe)}const N=G.length;function se(ce,ge,fe){let Re,R,ke;const De=ce.x-ge.x,Ye=ce.y-ge.y,X=fe.x-ce.x,T=fe.y-ce.y,x=De*De+Ye*Ye,L=De*T-Ye*X;if(Math.abs(L)>Number.EPSILON){const j=Math.sqrt(x),oe=Math.sqrt(X*X+T*T),te=ge.x-Ye/j,be=ge.y+De/j,he=fe.x-T/oe,Ge=fe.y+X/oe,He=((he-te)*T-(Ge-be)*X)/(De*T-Ye*X);Re=te+De*He-ce.x,R=be+Ye*He-ce.y;const ne=Re*Re+R*R;if(ne<=2)return new Ae(Re,R);ke=Math.sqrt(ne/2)}else{let j=!1;De>Number.EPSILON?X>Number.EPSILON&&(j=!0):De<-Number.EPSILON?X<-Number.EPSILON&&(j=!0):Math.sign(Ye)===Math.sign(T)&&(j=!0),j?(Re=-Ye,R=De,ke=Math.sqrt(x)):(Re=De,R=Ye,ke=Math.sqrt(x/2))}return new Ae(Re/ke,R/ke)}const ae=[];for(let ce=0,ge=O.length,fe=ge-1,Re=ce+1;ce<ge;ce++,fe++,Re++)fe===ge&&(fe=0),Re===ge&&(Re=0),ae[ce]=se(O[ce],O[fe],O[Re]);const me=[];let ve,Te=ae.concat();for(let ce=0,ge=V;ce<ge;ce++){const fe=C[ce];ve=[];for(let Re=0,R=fe.length,ke=R-1,De=Re+1;Re<R;Re++,ke++,De++)ke===R&&(ke=0),De===R&&(De=0),ve[Re]=se(fe[Re],fe[ke],fe[De]);me.push(ve),Te=Te.concat(ve)}let Ke;if(g===0)Ke=xs.triangulateShape(O,C);else{const ce=[],ge=[];for(let fe=0;fe<g;fe++){const Re=fe/g,R=c*Math.cos(Re*Math.PI/2),ke=_*Math.sin(Re*Math.PI/2)+S;for(let De=0,Ye=O.length;De<Ye;De++){const X=k(O[De],ae[De],ke);Le(X.x,X.y,-R),Re===0&&ce.push(X)}for(let De=0,Ye=V;De<Ye;De++){const X=C[De];ve=me[De];const T=[];for(let x=0,L=X.length;x<L;x++){const j=k(X[x],ve[x],ke);Le(j.x,j.y,-R),Re===0&&T.push(j)}Re===0&&ge.push(T)}}Ke=xs.triangulateShape(ce,ge)}const tt=Ke.length,Qe=_+S;for(let ce=0;ce<N;ce++){const ge=f?k(G[ce],Te[ce],Qe):G[ce];b?(I.copy(P.normals[0]).multiplyScalar(ge.x),A.copy(P.binormals[0]).multiplyScalar(ge.y),y.copy(M[0]).add(I).add(A),Le(y.x,y.y,y.z)):Le(ge.x,ge.y,0)}for(let ce=1;ce<=h;ce++)for(let ge=0;ge<N;ge++){const fe=f?k(G[ge],Te[ge],Qe):G[ge];b?(I.copy(P.normals[ce]).multiplyScalar(fe.x),A.copy(P.binormals[ce]).multiplyScalar(fe.y),y.copy(M[ce]).add(I).add(A),Le(y.x,y.y,y.z)):Le(fe.x,fe.y,d/h*ce)}for(let ce=g-1;ce>=0;ce--){const ge=ce/g,fe=c*Math.cos(ge*Math.PI/2),Re=_*Math.sin(ge*Math.PI/2)+S;for(let R=0,ke=O.length;R<ke;R++){const De=k(O[R],ae[R],Re);Le(De.x,De.y,d+fe)}for(let R=0,ke=C.length;R<ke;R++){const De=C[R];ve=me[R];for(let Ye=0,X=De.length;Ye<X;Ye++){const T=k(De[Ye],ve[Ye],Re);b?Le(T.x,T.y+M[h-1].y,M[h-1].x+fe):Le(T.x,T.y,d+fe)}}}K(),pe();function K(){const ce=r.length/3;if(f){let ge=0,fe=N*ge;for(let Re=0;Re<tt;Re++){const R=Ke[Re];Pe(R[2]+fe,R[1]+fe,R[0]+fe)}ge=h+g*2,fe=N*ge;for(let Re=0;Re<tt;Re++){const R=Ke[Re];Pe(R[0]+fe,R[1]+fe,R[2]+fe)}}else{for(let ge=0;ge<tt;ge++){const fe=Ke[ge];Pe(fe[2],fe[1],fe[0])}for(let ge=0;ge<tt;ge++){const fe=Ke[ge];Pe(fe[0]+N*h,fe[1]+N*h,fe[2]+N*h)}}n.addGroup(ce,r.length/3-ce,0)}function pe(){const ce=r.length/3;let ge=0;ue(O,ge),ge+=O.length;for(let fe=0,Re=C.length;fe<Re;fe++){const R=C[fe];ue(R,ge),ge+=R.length}n.addGroup(ce,r.length/3-ce,1)}function ue(ce,ge){let fe=ce.length;for(;--fe>=0;){const Re=fe;let R=fe-1;R<0&&(R=ce.length-1);for(let ke=0,De=h+g*2;ke<De;ke++){const Ye=N*ke,X=N*(ke+1),T=ge+Re+Ye,x=ge+R+Ye,L=ge+R+X,j=ge+Re+X;Ue(T,x,L,j)}}}function Le(ce,ge,fe){l.push(ce),l.push(ge),l.push(fe)}function Pe(ce,ge,fe){at(ce),at(ge),at(fe);const Re=r.length/3,R=E.generateTopUV(n,r,Re-3,Re-2,Re-1);We(R[0]),We(R[1]),We(R[2])}function Ue(ce,ge,fe,Re){at(ce),at(ge),at(Re),at(ge),at(fe),at(Re);const R=r.length/3,ke=E.generateSideWallUV(n,r,R-6,R-3,R-2,R-1);We(ke[0]),We(ke[1]),We(ke[3]),We(ke[1]),We(ke[2]),We(ke[3])}function at(ce){r.push(l[ce*3+0]),r.push(l[ce*3+1]),r.push(l[ce*3+2])}function We(ce){s.push(ce.x),s.push(ce.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Zm(t,n,e)}static fromJSON(e,t){const n=[];for(let s=0,a=e.shapes.length;s<a;s++){const o=t[e.shapes[s]];n.push(o)}const r=e.options.extrudePath;return r!==void 0&&(e.options.extrudePath=new Jc[r.type]().fromJSON(r)),new Po(n,e.options)}}const $m={generateTopUV:function(i,e,t,n,r){const s=e[t*3],a=e[t*3+1],o=e[n*3],l=e[n*3+1],u=e[r*3],h=e[r*3+1];return[new Ae(s,a),new Ae(o,l),new Ae(u,h)]},generateSideWallUV:function(i,e,t,n,r,s){const a=e[t*3],o=e[t*3+1],l=e[t*3+2],u=e[n*3],h=e[n*3+1],d=e[n*3+2],f=e[r*3],c=e[r*3+1],_=e[r*3+2],S=e[s*3],g=e[s*3+1],p=e[s*3+2];return Math.abs(o-h)<Math.abs(a-u)?[new Ae(a,1-l),new Ae(u,1-d),new Ae(f,1-_),new Ae(S,1-p)]:[new Ae(o,1-l),new Ae(h,1-d),new Ae(c,1-_),new Ae(g,1-p)]}};function Zm(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,r=i.length;n<r;n++){const s=i[n];t.shapes.push(s.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}class Do extends wn{constructor(e=[new Ae(0,-.5),new Ae(.5,0),new Ae(0,.5)],t=12,n=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:n,phiLength:r},t=Math.floor(t),r=dt(r,0,Math.PI*2);const s=[],a=[],o=[],l=[],u=[],h=1/t,d=new B,f=new Ae,c=new B,_=new B,S=new B;let g=0,p=0;for(let E=0;E<=e.length-1;E++)switch(E){case 0:g=e[E+1].x-e[E].x,p=e[E+1].y-e[E].y,c.x=p*1,c.y=-g,c.z=p*0,S.copy(c),c.normalize(),l.push(c.x,c.y,c.z);break;case e.length-1:l.push(S.x,S.y,S.z);break;default:g=e[E+1].x-e[E].x,p=e[E+1].y-e[E].y,c.x=p*1,c.y=-g,c.z=p*0,_.copy(c),c.x+=S.x,c.y+=S.y,c.z+=S.z,c.normalize(),l.push(c.x,c.y,c.z),S.copy(_)}for(let E=0;E<=t;E++){const M=n+E*h*r,b=Math.sin(M),P=Math.cos(M);for(let A=0;A<=e.length-1;A++){d.x=e[A].x*b,d.y=e[A].y,d.z=e[A].x*P,a.push(d.x,d.y,d.z),f.x=E/t,f.y=A/(e.length-1),o.push(f.x,f.y);const I=l[3*A+0]*b,y=l[3*A+1],v=l[3*A+0]*P;u.push(I,y,v)}}for(let E=0;E<t;E++)for(let M=0;M<e.length-1;M++){const b=M+E*e.length,P=b,A=b+e.length,I=b+e.length+1,y=b+1;s.push(P,A,y),s.push(I,y,A)}this.setIndex(s),this.setAttribute("position",new Gt(a,3)),this.setAttribute("uv",new Gt(o,2)),this.setAttribute("normal",new Gt(u,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Do(e.points,e.segments,e.phiStart,e.phiLength)}}class $n extends wn{constructor(e=1,t=1,n=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};const s=e/2,a=t/2,o=Math.floor(n),l=Math.floor(r),u=o+1,h=l+1,d=e/o,f=t/l,c=[],_=[],S=[],g=[];for(let p=0;p<h;p++){const E=p*f-a;for(let M=0;M<u;M++){const b=M*d-s;_.push(b,-E,0),S.push(0,0,1),g.push(M/o),g.push(1-p/l)}}for(let p=0;p<l;p++)for(let E=0;E<o;E++){const M=E+u*p,b=E+u*(p+1),P=E+1+u*(p+1),A=E+1+u*p;c.push(M,b,A),c.push(b,P,A)}this.setIndex(c),this.setAttribute("position",new Gt(_,3)),this.setAttribute("normal",new Gt(S,3)),this.setAttribute("uv",new Gt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new $n(e.width,e.height,e.widthSegments,e.heightSegments)}}class ca extends wn{constructor(e=.5,t=1,n=32,r=1,s=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:s,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);const o=[],l=[],u=[],h=[];let d=e;const f=(t-e)/r,c=new B,_=new Ae;for(let S=0;S<=r;S++){for(let g=0;g<=n;g++){const p=s+g/n*a;c.x=d*Math.cos(p),c.y=d*Math.sin(p),l.push(c.x,c.y,c.z),u.push(0,0,1),_.x=(c.x/t+1)/2,_.y=(c.y/t+1)/2,h.push(_.x,_.y)}d+=f}for(let S=0;S<r;S++){const g=S*(n+1);for(let p=0;p<n;p++){const E=p+g,M=E,b=E+n+1,P=E+n+2,A=E+1;o.push(M,b,A),o.push(b,P,A)}}this.setIndex(o),this.setAttribute("position",new Gt(l,3)),this.setAttribute("normal",new Gt(u,3)),this.setAttribute("uv",new Gt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ca(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}function Cs(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const r=i[t][n];r&&(r.isColor||r.isMatrix3||r.isMatrix4||r.isVector2||r.isVector3||r.isVector4||r.isTexture||r.isQuaternion)?r.isRenderTargetTexture?(rt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=r.clone():Array.isArray(r)?e[t][n]=r.slice():e[t][n]=r}}return e}function En(i){const e={};for(let t=0;t<i.length;t++){const n=Cs(i[t]);for(const r in n)e[r]=n[r]}return e}function Km(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function pd(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:yt.workingColorSpace}const jm={clone:Cs,merge:En};var Jm=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Qm=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Tn extends _a{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Jm,this.fragmentShader=Qm,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Cs(e.uniforms),this.uniformsGroups=Km(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const r in this.uniforms){const a=this.uniforms[r].value;a&&a.isTexture?t.uniforms[r]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[r]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[r]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[r]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[r]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[r]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[r]={type:"m4",value:a.toArray()}:t.uniforms[r]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const r in this.extensions)this.extensions[r]===!0&&(n[r]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class e0 extends Tn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class t0 extends _a{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new lt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Kf,this.normalScale=new Ae(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Li,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class n0 extends t0{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ae(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return dt(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new lt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new lt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new lt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class md extends _a{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Lp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class i0 extends _a{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}class gd extends cn{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new lt(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}class r0 extends gd{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.groundColor=new lt(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){const t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}}const Yl=new st,$h=new B,Zh=new B;class s0{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ae(512,512),this.mapType=zn,this.map=null,this.mapPass=null,this.matrix=new st,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new yu,this._frameExtents=new Ae(1,1),this._viewportCount=1,this._viewports=[new At(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;$h.setFromMatrixPosition(e.matrixWorld),t.position.copy($h),Zh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Zh),t.updateMatrixWorld(),Yl.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Yl,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===ha||t.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Yl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const so=new B,ao=new Ls,Ti=new B;class _d extends cn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new st,this.projectionMatrix=new st,this.projectionMatrixInverse=new st,this.coordinateSystem=Ci,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(so,ao,Ti),Ti.x===1&&Ti.y===1&&Ti.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(so,ao,Ti.set(1,1,1)).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorld.decompose(so,ao,Ti),Ti.x===1&&Ti.y===1&&Ti.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(so,ao,Ti.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const ur=new B,Kh=new Ae,jh=new Ae;class On extends _d{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Kc*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(vl*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Kc*2*Math.atan(Math.tan(vl*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ur.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ur.x,ur.y).multiplyScalar(-e/ur.z),ur.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ur.x,ur.y).multiplyScalar(-e/ur.z)}getViewSize(e,t){return this.getViewBounds(e,Kh,jh),t.subVectors(jh,Kh)}setViewOffset(e,t,n,r,s,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(vl*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,s=-.5*r;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,u=a.fullHeight;s+=a.offsetX*r/l,t-=a.offsetY*n/u,r*=a.width/l,n*=a.height/u}const o=this.filmOffset;o!==0&&(s+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class Lo extends _d{constructor(e=-1,t=1,n=1,r=-1,s=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=s,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,s,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2;let s=n-e,a=n+e,o=r+t,l=r-t;if(this.view!==null&&this.view.enabled){const u=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=u*this.view.offsetX,a=s+u*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(s,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class a0 extends s0{constructor(){super(new Lo(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class $l extends gd{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(cn.DEFAULT_UP),this.updateMatrix(),this.target=new cn,this.shadow=new a0}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}const ds=-90,ps=1;class o0 extends cn{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const r=new On(ds,ps,e,t);r.layers=this.layers,this.add(r);const s=new On(ds,ps,e,t);s.layers=this.layers,this.add(s);const a=new On(ds,ps,e,t);a.layers=this.layers,this.add(a);const o=new On(ds,ps,e,t);o.layers=this.layers,this.add(o);const l=new On(ds,ps,e,t);l.layers=this.layers,this.add(l);const u=new On(ds,ps,e,t);u.layers=this.layers,this.add(u)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,r,s,a,o,l]=t;for(const u of t)this.remove(u);if(e===Ci)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===ha)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const u of t)this.add(u),u.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[s,a,o,l,u,h]=this.children,d=e.getRenderTarget(),f=e.getActiveCubeFace(),c=e.getActiveMipmapLevel(),_=e.xr.enabled;e.xr.enabled=!1;const S=n.texture.generateMipmaps;n.texture.generateMipmaps=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,1,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,u),n.texture.generateMipmaps=S,e.setRenderTarget(n,5,r),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(d,f,c),e.xr.enabled=_,n.texture.needsPMREMUpdate=!0}}class l0 extends On{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}}const Jh=new st;class c0{constructor(e,t,n=0,r=1/0){this.ray=new nd(e,t),this.near=n,this.far=r,this.camera=null,this.layers=new vu,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):vt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Jh.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Jh),this}intersectObject(e,t=!0,n=[]){return tu(e,this,n,t),n.sort(Qh),n}intersectObjects(e,t=!0,n=[]){for(let r=0,s=e.length;r<s;r++)tu(e[r],this,n,t);return n.sort(Qh),n}}function Qh(i,e){return i.distance-e.distance}function tu(i,e,t,n){let r=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(r=!1),r===!0&&n===!0){const s=i.children;for(let a=0,o=s.length;a<o;a++)tu(s[a],e,t,!0)}}function ef(i,e,t,n){const r=u0(n);switch(t){case $f:return i*e;case fu:return i*e/r.components*r.byteLength;case du:return i*e/r.components*r.byteLength;case ws:return i*e*2/r.components*r.byteLength;case pu:return i*e*2/r.components*r.byteLength;case Zf:return i*e*3/r.components*r.byteLength;case Kn:return i*e*4/r.components*r.byteLength;case mu:return i*e*4/r.components*r.byteLength;case xo:case vo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Mo:case yo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case vc:case yc:return Math.max(i,16)*Math.max(e,8)/4;case xc:case Mc:return Math.max(i,8)*Math.max(e,8)/2;case Sc:case bc:case Tc:case wc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ec:case Ac:case Rc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Cc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Pc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Dc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Lc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Ic:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Uc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Nc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Fc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Oc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Bc:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case zc:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case kc:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Vc:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Gc:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Hc:case Wc:case Xc:return Math.ceil(i/4)*Math.ceil(e/4)*16;case qc:case Yc:return Math.ceil(i/4)*Math.ceil(e/4)*8;case $c:case Zc:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function u0(i){switch(i){case zn:case Wf:return{byteLength:1,components:1};case ua:case Xf:case di:return{byteLength:2,components:1};case uu:case hu:return{byteLength:2,components:4};case Di:case cu:case fi:return{byteLength:4,components:1};case qf:case Yf:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:ou}}));typeof window<"u"&&(window.__THREE__?rt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=ou);/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function xd(){let i=null,e=!1,t=null,n=null;function r(s,a){t(s,a),n=i.requestAnimationFrame(r)}return{start:function(){e!==!0&&t!==null&&(n=i.requestAnimationFrame(r),e=!0)},stop:function(){i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(s){t=s},setContext:function(s){i=s}}}function h0(i){const e=new WeakMap;function t(o,l){const u=o.array,h=o.usage,d=u.byteLength,f=i.createBuffer();i.bindBuffer(l,f),i.bufferData(l,u,h),o.onUploadCallback();let c;if(u instanceof Float32Array)c=i.FLOAT;else if(typeof Float16Array<"u"&&u instanceof Float16Array)c=i.HALF_FLOAT;else if(u instanceof Uint16Array)o.isFloat16BufferAttribute?c=i.HALF_FLOAT:c=i.UNSIGNED_SHORT;else if(u instanceof Int16Array)c=i.SHORT;else if(u instanceof Uint32Array)c=i.UNSIGNED_INT;else if(u instanceof Int32Array)c=i.INT;else if(u instanceof Int8Array)c=i.BYTE;else if(u instanceof Uint8Array)c=i.UNSIGNED_BYTE;else if(u instanceof Uint8ClampedArray)c=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+u);return{buffer:f,type:c,bytesPerElement:u.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,l,u){const h=l.array,d=l.updateRanges;if(i.bindBuffer(u,o),d.length===0)i.bufferSubData(u,0,h);else{d.sort((c,_)=>c.start-_.start);let f=0;for(let c=1;c<d.length;c++){const _=d[f],S=d[c];S.start<=_.start+_.count+1?_.count=Math.max(_.count,S.start+S.count-_.start):(++f,d[f]=S)}d.length=f+1;for(let c=0,_=d.length;c<_;c++){const S=d[c];i.bufferSubData(u,S.start*h.BYTES_PER_ELEMENT,h,S.start,S.count)}l.clearUpdateRanges()}l.onUploadCallback()}function r(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function s(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=e.get(o);l&&(i.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const u=e.get(o);if(u===void 0)e.set(o,t(o,l));else if(u.version<o.version){if(u.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(u.buffer,o,l),u.version=o.version}}return{get:r,remove:s,update:a}}var f0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,d0=`#ifdef USE_ALPHAHASH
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
#endif`,p0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,m0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,g0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,_0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,x0=`#ifdef USE_AOMAP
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
#endif`,v0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,M0=`#ifdef USE_BATCHING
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
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,y0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,S0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,b0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,E0=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,T0=`#ifdef USE_IRIDESCENCE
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
#endif`,w0=`#ifdef USE_BUMPMAP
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
#endif`,A0=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,R0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,C0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,P0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,D0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,L0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,I0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,U0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,N0=`#define PI 3.141592653589793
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
} // validated`,F0=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,O0=`vec3 transformedNormal = objectNormal;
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
#endif`,B0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,z0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,k0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,V0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,G0="gl_FragColor = linearToOutputTexel( gl_FragColor );",H0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,W0=`#ifdef USE_ENVMAP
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
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,X0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,q0=`#ifdef USE_ENVMAP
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
#endif`,Y0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,$0=`#ifdef USE_ENVMAP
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
#endif`,Z0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,K0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,j0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,J0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Q0=`#ifdef USE_GRADIENTMAP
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
}`,eg=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,tg=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ng=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,ig=`uniform bool receiveShadow;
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
#endif`,rg=`#ifdef USE_ENVMAP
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
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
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
#endif`,sg=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ag=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,og=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,cg=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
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
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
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
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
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
#endif`,ug=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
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
		vec3 iridescenceFresnelDielectric;
		vec3 iridescenceFresnelMetallic;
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
		return v;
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
	vec3 f0 = material.specularColorBlended;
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
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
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
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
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
vec3 BRDF_GGX_Multiscatter( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 singleScatter = BRDF_GGX( lightDir, viewDir, normal, material );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 dfgV = texture2D( dfgLUT, vec2( material.roughness, dotNV ) ).rg;
	vec2 dfgL = texture2D( dfgLUT, vec2( material.roughness, dotNL ) ).rg;
	vec3 FssEss_V = material.specularColorBlended * dfgV.x + material.specularF90 * dfgV.y;
	vec3 FssEss_L = material.specularColorBlended * dfgL.x + material.specularF90 * dfgL.y;
	float Ess_V = dfgV.x + dfgV.y;
	float Ess_L = dfgL.x + dfgL.y;
	float Ems_V = 1.0 - Ess_V;
	float Ems_L = 1.0 - Ess_L;
	vec3 Favg = material.specularColorBlended + ( 1.0 - material.specularColorBlended ) * 0.047619;
	vec3 Fms = FssEss_V * FssEss_L * Favg / ( 1.0 - Ems_V * Ems_L * Favg + EPSILON );
	float compensationFactor = Ems_V * Ems_L;
	vec3 multiScatter = Fms * compensationFactor;
	return singleScatter + multiScatter;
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
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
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
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnelDielectric, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceFresnelMetallic, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,hg=`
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
		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );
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
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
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
#endif`,fg=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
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
#endif`,dg=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,pg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,mg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,gg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,_g=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,xg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Mg=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,yg=`#if defined( USE_POINTS_UV )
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
#endif`,Sg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,bg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Eg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Tg=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,wg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ag=`#ifdef USE_MORPHTARGETS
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
#endif`,Rg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Cg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Pg=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Dg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Lg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ig=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Ug=`#ifdef USE_NORMALMAP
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
#endif`,Ng=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Fg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Og=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Bg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,zg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,kg=`vec3 packNormalToRGB( const in vec3 normal ) {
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
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Vg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Gg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Hg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Wg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Xg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,qg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Yg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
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
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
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
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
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
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,$g=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Zg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Kg=`float getShadowMask() {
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
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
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
}`,jg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Jg=`#ifdef USE_SKINNING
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
#endif`,Qg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,e_=`#ifdef USE_SKINNING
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
#endif`,t_=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,n_=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,i_=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,r_=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,s_=`#ifdef USE_TRANSMISSION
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
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,a_=`#ifdef USE_TRANSMISSION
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
#endif`,o_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,l_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,c_=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,u_=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const h_=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,f_=`uniform sampler2D t2D;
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
}`,d_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,p_=`#ifdef ENVMAP_TYPE_CUBE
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
}`,m_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,g_=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,__=`#include <common>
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
}`,x_=`#if DEPTH_PACKING == 3200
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
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,v_=`#define DISTANCE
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
}`,M_=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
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
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,y_=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,S_=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,b_=`uniform float scale;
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
}`,E_=`uniform vec3 diffuse;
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
}`,T_=`#include <common>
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
}`,w_=`uniform vec3 diffuse;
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
}`,A_=`#define LAMBERT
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
}`,R_=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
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
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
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
}`,C_=`#define MATCAP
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
}`,P_=`#define MATCAP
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
}`,D_=`#define NORMAL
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
}`,L_=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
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
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,I_=`#define PHONG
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
}`,U_=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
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
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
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
}`,N_=`#define STANDARD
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
}`,F_=`#define STANDARD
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
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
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
}`,O_=`#define TOON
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
}`,B_=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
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
}`,z_=`uniform float size;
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
}`,k_=`uniform vec3 diffuse;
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
}`,V_=`#include <common>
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
}`,G_=`uniform vec3 color;
uniform float opacity;
#include <common>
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
	#include <premultiplied_alpha_fragment>
}`,H_=`uniform float rotation;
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
}`,W_=`uniform vec3 diffuse;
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
}`,ot={alphahash_fragment:f0,alphahash_pars_fragment:d0,alphamap_fragment:p0,alphamap_pars_fragment:m0,alphatest_fragment:g0,alphatest_pars_fragment:_0,aomap_fragment:x0,aomap_pars_fragment:v0,batching_pars_vertex:M0,batching_vertex:y0,begin_vertex:S0,beginnormal_vertex:b0,bsdfs:E0,iridescence_fragment:T0,bumpmap_pars_fragment:w0,clipping_planes_fragment:A0,clipping_planes_pars_fragment:R0,clipping_planes_pars_vertex:C0,clipping_planes_vertex:P0,color_fragment:D0,color_pars_fragment:L0,color_pars_vertex:I0,color_vertex:U0,common:N0,cube_uv_reflection_fragment:F0,defaultnormal_vertex:O0,displacementmap_pars_vertex:B0,displacementmap_vertex:z0,emissivemap_fragment:k0,emissivemap_pars_fragment:V0,colorspace_fragment:G0,colorspace_pars_fragment:H0,envmap_fragment:W0,envmap_common_pars_fragment:X0,envmap_pars_fragment:q0,envmap_pars_vertex:Y0,envmap_physical_pars_fragment:rg,envmap_vertex:$0,fog_vertex:Z0,fog_pars_vertex:K0,fog_fragment:j0,fog_pars_fragment:J0,gradientmap_pars_fragment:Q0,lightmap_pars_fragment:eg,lights_lambert_fragment:tg,lights_lambert_pars_fragment:ng,lights_pars_begin:ig,lights_toon_fragment:sg,lights_toon_pars_fragment:ag,lights_phong_fragment:og,lights_phong_pars_fragment:lg,lights_physical_fragment:cg,lights_physical_pars_fragment:ug,lights_fragment_begin:hg,lights_fragment_maps:fg,lights_fragment_end:dg,logdepthbuf_fragment:pg,logdepthbuf_pars_fragment:mg,logdepthbuf_pars_vertex:gg,logdepthbuf_vertex:_g,map_fragment:xg,map_pars_fragment:vg,map_particle_fragment:Mg,map_particle_pars_fragment:yg,metalnessmap_fragment:Sg,metalnessmap_pars_fragment:bg,morphinstance_vertex:Eg,morphcolor_vertex:Tg,morphnormal_vertex:wg,morphtarget_pars_vertex:Ag,morphtarget_vertex:Rg,normal_fragment_begin:Cg,normal_fragment_maps:Pg,normal_pars_fragment:Dg,normal_pars_vertex:Lg,normal_vertex:Ig,normalmap_pars_fragment:Ug,clearcoat_normal_fragment_begin:Ng,clearcoat_normal_fragment_maps:Fg,clearcoat_pars_fragment:Og,iridescence_pars_fragment:Bg,opaque_fragment:zg,packing:kg,premultiplied_alpha_fragment:Vg,project_vertex:Gg,dithering_fragment:Hg,dithering_pars_fragment:Wg,roughnessmap_fragment:Xg,roughnessmap_pars_fragment:qg,shadowmap_pars_fragment:Yg,shadowmap_pars_vertex:$g,shadowmap_vertex:Zg,shadowmask_pars_fragment:Kg,skinbase_vertex:jg,skinning_pars_vertex:Jg,skinning_vertex:Qg,skinnormal_vertex:e_,specularmap_fragment:t_,specularmap_pars_fragment:n_,tonemapping_fragment:i_,tonemapping_pars_fragment:r_,transmission_fragment:s_,transmission_pars_fragment:a_,uv_pars_fragment:o_,uv_pars_vertex:l_,uv_vertex:c_,worldpos_vertex:u_,background_vert:h_,background_frag:f_,backgroundCube_vert:d_,backgroundCube_frag:p_,cube_vert:m_,cube_frag:g_,depth_vert:__,depth_frag:x_,distance_vert:v_,distance_frag:M_,equirect_vert:y_,equirect_frag:S_,linedashed_vert:b_,linedashed_frag:E_,meshbasic_vert:T_,meshbasic_frag:w_,meshlambert_vert:A_,meshlambert_frag:R_,meshmatcap_vert:C_,meshmatcap_frag:P_,meshnormal_vert:D_,meshnormal_frag:L_,meshphong_vert:I_,meshphong_frag:U_,meshphysical_vert:N_,meshphysical_frag:F_,meshtoon_vert:O_,meshtoon_frag:B_,points_vert:z_,points_frag:k_,shadow_vert:V_,shadow_frag:G_,sprite_vert:H_,sprite_frag:W_},Be={common:{diffuse:{value:new lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ut},alphaMap:{value:null},alphaMapTransform:{value:new ut},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ut}},envmap:{envMap:{value:null},envMapRotation:{value:new ut},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ut}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ut}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ut},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ut},normalScale:{value:new Ae(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ut},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ut}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ut}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ut}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ut},alphaTest:{value:0},uvTransform:{value:new ut}},sprite:{diffuse:{value:new lt(16777215)},opacity:{value:1},center:{value:new Ae(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ut},alphaMap:{value:null},alphaMapTransform:{value:new ut},alphaTest:{value:0}}},Ri={basic:{uniforms:En([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.fog]),vertexShader:ot.meshbasic_vert,fragmentShader:ot.meshbasic_frag},lambert:{uniforms:En([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,Be.lights,{emissive:{value:new lt(0)},envMapIntensity:{value:1}}]),vertexShader:ot.meshlambert_vert,fragmentShader:ot.meshlambert_frag},phong:{uniforms:En([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,Be.lights,{emissive:{value:new lt(0)},specular:{value:new lt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ot.meshphong_vert,fragmentShader:ot.meshphong_frag},standard:{uniforms:En([Be.common,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.roughnessmap,Be.metalnessmap,Be.fog,Be.lights,{emissive:{value:new lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag},toon:{uniforms:En([Be.common,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.gradientmap,Be.fog,Be.lights,{emissive:{value:new lt(0)}}]),vertexShader:ot.meshtoon_vert,fragmentShader:ot.meshtoon_frag},matcap:{uniforms:En([Be.common,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,{matcap:{value:null}}]),vertexShader:ot.meshmatcap_vert,fragmentShader:ot.meshmatcap_frag},points:{uniforms:En([Be.points,Be.fog]),vertexShader:ot.points_vert,fragmentShader:ot.points_frag},dashed:{uniforms:En([Be.common,Be.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ot.linedashed_vert,fragmentShader:ot.linedashed_frag},depth:{uniforms:En([Be.common,Be.displacementmap]),vertexShader:ot.depth_vert,fragmentShader:ot.depth_frag},normal:{uniforms:En([Be.common,Be.bumpmap,Be.normalmap,Be.displacementmap,{opacity:{value:1}}]),vertexShader:ot.meshnormal_vert,fragmentShader:ot.meshnormal_frag},sprite:{uniforms:En([Be.sprite,Be.fog]),vertexShader:ot.sprite_vert,fragmentShader:ot.sprite_frag},background:{uniforms:{uvTransform:{value:new ut},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ot.background_vert,fragmentShader:ot.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ut}},vertexShader:ot.backgroundCube_vert,fragmentShader:ot.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ot.cube_vert,fragmentShader:ot.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ot.equirect_vert,fragmentShader:ot.equirect_frag},distance:{uniforms:En([Be.common,Be.displacementmap,{referencePosition:{value:new B},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ot.distance_vert,fragmentShader:ot.distance_frag},shadow:{uniforms:En([Be.lights,Be.fog,{color:{value:new lt(0)},opacity:{value:1}}]),vertexShader:ot.shadow_vert,fragmentShader:ot.shadow_frag}};Ri.physical={uniforms:En([Ri.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ut},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ut},clearcoatNormalScale:{value:new Ae(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ut},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ut},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ut},sheen:{value:0},sheenColor:{value:new lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ut},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ut},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ut},transmissionSamplerSize:{value:new Ae},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ut},attenuationDistance:{value:0},attenuationColor:{value:new lt(0)},specularColor:{value:new lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ut},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ut},anisotropyVector:{value:new Ae},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ut}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag};const oo={r:0,b:0,g:0},Lr=new Li,X_=new st;function q_(i,e,t,n,r,s){const a=new lt(0);let o=r===!0?0:1,l,u,h=null,d=0,f=null;function c(E){let M=E.isScene===!0?E.background:null;if(M&&M.isTexture){const b=E.backgroundBlurriness>0;M=e.get(M,b)}return M}function _(E){let M=!1;const b=c(E);b===null?g(a,o):b&&b.isColor&&(g(b,1),M=!0);const P=i.xr.getEnvironmentBlendMode();P==="additive"?t.buffers.color.setClear(0,0,0,1,s):P==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,s),(i.autoClear||M)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function S(E,M){const b=c(M);b&&(b.isCubeTexture||b.mapping===ma)?(u===void 0&&(u=new vn(new Vr(1,1,1),new Tn({name:"BackgroundCubeMaterial",uniforms:Cs(Ri.backgroundCube.uniforms),vertexShader:Ri.backgroundCube.vertexShader,fragmentShader:Ri.backgroundCube.fragmentShader,side:Rn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(P,A,I){this.matrixWorld.copyPosition(I.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(u)),Lr.copy(M.backgroundRotation),Lr.x*=-1,Lr.y*=-1,Lr.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(Lr.y*=-1,Lr.z*=-1),u.material.uniforms.envMap.value=b,u.material.uniforms.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(X_.makeRotationFromEuler(Lr)),u.material.toneMapped=yt.getTransfer(b.colorSpace)!==wt,(h!==b||d!==b.version||f!==i.toneMapping)&&(u.material.needsUpdate=!0,h=b,d=b.version,f=i.toneMapping),u.layers.enableAll(),E.unshift(u,u.geometry,u.material,0,0,null)):b&&b.isTexture&&(l===void 0&&(l=new vn(new $n(2,2),new Tn({name:"BackgroundMaterial",uniforms:Cs(Ri.background.uniforms),vertexShader:Ri.background.vertexShader,fragmentShader:Ri.background.fragmentShader,side:Mr,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=b,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=yt.getTransfer(b.colorSpace)!==wt,b.matrixAutoUpdate===!0&&b.updateMatrix(),l.material.uniforms.uvTransform.value.copy(b.matrix),(h!==b||d!==b.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,h=b,d=b.version,f=i.toneMapping),l.layers.enableAll(),E.unshift(l,l.geometry,l.material,0,0,null))}function g(E,M){E.getRGB(oo,pd(i)),t.buffers.color.setClear(oo.r,oo.g,oo.b,M,s)}function p(){u!==void 0&&(u.geometry.dispose(),u.material.dispose(),u=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(E,M=1){a.set(E),o=M,g(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(E){o=E,g(a,o)},render:_,addToRenderList:S,dispose:p}}function Y_(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},r=f(null);let s=r,a=!1;function o(C,q,H,V,O){let k=!1;const N=d(C,V,H,q);s!==N&&(s=N,u(s.object)),k=c(C,V,H,O),k&&_(C,V,H,O),O!==null&&e.update(O,i.ELEMENT_ARRAY_BUFFER),(k||a)&&(a=!1,b(C,q,H,V),O!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(O).buffer))}function l(){return i.createVertexArray()}function u(C){return i.bindVertexArray(C)}function h(C){return i.deleteVertexArray(C)}function d(C,q,H,V){const O=V.wireframe===!0;let k=n[q.id];k===void 0&&(k={},n[q.id]=k);const N=C.isInstancedMesh===!0?C.id:0;let se=k[N];se===void 0&&(se={},k[N]=se);let ae=se[H.id];ae===void 0&&(ae={},se[H.id]=ae);let me=ae[O];return me===void 0&&(me=f(l()),ae[O]=me),me}function f(C){const q=[],H=[],V=[];for(let O=0;O<t;O++)q[O]=0,H[O]=0,V[O]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:q,enabledAttributes:H,attributeDivisors:V,object:C,attributes:{},index:null}}function c(C,q,H,V){const O=s.attributes,k=q.attributes;let N=0;const se=H.getAttributes();for(const ae in se)if(se[ae].location>=0){const ve=O[ae];let Te=k[ae];if(Te===void 0&&(ae==="instanceMatrix"&&C.instanceMatrix&&(Te=C.instanceMatrix),ae==="instanceColor"&&C.instanceColor&&(Te=C.instanceColor)),ve===void 0||ve.attribute!==Te||Te&&ve.data!==Te.data)return!0;N++}return s.attributesNum!==N||s.index!==V}function _(C,q,H,V){const O={},k=q.attributes;let N=0;const se=H.getAttributes();for(const ae in se)if(se[ae].location>=0){let ve=k[ae];ve===void 0&&(ae==="instanceMatrix"&&C.instanceMatrix&&(ve=C.instanceMatrix),ae==="instanceColor"&&C.instanceColor&&(ve=C.instanceColor));const Te={};Te.attribute=ve,ve&&ve.data&&(Te.data=ve.data),O[ae]=Te,N++}s.attributes=O,s.attributesNum=N,s.index=V}function S(){const C=s.newAttributes;for(let q=0,H=C.length;q<H;q++)C[q]=0}function g(C){p(C,0)}function p(C,q){const H=s.newAttributes,V=s.enabledAttributes,O=s.attributeDivisors;H[C]=1,V[C]===0&&(i.enableVertexAttribArray(C),V[C]=1),O[C]!==q&&(i.vertexAttribDivisor(C,q),O[C]=q)}function E(){const C=s.newAttributes,q=s.enabledAttributes;for(let H=0,V=q.length;H<V;H++)q[H]!==C[H]&&(i.disableVertexAttribArray(H),q[H]=0)}function M(C,q,H,V,O,k,N){N===!0?i.vertexAttribIPointer(C,q,H,O,k):i.vertexAttribPointer(C,q,H,V,O,k)}function b(C,q,H,V){S();const O=V.attributes,k=H.getAttributes(),N=q.defaultAttributeValues;for(const se in k){const ae=k[se];if(ae.location>=0){let me=O[se];if(me===void 0&&(se==="instanceMatrix"&&C.instanceMatrix&&(me=C.instanceMatrix),se==="instanceColor"&&C.instanceColor&&(me=C.instanceColor)),me!==void 0){const ve=me.normalized,Te=me.itemSize,Ke=e.get(me);if(Ke===void 0)continue;const tt=Ke.buffer,Qe=Ke.type,K=Ke.bytesPerElement,pe=Qe===i.INT||Qe===i.UNSIGNED_INT||me.gpuType===cu;if(me.isInterleavedBufferAttribute){const ue=me.data,Le=ue.stride,Pe=me.offset;if(ue.isInstancedInterleavedBuffer){for(let Ue=0;Ue<ae.locationSize;Ue++)p(ae.location+Ue,ue.meshPerAttribute);C.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=ue.meshPerAttribute*ue.count)}else for(let Ue=0;Ue<ae.locationSize;Ue++)g(ae.location+Ue);i.bindBuffer(i.ARRAY_BUFFER,tt);for(let Ue=0;Ue<ae.locationSize;Ue++)M(ae.location+Ue,Te/ae.locationSize,Qe,ve,Le*K,(Pe+Te/ae.locationSize*Ue)*K,pe)}else{if(me.isInstancedBufferAttribute){for(let ue=0;ue<ae.locationSize;ue++)p(ae.location+ue,me.meshPerAttribute);C.isInstancedMesh!==!0&&V._maxInstanceCount===void 0&&(V._maxInstanceCount=me.meshPerAttribute*me.count)}else for(let ue=0;ue<ae.locationSize;ue++)g(ae.location+ue);i.bindBuffer(i.ARRAY_BUFFER,tt);for(let ue=0;ue<ae.locationSize;ue++)M(ae.location+ue,Te/ae.locationSize,Qe,ve,Te*K,Te/ae.locationSize*ue*K,pe)}}else if(N!==void 0){const ve=N[se];if(ve!==void 0)switch(ve.length){case 2:i.vertexAttrib2fv(ae.location,ve);break;case 3:i.vertexAttrib3fv(ae.location,ve);break;case 4:i.vertexAttrib4fv(ae.location,ve);break;default:i.vertexAttrib1fv(ae.location,ve)}}}}E()}function P(){v();for(const C in n){const q=n[C];for(const H in q){const V=q[H];for(const O in V){const k=V[O];for(const N in k)h(k[N].object),delete k[N];delete V[O]}}delete n[C]}}function A(C){if(n[C.id]===void 0)return;const q=n[C.id];for(const H in q){const V=q[H];for(const O in V){const k=V[O];for(const N in k)h(k[N].object),delete k[N];delete V[O]}}delete n[C.id]}function I(C){for(const q in n){const H=n[q];for(const V in H){const O=H[V];if(O[C.id]===void 0)continue;const k=O[C.id];for(const N in k)h(k[N].object),delete k[N];delete O[C.id]}}}function y(C){for(const q in n){const H=n[q],V=C.isInstancedMesh===!0?C.id:0,O=H[V];if(O!==void 0){for(const k in O){const N=O[k];for(const se in N)h(N[se].object),delete N[se];delete O[k]}delete H[V],Object.keys(H).length===0&&delete n[q]}}}function v(){G(),a=!0,s!==r&&(s=r,u(s.object))}function G(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:o,reset:v,resetDefaultState:G,dispose:P,releaseStatesOfGeometry:A,releaseStatesOfObject:y,releaseStatesOfProgram:I,initAttributes:S,enableAttribute:g,disableUnusedAttributes:E}}function $_(i,e,t){let n;function r(u){n=u}function s(u,h){i.drawArrays(n,u,h),t.update(h,n,1)}function a(u,h,d){d!==0&&(i.drawArraysInstanced(n,u,h,d),t.update(h,n,d))}function o(u,h,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,u,0,h,0,d);let c=0;for(let _=0;_<d;_++)c+=h[_];t.update(c,n,1)}function l(u,h,d,f){if(d===0)return;const c=e.get("WEBGL_multi_draw");if(c===null)for(let _=0;_<u.length;_++)a(u[_],h[_],f[_]);else{c.multiDrawArraysInstancedWEBGL(n,u,0,h,0,f,0,d);let _=0;for(let S=0;S<d;S++)_+=h[S]*f[S];t.update(_,n,1)}}this.setMode=r,this.render=s,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function Z_(i,e,t,n){let r;function s(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){const I=e.get("EXT_texture_filter_anisotropic");r=i.getParameter(I.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r}function a(I){return!(I!==Kn&&n.convert(I)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(I){const y=I===di&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(I!==zn&&n.convert(I)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&I!==fi&&!y)}function l(I){if(I==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";I="mediump"}return I==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let u=t.precision!==void 0?t.precision:"highp";const h=l(u);h!==u&&(rt("WebGLRenderer:",u,"not supported, using",h,"instead."),u=h);const d=t.logarithmicDepthBuffer===!0,f=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),c=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),S=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),E=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),M=i.getParameter(i.MAX_VARYING_VECTORS),b=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),P=i.getParameter(i.MAX_SAMPLES),A=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:u,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:c,maxVertexTextures:_,maxTextureSize:S,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:E,maxVaryings:M,maxFragmentUniforms:b,maxSamples:P,samples:A}}function K_(i){const e=this;let t=null,n=0,r=!1,s=!1;const a=new dr,o=new ut,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){const c=d.length!==0||f||n!==0||r;return r=f,n=d.length,c},this.beginShadows=function(){s=!0,h(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(d,f){t=h(d,f,0)},this.setState=function(d,f,c){const _=d.clippingPlanes,S=d.clipIntersection,g=d.clipShadows,p=i.get(d);if(!r||_===null||_.length===0||s&&!g)s?h(null):u();else{const E=s?0:n,M=E*4;let b=p.clippingState||null;l.value=b,b=h(_,f,M,c);for(let P=0;P!==M;++P)b[P]=t[P];p.clippingState=b,this.numIntersection=S?this.numPlanes:0,this.numPlanes+=E}};function u(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(d,f,c,_){const S=d!==null?d.length:0;let g=null;if(S!==0){if(g=l.value,_!==!0||g===null){const p=c+S*4,E=f.matrixWorldInverse;o.getNormalMatrix(E),(g===null||g.length<p)&&(g=new Float32Array(p));for(let M=0,b=c;M!==S;++M,b+=4)a.copy(d[M]).applyMatrix4(E,o),a.normal.toArray(g,b),g[b+3]=a.constant}l.value=g,l.needsUpdate=!0}return e.numPlanes=S,e.numIntersection=0,g}}const _r=4,tf=[.125,.215,.35,.446,.526,.582],Nr=20,j_=256,Zs=new Lo,nf=new lt;let Zl=null,Kl=0,jl=0,Jl=!1;const J_=new B;class rf{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,s={}){const{size:a=256,position:o=J_}=s;Zl=this._renderer.getRenderTarget(),Kl=this._renderer.getActiveCubeFace(),jl=this._renderer.getActiveMipmapLevel(),Jl=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);const l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(e,n,r,l,o),t>0&&this._blur(l,0,0,t),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=of(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=af(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Zl,Kl,jl),this._renderer.xr.enabled=Jl,e.scissorTest=!1,ms(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===Or||e.mapping===Es?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Zl=this._renderer.getRenderTarget(),Kl=this._renderer.getActiveCubeFace(),jl=this._renderer.getActiveMipmapLevel(),Jl=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:fn,minFilter:fn,generateMipmaps:!1,type:di,format:Kn,colorSpace:Br,depthBuffer:!1},r=sf(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=sf(e,t,n);const{_lodMax:s}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=Q_(s)),this._blurMaterial=tx(s,e,t),this._ggxMaterial=ex(s,e,t)}return r}_compileMaterial(e){const t=new vn(new wn,e);this._renderer.compile(t,Zs)}_sceneToCubeUV(e,t,n,r,s){const l=new On(90,1,t,n),u=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],d=this._renderer,f=d.autoClear,c=d.toneMapping;d.getClearColor(nf),d.toneMapping=Pi,d.autoClear=!1,d.state.buffers.depth.getReversed()&&(d.setRenderTarget(r),d.clearDepth(),d.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new vn(new Vr,new fr({name:"PMREM.Background",side:Rn,depthWrite:!1,depthTest:!1})));const S=this._backgroundBox,g=S.material;let p=!1;const E=e.background;E?E.isColor&&(g.color.copy(E),e.background=null,p=!0):(g.color.copy(nf),p=!0);for(let M=0;M<6;M++){const b=M%3;b===0?(l.up.set(0,u[M],0),l.position.set(s.x,s.y,s.z),l.lookAt(s.x+h[M],s.y,s.z)):b===1?(l.up.set(0,0,u[M]),l.position.set(s.x,s.y,s.z),l.lookAt(s.x,s.y+h[M],s.z)):(l.up.set(0,u[M],0),l.position.set(s.x,s.y,s.z),l.lookAt(s.x,s.y,s.z+h[M]));const P=this._cubeSize;ms(r,b*P,M>2?P:0,P,P),d.setRenderTarget(r),p&&d.render(S,l),d.render(e,l)}d.toneMapping=c,d.autoClear=f,e.background=E}_textureToCubeUV(e,t){const n=this._renderer,r=e.mapping===Or||e.mapping===Es;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=of()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=af());const s=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=s;const o=s.uniforms;o.envMap.value=e;const l=this._cubeSize;ms(t,0,0,3*l,2*l),n.setRenderTarget(t),n.render(a,Zs)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const r=this._lodMeshes.length;for(let s=1;s<r;s++)this._applyGGXFilter(e,s-1,s);t.autoClear=n}_applyGGXFilter(e,t,n){const r=this._renderer,s=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;const l=a.uniforms,u=n/(this._lodMeshes.length-1),h=t/(this._lodMeshes.length-1),d=Math.sqrt(u*u-h*h),f=0+u*1.25,c=d*f,{_lodMax:_}=this,S=this._sizeLods[n],g=3*S*(n>_-_r?n-_+_r:0),p=4*(this._cubeSize-S);l.envMap.value=e.texture,l.roughness.value=c,l.mipInt.value=_-t,ms(s,g,p,3*S,2*S),r.setRenderTarget(s),r.render(o,Zs),l.envMap.value=s.texture,l.roughness.value=0,l.mipInt.value=_-n,ms(e,g,p,3*S,2*S),r.setRenderTarget(e),r.render(o,Zs)}_blur(e,t,n,r,s){const a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,r,"latitudinal",s),this._halfBlur(a,e,n,n,r,"longitudinal",s)}_halfBlur(e,t,n,r,s,a,o){const l=this._renderer,u=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&vt("blur direction must be either latitudinal or longitudinal!");const h=3,d=this._lodMeshes[r];d.material=u;const f=u.uniforms,c=this._sizeLods[n]-1,_=isFinite(s)?Math.PI/(2*c):2*Math.PI/(2*Nr-1),S=s/_,g=isFinite(s)?1+Math.floor(h*S):Nr;g>Nr&&rt(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Nr}`);const p=[];let E=0;for(let I=0;I<Nr;++I){const y=I/S,v=Math.exp(-y*y/2);p.push(v),I===0?E+=v:I<g&&(E+=2*v)}for(let I=0;I<p.length;I++)p[I]=p[I]/E;f.envMap.value=e.texture,f.samples.value=g,f.weights.value=p,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);const{_lodMax:M}=this;f.dTheta.value=_,f.mipInt.value=M-n;const b=this._sizeLods[r],P=3*b*(r>M-_r?r-M+_r:0),A=4*(this._cubeSize-b);ms(t,P,A,3*b,2*b),l.setRenderTarget(t),l.render(d,Zs)}}function Q_(i){const e=[],t=[],n=[];let r=i;const s=i-_r+1+tf.length;for(let a=0;a<s;a++){const o=Math.pow(2,r);e.push(o);let l=1/o;a>i-_r?l=tf[a-i+_r-1]:a===0&&(l=0),t.push(l);const u=1/(o-2),h=-u,d=1+u,f=[h,h,d,h,d,d,h,h,d,d,h,d],c=6,_=6,S=3,g=2,p=1,E=new Float32Array(S*_*c),M=new Float32Array(g*_*c),b=new Float32Array(p*_*c);for(let A=0;A<c;A++){const I=A%3*2/3-1,y=A>2?0:-1,v=[I,y,0,I+2/3,y,0,I+2/3,y+1,0,I,y,0,I+2/3,y+1,0,I,y+1,0];E.set(v,S*_*A),M.set(f,g*_*A);const G=[A,A,A,A,A,A];b.set(G,p*_*A)}const P=new wn;P.setAttribute("position",new Cn(E,S)),P.setAttribute("uv",new Cn(M,g)),P.setAttribute("faceIndex",new Cn(b,p)),n.push(new vn(P,null)),r>_r&&r--}return{lodMeshes:n,sizeLods:e,sigmas:t}}function sf(i,e,t){const n=new ln(i,e,t);return n.texture.mapping=ma,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function ms(i,e,t,n,r){i.viewport.set(e,t,n,r),i.scissor.set(e,t,n,r)}function ex(i,e,t){return new Tn({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:j_,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:Io(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:$i,depthTest:!1,depthWrite:!1})}function tx(i,e,t){const n=new Float32Array(Nr),r=new B(0,1,0);return new Tn({name:"SphericalGaussianBlur",defines:{n:Nr,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:r}},vertexShader:Io(),fragmentShader:`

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
		`,blending:$i,depthTest:!1,depthWrite:!1})}function af(){return new Tn({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Io(),fragmentShader:`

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
		`,blending:$i,depthTest:!1,depthWrite:!1})}function of(){return new Tn({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Io(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:$i,depthTest:!1,depthWrite:!1})}function Io(){return`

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
	`}class vd extends ln{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new id(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Vr(5,5,5),s=new Tn({name:"CubemapFromEquirect",uniforms:Cs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Rn,blending:$i});s.uniforms.tEquirect.value=t;const a=new vn(r,s),o=t.minFilter;return t.minFilter===Fr&&(t.minFilter=fn),new o0(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){const s=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,r);e.setRenderTarget(s)}}function nx(i){let e=new WeakMap,t=new WeakMap,n=null;function r(f,c=!1){return f==null?null:c?a(f):s(f)}function s(f){if(f&&f.isTexture){const c=f.mapping;if(c===ml||c===gl)if(e.has(f)){const _=e.get(f).texture;return o(_,f.mapping)}else{const _=f.image;if(_&&_.height>0){const S=new vd(_.height);return S.fromEquirectangularTexture(i,f),e.set(f,S),f.addEventListener("dispose",u),o(S.texture,f.mapping)}else return null}}return f}function a(f){if(f&&f.isTexture){const c=f.mapping,_=c===ml||c===gl,S=c===Or||c===Es;if(_||S){let g=t.get(f);const p=g!==void 0?g.texture.pmremVersion:0;if(f.isRenderTargetTexture&&f.pmremVersion!==p)return n===null&&(n=new rf(i)),g=_?n.fromEquirectangular(f,g):n.fromCubemap(f,g),g.texture.pmremVersion=f.pmremVersion,t.set(f,g),g.texture;if(g!==void 0)return g.texture;{const E=f.image;return _&&E&&E.height>0||S&&E&&l(E)?(n===null&&(n=new rf(i)),g=_?n.fromEquirectangular(f):n.fromCubemap(f),g.texture.pmremVersion=f.pmremVersion,t.set(f,g),f.addEventListener("dispose",h),g.texture):null}}}return f}function o(f,c){return c===ml?f.mapping=Or:c===gl&&(f.mapping=Es),f}function l(f){let c=0;const _=6;for(let S=0;S<_;S++)f[S]!==void 0&&c++;return c===_}function u(f){const c=f.target;c.removeEventListener("dispose",u);const _=e.get(c);_!==void 0&&(e.delete(c),_.dispose())}function h(f){const c=f.target;c.removeEventListener("dispose",h);const _=t.get(c);_!==void 0&&(t.delete(c),_.dispose())}function d(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:r,dispose:d}}function ix(i){const e={};function t(n){if(e[n]!==void 0)return e[n];const r=i.getExtension(n);return e[n]=r,r}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const r=t(n);return r===null&&Co("WebGLRenderer: "+n+" extension not supported."),r}}}function rx(i,e,t,n){const r={},s=new WeakMap;function a(d){const f=d.target;f.index!==null&&e.remove(f.index);for(const _ in f.attributes)e.remove(f.attributes[_]);f.removeEventListener("dispose",a),delete r[f.id];const c=s.get(f);c&&(e.remove(c),s.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,t.memory.geometries--}function o(d,f){return r[f.id]===!0||(f.addEventListener("dispose",a),r[f.id]=!0,t.memory.geometries++),f}function l(d){const f=d.attributes;for(const c in f)e.update(f[c],i.ARRAY_BUFFER)}function u(d){const f=[],c=d.index,_=d.attributes.position;let S=0;if(_===void 0)return;if(c!==null){const E=c.array;S=c.version;for(let M=0,b=E.length;M<b;M+=3){const P=E[M+0],A=E[M+1],I=E[M+2];f.push(P,A,A,I,I,P)}}else{const E=_.array;S=_.version;for(let M=0,b=E.length/3-1;M<b;M+=3){const P=M+0,A=M+1,I=M+2;f.push(P,A,A,I,I,P)}}const g=new(_.count>=65535?td:ed)(f,1);g.version=S;const p=s.get(d);p&&e.remove(p),s.set(d,g)}function h(d){const f=s.get(d);if(f){const c=d.index;c!==null&&f.version<c.version&&u(d)}else u(d);return s.get(d)}return{get:o,update:l,getWireframeAttribute:h}}function sx(i,e,t){let n;function r(f){n=f}let s,a;function o(f){s=f.type,a=f.bytesPerElement}function l(f,c){i.drawElements(n,c,s,f*a),t.update(c,n,1)}function u(f,c,_){_!==0&&(i.drawElementsInstanced(n,c,s,f*a,_),t.update(c,n,_))}function h(f,c,_){if(_===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,c,0,s,f,0,_);let g=0;for(let p=0;p<_;p++)g+=c[p];t.update(g,n,1)}function d(f,c,_,S){if(_===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let p=0;p<f.length;p++)u(f[p]/a,c[p],S[p]);else{g.multiDrawElementsInstancedWEBGL(n,c,0,s,f,0,S,0,_);let p=0;for(let E=0;E<_;E++)p+=c[E]*S[E];t.update(p,n,1)}}this.setMode=r,this.setIndex=o,this.render=l,this.renderInstances=u,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function ax(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(s,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(s/3);break;case i.LINES:t.lines+=o*(s/2);break;case i.LINE_STRIP:t.lines+=o*(s-1);break;case i.LINE_LOOP:t.lines+=o*s;break;case i.POINTS:t.points+=o*s;break;default:vt("WebGLInfo: Unknown draw mode:",a);break}}function r(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:r,update:n}}function ox(i,e,t){const n=new WeakMap,r=new At;function s(a,o,l){const u=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0;let f=n.get(o);if(f===void 0||f.count!==d){let v=function(){I.dispose(),n.delete(o),o.removeEventListener("dispose",v)};f!==void 0&&f.texture.dispose();const c=o.morphAttributes.position!==void 0,_=o.morphAttributes.normal!==void 0,S=o.morphAttributes.color!==void 0,g=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],E=o.morphAttributes.color||[];let M=0;c===!0&&(M=1),_===!0&&(M=2),S===!0&&(M=3);let b=o.attributes.position.count*M,P=1;b>e.maxTextureSize&&(P=Math.ceil(b/e.maxTextureSize),b=e.maxTextureSize);const A=new Float32Array(b*P*4*d),I=new Jf(A,b,P,d);I.type=fi,I.needsUpdate=!0;const y=M*4;for(let G=0;G<d;G++){const C=g[G],q=p[G],H=E[G],V=b*P*4*G;for(let O=0;O<C.count;O++){const k=O*y;c===!0&&(r.fromBufferAttribute(C,O),A[V+k+0]=r.x,A[V+k+1]=r.y,A[V+k+2]=r.z,A[V+k+3]=0),_===!0&&(r.fromBufferAttribute(q,O),A[V+k+4]=r.x,A[V+k+5]=r.y,A[V+k+6]=r.z,A[V+k+7]=0),S===!0&&(r.fromBufferAttribute(H,O),A[V+k+8]=r.x,A[V+k+9]=r.y,A[V+k+10]=r.z,A[V+k+11]=H.itemSize===4?r.w:1)}}f={count:d,texture:I,size:new Ae(b,P)},n.set(o,f),o.addEventListener("dispose",v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let c=0;for(let S=0;S<u.length;S++)c+=u[S];const _=o.morphTargetsRelative?1:1-c;l.getUniforms().setValue(i,"morphTargetBaseInfluence",_),l.getUniforms().setValue(i,"morphTargetInfluences",u)}l.getUniforms().setValue(i,"morphTargetsTexture",f.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:s}}function lx(i,e,t,n,r){let s=new WeakMap;function a(u){const h=r.render.frame,d=u.geometry,f=e.get(u,d);if(s.get(f)!==h&&(e.update(f),s.set(f,h)),u.isInstancedMesh&&(u.hasEventListener("dispose",l)===!1&&u.addEventListener("dispose",l),s.get(u)!==h&&(t.update(u.instanceMatrix,i.ARRAY_BUFFER),u.instanceColor!==null&&t.update(u.instanceColor,i.ARRAY_BUFFER),s.set(u,h))),u.isSkinnedMesh){const c=u.skeleton;s.get(c)!==h&&(c.update(),s.set(c,h))}return f}function o(){s=new WeakMap}function l(u){const h=u.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}const cx={[Of]:"LINEAR_TONE_MAPPING",[Bf]:"REINHARD_TONE_MAPPING",[zf]:"CINEON_TONE_MAPPING",[lu]:"ACES_FILMIC_TONE_MAPPING",[Vf]:"AGX_TONE_MAPPING",[Gf]:"NEUTRAL_TONE_MAPPING",[kf]:"CUSTOM_TONE_MAPPING"};function ux(i,e,t,n,r){const s=new ln(e,t,{type:i,depthBuffer:n,stencilBuffer:r}),a=new ln(e,t,{type:di,depthBuffer:!1,stencilBuffer:!1}),o=new wn;o.setAttribute("position",new Gt([-1,3,0,-1,-1,0,3,-1,0],3)),o.setAttribute("uv",new Gt([0,2,0,0,2,0],2));const l=new e0({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new vn(o,l),h=new Lo(-1,1,1,-1,0,1);let d=null,f=null,c=!1,_,S=null,g=[],p=!1;this.setSize=function(E,M){s.setSize(E,M),a.setSize(E,M);for(let b=0;b<g.length;b++){const P=g[b];P.setSize&&P.setSize(E,M)}},this.setEffects=function(E){g=E,p=g.length>0&&g[0].isRenderPass===!0;const M=s.width,b=s.height;for(let P=0;P<g.length;P++){const A=g[P];A.setSize&&A.setSize(M,b)}},this.begin=function(E,M){if(c||E.toneMapping===Pi&&g.length===0)return!1;if(S=M,M!==null){const b=M.width,P=M.height;(s.width!==b||s.height!==P)&&this.setSize(b,P)}return p===!1&&E.setRenderTarget(s),_=E.toneMapping,E.toneMapping=Pi,!0},this.hasRenderPass=function(){return p},this.end=function(E,M){E.toneMapping=_,c=!0;let b=s,P=a;for(let A=0;A<g.length;A++){const I=g[A];if(I.enabled!==!1&&(I.render(E,P,b,M),I.needsSwap!==!1)){const y=b;b=P,P=y}}if(d!==E.outputColorSpace||f!==E.toneMapping){d=E.outputColorSpace,f=E.toneMapping,l.defines={},yt.getTransfer(d)===wt&&(l.defines.SRGB_TRANSFER="");const A=cx[f];A&&(l.defines[A]=""),l.needsUpdate=!0}l.uniforms.tDiffuse.value=b.texture,E.setRenderTarget(S),E.render(u,h),S=null,c=!1},this.isCompositing=function(){return c},this.dispose=function(){s.dispose(),a.dispose(),o.dispose(),l.dispose()}}const Md=new dn,nu=new As(1,1),yd=new Jf,Sd=new Kp,bd=new id,lf=[],cf=[],uf=new Float32Array(16),hf=new Float32Array(9),ff=new Float32Array(4);function Is(i,e,t){const n=i[0];if(n<=0||n>0)return i;const r=e*t;let s=lf[r];if(s===void 0&&(s=new Float32Array(r),lf[r]=s),e!==0){n.toArray(s,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(s,o)}return s}function nn(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function rn(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Uo(i,e){let t=cf[e];t===void 0&&(t=new Int32Array(e),cf[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function hx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function fx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(nn(t,e))return;i.uniform2fv(this.addr,e),rn(t,e)}}function dx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(nn(t,e))return;i.uniform3fv(this.addr,e),rn(t,e)}}function px(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(nn(t,e))return;i.uniform4fv(this.addr,e),rn(t,e)}}function mx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(nn(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),rn(t,e)}else{if(nn(t,n))return;ff.set(n),i.uniformMatrix2fv(this.addr,!1,ff),rn(t,n)}}function gx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(nn(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),rn(t,e)}else{if(nn(t,n))return;hf.set(n),i.uniformMatrix3fv(this.addr,!1,hf),rn(t,n)}}function _x(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(nn(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),rn(t,e)}else{if(nn(t,n))return;uf.set(n),i.uniformMatrix4fv(this.addr,!1,uf),rn(t,n)}}function xx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function vx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(nn(t,e))return;i.uniform2iv(this.addr,e),rn(t,e)}}function Mx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(nn(t,e))return;i.uniform3iv(this.addr,e),rn(t,e)}}function yx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(nn(t,e))return;i.uniform4iv(this.addr,e),rn(t,e)}}function Sx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function bx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(nn(t,e))return;i.uniform2uiv(this.addr,e),rn(t,e)}}function Ex(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(nn(t,e))return;i.uniform3uiv(this.addr,e),rn(t,e)}}function Tx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(nn(t,e))return;i.uniform4uiv(this.addr,e),rn(t,e)}}function wx(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r);let s;this.type===i.SAMPLER_2D_SHADOW?(nu.compareFunction=t.isReversedDepthBuffer()?_u:gu,s=nu):s=Md,t.setTexture2D(e||s,r)}function Ax(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTexture3D(e||Sd,r)}function Rx(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTextureCube(e||bd,r)}function Cx(i,e,t){const n=this.cache,r=t.allocateTextureUnit();n[0]!==r&&(i.uniform1i(this.addr,r),n[0]=r),t.setTexture2DArray(e||yd,r)}function Px(i){switch(i){case 5126:return hx;case 35664:return fx;case 35665:return dx;case 35666:return px;case 35674:return mx;case 35675:return gx;case 35676:return _x;case 5124:case 35670:return xx;case 35667:case 35671:return vx;case 35668:case 35672:return Mx;case 35669:case 35673:return yx;case 5125:return Sx;case 36294:return bx;case 36295:return Ex;case 36296:return Tx;case 35678:case 36198:case 36298:case 36306:case 35682:return wx;case 35679:case 36299:case 36307:return Ax;case 35680:case 36300:case 36308:case 36293:return Rx;case 36289:case 36303:case 36311:case 36292:return Cx}}function Dx(i,e){i.uniform1fv(this.addr,e)}function Lx(i,e){const t=Is(e,this.size,2);i.uniform2fv(this.addr,t)}function Ix(i,e){const t=Is(e,this.size,3);i.uniform3fv(this.addr,t)}function Ux(i,e){const t=Is(e,this.size,4);i.uniform4fv(this.addr,t)}function Nx(i,e){const t=Is(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Fx(i,e){const t=Is(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function Ox(i,e){const t=Is(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Bx(i,e){i.uniform1iv(this.addr,e)}function zx(i,e){i.uniform2iv(this.addr,e)}function kx(i,e){i.uniform3iv(this.addr,e)}function Vx(i,e){i.uniform4iv(this.addr,e)}function Gx(i,e){i.uniform1uiv(this.addr,e)}function Hx(i,e){i.uniform2uiv(this.addr,e)}function Wx(i,e){i.uniform3uiv(this.addr,e)}function Xx(i,e){i.uniform4uiv(this.addr,e)}function qx(i,e,t){const n=this.cache,r=e.length,s=Uo(t,r);nn(n,s)||(i.uniform1iv(this.addr,s),rn(n,s));let a;this.type===i.SAMPLER_2D_SHADOW?a=nu:a=Md;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||a,s[o])}function Yx(i,e,t){const n=this.cache,r=e.length,s=Uo(t,r);nn(n,s)||(i.uniform1iv(this.addr,s),rn(n,s));for(let a=0;a!==r;++a)t.setTexture3D(e[a]||Sd,s[a])}function $x(i,e,t){const n=this.cache,r=e.length,s=Uo(t,r);nn(n,s)||(i.uniform1iv(this.addr,s),rn(n,s));for(let a=0;a!==r;++a)t.setTextureCube(e[a]||bd,s[a])}function Zx(i,e,t){const n=this.cache,r=e.length,s=Uo(t,r);nn(n,s)||(i.uniform1iv(this.addr,s),rn(n,s));for(let a=0;a!==r;++a)t.setTexture2DArray(e[a]||yd,s[a])}function Kx(i){switch(i){case 5126:return Dx;case 35664:return Lx;case 35665:return Ix;case 35666:return Ux;case 35674:return Nx;case 35675:return Fx;case 35676:return Ox;case 5124:case 35670:return Bx;case 35667:case 35671:return zx;case 35668:case 35672:return kx;case 35669:case 35673:return Vx;case 5125:return Gx;case 36294:return Hx;case 36295:return Wx;case 36296:return Xx;case 35678:case 36198:case 36298:case 36306:case 35682:return qx;case 35679:case 36299:case 36307:return Yx;case 35680:case 36300:case 36308:case 36293:return $x;case 36289:case 36303:case 36311:case 36292:return Zx}}class jx{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Px(t.type)}}class Jx{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Kx(t.type)}}class Qx{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const r=this.seq;for(let s=0,a=r.length;s!==a;++s){const o=r[s];o.setValue(e,t[o.id],n)}}}const Ql=/(\w+)(\])?(\[|\.)?/g;function df(i,e){i.seq.push(e),i.map[e.id]=e}function ev(i,e,t){const n=i.name,r=n.length;for(Ql.lastIndex=0;;){const s=Ql.exec(n),a=Ql.lastIndex;let o=s[1];const l=s[2]==="]",u=s[3];if(l&&(o=o|0),u===void 0||u==="["&&a+2===r){df(t,u===void 0?new jx(o,i,e):new Jx(o,i,e));break}else{let d=t.map[o];d===void 0&&(d=new Qx(o),df(t,d)),t=d}}}class So{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);ev(o,l,this)}const r=[],s=[];for(const a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(a):s.push(a);r.length>0&&(this.seq=r.concat(s))}setValue(e,t,n,r){const s=this.map[t];s!==void 0&&s.setValue(e,n,r)}setOptional(e,t,n){const r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let s=0,a=t.length;s!==a;++s){const o=t[s],l=n[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,r)}}static seqWithValue(e,t){const n=[];for(let r=0,s=e.length;r!==s;++r){const a=e[r];a.id in t&&n.push(a)}return n}}function pf(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const tv=37297;let nv=0;function iv(i,e){const t=i.split(`
`),n=[],r=Math.max(e-6,0),s=Math.min(e+6,t.length);for(let a=r;a<s;a++){const o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}const mf=new ut;function rv(i){yt._getMatrix(mf,yt.workingColorSpace,i);const e=`mat3( ${mf.elements.map(t=>t.toFixed(4))} )`;switch(yt.getTransfer(i)){case wo:return[e,"LinearTransferOETF"];case wt:return[e,"sRGBTransferOETF"];default:return rt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function gf(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),s=(i.getShaderInfoLog(e)||"").trim();if(n&&s==="")return"";const a=/ERROR: 0:(\d+)/.exec(s);if(a){const o=parseInt(a[1]);return t.toUpperCase()+`

`+s+`

`+iv(i.getShaderSource(e),o)}else return s}function sv(i,e){const t=rv(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}const av={[Of]:"Linear",[Bf]:"Reinhard",[zf]:"Cineon",[lu]:"ACESFilmic",[Vf]:"AgX",[Gf]:"Neutral",[kf]:"Custom"};function ov(i,e){const t=av[e];return t===void 0?(rt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const lo=new B;function lv(){yt.getLuminanceCoefficients(lo);const i=lo.x.toFixed(4),e=lo.y.toFixed(4),t=lo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function cv(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ta).join(`
`)}function uv(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function hv(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let r=0;r<n;r++){const s=i.getActiveAttrib(e,r),a=s.name;let o=1;s.type===i.FLOAT_MAT2&&(o=2),s.type===i.FLOAT_MAT3&&(o=3),s.type===i.FLOAT_MAT4&&(o=4),t[a]={type:s.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function ta(i){return i!==""}function _f(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function xf(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const fv=/^[ \t]*#include +<([\w\d./]+)>/gm;function iu(i){return i.replace(fv,pv)}const dv=new Map;function pv(i,e){let t=ot[e];if(t===void 0){const n=dv.get(e);if(n!==void 0)t=ot[n],rt('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return iu(t)}const mv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function vf(i){return i.replace(mv,gv)}function gv(i,e,t,n){let r="";for(let s=parseInt(e);s<parseInt(t);s++)r+=n.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return r}function Mf(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}const _v={[ra]:"SHADOWMAP_TYPE_PCF",[Qs]:"SHADOWMAP_TYPE_VSM"};function xv(i){return _v[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const vv={[Or]:"ENVMAP_TYPE_CUBE",[Es]:"ENVMAP_TYPE_CUBE",[ma]:"ENVMAP_TYPE_CUBE_UV"};function Mv(i){return i.envMap===!1?"ENVMAP_TYPE_CUBE":vv[i.envMapMode]||"ENVMAP_TYPE_CUBE"}const yv={[Es]:"ENVMAP_MODE_REFRACTION"};function Sv(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":yv[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}const bv={[Ff]:"ENVMAP_BLENDING_MULTIPLY",[Cp]:"ENVMAP_BLENDING_MIX",[Pp]:"ENVMAP_BLENDING_ADD"};function Ev(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":bv[i.combine]||"ENVMAP_BLENDING_NONE"}function Tv(i){const e=i.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),7*16)),texelHeight:n,maxMip:t}}function wv(i,e,t,n){const r=i.getContext(),s=t.defines;let a=t.vertexShader,o=t.fragmentShader;const l=xv(t),u=Mv(t),h=Sv(t),d=Ev(t),f=Tv(t),c=cv(t),_=uv(s),S=r.createProgram();let g,p,E=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,_].filter(ta).join(`
`),g.length>0&&(g+=`
`),p=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,_].filter(ta).join(`
`),p.length>0&&(p+=`
`)):(g=[Mf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,_,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ta).join(`
`),p=[Mf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,_,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Pi?"#define TONE_MAPPING":"",t.toneMapping!==Pi?ot.tonemapping_pars_fragment:"",t.toneMapping!==Pi?ov("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ot.colorspace_pars_fragment,sv("linearToOutputTexel",t.outputColorSpace),lv(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ta).join(`
`)),a=iu(a),a=_f(a,t),a=xf(a,t),o=iu(o),o=_f(o,t),o=xf(o,t),a=vf(a),o=vf(o),t.isRawShaderMaterial!==!0&&(E=`#version 300 es
`,g=[c,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,p=["#define varying in",t.glslVersion===Eh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Eh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const M=E+g+a,b=E+p+o,P=pf(r,r.VERTEX_SHADER,M),A=pf(r,r.FRAGMENT_SHADER,b);r.attachShader(S,P),r.attachShader(S,A),t.index0AttributeName!==void 0?r.bindAttribLocation(S,0,t.index0AttributeName):t.morphTargets===!0&&r.bindAttribLocation(S,0,"position"),r.linkProgram(S);function I(C){if(i.debug.checkShaderErrors){const q=r.getProgramInfoLog(S)||"",H=r.getShaderInfoLog(P)||"",V=r.getShaderInfoLog(A)||"",O=q.trim(),k=H.trim(),N=V.trim();let se=!0,ae=!0;if(r.getProgramParameter(S,r.LINK_STATUS)===!1)if(se=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(r,S,P,A);else{const me=gf(r,P,"vertex"),ve=gf(r,A,"fragment");vt("THREE.WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(S,r.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+O+`
`+me+`
`+ve)}else O!==""?rt("WebGLProgram: Program Info Log:",O):(k===""||N==="")&&(ae=!1);ae&&(C.diagnostics={runnable:se,programLog:O,vertexShader:{log:k,prefix:g},fragmentShader:{log:N,prefix:p}})}r.deleteShader(P),r.deleteShader(A),y=new So(r,S),v=hv(r,S)}let y;this.getUniforms=function(){return y===void 0&&I(this),y};let v;this.getAttributes=function(){return v===void 0&&I(this),v};let G=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return G===!1&&(G=r.getProgramParameter(S,tv)),G},this.destroy=function(){n.releaseStatesOfProgram(this),r.deleteProgram(S),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=nv++,this.cacheKey=e,this.usedTimes=1,this.program=S,this.vertexShader=P,this.fragmentShader=A,this}let Av=0;class Rv{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,r=this._getShaderStage(t),s=this._getShaderStage(n),a=this._getShaderCacheForMaterial(e);return a.has(r)===!1&&(a.add(r),r.usedTimes++),a.has(s)===!1&&(a.add(s),s.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new Cv(e),t.set(e,n)),n}}class Cv{constructor(e){this.id=Av++,this.code=e,this.usedTimes=0}}function Pv(i,e,t,n,r,s){const a=new vu,o=new Rv,l=new Set,u=[],h=new Map,d=n.logarithmicDepthBuffer;let f=n.precision;const c={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(y){return l.add(y),y===0?"uv":`uv${y}`}function S(y,v,G,C,q){const H=C.fog,V=q.geometry,O=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?C.environment:null,k=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap,N=e.get(y.envMap||O,k),se=N&&N.mapping===ma?N.image.height:null,ae=c[y.type];y.precision!==null&&(f=n.getMaxPrecision(y.precision),f!==y.precision&&rt("WebGLProgram.getParameters:",y.precision,"not supported, using",f,"instead."));const me=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,ve=me!==void 0?me.length:0;let Te=0;V.morphAttributes.position!==void 0&&(Te=1),V.morphAttributes.normal!==void 0&&(Te=2),V.morphAttributes.color!==void 0&&(Te=3);let Ke,tt,Qe,K;if(ae){const qe=Ri[ae];Ke=qe.vertexShader,tt=qe.fragmentShader}else Ke=y.vertexShader,tt=y.fragmentShader,o.update(y),Qe=o.getVertexShaderID(y),K=o.getFragmentShaderID(y);const pe=i.getRenderTarget(),ue=i.state.buffers.depth.getReversed(),Le=q.isInstancedMesh===!0,Pe=q.isBatchedMesh===!0,Ue=!!y.map,at=!!y.matcap,We=!!N,ce=!!y.aoMap,ge=!!y.lightMap,fe=!!y.bumpMap,Re=!!y.normalMap,R=!!y.displacementMap,ke=!!y.emissiveMap,De=!!y.metalnessMap,Ye=!!y.roughnessMap,X=y.anisotropy>0,T=y.clearcoat>0,x=y.dispersion>0,L=y.iridescence>0,j=y.sheen>0,oe=y.transmission>0,te=X&&!!y.anisotropyMap,be=T&&!!y.clearcoatMap,he=T&&!!y.clearcoatNormalMap,Ge=T&&!!y.clearcoatRoughnessMap,He=L&&!!y.iridescenceMap,ne=L&&!!y.iridescenceThicknessMap,W=j&&!!y.sheenColorMap,Me=j&&!!y.sheenRoughnessMap,Ee=!!y.specularMap,ye=!!y.specularColorMap,Ne=!!y.specularIntensityMap,z=oe&&!!y.transmissionMap,de=oe&&!!y.thicknessMap,_e=!!y.gradientMap,xe=!!y.alphaMap,ie=y.alphaTest>0,$=!!y.alphaHash,we=!!y.extensions;let Xe=Pi;y.toneMapped&&(pe===null||pe.isXRRenderTarget===!0)&&(Xe=i.toneMapping);const nt={shaderID:ae,shaderType:y.type,shaderName:y.name,vertexShader:Ke,fragmentShader:tt,defines:y.defines,customVertexShaderID:Qe,customFragmentShaderID:K,isRawShaderMaterial:y.isRawShaderMaterial===!0,glslVersion:y.glslVersion,precision:f,batching:Pe,batchingColor:Pe&&q._colorsTexture!==null,instancing:Le,instancingColor:Le&&q.instanceColor!==null,instancingMorph:Le&&q.morphTexture!==null,outputColorSpace:pe===null?i.outputColorSpace:pe.isXRRenderTarget===!0?pe.texture.colorSpace:Br,alphaToCoverage:!!y.alphaToCoverage,map:Ue,matcap:at,envMap:We,envMapMode:We&&N.mapping,envMapCubeUVHeight:se,aoMap:ce,lightMap:ge,bumpMap:fe,normalMap:Re,displacementMap:R,emissiveMap:ke,normalMapObjectSpace:Re&&y.normalMapType===Ip,normalMapTangentSpace:Re&&y.normalMapType===Kf,metalnessMap:De,roughnessMap:Ye,anisotropy:X,anisotropyMap:te,clearcoat:T,clearcoatMap:be,clearcoatNormalMap:he,clearcoatRoughnessMap:Ge,dispersion:x,iridescence:L,iridescenceMap:He,iridescenceThicknessMap:ne,sheen:j,sheenColorMap:W,sheenRoughnessMap:Me,specularMap:Ee,specularColorMap:ye,specularIntensityMap:Ne,transmission:oe,transmissionMap:z,thicknessMap:de,gradientMap:_e,opaque:y.transparent===!1&&y.blending===vs&&y.alphaToCoverage===!1,alphaMap:xe,alphaTest:ie,alphaHash:$,combine:y.combine,mapUv:Ue&&_(y.map.channel),aoMapUv:ce&&_(y.aoMap.channel),lightMapUv:ge&&_(y.lightMap.channel),bumpMapUv:fe&&_(y.bumpMap.channel),normalMapUv:Re&&_(y.normalMap.channel),displacementMapUv:R&&_(y.displacementMap.channel),emissiveMapUv:ke&&_(y.emissiveMap.channel),metalnessMapUv:De&&_(y.metalnessMap.channel),roughnessMapUv:Ye&&_(y.roughnessMap.channel),anisotropyMapUv:te&&_(y.anisotropyMap.channel),clearcoatMapUv:be&&_(y.clearcoatMap.channel),clearcoatNormalMapUv:he&&_(y.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ge&&_(y.clearcoatRoughnessMap.channel),iridescenceMapUv:He&&_(y.iridescenceMap.channel),iridescenceThicknessMapUv:ne&&_(y.iridescenceThicknessMap.channel),sheenColorMapUv:W&&_(y.sheenColorMap.channel),sheenRoughnessMapUv:Me&&_(y.sheenRoughnessMap.channel),specularMapUv:Ee&&_(y.specularMap.channel),specularColorMapUv:ye&&_(y.specularColorMap.channel),specularIntensityMapUv:Ne&&_(y.specularIntensityMap.channel),transmissionMapUv:z&&_(y.transmissionMap.channel),thicknessMapUv:de&&_(y.thicknessMap.channel),alphaMapUv:xe&&_(y.alphaMap.channel),vertexTangents:!!V.attributes.tangent&&(Re||X),vertexColors:y.vertexColors,vertexAlphas:y.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,pointsUvs:q.isPoints===!0&&!!V.attributes.uv&&(Ue||xe),fog:!!H,useFog:y.fog===!0,fogExp2:!!H&&H.isFogExp2,flatShading:y.wireframe===!1&&(y.flatShading===!0||V.attributes.normal===void 0&&Re===!1&&(y.isMeshLambertMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isMeshPhysicalMaterial)),sizeAttenuation:y.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ue,skinning:q.isSkinnedMesh===!0,morphTargets:V.morphAttributes.position!==void 0,morphNormals:V.morphAttributes.normal!==void 0,morphColors:V.morphAttributes.color!==void 0,morphTargetsCount:ve,morphTextureStride:Te,numDirLights:v.directional.length,numPointLights:v.point.length,numSpotLights:v.spot.length,numSpotLightMaps:v.spotLightMap.length,numRectAreaLights:v.rectArea.length,numHemiLights:v.hemi.length,numDirLightShadows:v.directionalShadowMap.length,numPointLightShadows:v.pointShadowMap.length,numSpotLightShadows:v.spotShadowMap.length,numSpotLightShadowsWithMaps:v.numSpotLightShadowsWithMaps,numLightProbes:v.numLightProbes,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:y.dithering,shadowMapEnabled:i.shadowMap.enabled&&G.length>0,shadowMapType:i.shadowMap.type,toneMapping:Xe,decodeVideoTexture:Ue&&y.map.isVideoTexture===!0&&yt.getTransfer(y.map.colorSpace)===wt,decodeVideoTextureEmissive:ke&&y.emissiveMap.isVideoTexture===!0&&yt.getTransfer(y.emissiveMap.colorSpace)===wt,premultipliedAlpha:y.premultipliedAlpha,doubleSided:y.side===Bn,flipSided:y.side===Rn,useDepthPacking:y.depthPacking>=0,depthPacking:y.depthPacking||0,index0AttributeName:y.index0AttributeName,extensionClipCullDistance:we&&y.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(we&&y.extensions.multiDraw===!0||Pe)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:y.customProgramCacheKey()};return nt.vertexUv1s=l.has(1),nt.vertexUv2s=l.has(2),nt.vertexUv3s=l.has(3),l.clear(),nt}function g(y){const v=[];if(y.shaderID?v.push(y.shaderID):(v.push(y.customVertexShaderID),v.push(y.customFragmentShaderID)),y.defines!==void 0)for(const G in y.defines)v.push(G),v.push(y.defines[G]);return y.isRawShaderMaterial===!1&&(p(v,y),E(v,y),v.push(i.outputColorSpace)),v.push(y.customProgramCacheKey),v.join()}function p(y,v){y.push(v.precision),y.push(v.outputColorSpace),y.push(v.envMapMode),y.push(v.envMapCubeUVHeight),y.push(v.mapUv),y.push(v.alphaMapUv),y.push(v.lightMapUv),y.push(v.aoMapUv),y.push(v.bumpMapUv),y.push(v.normalMapUv),y.push(v.displacementMapUv),y.push(v.emissiveMapUv),y.push(v.metalnessMapUv),y.push(v.roughnessMapUv),y.push(v.anisotropyMapUv),y.push(v.clearcoatMapUv),y.push(v.clearcoatNormalMapUv),y.push(v.clearcoatRoughnessMapUv),y.push(v.iridescenceMapUv),y.push(v.iridescenceThicknessMapUv),y.push(v.sheenColorMapUv),y.push(v.sheenRoughnessMapUv),y.push(v.specularMapUv),y.push(v.specularColorMapUv),y.push(v.specularIntensityMapUv),y.push(v.transmissionMapUv),y.push(v.thicknessMapUv),y.push(v.combine),y.push(v.fogExp2),y.push(v.sizeAttenuation),y.push(v.morphTargetsCount),y.push(v.morphAttributeCount),y.push(v.numDirLights),y.push(v.numPointLights),y.push(v.numSpotLights),y.push(v.numSpotLightMaps),y.push(v.numHemiLights),y.push(v.numRectAreaLights),y.push(v.numDirLightShadows),y.push(v.numPointLightShadows),y.push(v.numSpotLightShadows),y.push(v.numSpotLightShadowsWithMaps),y.push(v.numLightProbes),y.push(v.shadowMapType),y.push(v.toneMapping),y.push(v.numClippingPlanes),y.push(v.numClipIntersection),y.push(v.depthPacking)}function E(y,v){a.disableAll(),v.instancing&&a.enable(0),v.instancingColor&&a.enable(1),v.instancingMorph&&a.enable(2),v.matcap&&a.enable(3),v.envMap&&a.enable(4),v.normalMapObjectSpace&&a.enable(5),v.normalMapTangentSpace&&a.enable(6),v.clearcoat&&a.enable(7),v.iridescence&&a.enable(8),v.alphaTest&&a.enable(9),v.vertexColors&&a.enable(10),v.vertexAlphas&&a.enable(11),v.vertexUv1s&&a.enable(12),v.vertexUv2s&&a.enable(13),v.vertexUv3s&&a.enable(14),v.vertexTangents&&a.enable(15),v.anisotropy&&a.enable(16),v.alphaHash&&a.enable(17),v.batching&&a.enable(18),v.dispersion&&a.enable(19),v.batchingColor&&a.enable(20),v.gradientMap&&a.enable(21),y.push(a.mask),a.disableAll(),v.fog&&a.enable(0),v.useFog&&a.enable(1),v.flatShading&&a.enable(2),v.logarithmicDepthBuffer&&a.enable(3),v.reversedDepthBuffer&&a.enable(4),v.skinning&&a.enable(5),v.morphTargets&&a.enable(6),v.morphNormals&&a.enable(7),v.morphColors&&a.enable(8),v.premultipliedAlpha&&a.enable(9),v.shadowMapEnabled&&a.enable(10),v.doubleSided&&a.enable(11),v.flipSided&&a.enable(12),v.useDepthPacking&&a.enable(13),v.dithering&&a.enable(14),v.transmission&&a.enable(15),v.sheen&&a.enable(16),v.opaque&&a.enable(17),v.pointsUvs&&a.enable(18),v.decodeVideoTexture&&a.enable(19),v.decodeVideoTextureEmissive&&a.enable(20),v.alphaToCoverage&&a.enable(21),y.push(a.mask)}function M(y){const v=c[y.type];let G;if(v){const C=Ri[v];G=jm.clone(C.uniforms)}else G=y.uniforms;return G}function b(y,v){let G=h.get(v);return G!==void 0?++G.usedTimes:(G=new wv(i,v,y,r),u.push(G),h.set(v,G)),G}function P(y){if(--y.usedTimes===0){const v=u.indexOf(y);u[v]=u[u.length-1],u.pop(),h.delete(y.cacheKey),y.destroy()}}function A(y){o.remove(y)}function I(){o.dispose()}return{getParameters:S,getProgramCacheKey:g,getUniforms:M,acquireProgram:b,releaseProgram:P,releaseShaderCache:A,programs:u,dispose:I}}function Dv(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function r(a,o,l){i.get(a)[o]=l}function s(){i=new WeakMap}return{has:e,get:t,remove:n,update:r,dispose:s}}function Lv(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function yf(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Sf(){const i=[];let e=0;const t=[],n=[],r=[];function s(){e=0,t.length=0,n.length=0,r.length=0}function a(f){let c=0;return f.isInstancedMesh&&(c+=2),f.isSkinnedMesh&&(c+=1),c}function o(f,c,_,S,g,p){let E=i[e];return E===void 0?(E={id:f.id,object:f,geometry:c,material:_,materialVariant:a(f),groupOrder:S,renderOrder:f.renderOrder,z:g,group:p},i[e]=E):(E.id=f.id,E.object=f,E.geometry=c,E.material=_,E.materialVariant=a(f),E.groupOrder=S,E.renderOrder=f.renderOrder,E.z=g,E.group=p),e++,E}function l(f,c,_,S,g,p){const E=o(f,c,_,S,g,p);_.transmission>0?n.push(E):_.transparent===!0?r.push(E):t.push(E)}function u(f,c,_,S,g,p){const E=o(f,c,_,S,g,p);_.transmission>0?n.unshift(E):_.transparent===!0?r.unshift(E):t.unshift(E)}function h(f,c){t.length>1&&t.sort(f||Lv),n.length>1&&n.sort(c||yf),r.length>1&&r.sort(c||yf)}function d(){for(let f=e,c=i.length;f<c;f++){const _=i[f];if(_.id===null)break;_.id=null,_.object=null,_.geometry=null,_.material=null,_.group=null}}return{opaque:t,transmissive:n,transparent:r,init:s,push:l,unshift:u,finish:d,sort:h}}function Iv(){let i=new WeakMap;function e(n,r){const s=i.get(n);let a;return s===void 0?(a=new Sf,i.set(n,[a])):r>=s.length?(a=new Sf,s.push(a)):a=s[r],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function Uv(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new B,color:new lt};break;case"SpotLight":t={position:new B,direction:new B,color:new lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new B,color:new lt,distance:0,decay:0};break;case"HemisphereLight":t={direction:new B,skyColor:new lt,groundColor:new lt};break;case"RectAreaLight":t={color:new lt,position:new B,halfWidth:new B,halfHeight:new B};break}return i[e.id]=t,t}}}function Nv(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ae,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let Fv=0;function Ov(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Bv(i){const e=new Uv,t=Nv(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let u=0;u<9;u++)n.probe.push(new B);const r=new B,s=new st,a=new st;function o(u){let h=0,d=0,f=0;for(let v=0;v<9;v++)n.probe[v].set(0,0,0);let c=0,_=0,S=0,g=0,p=0,E=0,M=0,b=0,P=0,A=0,I=0;u.sort(Ov);for(let v=0,G=u.length;v<G;v++){const C=u[v],q=C.color,H=C.intensity,V=C.distance;let O=null;if(C.shadow&&C.shadow.map&&(C.shadow.map.texture.format===ws?O=C.shadow.map.texture:O=C.shadow.map.depthTexture||C.shadow.map.texture),C.isAmbientLight)h+=q.r*H,d+=q.g*H,f+=q.b*H;else if(C.isLightProbe){for(let k=0;k<9;k++)n.probe[k].addScaledVector(C.sh.coefficients[k],H);I++}else if(C.isDirectionalLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const N=C.shadow,se=t.get(C);se.shadowIntensity=N.intensity,se.shadowBias=N.bias,se.shadowNormalBias=N.normalBias,se.shadowRadius=N.radius,se.shadowMapSize=N.mapSize,n.directionalShadow[c]=se,n.directionalShadowMap[c]=O,n.directionalShadowMatrix[c]=C.shadow.matrix,E++}n.directional[c]=k,c++}else if(C.isSpotLight){const k=e.get(C);k.position.setFromMatrixPosition(C.matrixWorld),k.color.copy(q).multiplyScalar(H),k.distance=V,k.coneCos=Math.cos(C.angle),k.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),k.decay=C.decay,n.spot[S]=k;const N=C.shadow;if(C.map&&(n.spotLightMap[P]=C.map,P++,N.updateMatrices(C),C.castShadow&&A++),n.spotLightMatrix[S]=N.matrix,C.castShadow){const se=t.get(C);se.shadowIntensity=N.intensity,se.shadowBias=N.bias,se.shadowNormalBias=N.normalBias,se.shadowRadius=N.radius,se.shadowMapSize=N.mapSize,n.spotShadow[S]=se,n.spotShadowMap[S]=O,b++}S++}else if(C.isRectAreaLight){const k=e.get(C);k.color.copy(q).multiplyScalar(H),k.halfWidth.set(C.width*.5,0,0),k.halfHeight.set(0,C.height*.5,0),n.rectArea[g]=k,g++}else if(C.isPointLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),k.distance=C.distance,k.decay=C.decay,C.castShadow){const N=C.shadow,se=t.get(C);se.shadowIntensity=N.intensity,se.shadowBias=N.bias,se.shadowNormalBias=N.normalBias,se.shadowRadius=N.radius,se.shadowMapSize=N.mapSize,se.shadowCameraNear=N.camera.near,se.shadowCameraFar=N.camera.far,n.pointShadow[_]=se,n.pointShadowMap[_]=O,n.pointShadowMatrix[_]=C.shadow.matrix,M++}n.point[_]=k,_++}else if(C.isHemisphereLight){const k=e.get(C);k.skyColor.copy(C.color).multiplyScalar(H),k.groundColor.copy(C.groundColor).multiplyScalar(H),n.hemi[p]=k,p++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Be.LTC_FLOAT_1,n.rectAreaLTC2=Be.LTC_FLOAT_2):(n.rectAreaLTC1=Be.LTC_HALF_1,n.rectAreaLTC2=Be.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=f;const y=n.hash;(y.directionalLength!==c||y.pointLength!==_||y.spotLength!==S||y.rectAreaLength!==g||y.hemiLength!==p||y.numDirectionalShadows!==E||y.numPointShadows!==M||y.numSpotShadows!==b||y.numSpotMaps!==P||y.numLightProbes!==I)&&(n.directional.length=c,n.spot.length=S,n.rectArea.length=g,n.point.length=_,n.hemi.length=p,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.pointShadow.length=M,n.pointShadowMap.length=M,n.spotShadow.length=b,n.spotShadowMap.length=b,n.directionalShadowMatrix.length=E,n.pointShadowMatrix.length=M,n.spotLightMatrix.length=b+P-A,n.spotLightMap.length=P,n.numSpotLightShadowsWithMaps=A,n.numLightProbes=I,y.directionalLength=c,y.pointLength=_,y.spotLength=S,y.rectAreaLength=g,y.hemiLength=p,y.numDirectionalShadows=E,y.numPointShadows=M,y.numSpotShadows=b,y.numSpotMaps=P,y.numLightProbes=I,n.version=Fv++)}function l(u,h){let d=0,f=0,c=0,_=0,S=0;const g=h.matrixWorldInverse;for(let p=0,E=u.length;p<E;p++){const M=u[p];if(M.isDirectionalLight){const b=n.directional[d];b.direction.setFromMatrixPosition(M.matrixWorld),r.setFromMatrixPosition(M.target.matrixWorld),b.direction.sub(r),b.direction.transformDirection(g),d++}else if(M.isSpotLight){const b=n.spot[c];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(g),b.direction.setFromMatrixPosition(M.matrixWorld),r.setFromMatrixPosition(M.target.matrixWorld),b.direction.sub(r),b.direction.transformDirection(g),c++}else if(M.isRectAreaLight){const b=n.rectArea[_];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(g),a.identity(),s.copy(M.matrixWorld),s.premultiply(g),a.extractRotation(s),b.halfWidth.set(M.width*.5,0,0),b.halfHeight.set(0,M.height*.5,0),b.halfWidth.applyMatrix4(a),b.halfHeight.applyMatrix4(a),_++}else if(M.isPointLight){const b=n.point[f];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(g),f++}else if(M.isHemisphereLight){const b=n.hemi[S];b.direction.setFromMatrixPosition(M.matrixWorld),b.direction.transformDirection(g),S++}}}return{setup:o,setupView:l,state:n}}function bf(i){const e=new Bv(i),t=[],n=[];function r(h){u.camera=h,t.length=0,n.length=0}function s(h){t.push(h)}function a(h){n.push(h)}function o(){e.setup(t)}function l(h){e.setupView(t,h)}const u={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:r,state:u,setupLights:o,setupLightsView:l,pushLight:s,pushShadow:a}}function zv(i){let e=new WeakMap;function t(r,s=0){const a=e.get(r);let o;return a===void 0?(o=new bf(i),e.set(r,[o])):s>=a.length?(o=new bf(i),a.push(o)):o=a[s],o}function n(){e=new WeakMap}return{get:t,dispose:n}}const kv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Vv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Gv=[new B(1,0,0),new B(-1,0,0),new B(0,1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1)],Hv=[new B(0,-1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1),new B(0,-1,0),new B(0,-1,0)],Ef=new st,Ks=new B,ec=new B;function Wv(i,e,t){let n=new yu;const r=new Ae,s=new Ae,a=new At,o=new md,l=new i0,u={},h=t.maxTextureSize,d={[Mr]:Rn,[Rn]:Mr,[Bn]:Bn},f=new Tn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ae},radius:{value:4}},vertexShader:kv,fragmentShader:Vv}),c=f.clone();c.defines.HORIZONTAL_PASS=1;const _=new wn;_.setAttribute("position",new Cn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const S=new vn(_,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=ra;let p=this.type;this.render=function(A,I,y){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||A.length===0)return;this.type===up&&(rt("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=ra);const v=i.getRenderTarget(),G=i.getActiveCubeFace(),C=i.getActiveMipmapLevel(),q=i.state;q.setBlending($i),q.buffers.depth.getReversed()===!0?q.buffers.color.setClear(0,0,0,0):q.buffers.color.setClear(1,1,1,1),q.buffers.depth.setTest(!0),q.setScissorTest(!1);const H=p!==this.type;H&&I.traverse(function(V){V.material&&(Array.isArray(V.material)?V.material.forEach(O=>O.needsUpdate=!0):V.material.needsUpdate=!0)});for(let V=0,O=A.length;V<O;V++){const k=A[V],N=k.shadow;if(N===void 0){rt("WebGLShadowMap:",k,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;r.copy(N.mapSize);const se=N.getFrameExtents();r.multiply(se),s.copy(N.mapSize),(r.x>h||r.y>h)&&(r.x>h&&(s.x=Math.floor(h/se.x),r.x=s.x*se.x,N.mapSize.x=s.x),r.y>h&&(s.y=Math.floor(h/se.y),r.y=s.y*se.y,N.mapSize.y=s.y));const ae=i.state.buffers.depth.getReversed();if(N.camera._reversedDepth=ae,N.map===null||H===!0){if(N.map!==null&&(N.map.depthTexture!==null&&(N.map.depthTexture.dispose(),N.map.depthTexture=null),N.map.dispose()),this.type===Qs){if(k.isPointLight){rt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}N.map=new ln(r.x,r.y,{format:ws,type:di,minFilter:fn,magFilter:fn,generateMipmaps:!1}),N.map.texture.name=k.name+".shadowMap",N.map.depthTexture=new As(r.x,r.y,fi),N.map.depthTexture.name=k.name+".shadowMapDepth",N.map.depthTexture.format=Ki,N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=tn,N.map.depthTexture.magFilter=tn}else k.isPointLight?(N.map=new vd(r.x),N.map.depthTexture=new gm(r.x,Di)):(N.map=new ln(r.x,r.y),N.map.depthTexture=new As(r.x,r.y,Di)),N.map.depthTexture.name=k.name+".shadowMap",N.map.depthTexture.format=Ki,this.type===ra?(N.map.depthTexture.compareFunction=ae?_u:gu,N.map.depthTexture.minFilter=fn,N.map.depthTexture.magFilter=fn):(N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=tn,N.map.depthTexture.magFilter=tn);N.camera.updateProjectionMatrix()}const me=N.map.isWebGLCubeRenderTarget?6:1;for(let ve=0;ve<me;ve++){if(N.map.isWebGLCubeRenderTarget)i.setRenderTarget(N.map,ve),i.clear();else{ve===0&&(i.setRenderTarget(N.map),i.clear());const Te=N.getViewport(ve);a.set(s.x*Te.x,s.y*Te.y,s.x*Te.z,s.y*Te.w),q.viewport(a)}if(k.isPointLight){const Te=N.camera,Ke=N.matrix,tt=k.distance||Te.far;tt!==Te.far&&(Te.far=tt,Te.updateProjectionMatrix()),Ks.setFromMatrixPosition(k.matrixWorld),Te.position.copy(Ks),ec.copy(Te.position),ec.add(Gv[ve]),Te.up.copy(Hv[ve]),Te.lookAt(ec),Te.updateMatrixWorld(),Ke.makeTranslation(-Ks.x,-Ks.y,-Ks.z),Ef.multiplyMatrices(Te.projectionMatrix,Te.matrixWorldInverse),N._frustum.setFromProjectionMatrix(Ef,Te.coordinateSystem,Te.reversedDepth)}else N.updateMatrices(k);n=N.getFrustum(),b(I,y,N.camera,k,this.type)}N.isPointLightShadow!==!0&&this.type===Qs&&E(N,y),N.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(v,G,C)};function E(A,I){const y=e.update(S);f.defines.VSM_SAMPLES!==A.blurSamples&&(f.defines.VSM_SAMPLES=A.blurSamples,c.defines.VSM_SAMPLES=A.blurSamples,f.needsUpdate=!0,c.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new ln(r.x,r.y,{format:ws,type:di})),f.uniforms.shadow_pass.value=A.map.depthTexture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(I,null,y,f,S,null),c.uniforms.shadow_pass.value=A.mapPass.texture,c.uniforms.resolution.value=A.mapSize,c.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(I,null,y,c,S,null)}function M(A,I,y,v){let G=null;const C=y.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(C!==void 0)G=C;else if(G=y.isPointLight===!0?l:o,i.localClippingEnabled&&I.clipShadows===!0&&Array.isArray(I.clippingPlanes)&&I.clippingPlanes.length!==0||I.displacementMap&&I.displacementScale!==0||I.alphaMap&&I.alphaTest>0||I.map&&I.alphaTest>0||I.alphaToCoverage===!0){const q=G.uuid,H=I.uuid;let V=u[q];V===void 0&&(V={},u[q]=V);let O=V[H];O===void 0&&(O=G.clone(),V[H]=O,I.addEventListener("dispose",P)),G=O}if(G.visible=I.visible,G.wireframe=I.wireframe,v===Qs?G.side=I.shadowSide!==null?I.shadowSide:I.side:G.side=I.shadowSide!==null?I.shadowSide:d[I.side],G.alphaMap=I.alphaMap,G.alphaTest=I.alphaToCoverage===!0?.5:I.alphaTest,G.map=I.map,G.clipShadows=I.clipShadows,G.clippingPlanes=I.clippingPlanes,G.clipIntersection=I.clipIntersection,G.displacementMap=I.displacementMap,G.displacementScale=I.displacementScale,G.displacementBias=I.displacementBias,G.wireframeLinewidth=I.wireframeLinewidth,G.linewidth=I.linewidth,y.isPointLight===!0&&G.isMeshDistanceMaterial===!0){const q=i.properties.get(G);q.light=y}return G}function b(A,I,y,v,G){if(A.visible===!1)return;if(A.layers.test(I.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&G===Qs)&&(!A.frustumCulled||n.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(y.matrixWorldInverse,A.matrixWorld);const H=e.update(A),V=A.material;if(Array.isArray(V)){const O=H.groups;for(let k=0,N=O.length;k<N;k++){const se=O[k],ae=V[se.materialIndex];if(ae&&ae.visible){const me=M(A,ae,v,G);A.onBeforeShadow(i,A,I,y,H,me,se),i.renderBufferDirect(y,null,H,me,A,se),A.onAfterShadow(i,A,I,y,H,me,se)}}}else if(V.visible){const O=M(A,V,v,G);A.onBeforeShadow(i,A,I,y,H,O,null),i.renderBufferDirect(y,null,H,O,A,null),A.onAfterShadow(i,A,I,y,H,O,null)}}const q=A.children;for(let H=0,V=q.length;H<V;H++)b(q[H],I,y,v,G)}function P(A){A.target.removeEventListener("dispose",P);for(const y in u){const v=u[y],G=A.target.uuid;G in v&&(v[G].dispose(),delete v[G])}}}function Xv(i,e){function t(){let z=!1;const de=new At;let _e=null;const xe=new At(0,0,0,0);return{setMask:function(ie){_e!==ie&&!z&&(i.colorMask(ie,ie,ie,ie),_e=ie)},setLocked:function(ie){z=ie},setClear:function(ie,$,we,Xe,nt){nt===!0&&(ie*=Xe,$*=Xe,we*=Xe),de.set(ie,$,we,Xe),xe.equals(de)===!1&&(i.clearColor(ie,$,we,Xe),xe.copy(de))},reset:function(){z=!1,_e=null,xe.set(-1,0,0,0)}}}function n(){let z=!1,de=!1,_e=null,xe=null,ie=null;return{setReversed:function($){if(de!==$){const we=e.get("EXT_clip_control");$?we.clipControlEXT(we.LOWER_LEFT_EXT,we.ZERO_TO_ONE_EXT):we.clipControlEXT(we.LOWER_LEFT_EXT,we.NEGATIVE_ONE_TO_ONE_EXT),de=$;const Xe=ie;ie=null,this.setClear(Xe)}},getReversed:function(){return de},setTest:function($){$?pe(i.DEPTH_TEST):ue(i.DEPTH_TEST)},setMask:function($){_e!==$&&!z&&(i.depthMask($),_e=$)},setFunc:function($){if(de&&($=Hp[$]),xe!==$){switch($){case uc:i.depthFunc(i.NEVER);break;case hc:i.depthFunc(i.ALWAYS);break;case fc:i.depthFunc(i.LESS);break;case bs:i.depthFunc(i.LEQUAL);break;case dc:i.depthFunc(i.EQUAL);break;case pc:i.depthFunc(i.GEQUAL);break;case mc:i.depthFunc(i.GREATER);break;case gc:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}xe=$}},setLocked:function($){z=$},setClear:function($){ie!==$&&(ie=$,de&&($=1-$),i.clearDepth($))},reset:function(){z=!1,_e=null,xe=null,ie=null,de=!1}}}function r(){let z=!1,de=null,_e=null,xe=null,ie=null,$=null,we=null,Xe=null,nt=null;return{setTest:function(qe){z||(qe?pe(i.STENCIL_TEST):ue(i.STENCIL_TEST))},setMask:function(qe){de!==qe&&!z&&(i.stencilMask(qe),de=qe)},setFunc:function(qe,et,it){(_e!==qe||xe!==et||ie!==it)&&(i.stencilFunc(qe,et,it),_e=qe,xe=et,ie=it)},setOp:function(qe,et,it){($!==qe||we!==et||Xe!==it)&&(i.stencilOp(qe,et,it),$=qe,we=et,Xe=it)},setLocked:function(qe){z=qe},setClear:function(qe){nt!==qe&&(i.clearStencil(qe),nt=qe)},reset:function(){z=!1,de=null,_e=null,xe=null,ie=null,$=null,we=null,Xe=null,nt=null}}}const s=new t,a=new n,o=new r,l=new WeakMap,u=new WeakMap;let h={},d={},f=new WeakMap,c=[],_=null,S=!1,g=null,p=null,E=null,M=null,b=null,P=null,A=null,I=new lt(0,0,0),y=0,v=!1,G=null,C=null,q=null,H=null,V=null;const O=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let k=!1,N=0;const se=i.getParameter(i.VERSION);se.indexOf("WebGL")!==-1?(N=parseFloat(/^WebGL (\d)/.exec(se)[1]),k=N>=1):se.indexOf("OpenGL ES")!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(se)[1]),k=N>=2);let ae=null,me={};const ve=i.getParameter(i.SCISSOR_BOX),Te=i.getParameter(i.VIEWPORT),Ke=new At().fromArray(ve),tt=new At().fromArray(Te);function Qe(z,de,_e,xe){const ie=new Uint8Array(4),$=i.createTexture();i.bindTexture(z,$),i.texParameteri(z,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(z,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let we=0;we<_e;we++)z===i.TEXTURE_3D||z===i.TEXTURE_2D_ARRAY?i.texImage3D(de,0,i.RGBA,1,1,xe,0,i.RGBA,i.UNSIGNED_BYTE,ie):i.texImage2D(de+we,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ie);return $}const K={};K[i.TEXTURE_2D]=Qe(i.TEXTURE_2D,i.TEXTURE_2D,1),K[i.TEXTURE_CUBE_MAP]=Qe(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),K[i.TEXTURE_2D_ARRAY]=Qe(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),K[i.TEXTURE_3D]=Qe(i.TEXTURE_3D,i.TEXTURE_3D,1,1),s.setClear(0,0,0,1),a.setClear(1),o.setClear(0),pe(i.DEPTH_TEST),a.setFunc(bs),fe(!1),Re(xh),pe(i.CULL_FACE),ce($i);function pe(z){h[z]!==!0&&(i.enable(z),h[z]=!0)}function ue(z){h[z]!==!1&&(i.disable(z),h[z]=!1)}function Le(z,de){return d[z]!==de?(i.bindFramebuffer(z,de),d[z]=de,z===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=de),z===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=de),!0):!1}function Pe(z,de){let _e=c,xe=!1;if(z){_e=f.get(de),_e===void 0&&(_e=[],f.set(de,_e));const ie=z.textures;if(_e.length!==ie.length||_e[0]!==i.COLOR_ATTACHMENT0){for(let $=0,we=ie.length;$<we;$++)_e[$]=i.COLOR_ATTACHMENT0+$;_e.length=ie.length,xe=!0}}else _e[0]!==i.BACK&&(_e[0]=i.BACK,xe=!0);xe&&i.drawBuffers(_e)}function Ue(z){return _!==z?(i.useProgram(z),_=z,!0):!1}const at={[Ur]:i.FUNC_ADD,[fp]:i.FUNC_SUBTRACT,[dp]:i.FUNC_REVERSE_SUBTRACT};at[pp]=i.MIN,at[mp]=i.MAX;const We={[gp]:i.ZERO,[_p]:i.ONE,[xp]:i.SRC_COLOR,[lc]:i.SRC_ALPHA,[Ep]:i.SRC_ALPHA_SATURATE,[Sp]:i.DST_COLOR,[Mp]:i.DST_ALPHA,[vp]:i.ONE_MINUS_SRC_COLOR,[cc]:i.ONE_MINUS_SRC_ALPHA,[bp]:i.ONE_MINUS_DST_COLOR,[yp]:i.ONE_MINUS_DST_ALPHA,[Tp]:i.CONSTANT_COLOR,[wp]:i.ONE_MINUS_CONSTANT_COLOR,[Ap]:i.CONSTANT_ALPHA,[Rp]:i.ONE_MINUS_CONSTANT_ALPHA};function ce(z,de,_e,xe,ie,$,we,Xe,nt,qe){if(z===$i){S===!0&&(ue(i.BLEND),S=!1);return}if(S===!1&&(pe(i.BLEND),S=!0),z!==hp){if(z!==g||qe!==v){if((p!==Ur||b!==Ur)&&(i.blendEquation(i.FUNC_ADD),p=Ur,b=Ur),qe)switch(z){case vs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case vh:i.blendFunc(i.ONE,i.ONE);break;case Mh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case yh:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:vt("WebGLState: Invalid blending: ",z);break}else switch(z){case vs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case vh:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Mh:vt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case yh:vt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:vt("WebGLState: Invalid blending: ",z);break}E=null,M=null,P=null,A=null,I.set(0,0,0),y=0,g=z,v=qe}return}ie=ie||de,$=$||_e,we=we||xe,(de!==p||ie!==b)&&(i.blendEquationSeparate(at[de],at[ie]),p=de,b=ie),(_e!==E||xe!==M||$!==P||we!==A)&&(i.blendFuncSeparate(We[_e],We[xe],We[$],We[we]),E=_e,M=xe,P=$,A=we),(Xe.equals(I)===!1||nt!==y)&&(i.blendColor(Xe.r,Xe.g,Xe.b,nt),I.copy(Xe),y=nt),g=z,v=!1}function ge(z,de){z.side===Bn?ue(i.CULL_FACE):pe(i.CULL_FACE);let _e=z.side===Rn;de&&(_e=!_e),fe(_e),z.blending===vs&&z.transparent===!1?ce($i):ce(z.blending,z.blendEquation,z.blendSrc,z.blendDst,z.blendEquationAlpha,z.blendSrcAlpha,z.blendDstAlpha,z.blendColor,z.blendAlpha,z.premultipliedAlpha),a.setFunc(z.depthFunc),a.setTest(z.depthTest),a.setMask(z.depthWrite),s.setMask(z.colorWrite);const xe=z.stencilWrite;o.setTest(xe),xe&&(o.setMask(z.stencilWriteMask),o.setFunc(z.stencilFunc,z.stencilRef,z.stencilFuncMask),o.setOp(z.stencilFail,z.stencilZFail,z.stencilZPass)),ke(z.polygonOffset,z.polygonOffsetFactor,z.polygonOffsetUnits),z.alphaToCoverage===!0?pe(i.SAMPLE_ALPHA_TO_COVERAGE):ue(i.SAMPLE_ALPHA_TO_COVERAGE)}function fe(z){G!==z&&(z?i.frontFace(i.CW):i.frontFace(i.CCW),G=z)}function Re(z){z!==lp?(pe(i.CULL_FACE),z!==C&&(z===xh?i.cullFace(i.BACK):z===cp?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):ue(i.CULL_FACE),C=z}function R(z){z!==q&&(k&&i.lineWidth(z),q=z)}function ke(z,de,_e){z?(pe(i.POLYGON_OFFSET_FILL),(H!==de||V!==_e)&&(H=de,V=_e,a.getReversed()&&(de=-de),i.polygonOffset(de,_e))):ue(i.POLYGON_OFFSET_FILL)}function De(z){z?pe(i.SCISSOR_TEST):ue(i.SCISSOR_TEST)}function Ye(z){z===void 0&&(z=i.TEXTURE0+O-1),ae!==z&&(i.activeTexture(z),ae=z)}function X(z,de,_e){_e===void 0&&(ae===null?_e=i.TEXTURE0+O-1:_e=ae);let xe=me[_e];xe===void 0&&(xe={type:void 0,texture:void 0},me[_e]=xe),(xe.type!==z||xe.texture!==de)&&(ae!==_e&&(i.activeTexture(_e),ae=_e),i.bindTexture(z,de||K[z]),xe.type=z,xe.texture=de)}function T(){const z=me[ae];z!==void 0&&z.type!==void 0&&(i.bindTexture(z.type,null),z.type=void 0,z.texture=void 0)}function x(){try{i.compressedTexImage2D(...arguments)}catch(z){vt("WebGLState:",z)}}function L(){try{i.compressedTexImage3D(...arguments)}catch(z){vt("WebGLState:",z)}}function j(){try{i.texSubImage2D(...arguments)}catch(z){vt("WebGLState:",z)}}function oe(){try{i.texSubImage3D(...arguments)}catch(z){vt("WebGLState:",z)}}function te(){try{i.compressedTexSubImage2D(...arguments)}catch(z){vt("WebGLState:",z)}}function be(){try{i.compressedTexSubImage3D(...arguments)}catch(z){vt("WebGLState:",z)}}function he(){try{i.texStorage2D(...arguments)}catch(z){vt("WebGLState:",z)}}function Ge(){try{i.texStorage3D(...arguments)}catch(z){vt("WebGLState:",z)}}function He(){try{i.texImage2D(...arguments)}catch(z){vt("WebGLState:",z)}}function ne(){try{i.texImage3D(...arguments)}catch(z){vt("WebGLState:",z)}}function W(z){Ke.equals(z)===!1&&(i.scissor(z.x,z.y,z.z,z.w),Ke.copy(z))}function Me(z){tt.equals(z)===!1&&(i.viewport(z.x,z.y,z.z,z.w),tt.copy(z))}function Ee(z,de){let _e=u.get(de);_e===void 0&&(_e=new WeakMap,u.set(de,_e));let xe=_e.get(z);xe===void 0&&(xe=i.getUniformBlockIndex(de,z.name),_e.set(z,xe))}function ye(z,de){const xe=u.get(de).get(z);l.get(de)!==xe&&(i.uniformBlockBinding(de,xe,z.__bindingPointIndex),l.set(de,xe))}function Ne(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},ae=null,me={},d={},f=new WeakMap,c=[],_=null,S=!1,g=null,p=null,E=null,M=null,b=null,P=null,A=null,I=new lt(0,0,0),y=0,v=!1,G=null,C=null,q=null,H=null,V=null,Ke.set(0,0,i.canvas.width,i.canvas.height),tt.set(0,0,i.canvas.width,i.canvas.height),s.reset(),a.reset(),o.reset()}return{buffers:{color:s,depth:a,stencil:o},enable:pe,disable:ue,bindFramebuffer:Le,drawBuffers:Pe,useProgram:Ue,setBlending:ce,setMaterial:ge,setFlipSided:fe,setCullFace:Re,setLineWidth:R,setPolygonOffset:ke,setScissorTest:De,activeTexture:Ye,bindTexture:X,unbindTexture:T,compressedTexImage2D:x,compressedTexImage3D:L,texImage2D:He,texImage3D:ne,updateUBOMapping:Ee,uniformBlockBinding:ye,texStorage2D:he,texStorage3D:Ge,texSubImage2D:j,texSubImage3D:oe,compressedTexSubImage2D:te,compressedTexSubImage3D:be,scissor:W,viewport:Me,reset:Ne}}function qv(i,e,t,n,r,s,a){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),u=new Ae,h=new WeakMap;let d;const f=new WeakMap;let c=!1;try{c=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function _(T,x){return c?new OffscreenCanvas(T,x):Ro("canvas")}function S(T,x,L){let j=1;const oe=X(T);if((oe.width>L||oe.height>L)&&(j=L/Math.max(oe.width,oe.height)),j<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){const te=Math.floor(j*oe.width),be=Math.floor(j*oe.height);d===void 0&&(d=_(te,be));const he=x?_(te,be):d;return he.width=te,he.height=be,he.getContext("2d").drawImage(T,0,0,te,be),rt("WebGLRenderer: Texture has been resized from ("+oe.width+"x"+oe.height+") to ("+te+"x"+be+")."),he}else return"data"in T&&rt("WebGLRenderer: Image in DataTexture is too big ("+oe.width+"x"+oe.height+")."),T;return T}function g(T){return T.generateMipmaps}function p(T){i.generateMipmap(T)}function E(T){return T.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?i.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function M(T,x,L,j,oe=!1){if(T!==null){if(i[T]!==void 0)return i[T];rt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let te=x;if(x===i.RED&&(L===i.FLOAT&&(te=i.R32F),L===i.HALF_FLOAT&&(te=i.R16F),L===i.UNSIGNED_BYTE&&(te=i.R8)),x===i.RED_INTEGER&&(L===i.UNSIGNED_BYTE&&(te=i.R8UI),L===i.UNSIGNED_SHORT&&(te=i.R16UI),L===i.UNSIGNED_INT&&(te=i.R32UI),L===i.BYTE&&(te=i.R8I),L===i.SHORT&&(te=i.R16I),L===i.INT&&(te=i.R32I)),x===i.RG&&(L===i.FLOAT&&(te=i.RG32F),L===i.HALF_FLOAT&&(te=i.RG16F),L===i.UNSIGNED_BYTE&&(te=i.RG8)),x===i.RG_INTEGER&&(L===i.UNSIGNED_BYTE&&(te=i.RG8UI),L===i.UNSIGNED_SHORT&&(te=i.RG16UI),L===i.UNSIGNED_INT&&(te=i.RG32UI),L===i.BYTE&&(te=i.RG8I),L===i.SHORT&&(te=i.RG16I),L===i.INT&&(te=i.RG32I)),x===i.RGB_INTEGER&&(L===i.UNSIGNED_BYTE&&(te=i.RGB8UI),L===i.UNSIGNED_SHORT&&(te=i.RGB16UI),L===i.UNSIGNED_INT&&(te=i.RGB32UI),L===i.BYTE&&(te=i.RGB8I),L===i.SHORT&&(te=i.RGB16I),L===i.INT&&(te=i.RGB32I)),x===i.RGBA_INTEGER&&(L===i.UNSIGNED_BYTE&&(te=i.RGBA8UI),L===i.UNSIGNED_SHORT&&(te=i.RGBA16UI),L===i.UNSIGNED_INT&&(te=i.RGBA32UI),L===i.BYTE&&(te=i.RGBA8I),L===i.SHORT&&(te=i.RGBA16I),L===i.INT&&(te=i.RGBA32I)),x===i.RGB&&(L===i.UNSIGNED_INT_5_9_9_9_REV&&(te=i.RGB9_E5),L===i.UNSIGNED_INT_10F_11F_11F_REV&&(te=i.R11F_G11F_B10F)),x===i.RGBA){const be=oe?wo:yt.getTransfer(j);L===i.FLOAT&&(te=i.RGBA32F),L===i.HALF_FLOAT&&(te=i.RGBA16F),L===i.UNSIGNED_BYTE&&(te=be===wt?i.SRGB8_ALPHA8:i.RGBA8),L===i.UNSIGNED_SHORT_4_4_4_4&&(te=i.RGBA4),L===i.UNSIGNED_SHORT_5_5_5_1&&(te=i.RGB5_A1)}return(te===i.R16F||te===i.R32F||te===i.RG16F||te===i.RG32F||te===i.RGBA16F||te===i.RGBA32F)&&e.get("EXT_color_buffer_float"),te}function b(T,x){let L;return T?x===null||x===Di||x===Ts?L=i.DEPTH24_STENCIL8:x===fi?L=i.DEPTH32F_STENCIL8:x===ua&&(L=i.DEPTH24_STENCIL8,rt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):x===null||x===Di||x===Ts?L=i.DEPTH_COMPONENT24:x===fi?L=i.DEPTH_COMPONENT32F:x===ua&&(L=i.DEPTH_COMPONENT16),L}function P(T,x){return g(T)===!0||T.isFramebufferTexture&&T.minFilter!==tn&&T.minFilter!==fn?Math.log2(Math.max(x.width,x.height))+1:T.mipmaps!==void 0&&T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?x.mipmaps.length:1}function A(T){const x=T.target;x.removeEventListener("dispose",A),y(x),x.isVideoTexture&&h.delete(x)}function I(T){const x=T.target;x.removeEventListener("dispose",I),G(x)}function y(T){const x=n.get(T);if(x.__webglInit===void 0)return;const L=T.source,j=f.get(L);if(j){const oe=j[x.__cacheKey];oe.usedTimes--,oe.usedTimes===0&&v(T),Object.keys(j).length===0&&f.delete(L)}n.remove(T)}function v(T){const x=n.get(T);i.deleteTexture(x.__webglTexture);const L=T.source,j=f.get(L);delete j[x.__cacheKey],a.memory.textures--}function G(T){const x=n.get(T);if(T.depthTexture&&(T.depthTexture.dispose(),n.remove(T.depthTexture)),T.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(x.__webglFramebuffer[j]))for(let oe=0;oe<x.__webglFramebuffer[j].length;oe++)i.deleteFramebuffer(x.__webglFramebuffer[j][oe]);else i.deleteFramebuffer(x.__webglFramebuffer[j]);x.__webglDepthbuffer&&i.deleteRenderbuffer(x.__webglDepthbuffer[j])}else{if(Array.isArray(x.__webglFramebuffer))for(let j=0;j<x.__webglFramebuffer.length;j++)i.deleteFramebuffer(x.__webglFramebuffer[j]);else i.deleteFramebuffer(x.__webglFramebuffer);if(x.__webglDepthbuffer&&i.deleteRenderbuffer(x.__webglDepthbuffer),x.__webglMultisampledFramebuffer&&i.deleteFramebuffer(x.__webglMultisampledFramebuffer),x.__webglColorRenderbuffer)for(let j=0;j<x.__webglColorRenderbuffer.length;j++)x.__webglColorRenderbuffer[j]&&i.deleteRenderbuffer(x.__webglColorRenderbuffer[j]);x.__webglDepthRenderbuffer&&i.deleteRenderbuffer(x.__webglDepthRenderbuffer)}const L=T.textures;for(let j=0,oe=L.length;j<oe;j++){const te=n.get(L[j]);te.__webglTexture&&(i.deleteTexture(te.__webglTexture),a.memory.textures--),n.remove(L[j])}n.remove(T)}let C=0;function q(){C=0}function H(){const T=C;return T>=r.maxTextures&&rt("WebGLTextures: Trying to use "+T+" texture units while this GPU supports only "+r.maxTextures),C+=1,T}function V(T){const x=[];return x.push(T.wrapS),x.push(T.wrapT),x.push(T.wrapR||0),x.push(T.magFilter),x.push(T.minFilter),x.push(T.anisotropy),x.push(T.internalFormat),x.push(T.format),x.push(T.type),x.push(T.generateMipmaps),x.push(T.premultiplyAlpha),x.push(T.flipY),x.push(T.unpackAlignment),x.push(T.colorSpace),x.join()}function O(T,x){const L=n.get(T);if(T.isVideoTexture&&De(T),T.isRenderTargetTexture===!1&&T.isExternalTexture!==!0&&T.version>0&&L.__version!==T.version){const j=T.image;if(j===null)rt("WebGLRenderer: Texture marked for update but no image data found.");else if(j.complete===!1)rt("WebGLRenderer: Texture marked for update but image is incomplete");else{K(L,T,x);return}}else T.isExternalTexture&&(L.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,L.__webglTexture,i.TEXTURE0+x)}function k(T,x){const L=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&L.__version!==T.version){K(L,T,x);return}else T.isExternalTexture&&(L.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,L.__webglTexture,i.TEXTURE0+x)}function N(T,x){const L=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&L.__version!==T.version){K(L,T,x);return}t.bindTexture(i.TEXTURE_3D,L.__webglTexture,i.TEXTURE0+x)}function se(T,x){const L=n.get(T);if(T.isCubeDepthTexture!==!0&&T.version>0&&L.__version!==T.version){pe(L,T,x);return}t.bindTexture(i.TEXTURE_CUBE_MAP,L.__webglTexture,i.TEXTURE0+x)}const ae={[To]:i.REPEAT,[Yi]:i.CLAMP_TO_EDGE,[_c]:i.MIRRORED_REPEAT},me={[tn]:i.NEAREST,[Dp]:i.NEAREST_MIPMAP_NEAREST,[Fa]:i.NEAREST_MIPMAP_LINEAR,[fn]:i.LINEAR,[_l]:i.LINEAR_MIPMAP_NEAREST,[Fr]:i.LINEAR_MIPMAP_LINEAR},ve={[Up]:i.NEVER,[zp]:i.ALWAYS,[Np]:i.LESS,[gu]:i.LEQUAL,[Fp]:i.EQUAL,[_u]:i.GEQUAL,[Op]:i.GREATER,[Bp]:i.NOTEQUAL};function Te(T,x){if(x.type===fi&&e.has("OES_texture_float_linear")===!1&&(x.magFilter===fn||x.magFilter===_l||x.magFilter===Fa||x.magFilter===Fr||x.minFilter===fn||x.minFilter===_l||x.minFilter===Fa||x.minFilter===Fr)&&rt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(T,i.TEXTURE_WRAP_S,ae[x.wrapS]),i.texParameteri(T,i.TEXTURE_WRAP_T,ae[x.wrapT]),(T===i.TEXTURE_3D||T===i.TEXTURE_2D_ARRAY)&&i.texParameteri(T,i.TEXTURE_WRAP_R,ae[x.wrapR]),i.texParameteri(T,i.TEXTURE_MAG_FILTER,me[x.magFilter]),i.texParameteri(T,i.TEXTURE_MIN_FILTER,me[x.minFilter]),x.compareFunction&&(i.texParameteri(T,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(T,i.TEXTURE_COMPARE_FUNC,ve[x.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(x.magFilter===tn||x.minFilter!==Fa&&x.minFilter!==Fr||x.type===fi&&e.has("OES_texture_float_linear")===!1)return;if(x.anisotropy>1||n.get(x).__currentAnisotropy){const L=e.get("EXT_texture_filter_anisotropic");i.texParameterf(T,L.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(x.anisotropy,r.getMaxAnisotropy())),n.get(x).__currentAnisotropy=x.anisotropy}}}function Ke(T,x){let L=!1;T.__webglInit===void 0&&(T.__webglInit=!0,x.addEventListener("dispose",A));const j=x.source;let oe=f.get(j);oe===void 0&&(oe={},f.set(j,oe));const te=V(x);if(te!==T.__cacheKey){oe[te]===void 0&&(oe[te]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,L=!0),oe[te].usedTimes++;const be=oe[T.__cacheKey];be!==void 0&&(oe[T.__cacheKey].usedTimes--,be.usedTimes===0&&v(x)),T.__cacheKey=te,T.__webglTexture=oe[te].texture}return L}function tt(T,x,L){return Math.floor(Math.floor(T/L)/x)}function Qe(T,x,L,j){const te=T.updateRanges;if(te.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,x.width,x.height,L,j,x.data);else{te.sort((ne,W)=>ne.start-W.start);let be=0;for(let ne=1;ne<te.length;ne++){const W=te[be],Me=te[ne],Ee=W.start+W.count,ye=tt(Me.start,x.width,4),Ne=tt(W.start,x.width,4);Me.start<=Ee+1&&ye===Ne&&tt(Me.start+Me.count-1,x.width,4)===ye?W.count=Math.max(W.count,Me.start+Me.count-W.start):(++be,te[be]=Me)}te.length=be+1;const he=i.getParameter(i.UNPACK_ROW_LENGTH),Ge=i.getParameter(i.UNPACK_SKIP_PIXELS),He=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,x.width);for(let ne=0,W=te.length;ne<W;ne++){const Me=te[ne],Ee=Math.floor(Me.start/4),ye=Math.ceil(Me.count/4),Ne=Ee%x.width,z=Math.floor(Ee/x.width),de=ye,_e=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,Ne),i.pixelStorei(i.UNPACK_SKIP_ROWS,z),t.texSubImage2D(i.TEXTURE_2D,0,Ne,z,de,_e,L,j,x.data)}T.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,he),i.pixelStorei(i.UNPACK_SKIP_PIXELS,Ge),i.pixelStorei(i.UNPACK_SKIP_ROWS,He)}}function K(T,x,L){let j=i.TEXTURE_2D;(x.isDataArrayTexture||x.isCompressedArrayTexture)&&(j=i.TEXTURE_2D_ARRAY),x.isData3DTexture&&(j=i.TEXTURE_3D);const oe=Ke(T,x),te=x.source;t.bindTexture(j,T.__webglTexture,i.TEXTURE0+L);const be=n.get(te);if(te.version!==be.__version||oe===!0){t.activeTexture(i.TEXTURE0+L);const he=yt.getPrimaries(yt.workingColorSpace),Ge=x.colorSpace===mr?null:yt.getPrimaries(x.colorSpace),He=x.colorSpace===mr||he===Ge?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,x.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,x.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,He);let ne=S(x.image,!1,r.maxTextureSize);ne=Ye(x,ne);const W=s.convert(x.format,x.colorSpace),Me=s.convert(x.type);let Ee=M(x.internalFormat,W,Me,x.colorSpace,x.isVideoTexture);Te(j,x);let ye;const Ne=x.mipmaps,z=x.isVideoTexture!==!0,de=be.__version===void 0||oe===!0,_e=te.dataReady,xe=P(x,ne);if(x.isDepthTexture)Ee=b(x.format===gr,x.type),de&&(z?t.texStorage2D(i.TEXTURE_2D,1,Ee,ne.width,ne.height):t.texImage2D(i.TEXTURE_2D,0,Ee,ne.width,ne.height,0,W,Me,null));else if(x.isDataTexture)if(Ne.length>0){z&&de&&t.texStorage2D(i.TEXTURE_2D,xe,Ee,Ne[0].width,Ne[0].height);for(let ie=0,$=Ne.length;ie<$;ie++)ye=Ne[ie],z?_e&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,ye.width,ye.height,W,Me,ye.data):t.texImage2D(i.TEXTURE_2D,ie,Ee,ye.width,ye.height,0,W,Me,ye.data);x.generateMipmaps=!1}else z?(de&&t.texStorage2D(i.TEXTURE_2D,xe,Ee,ne.width,ne.height),_e&&Qe(x,ne,W,Me)):t.texImage2D(i.TEXTURE_2D,0,Ee,ne.width,ne.height,0,W,Me,ne.data);else if(x.isCompressedTexture)if(x.isCompressedArrayTexture){z&&de&&t.texStorage3D(i.TEXTURE_2D_ARRAY,xe,Ee,Ne[0].width,Ne[0].height,ne.depth);for(let ie=0,$=Ne.length;ie<$;ie++)if(ye=Ne[ie],x.format!==Kn)if(W!==null)if(z){if(_e)if(x.layerUpdates.size>0){const we=ef(ye.width,ye.height,x.format,x.type);for(const Xe of x.layerUpdates){const nt=ye.data.subarray(Xe*we/ye.data.BYTES_PER_ELEMENT,(Xe+1)*we/ye.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,Xe,ye.width,ye.height,1,W,nt)}x.clearLayerUpdates()}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,0,ye.width,ye.height,ne.depth,W,ye.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,ie,Ee,ye.width,ye.height,ne.depth,0,ye.data,0,0);else rt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else z?_e&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,ie,0,0,0,ye.width,ye.height,ne.depth,W,Me,ye.data):t.texImage3D(i.TEXTURE_2D_ARRAY,ie,Ee,ye.width,ye.height,ne.depth,0,W,Me,ye.data)}else{z&&de&&t.texStorage2D(i.TEXTURE_2D,xe,Ee,Ne[0].width,Ne[0].height);for(let ie=0,$=Ne.length;ie<$;ie++)ye=Ne[ie],x.format!==Kn?W!==null?z?_e&&t.compressedTexSubImage2D(i.TEXTURE_2D,ie,0,0,ye.width,ye.height,W,ye.data):t.compressedTexImage2D(i.TEXTURE_2D,ie,Ee,ye.width,ye.height,0,ye.data):rt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):z?_e&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,ye.width,ye.height,W,Me,ye.data):t.texImage2D(i.TEXTURE_2D,ie,Ee,ye.width,ye.height,0,W,Me,ye.data)}else if(x.isDataArrayTexture)if(z){if(de&&t.texStorage3D(i.TEXTURE_2D_ARRAY,xe,Ee,ne.width,ne.height,ne.depth),_e)if(x.layerUpdates.size>0){const ie=ef(ne.width,ne.height,x.format,x.type);for(const $ of x.layerUpdates){const we=ne.data.subarray($*ie/ne.data.BYTES_PER_ELEMENT,($+1)*ie/ne.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,$,ne.width,ne.height,1,W,Me,we)}x.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ne.width,ne.height,ne.depth,W,Me,ne.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,Ee,ne.width,ne.height,ne.depth,0,W,Me,ne.data);else if(x.isData3DTexture)z?(de&&t.texStorage3D(i.TEXTURE_3D,xe,Ee,ne.width,ne.height,ne.depth),_e&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ne.width,ne.height,ne.depth,W,Me,ne.data)):t.texImage3D(i.TEXTURE_3D,0,Ee,ne.width,ne.height,ne.depth,0,W,Me,ne.data);else if(x.isFramebufferTexture){if(de)if(z)t.texStorage2D(i.TEXTURE_2D,xe,Ee,ne.width,ne.height);else{let ie=ne.width,$=ne.height;for(let we=0;we<xe;we++)t.texImage2D(i.TEXTURE_2D,we,Ee,ie,$,0,W,Me,null),ie>>=1,$>>=1}}else if(Ne.length>0){if(z&&de){const ie=X(Ne[0]);t.texStorage2D(i.TEXTURE_2D,xe,Ee,ie.width,ie.height)}for(let ie=0,$=Ne.length;ie<$;ie++)ye=Ne[ie],z?_e&&t.texSubImage2D(i.TEXTURE_2D,ie,0,0,W,Me,ye):t.texImage2D(i.TEXTURE_2D,ie,Ee,W,Me,ye);x.generateMipmaps=!1}else if(z){if(de){const ie=X(ne);t.texStorage2D(i.TEXTURE_2D,xe,Ee,ie.width,ie.height)}_e&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,W,Me,ne)}else t.texImage2D(i.TEXTURE_2D,0,Ee,W,Me,ne);g(x)&&p(j),be.__version=te.version,x.onUpdate&&x.onUpdate(x)}T.__version=x.version}function pe(T,x,L){if(x.image.length!==6)return;const j=Ke(T,x),oe=x.source;t.bindTexture(i.TEXTURE_CUBE_MAP,T.__webglTexture,i.TEXTURE0+L);const te=n.get(oe);if(oe.version!==te.__version||j===!0){t.activeTexture(i.TEXTURE0+L);const be=yt.getPrimaries(yt.workingColorSpace),he=x.colorSpace===mr?null:yt.getPrimaries(x.colorSpace),Ge=x.colorSpace===mr||be===he?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,x.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,x.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ge);const He=x.isCompressedTexture||x.image[0].isCompressedTexture,ne=x.image[0]&&x.image[0].isDataTexture,W=[];for(let $=0;$<6;$++)!He&&!ne?W[$]=S(x.image[$],!0,r.maxCubemapSize):W[$]=ne?x.image[$].image:x.image[$],W[$]=Ye(x,W[$]);const Me=W[0],Ee=s.convert(x.format,x.colorSpace),ye=s.convert(x.type),Ne=M(x.internalFormat,Ee,ye,x.colorSpace),z=x.isVideoTexture!==!0,de=te.__version===void 0||j===!0,_e=oe.dataReady;let xe=P(x,Me);Te(i.TEXTURE_CUBE_MAP,x);let ie;if(He){z&&de&&t.texStorage2D(i.TEXTURE_CUBE_MAP,xe,Ne,Me.width,Me.height);for(let $=0;$<6;$++){ie=W[$].mipmaps;for(let we=0;we<ie.length;we++){const Xe=ie[we];x.format!==Kn?Ee!==null?z?_e&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we,0,0,Xe.width,Xe.height,Ee,Xe.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we,Ne,Xe.width,Xe.height,0,Xe.data):rt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):z?_e&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we,0,0,Xe.width,Xe.height,Ee,ye,Xe.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we,Ne,Xe.width,Xe.height,0,Ee,ye,Xe.data)}}}else{if(ie=x.mipmaps,z&&de){ie.length>0&&xe++;const $=X(W[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,xe,Ne,$.width,$.height)}for(let $=0;$<6;$++)if(ne){z?_e&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,W[$].width,W[$].height,Ee,ye,W[$].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Ne,W[$].width,W[$].height,0,Ee,ye,W[$].data);for(let we=0;we<ie.length;we++){const nt=ie[we].image[$].image;z?_e&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we+1,0,0,nt.width,nt.height,Ee,ye,nt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we+1,Ne,nt.width,nt.height,0,Ee,ye,nt.data)}}else{z?_e&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,0,0,Ee,ye,W[$]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,0,Ne,Ee,ye,W[$]);for(let we=0;we<ie.length;we++){const Xe=ie[we];z?_e&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we+1,0,0,Ee,ye,Xe.image[$]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+$,we+1,Ne,Ee,ye,Xe.image[$])}}}g(x)&&p(i.TEXTURE_CUBE_MAP),te.__version=oe.version,x.onUpdate&&x.onUpdate(x)}T.__version=x.version}function ue(T,x,L,j,oe,te){const be=s.convert(L.format,L.colorSpace),he=s.convert(L.type),Ge=M(L.internalFormat,be,he,L.colorSpace),He=n.get(x),ne=n.get(L);if(ne.__renderTarget=x,!He.__hasExternalTextures){const W=Math.max(1,x.width>>te),Me=Math.max(1,x.height>>te);oe===i.TEXTURE_3D||oe===i.TEXTURE_2D_ARRAY?t.texImage3D(oe,te,Ge,W,Me,x.depth,0,be,he,null):t.texImage2D(oe,te,Ge,W,Me,0,be,he,null)}t.bindFramebuffer(i.FRAMEBUFFER,T),ke(x)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,j,oe,ne.__webglTexture,0,R(x)):(oe===i.TEXTURE_2D||oe>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&oe<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,j,oe,ne.__webglTexture,te),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Le(T,x,L){if(i.bindRenderbuffer(i.RENDERBUFFER,T),x.depthBuffer){const j=x.depthTexture,oe=j&&j.isDepthTexture?j.type:null,te=b(x.stencilBuffer,oe),be=x.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ke(x)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,R(x),te,x.width,x.height):L?i.renderbufferStorageMultisample(i.RENDERBUFFER,R(x),te,x.width,x.height):i.renderbufferStorage(i.RENDERBUFFER,te,x.width,x.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,be,i.RENDERBUFFER,T)}else{const j=x.textures;for(let oe=0;oe<j.length;oe++){const te=j[oe],be=s.convert(te.format,te.colorSpace),he=s.convert(te.type),Ge=M(te.internalFormat,be,he,te.colorSpace);ke(x)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,R(x),Ge,x.width,x.height):L?i.renderbufferStorageMultisample(i.RENDERBUFFER,R(x),Ge,x.width,x.height):i.renderbufferStorage(i.RENDERBUFFER,Ge,x.width,x.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Pe(T,x,L){const j=x.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,T),!(x.depthTexture&&x.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const oe=n.get(x.depthTexture);if(oe.__renderTarget=x,(!oe.__webglTexture||x.depthTexture.image.width!==x.width||x.depthTexture.image.height!==x.height)&&(x.depthTexture.image.width=x.width,x.depthTexture.image.height=x.height,x.depthTexture.needsUpdate=!0),j){if(oe.__webglInit===void 0&&(oe.__webglInit=!0,x.depthTexture.addEventListener("dispose",A)),oe.__webglTexture===void 0){oe.__webglTexture=i.createTexture(),t.bindTexture(i.TEXTURE_CUBE_MAP,oe.__webglTexture),Te(i.TEXTURE_CUBE_MAP,x.depthTexture);const He=s.convert(x.depthTexture.format),ne=s.convert(x.depthTexture.type);let W;x.depthTexture.format===Ki?W=i.DEPTH_COMPONENT24:x.depthTexture.format===gr&&(W=i.DEPTH24_STENCIL8);for(let Me=0;Me<6;Me++)i.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Me,0,W,x.width,x.height,0,He,ne,null)}}else O(x.depthTexture,0);const te=oe.__webglTexture,be=R(x),he=j?i.TEXTURE_CUBE_MAP_POSITIVE_X+L:i.TEXTURE_2D,Ge=x.depthTexture.format===gr?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(x.depthTexture.format===Ki)ke(x)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ge,he,te,0,be):i.framebufferTexture2D(i.FRAMEBUFFER,Ge,he,te,0);else if(x.depthTexture.format===gr)ke(x)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Ge,he,te,0,be):i.framebufferTexture2D(i.FRAMEBUFFER,Ge,he,te,0);else throw new Error("Unknown depthTexture format")}function Ue(T){const x=n.get(T),L=T.isWebGLCubeRenderTarget===!0;if(x.__boundDepthTexture!==T.depthTexture){const j=T.depthTexture;if(x.__depthDisposeCallback&&x.__depthDisposeCallback(),j){const oe=()=>{delete x.__boundDepthTexture,delete x.__depthDisposeCallback,j.removeEventListener("dispose",oe)};j.addEventListener("dispose",oe),x.__depthDisposeCallback=oe}x.__boundDepthTexture=j}if(T.depthTexture&&!x.__autoAllocateDepthBuffer)if(L)for(let j=0;j<6;j++)Pe(x.__webglFramebuffer[j],T,j);else{const j=T.texture.mipmaps;j&&j.length>0?Pe(x.__webglFramebuffer[0],T,0):Pe(x.__webglFramebuffer,T,0)}else if(L){x.__webglDepthbuffer=[];for(let j=0;j<6;j++)if(t.bindFramebuffer(i.FRAMEBUFFER,x.__webglFramebuffer[j]),x.__webglDepthbuffer[j]===void 0)x.__webglDepthbuffer[j]=i.createRenderbuffer(),Le(x.__webglDepthbuffer[j],T,!1);else{const oe=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,te=x.__webglDepthbuffer[j];i.bindRenderbuffer(i.RENDERBUFFER,te),i.framebufferRenderbuffer(i.FRAMEBUFFER,oe,i.RENDERBUFFER,te)}}else{const j=T.texture.mipmaps;if(j&&j.length>0?t.bindFramebuffer(i.FRAMEBUFFER,x.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,x.__webglFramebuffer),x.__webglDepthbuffer===void 0)x.__webglDepthbuffer=i.createRenderbuffer(),Le(x.__webglDepthbuffer,T,!1);else{const oe=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,te=x.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,te),i.framebufferRenderbuffer(i.FRAMEBUFFER,oe,i.RENDERBUFFER,te)}}t.bindFramebuffer(i.FRAMEBUFFER,null)}function at(T,x,L){const j=n.get(T);x!==void 0&&ue(j.__webglFramebuffer,T,T.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),L!==void 0&&Ue(T)}function We(T){const x=T.texture,L=n.get(T),j=n.get(x);T.addEventListener("dispose",I);const oe=T.textures,te=T.isWebGLCubeRenderTarget===!0,be=oe.length>1;if(be||(j.__webglTexture===void 0&&(j.__webglTexture=i.createTexture()),j.__version=x.version,a.memory.textures++),te){L.__webglFramebuffer=[];for(let he=0;he<6;he++)if(x.mipmaps&&x.mipmaps.length>0){L.__webglFramebuffer[he]=[];for(let Ge=0;Ge<x.mipmaps.length;Ge++)L.__webglFramebuffer[he][Ge]=i.createFramebuffer()}else L.__webglFramebuffer[he]=i.createFramebuffer()}else{if(x.mipmaps&&x.mipmaps.length>0){L.__webglFramebuffer=[];for(let he=0;he<x.mipmaps.length;he++)L.__webglFramebuffer[he]=i.createFramebuffer()}else L.__webglFramebuffer=i.createFramebuffer();if(be)for(let he=0,Ge=oe.length;he<Ge;he++){const He=n.get(oe[he]);He.__webglTexture===void 0&&(He.__webglTexture=i.createTexture(),a.memory.textures++)}if(T.samples>0&&ke(T)===!1){L.__webglMultisampledFramebuffer=i.createFramebuffer(),L.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,L.__webglMultisampledFramebuffer);for(let he=0;he<oe.length;he++){const Ge=oe[he];L.__webglColorRenderbuffer[he]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,L.__webglColorRenderbuffer[he]);const He=s.convert(Ge.format,Ge.colorSpace),ne=s.convert(Ge.type),W=M(Ge.internalFormat,He,ne,Ge.colorSpace,T.isXRRenderTarget===!0),Me=R(T);i.renderbufferStorageMultisample(i.RENDERBUFFER,Me,W,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+he,i.RENDERBUFFER,L.__webglColorRenderbuffer[he])}i.bindRenderbuffer(i.RENDERBUFFER,null),T.depthBuffer&&(L.__webglDepthRenderbuffer=i.createRenderbuffer(),Le(L.__webglDepthRenderbuffer,T,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(te){t.bindTexture(i.TEXTURE_CUBE_MAP,j.__webglTexture),Te(i.TEXTURE_CUBE_MAP,x);for(let he=0;he<6;he++)if(x.mipmaps&&x.mipmaps.length>0)for(let Ge=0;Ge<x.mipmaps.length;Ge++)ue(L.__webglFramebuffer[he][Ge],T,x,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+he,Ge);else ue(L.__webglFramebuffer[he],T,x,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+he,0);g(x)&&p(i.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(be){for(let he=0,Ge=oe.length;he<Ge;he++){const He=oe[he],ne=n.get(He);let W=i.TEXTURE_2D;(T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(W=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(W,ne.__webglTexture),Te(W,He),ue(L.__webglFramebuffer,T,He,i.COLOR_ATTACHMENT0+he,W,0),g(He)&&p(W)}t.unbindTexture()}else{let he=i.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(he=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(he,j.__webglTexture),Te(he,x),x.mipmaps&&x.mipmaps.length>0)for(let Ge=0;Ge<x.mipmaps.length;Ge++)ue(L.__webglFramebuffer[Ge],T,x,i.COLOR_ATTACHMENT0,he,Ge);else ue(L.__webglFramebuffer,T,x,i.COLOR_ATTACHMENT0,he,0);g(x)&&p(he),t.unbindTexture()}T.depthBuffer&&Ue(T)}function ce(T){const x=T.textures;for(let L=0,j=x.length;L<j;L++){const oe=x[L];if(g(oe)){const te=E(T),be=n.get(oe).__webglTexture;t.bindTexture(te,be),p(te),t.unbindTexture()}}}const ge=[],fe=[];function Re(T){if(T.samples>0){if(ke(T)===!1){const x=T.textures,L=T.width,j=T.height;let oe=i.COLOR_BUFFER_BIT;const te=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,be=n.get(T),he=x.length>1;if(he)for(let He=0;He<x.length;He++)t.bindFramebuffer(i.FRAMEBUFFER,be.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+He,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,be.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+He,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,be.__webglMultisampledFramebuffer);const Ge=T.texture.mipmaps;Ge&&Ge.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,be.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,be.__webglFramebuffer);for(let He=0;He<x.length;He++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(oe|=i.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(oe|=i.STENCIL_BUFFER_BIT)),he){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,be.__webglColorRenderbuffer[He]);const ne=n.get(x[He]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,ne,0)}i.blitFramebuffer(0,0,L,j,0,0,L,j,oe,i.NEAREST),l===!0&&(ge.length=0,fe.length=0,ge.push(i.COLOR_ATTACHMENT0+He),T.depthBuffer&&T.resolveDepthBuffer===!1&&(ge.push(te),fe.push(te),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,fe)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,ge))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),he)for(let He=0;He<x.length;He++){t.bindFramebuffer(i.FRAMEBUFFER,be.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+He,i.RENDERBUFFER,be.__webglColorRenderbuffer[He]);const ne=n.get(x[He]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,be.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+He,i.TEXTURE_2D,ne,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,be.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.resolveDepthBuffer===!1&&l){const x=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[x])}}}function R(T){return Math.min(r.maxSamples,T.samples)}function ke(T){const x=n.get(T);return T.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&x.__useRenderToTexture!==!1}function De(T){const x=a.render.frame;h.get(T)!==x&&(h.set(T,x),T.update())}function Ye(T,x){const L=T.colorSpace,j=T.format,oe=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||L!==Br&&L!==mr&&(yt.getTransfer(L)===wt?(j!==Kn||oe!==zn)&&rt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):vt("WebGLTextures: Unsupported texture color space:",L)),x}function X(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(u.width=T.naturalWidth||T.width,u.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(u.width=T.displayWidth,u.height=T.displayHeight):(u.width=T.width,u.height=T.height),u}this.allocateTextureUnit=H,this.resetTextureUnits=q,this.setTexture2D=O,this.setTexture2DArray=k,this.setTexture3D=N,this.setTextureCube=se,this.rebindTextures=at,this.setupRenderTarget=We,this.updateRenderTargetMipmap=ce,this.updateMultisampleRenderTarget=Re,this.setupDepthRenderbuffer=Ue,this.setupFrameBufferTexture=ue,this.useMultisampledRTT=ke,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function Yv(i,e){function t(n,r=mr){let s;const a=yt.getTransfer(r);if(n===zn)return i.UNSIGNED_BYTE;if(n===uu)return i.UNSIGNED_SHORT_4_4_4_4;if(n===hu)return i.UNSIGNED_SHORT_5_5_5_1;if(n===qf)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Yf)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Wf)return i.BYTE;if(n===Xf)return i.SHORT;if(n===ua)return i.UNSIGNED_SHORT;if(n===cu)return i.INT;if(n===Di)return i.UNSIGNED_INT;if(n===fi)return i.FLOAT;if(n===di)return i.HALF_FLOAT;if(n===$f)return i.ALPHA;if(n===Zf)return i.RGB;if(n===Kn)return i.RGBA;if(n===Ki)return i.DEPTH_COMPONENT;if(n===gr)return i.DEPTH_STENCIL;if(n===fu)return i.RED;if(n===du)return i.RED_INTEGER;if(n===ws)return i.RG;if(n===pu)return i.RG_INTEGER;if(n===mu)return i.RGBA_INTEGER;if(n===xo||n===vo||n===Mo||n===yo)if(a===wt)if(s=e.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(n===xo)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===vo)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Mo)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===yo)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=e.get("WEBGL_compressed_texture_s3tc"),s!==null){if(n===xo)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===vo)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Mo)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===yo)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===xc||n===vc||n===Mc||n===yc)if(s=e.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(n===xc)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===vc)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Mc)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===yc)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Sc||n===bc||n===Ec||n===Tc||n===wc||n===Ac||n===Rc)if(s=e.get("WEBGL_compressed_texture_etc"),s!==null){if(n===Sc||n===bc)return a===wt?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(n===Ec)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC;if(n===Tc)return s.COMPRESSED_R11_EAC;if(n===wc)return s.COMPRESSED_SIGNED_R11_EAC;if(n===Ac)return s.COMPRESSED_RG11_EAC;if(n===Rc)return s.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Cc||n===Pc||n===Dc||n===Lc||n===Ic||n===Uc||n===Nc||n===Fc||n===Oc||n===Bc||n===zc||n===kc||n===Vc||n===Gc)if(s=e.get("WEBGL_compressed_texture_astc"),s!==null){if(n===Cc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Pc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Dc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Lc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Ic)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Uc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Nc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Fc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Oc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Bc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===zc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===kc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Vc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Gc)return a===wt?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Hc||n===Wc||n===Xc)if(s=e.get("EXT_texture_compression_bptc"),s!==null){if(n===Hc)return a===wt?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Wc)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Xc)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===qc||n===Yc||n===$c||n===Zc)if(s=e.get("EXT_texture_compression_rgtc"),s!==null){if(n===qc)return s.COMPRESSED_RED_RGTC1_EXT;if(n===Yc)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===$c)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Zc)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Ts?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}const $v=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Zv=`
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

}`;class Kv{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new rd(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new Tn({vertexShader:$v,fragmentShader:Zv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new vn(new $n(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class jv extends Ps{constructor(e,t){super();const n=this;let r=null,s=1,a=null,o="local-floor",l=1,u=null,h=null,d=null,f=null,c=null,_=null;const S=typeof XRWebGLBinding<"u",g=new Kv,p={},E=t.getContextAttributes();let M=null,b=null;const P=[],A=[],I=new Ae;let y=null;const v=new On;v.viewport=new At;const G=new On;G.viewport=new At;const C=[v,G],q=new l0;let H=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(K){let pe=P[K];return pe===void 0&&(pe=new wl,P[K]=pe),pe.getTargetRaySpace()},this.getControllerGrip=function(K){let pe=P[K];return pe===void 0&&(pe=new wl,P[K]=pe),pe.getGripSpace()},this.getHand=function(K){let pe=P[K];return pe===void 0&&(pe=new wl,P[K]=pe),pe.getHandSpace()};function O(K){const pe=A.indexOf(K.inputSource);if(pe===-1)return;const ue=P[pe];ue!==void 0&&(ue.update(K.inputSource,K.frame,u||a),ue.dispatchEvent({type:K.type,data:K.inputSource}))}function k(){r.removeEventListener("select",O),r.removeEventListener("selectstart",O),r.removeEventListener("selectend",O),r.removeEventListener("squeeze",O),r.removeEventListener("squeezestart",O),r.removeEventListener("squeezeend",O),r.removeEventListener("end",k),r.removeEventListener("inputsourceschange",N);for(let K=0;K<P.length;K++){const pe=A[K];pe!==null&&(A[K]=null,P[K].disconnect(pe))}H=null,V=null,g.reset();for(const K in p)delete p[K];e.setRenderTarget(M),c=null,f=null,d=null,r=null,b=null,Qe.stop(),n.isPresenting=!1,e.setPixelRatio(y),e.setSize(I.width,I.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(K){s=K,n.isPresenting===!0&&rt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(K){o=K,n.isPresenting===!0&&rt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return u||a},this.setReferenceSpace=function(K){u=K},this.getBaseLayer=function(){return f!==null?f:c},this.getBinding=function(){return d===null&&S&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return _},this.getSession=function(){return r},this.setSession=async function(K){if(r=K,r!==null){if(M=e.getRenderTarget(),r.addEventListener("select",O),r.addEventListener("selectstart",O),r.addEventListener("selectend",O),r.addEventListener("squeeze",O),r.addEventListener("squeezestart",O),r.addEventListener("squeezeend",O),r.addEventListener("end",k),r.addEventListener("inputsourceschange",N),E.xrCompatible!==!0&&await t.makeXRCompatible(),y=e.getPixelRatio(),e.getSize(I),S&&"createProjectionLayer"in XRWebGLBinding.prototype){let ue=null,Le=null,Pe=null;E.depth&&(Pe=E.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ue=E.stencil?gr:Ki,Le=E.stencil?Ts:Di);const Ue={colorFormat:t.RGBA8,depthFormat:Pe,scaleFactor:s};d=this.getBinding(),f=d.createProjectionLayer(Ue),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),b=new ln(f.textureWidth,f.textureHeight,{format:Kn,type:zn,depthTexture:new As(f.textureWidth,f.textureHeight,Le,void 0,void 0,void 0,void 0,void 0,void 0,ue),stencilBuffer:E.stencil,colorSpace:e.outputColorSpace,samples:E.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{const ue={antialias:E.antialias,alpha:!0,depth:E.depth,stencil:E.stencil,framebufferScaleFactor:s};c=new XRWebGLLayer(r,t,ue),r.updateRenderState({baseLayer:c}),e.setPixelRatio(1),e.setSize(c.framebufferWidth,c.framebufferHeight,!1),b=new ln(c.framebufferWidth,c.framebufferHeight,{format:Kn,type:zn,colorSpace:e.outputColorSpace,stencilBuffer:E.stencil,resolveDepthBuffer:c.ignoreDepthValues===!1,resolveStencilBuffer:c.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(l),u=null,a=await r.requestReferenceSpace(o),Qe.setContext(r),Qe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function N(K){for(let pe=0;pe<K.removed.length;pe++){const ue=K.removed[pe],Le=A.indexOf(ue);Le>=0&&(A[Le]=null,P[Le].disconnect(ue))}for(let pe=0;pe<K.added.length;pe++){const ue=K.added[pe];let Le=A.indexOf(ue);if(Le===-1){for(let Ue=0;Ue<P.length;Ue++)if(Ue>=A.length){A.push(ue),Le=Ue;break}else if(A[Ue]===null){A[Ue]=ue,Le=Ue;break}if(Le===-1)break}const Pe=P[Le];Pe&&Pe.connect(ue)}}const se=new B,ae=new B;function me(K,pe,ue){se.setFromMatrixPosition(pe.matrixWorld),ae.setFromMatrixPosition(ue.matrixWorld);const Le=se.distanceTo(ae),Pe=pe.projectionMatrix.elements,Ue=ue.projectionMatrix.elements,at=Pe[14]/(Pe[10]-1),We=Pe[14]/(Pe[10]+1),ce=(Pe[9]+1)/Pe[5],ge=(Pe[9]-1)/Pe[5],fe=(Pe[8]-1)/Pe[0],Re=(Ue[8]+1)/Ue[0],R=at*fe,ke=at*Re,De=Le/(-fe+Re),Ye=De*-fe;if(pe.matrixWorld.decompose(K.position,K.quaternion,K.scale),K.translateX(Ye),K.translateZ(De),K.matrixWorld.compose(K.position,K.quaternion,K.scale),K.matrixWorldInverse.copy(K.matrixWorld).invert(),Pe[10]===-1)K.projectionMatrix.copy(pe.projectionMatrix),K.projectionMatrixInverse.copy(pe.projectionMatrixInverse);else{const X=at+De,T=We+De,x=R-Ye,L=ke+(Le-Ye),j=ce*We/T*X,oe=ge*We/T*X;K.projectionMatrix.makePerspective(x,L,j,oe,X,T),K.projectionMatrixInverse.copy(K.projectionMatrix).invert()}}function ve(K,pe){pe===null?K.matrixWorld.copy(K.matrix):K.matrixWorld.multiplyMatrices(pe.matrixWorld,K.matrix),K.matrixWorldInverse.copy(K.matrixWorld).invert()}this.updateCamera=function(K){if(r===null)return;let pe=K.near,ue=K.far;g.texture!==null&&(g.depthNear>0&&(pe=g.depthNear),g.depthFar>0&&(ue=g.depthFar)),q.near=G.near=v.near=pe,q.far=G.far=v.far=ue,(H!==q.near||V!==q.far)&&(r.updateRenderState({depthNear:q.near,depthFar:q.far}),H=q.near,V=q.far),q.layers.mask=K.layers.mask|6,v.layers.mask=q.layers.mask&-5,G.layers.mask=q.layers.mask&-3;const Le=K.parent,Pe=q.cameras;ve(q,Le);for(let Ue=0;Ue<Pe.length;Ue++)ve(Pe[Ue],Le);Pe.length===2?me(q,v,G):q.projectionMatrix.copy(v.projectionMatrix),Te(K,q,Le)};function Te(K,pe,ue){ue===null?K.matrix.copy(pe.matrixWorld):(K.matrix.copy(ue.matrixWorld),K.matrix.invert(),K.matrix.multiply(pe.matrixWorld)),K.matrix.decompose(K.position,K.quaternion,K.scale),K.updateMatrixWorld(!0),K.projectionMatrix.copy(pe.projectionMatrix),K.projectionMatrixInverse.copy(pe.projectionMatrixInverse),K.isPerspectiveCamera&&(K.fov=Kc*2*Math.atan(1/K.projectionMatrix.elements[5]),K.zoom=1)}this.getCamera=function(){return q},this.getFoveation=function(){if(!(f===null&&c===null))return l},this.setFoveation=function(K){l=K,f!==null&&(f.fixedFoveation=K),c!==null&&c.fixedFoveation!==void 0&&(c.fixedFoveation=K)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(q)},this.getCameraTexture=function(K){return p[K]};let Ke=null;function tt(K,pe){if(h=pe.getViewerPose(u||a),_=pe,h!==null){const ue=h.views;c!==null&&(e.setRenderTargetFramebuffer(b,c.framebuffer),e.setRenderTarget(b));let Le=!1;ue.length!==q.cameras.length&&(q.cameras.length=0,Le=!0);for(let We=0;We<ue.length;We++){const ce=ue[We];let ge=null;if(c!==null)ge=c.getViewport(ce);else{const Re=d.getViewSubImage(f,ce);ge=Re.viewport,We===0&&(e.setRenderTargetTextures(b,Re.colorTexture,Re.depthStencilTexture),e.setRenderTarget(b))}let fe=C[We];fe===void 0&&(fe=new On,fe.layers.enable(We),fe.viewport=new At,C[We]=fe),fe.matrix.fromArray(ce.transform.matrix),fe.matrix.decompose(fe.position,fe.quaternion,fe.scale),fe.projectionMatrix.fromArray(ce.projectionMatrix),fe.projectionMatrixInverse.copy(fe.projectionMatrix).invert(),fe.viewport.set(ge.x,ge.y,ge.width,ge.height),We===0&&(q.matrix.copy(fe.matrix),q.matrix.decompose(q.position,q.quaternion,q.scale)),Le===!0&&q.cameras.push(fe)}const Pe=r.enabledFeatures;if(Pe&&Pe.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&S){d=n.getBinding();const We=d.getDepthInformation(ue[0]);We&&We.isValid&&We.texture&&g.init(We,r.renderState)}if(Pe&&Pe.includes("camera-access")&&S){e.state.unbindTexture(),d=n.getBinding();for(let We=0;We<ue.length;We++){const ce=ue[We].camera;if(ce){let ge=p[ce];ge||(ge=new rd,p[ce]=ge);const fe=d.getCameraImage(ce);ge.sourceTexture=fe}}}}for(let ue=0;ue<P.length;ue++){const Le=A[ue],Pe=P[ue];Le!==null&&Pe!==void 0&&Pe.update(Le,pe,u||a)}Ke&&Ke(K,pe),pe.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:pe}),_=null}const Qe=new xd;Qe.setAnimationLoop(tt),this.setAnimationLoop=function(K){Ke=K},this.dispose=function(){}}}const Ir=new Li,Jv=new st;function Qv(i,e){function t(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,pd(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function r(g,p,E,M,b){p.isMeshBasicMaterial?s(g,p):p.isMeshLambertMaterial?(s(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(s(g,p),d(g,p)):p.isMeshPhongMaterial?(s(g,p),h(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(s(g,p),f(g,p),p.isMeshPhysicalMaterial&&c(g,p,b)):p.isMeshMatcapMaterial?(s(g,p),_(g,p)):p.isMeshDepthMaterial?s(g,p):p.isMeshDistanceMaterial?(s(g,p),S(g,p)):p.isMeshNormalMaterial?s(g,p):p.isLineBasicMaterial?(a(g,p),p.isLineDashedMaterial&&o(g,p)):p.isPointsMaterial?l(g,p,E,M):p.isSpriteMaterial?u(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function s(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,t(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===Rn&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,t(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===Rn&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,t(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,t(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);const E=e.get(p),M=E.envMap,b=E.envMapRotation;M&&(g.envMap.value=M,Ir.copy(b),Ir.x*=-1,Ir.y*=-1,Ir.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Ir.y*=-1,Ir.z*=-1),g.envMapRotation.value.setFromMatrix4(Jv.makeRotationFromEuler(Ir)),g.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,g.aoMapTransform))}function a(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform))}function o(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function l(g,p,E,M){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*E,g.scale.value=M*.5,p.map&&(g.map.value=p.map,t(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function u(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,t(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,t(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function d(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function f(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function c(g,p,E){g.ior.value=p.ior,p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Rn&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=E.texture,g.transmissionSamplerSize.value.set(E.width,E.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,g.specularIntensityMapTransform))}function _(g,p){p.matcap&&(g.matcap.value=p.matcap)}function S(g,p){const E=e.get(p).light;g.referencePosition.value.setFromMatrixPosition(E.matrixWorld),g.nearDistance.value=E.shadow.camera.near,g.farDistance.value=E.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:r}}function eM(i,e,t,n){let r={},s={},a=[];const o=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function l(E,M){const b=M.program;n.uniformBlockBinding(E,b)}function u(E,M){let b=r[E.id];b===void 0&&(_(E),b=h(E),r[E.id]=b,E.addEventListener("dispose",g));const P=M.program;n.updateUBOMapping(E,P);const A=e.render.frame;s[E.id]!==A&&(f(E),s[E.id]=A)}function h(E){const M=d();E.__bindingPointIndex=M;const b=i.createBuffer(),P=E.__size,A=E.usage;return i.bindBuffer(i.UNIFORM_BUFFER,b),i.bufferData(i.UNIFORM_BUFFER,P,A),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,M,b),b}function d(){for(let E=0;E<o;E++)if(a.indexOf(E)===-1)return a.push(E),E;return vt("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(E){const M=r[E.id],b=E.uniforms,P=E.__cache;i.bindBuffer(i.UNIFORM_BUFFER,M);for(let A=0,I=b.length;A<I;A++){const y=Array.isArray(b[A])?b[A]:[b[A]];for(let v=0,G=y.length;v<G;v++){const C=y[v];if(c(C,A,v,P)===!0){const q=C.__offset,H=Array.isArray(C.value)?C.value:[C.value];let V=0;for(let O=0;O<H.length;O++){const k=H[O],N=S(k);typeof k=="number"||typeof k=="boolean"?(C.__data[0]=k,i.bufferSubData(i.UNIFORM_BUFFER,q+V,C.__data)):k.isMatrix3?(C.__data[0]=k.elements[0],C.__data[1]=k.elements[1],C.__data[2]=k.elements[2],C.__data[3]=0,C.__data[4]=k.elements[3],C.__data[5]=k.elements[4],C.__data[6]=k.elements[5],C.__data[7]=0,C.__data[8]=k.elements[6],C.__data[9]=k.elements[7],C.__data[10]=k.elements[8],C.__data[11]=0):(k.toArray(C.__data,V),V+=N.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,q,C.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function c(E,M,b,P){const A=E.value,I=M+"_"+b;if(P[I]===void 0)return typeof A=="number"||typeof A=="boolean"?P[I]=A:P[I]=A.clone(),!0;{const y=P[I];if(typeof A=="number"||typeof A=="boolean"){if(y!==A)return P[I]=A,!0}else if(y.equals(A)===!1)return y.copy(A),!0}return!1}function _(E){const M=E.uniforms;let b=0;const P=16;for(let I=0,y=M.length;I<y;I++){const v=Array.isArray(M[I])?M[I]:[M[I]];for(let G=0,C=v.length;G<C;G++){const q=v[G],H=Array.isArray(q.value)?q.value:[q.value];for(let V=0,O=H.length;V<O;V++){const k=H[V],N=S(k),se=b%P,ae=se%N.boundary,me=se+ae;b+=ae,me!==0&&P-me<N.storage&&(b+=P-me),q.__data=new Float32Array(N.storage/Float32Array.BYTES_PER_ELEMENT),q.__offset=b,b+=N.storage}}}const A=b%P;return A>0&&(b+=P-A),E.__size=b,E.__cache={},this}function S(E){const M={boundary:0,storage:0};return typeof E=="number"||typeof E=="boolean"?(M.boundary=4,M.storage=4):E.isVector2?(M.boundary=8,M.storage=8):E.isVector3||E.isColor?(M.boundary=16,M.storage=12):E.isVector4?(M.boundary=16,M.storage=16):E.isMatrix3?(M.boundary=48,M.storage=48):E.isMatrix4?(M.boundary=64,M.storage=64):E.isTexture?rt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):rt("WebGLRenderer: Unsupported uniform value type.",E),M}function g(E){const M=E.target;M.removeEventListener("dispose",g);const b=a.indexOf(M.__bindingPointIndex);a.splice(b,1),i.deleteBuffer(r[M.id]),delete r[M.id],delete s[M.id]}function p(){for(const E in r)i.deleteBuffer(r[E]);a=[],r={},s={}}return{bind:l,update:u,dispose:p}}const tM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let wi=null;function nM(){return wi===null&&(wi=new Mu(tM,16,16,ws,di),wi.name="DFG_LUT",wi.minFilter=fn,wi.magFilter=fn,wi.wrapS=Yi,wi.wrapT=Yi,wi.generateMipmaps=!1,wi.needsUpdate=!0),wi}class iM{constructor(e={}){const{canvas:t=Vp(),context:n=null,depth:r=!0,stencil:s=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:u=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:f=!1,outputBufferType:c=zn}=e;this.isWebGLRenderer=!0;let _;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");_=n.getContextAttributes().alpha}else _=a;const S=c,g=new Set([mu,pu,du]),p=new Set([zn,Di,ua,Ts,uu,hu]),E=new Uint32Array(4),M=new Int32Array(4);let b=null,P=null;const A=[],I=[];let y=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Pi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const v=this;let G=!1;this._outputColorSpace=on;let C=0,q=0,H=null,V=-1,O=null;const k=new At,N=new At;let se=null;const ae=new lt(0);let me=0,ve=t.width,Te=t.height,Ke=1,tt=null,Qe=null;const K=new At(0,0,ve,Te),pe=new At(0,0,ve,Te);let ue=!1;const Le=new yu;let Pe=!1,Ue=!1;const at=new st,We=new B,ce=new At,ge={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let fe=!1;function Re(){return H===null?Ke:1}let R=n;function ke(w,Z){return t.getContext(w,Z)}try{const w={alpha:!0,depth:r,stencil:s,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:u,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${ou}`),t.addEventListener("webglcontextlost",we,!1),t.addEventListener("webglcontextrestored",Xe,!1),t.addEventListener("webglcontextcreationerror",nt,!1),R===null){const Z="webgl2";if(R=ke(Z,w),R===null)throw ke(Z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(w){throw vt("WebGLRenderer: "+w.message),w}let De,Ye,X,T,x,L,j,oe,te,be,he,Ge,He,ne,W,Me,Ee,ye,Ne,z,de,_e,xe;function ie(){De=new ix(R),De.init(),de=new Yv(R,De),Ye=new Z_(R,De,e,de),X=new Xv(R,De),Ye.reversedDepthBuffer&&f&&X.buffers.depth.setReversed(!0),T=new ax(R),x=new Dv,L=new qv(R,De,X,x,Ye,de,T),j=new nx(v),oe=new h0(R),_e=new Y_(R,oe),te=new rx(R,oe,T,_e),be=new lx(R,te,oe,_e,T),ye=new ox(R,Ye,L),W=new K_(x),he=new Pv(v,j,De,Ye,_e,W),Ge=new Qv(v,x),He=new Iv,ne=new zv(De),Ee=new q_(v,j,X,be,_,l),Me=new Wv(v,be,Ye),xe=new eM(R,T,Ye,X),Ne=new $_(R,De,T),z=new sx(R,De,T),T.programs=he.programs,v.capabilities=Ye,v.extensions=De,v.properties=x,v.renderLists=He,v.shadowMap=Me,v.state=X,v.info=T}ie(),S!==zn&&(y=new ux(S,t.width,t.height,r,s));const $=new jv(v,R);this.xr=$,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){const w=De.get("WEBGL_lose_context");w&&w.loseContext()},this.forceContextRestore=function(){const w=De.get("WEBGL_lose_context");w&&w.restoreContext()},this.getPixelRatio=function(){return Ke},this.setPixelRatio=function(w){w!==void 0&&(Ke=w,this.setSize(ve,Te,!1))},this.getSize=function(w){return w.set(ve,Te)},this.setSize=function(w,Z,re=!0){if($.isPresenting){rt("WebGLRenderer: Can't change size while VR device is presenting.");return}ve=w,Te=Z,t.width=Math.floor(w*Ke),t.height=Math.floor(Z*Ke),re===!0&&(t.style.width=w+"px",t.style.height=Z+"px"),y!==null&&y.setSize(t.width,t.height),this.setViewport(0,0,w,Z)},this.getDrawingBufferSize=function(w){return w.set(ve*Ke,Te*Ke).floor()},this.setDrawingBufferSize=function(w,Z,re){ve=w,Te=Z,Ke=re,t.width=Math.floor(w*re),t.height=Math.floor(Z*re),this.setViewport(0,0,w,Z)},this.setEffects=function(w){if(S===zn){console.error("THREE.WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(w){for(let Z=0;Z<w.length;Z++)if(w[Z].isOutputPass===!0){console.warn("THREE.WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}y.setEffects(w||[])},this.getCurrentViewport=function(w){return w.copy(k)},this.getViewport=function(w){return w.copy(K)},this.setViewport=function(w,Z,re,J){w.isVector4?K.set(w.x,w.y,w.z,w.w):K.set(w,Z,re,J),X.viewport(k.copy(K).multiplyScalar(Ke).round())},this.getScissor=function(w){return w.copy(pe)},this.setScissor=function(w,Z,re,J){w.isVector4?pe.set(w.x,w.y,w.z,w.w):pe.set(w,Z,re,J),X.scissor(N.copy(pe).multiplyScalar(Ke).round())},this.getScissorTest=function(){return ue},this.setScissorTest=function(w){X.setScissorTest(ue=w)},this.setOpaqueSort=function(w){tt=w},this.setTransparentSort=function(w){Qe=w},this.getClearColor=function(w){return w.copy(Ee.getClearColor())},this.setClearColor=function(){Ee.setClearColor(...arguments)},this.getClearAlpha=function(){return Ee.getClearAlpha()},this.setClearAlpha=function(){Ee.setClearAlpha(...arguments)},this.clear=function(w=!0,Z=!0,re=!0){let J=0;if(w){let ee=!1;if(H!==null){const Fe=H.texture.format;ee=g.has(Fe)}if(ee){const Fe=H.texture.type,Ve=p.has(Fe),Oe=Ee.getClearColor(),Ie=Ee.getClearAlpha(),je=Oe.r,Ze=Oe.g,ct=Oe.b;Ve?(E[0]=je,E[1]=Ze,E[2]=ct,E[3]=Ie,R.clearBufferuiv(R.COLOR,0,E)):(M[0]=je,M[1]=Ze,M[2]=ct,M[3]=Ie,R.clearBufferiv(R.COLOR,0,M))}else J|=R.COLOR_BUFFER_BIT}Z&&(J|=R.DEPTH_BUFFER_BIT),re&&(J|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),J!==0&&R.clear(J)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",we,!1),t.removeEventListener("webglcontextrestored",Xe,!1),t.removeEventListener("webglcontextcreationerror",nt,!1),Ee.dispose(),He.dispose(),ne.dispose(),x.dispose(),j.dispose(),be.dispose(),_e.dispose(),xe.dispose(),he.dispose(),$.dispose(),$.removeEventListener("sessionstart",Dt),$.removeEventListener("sessionend",Lt),ht.stop()};function we(w){w.preventDefault(),wh("WebGLRenderer: Context Lost."),G=!0}function Xe(){wh("WebGLRenderer: Context Restored."),G=!1;const w=T.autoReset,Z=Me.enabled,re=Me.autoUpdate,J=Me.needsUpdate,ee=Me.type;ie(),T.autoReset=w,Me.enabled=Z,Me.autoUpdate=re,Me.needsUpdate=J,Me.type=ee}function nt(w){vt("WebGLRenderer: A WebGL context could not be created. Reason: ",w.statusMessage)}function qe(w){const Z=w.target;Z.removeEventListener("dispose",qe),et(Z)}function et(w){it(w),x.remove(w)}function it(w){const Z=x.get(w).programs;Z!==void 0&&(Z.forEach(function(re){he.releaseProgram(re)}),w.isShaderMaterial&&he.releaseShaderCache(w))}this.renderBufferDirect=function(w,Z,re,J,ee,Fe){Z===null&&(Z=ge);const Ve=ee.isMesh&&ee.matrixWorld.determinant()<0,Oe=Pn(w,Z,re,J,ee);X.setMaterial(J,Ve);let Ie=re.index,je=1;if(J.wireframe===!0){if(Ie=te.getWireframeAttribute(re),Ie===void 0)return;je=2}const Ze=re.drawRange,ct=re.attributes.position;let Se=Ze.start*je,St=(Ze.start+Ze.count)*je;Fe!==null&&(Se=Math.max(Se,Fe.start*je),St=Math.min(St,(Fe.start+Fe.count)*je)),Ie!==null?(Se=Math.max(Se,0),St=Math.min(St,Ie.count)):ct!=null&&(Se=Math.max(Se,0),St=Math.min(St,ct.count));const Ut=St-Se;if(Ut<0||Ut===1/0)return;_e.setup(ee,J,Oe,re,Ie);let zt,bt=Ne;if(Ie!==null&&(zt=oe.get(Ie),bt=z,bt.setIndex(zt)),ee.isMesh)J.wireframe===!0?(X.setLineWidth(J.wireframeLinewidth*Re()),bt.setMode(R.LINES)):bt.setMode(R.TRIANGLES);else if(ee.isLine){let Et=J.linewidth;Et===void 0&&(Et=1),X.setLineWidth(Et*Re()),ee.isLineSegments?bt.setMode(R.LINES):ee.isLineLoop?bt.setMode(R.LINE_LOOP):bt.setMode(R.LINE_STRIP)}else ee.isPoints?bt.setMode(R.POINTS):ee.isSprite&&bt.setMode(R.TRIANGLES);if(ee.isBatchedMesh)if(ee._multiDrawInstances!==null)Co("WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),bt.renderMultiDrawInstances(ee._multiDrawStarts,ee._multiDrawCounts,ee._multiDrawCount,ee._multiDrawInstances);else if(De.get("WEBGL_multi_draw"))bt.renderMultiDraw(ee._multiDrawStarts,ee._multiDrawCounts,ee._multiDrawCount);else{const Et=ee._multiDrawStarts,$e=ee._multiDrawCounts,en=ee._multiDrawCount,ft=Ie?oe.get(Ie).bytesPerElement:1,Mn=x.get(J).currentProgram.getUniforms();for(let An=0;An<en;An++)Mn.setValue(R,"_gl_DrawID",An),bt.render(Et[An]/ft,$e[An])}else if(ee.isInstancedMesh)bt.renderInstances(Se,Ut,ee.count);else if(re.isInstancedBufferGeometry){const Et=re._maxInstanceCount!==void 0?re._maxInstanceCount:1/0,$e=Math.min(re.instanceCount,Et);bt.renderInstances(Se,Ut,$e)}else bt.render(Se,Ut)};function qt(w,Z,re){w.transparent===!0&&w.side===Bn&&w.forceSinglePass===!1?(w.side=Rn,w.needsUpdate=!0,gt(w,Z,re),w.side=Mr,w.needsUpdate=!0,gt(w,Z,re),w.side=Bn):gt(w,Z,re)}this.compile=function(w,Z,re=null){re===null&&(re=w),P=ne.get(re),P.init(Z),I.push(P),re.traverseVisible(function(ee){ee.isLight&&ee.layers.test(Z.layers)&&(P.pushLight(ee),ee.castShadow&&P.pushShadow(ee))}),w!==re&&w.traverseVisible(function(ee){ee.isLight&&ee.layers.test(Z.layers)&&(P.pushLight(ee),ee.castShadow&&P.pushShadow(ee))}),P.setupLights();const J=new Set;return w.traverse(function(ee){if(!(ee.isMesh||ee.isPoints||ee.isLine||ee.isSprite))return;const Fe=ee.material;if(Fe)if(Array.isArray(Fe))for(let Ve=0;Ve<Fe.length;Ve++){const Oe=Fe[Ve];qt(Oe,re,ee),J.add(Oe)}else qt(Fe,re,ee),J.add(Fe)}),P=I.pop(),J},this.compileAsync=function(w,Z,re=null){const J=this.compile(w,Z,re);return new Promise(ee=>{function Fe(){if(J.forEach(function(Ve){x.get(Ve).currentProgram.isReady()&&J.delete(Ve)}),J.size===0){ee(w);return}setTimeout(Fe,10)}De.get("KHR_parallel_shader_compile")!==null?Fe():setTimeout(Fe,10)})};let pn=null;function pi(w){pn&&pn(w)}function Dt(){ht.stop()}function Lt(){ht.start()}const ht=new xd;ht.setAnimationLoop(pi),typeof self<"u"&&ht.setContext(self),this.setAnimationLoop=function(w){pn=w,$.setAnimationLoop(w),w===null?ht.stop():ht.start()},$.addEventListener("sessionstart",Dt),$.addEventListener("sessionend",Lt),this.render=function(w,Z){if(Z!==void 0&&Z.isCamera!==!0){vt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(G===!0)return;const re=$.enabled===!0&&$.isPresenting===!0,J=y!==null&&(H===null||re)&&y.begin(v,H);if(w.matrixWorldAutoUpdate===!0&&w.updateMatrixWorld(),Z.parent===null&&Z.matrixWorldAutoUpdate===!0&&Z.updateMatrixWorld(),$.enabled===!0&&$.isPresenting===!0&&(y===null||y.isCompositing()===!1)&&($.cameraAutoUpdate===!0&&$.updateCamera(Z),Z=$.getCamera()),w.isScene===!0&&w.onBeforeRender(v,w,Z,H),P=ne.get(w,I.length),P.init(Z),I.push(P),at.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),Le.setFromProjectionMatrix(at,Ci,Z.reversedDepth),Ue=this.localClippingEnabled,Pe=W.init(this.clippingPlanes,Ue),b=He.get(w,A.length),b.init(),A.push(b),$.enabled===!0&&$.isPresenting===!0){const Ve=v.xr.getDepthSensingMesh();Ve!==null&&It(Ve,Z,-1/0,v.sortObjects)}It(w,Z,0,v.sortObjects),b.finish(),v.sortObjects===!0&&b.sort(tt,Qe),fe=$.enabled===!1||$.isPresenting===!1||$.hasDepthSensing()===!1,fe&&Ee.addToRenderList(b,w),this.info.render.frame++,Pe===!0&&W.beginShadows();const ee=P.state.shadowsArray;if(Me.render(ee,w,Z),Pe===!0&&W.endShadows(),this.info.autoReset===!0&&this.info.reset(),(J&&y.hasRenderPass())===!1){const Ve=b.opaque,Oe=b.transmissive;if(P.setupLights(),Z.isArrayCamera){const Ie=Z.cameras;if(Oe.length>0)for(let je=0,Ze=Ie.length;je<Ze;je++){const ct=Ie[je];jn(Ve,Oe,w,ct)}fe&&Ee.render(w);for(let je=0,Ze=Ie.length;je<Ze;je++){const ct=Ie[je];un(b,w,ct,ct.viewport)}}else Oe.length>0&&jn(Ve,Oe,w,Z),fe&&Ee.render(w),un(b,w,Z)}H!==null&&q===0&&(L.updateMultisampleRenderTarget(H),L.updateRenderTargetMipmap(H)),J&&y.end(v),w.isScene===!0&&w.onAfterRender(v,w,Z),_e.resetDefaultState(),V=-1,O=null,I.pop(),I.length>0?(P=I[I.length-1],Pe===!0&&W.setGlobalState(v.clippingPlanes,P.state.camera)):P=null,A.pop(),A.length>0?b=A[A.length-1]:b=null};function It(w,Z,re,J){if(w.visible===!1)return;if(w.layers.test(Z.layers)){if(w.isGroup)re=w.renderOrder;else if(w.isLOD)w.autoUpdate===!0&&w.update(Z);else if(w.isLight)P.pushLight(w),w.castShadow&&P.pushShadow(w);else if(w.isSprite){if(!w.frustumCulled||Le.intersectsSprite(w)){J&&ce.setFromMatrixPosition(w.matrixWorld).applyMatrix4(at);const Ve=be.update(w),Oe=w.material;Oe.visible&&b.push(w,Ve,Oe,re,ce.z,null)}}else if((w.isMesh||w.isLine||w.isPoints)&&(!w.frustumCulled||Le.intersectsObject(w))){const Ve=be.update(w),Oe=w.material;if(J&&(w.boundingSphere!==void 0?(w.boundingSphere===null&&w.computeBoundingSphere(),ce.copy(w.boundingSphere.center)):(Ve.boundingSphere===null&&Ve.computeBoundingSphere(),ce.copy(Ve.boundingSphere.center)),ce.applyMatrix4(w.matrixWorld).applyMatrix4(at)),Array.isArray(Oe)){const Ie=Ve.groups;for(let je=0,Ze=Ie.length;je<Ze;je++){const ct=Ie[je],Se=Oe[ct.materialIndex];Se&&Se.visible&&b.push(w,Ve,Se,re,ce.z,ct)}}else Oe.visible&&b.push(w,Ve,Oe,re,ce.z,null)}}const Fe=w.children;for(let Ve=0,Oe=Fe.length;Ve<Oe;Ve++)It(Fe[Ve],Z,re,J)}function un(w,Z,re,J){const{opaque:ee,transmissive:Fe,transparent:Ve}=w;P.setupLightsView(re),Pe===!0&&W.setGlobalState(v.clippingPlanes,re),J&&X.viewport(k.copy(J)),ee.length>0&&Yt(ee,Z,re),Fe.length>0&&Yt(Fe,Z,re),Ve.length>0&&Yt(Ve,Z,re),X.buffers.depth.setTest(!0),X.buffers.depth.setMask(!0),X.buffers.color.setMask(!0),X.setPolygonOffset(!1)}function jn(w,Z,re,J){if((re.isScene===!0?re.overrideMaterial:null)!==null)return;if(P.state.transmissionRenderTarget[J.id]===void 0){const Se=De.has("EXT_color_buffer_half_float")||De.has("EXT_color_buffer_float");P.state.transmissionRenderTarget[J.id]=new ln(1,1,{generateMipmaps:!0,type:Se?di:zn,minFilter:Fr,samples:Math.max(4,Ye.samples),stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:yt.workingColorSpace})}const Fe=P.state.transmissionRenderTarget[J.id],Ve=J.viewport||k;Fe.setSize(Ve.z*v.transmissionResolutionScale,Ve.w*v.transmissionResolutionScale);const Oe=v.getRenderTarget(),Ie=v.getActiveCubeFace(),je=v.getActiveMipmapLevel();v.setRenderTarget(Fe),v.getClearColor(ae),me=v.getClearAlpha(),me<1&&v.setClearColor(16777215,.5),v.clear(),fe&&Ee.render(re);const Ze=v.toneMapping;v.toneMapping=Pi;const ct=J.viewport;if(J.viewport!==void 0&&(J.viewport=void 0),P.setupLightsView(J),Pe===!0&&W.setGlobalState(v.clippingPlanes,J),Yt(w,re,J),L.updateMultisampleRenderTarget(Fe),L.updateRenderTargetMipmap(Fe),De.has("WEBGL_multisampled_render_to_texture")===!1){let Se=!1;for(let St=0,Ut=Z.length;St<Ut;St++){const zt=Z[St],{object:bt,geometry:Et,material:$e,group:en}=zt;if($e.side===Bn&&bt.layers.test(J.layers)){const ft=$e.side;$e.side=Rn,$e.needsUpdate=!0,_t(bt,re,J,Et,$e,en),$e.side=ft,$e.needsUpdate=!0,Se=!0}}Se===!0&&(L.updateMultisampleRenderTarget(Fe),L.updateRenderTargetMipmap(Fe))}v.setRenderTarget(Oe,Ie,je),v.setClearColor(ae,me),ct!==void 0&&(J.viewport=ct),v.toneMapping=Ze}function Yt(w,Z,re){const J=Z.isScene===!0?Z.overrideMaterial:null;for(let ee=0,Fe=w.length;ee<Fe;ee++){const Ve=w[ee],{object:Oe,geometry:Ie,group:je}=Ve;let Ze=Ve.material;Ze.allowOverride===!0&&J!==null&&(Ze=J),Oe.layers.test(re.layers)&&_t(Oe,Z,re,Ie,Ze,je)}}function _t(w,Z,re,J,ee,Fe){w.onBeforeRender(v,Z,re,J,ee,Fe),w.modelViewMatrix.multiplyMatrices(re.matrixWorldInverse,w.matrixWorld),w.normalMatrix.getNormalMatrix(w.modelViewMatrix),ee.onBeforeRender(v,Z,re,J,w,Fe),ee.transparent===!0&&ee.side===Bn&&ee.forceSinglePass===!1?(ee.side=Rn,ee.needsUpdate=!0,v.renderBufferDirect(re,Z,J,ee,w,Fe),ee.side=Mr,ee.needsUpdate=!0,v.renderBufferDirect(re,Z,J,ee,w,Fe),ee.side=Bn):v.renderBufferDirect(re,Z,J,ee,w,Fe),w.onAfterRender(v,Z,re,J,ee,Fe)}function gt(w,Z,re){Z.isScene!==!0&&(Z=ge);const J=x.get(w),ee=P.state.lights,Fe=P.state.shadowsArray,Ve=ee.state.version,Oe=he.getParameters(w,ee.state,Fe,Z,re),Ie=he.getProgramCacheKey(Oe);let je=J.programs;J.environment=w.isMeshStandardMaterial||w.isMeshLambertMaterial||w.isMeshPhongMaterial?Z.environment:null,J.fog=Z.fog;const Ze=w.isMeshStandardMaterial||w.isMeshLambertMaterial&&!w.envMap||w.isMeshPhongMaterial&&!w.envMap;J.envMap=j.get(w.envMap||J.environment,Ze),J.envMapRotation=J.environment!==null&&w.envMap===null?Z.environmentRotation:w.envMapRotation,je===void 0&&(w.addEventListener("dispose",qe),je=new Map,J.programs=je);let ct=je.get(Ie);if(ct!==void 0){if(J.currentProgram===ct&&J.lightsStateVersion===Ve)return Jn(w,Oe),ct}else Oe.uniforms=he.getUniforms(w),w.onBeforeCompile(Oe,v),ct=he.acquireProgram(Oe,Ie),je.set(Ie,ct),J.uniforms=Oe.uniforms;const Se=J.uniforms;return(!w.isShaderMaterial&&!w.isRawShaderMaterial||w.clipping===!0)&&(Se.clippingPlanes=W.uniform),Jn(w,Oe),J.needsLights=Fo(w),J.lightsStateVersion=Ve,J.needsLights&&(Se.ambientLightColor.value=ee.state.ambient,Se.lightProbe.value=ee.state.probe,Se.directionalLights.value=ee.state.directional,Se.directionalLightShadows.value=ee.state.directionalShadow,Se.spotLights.value=ee.state.spot,Se.spotLightShadows.value=ee.state.spotShadow,Se.rectAreaLights.value=ee.state.rectArea,Se.ltc_1.value=ee.state.rectAreaLTC1,Se.ltc_2.value=ee.state.rectAreaLTC2,Se.pointLights.value=ee.state.point,Se.pointLightShadows.value=ee.state.pointShadow,Se.hemisphereLights.value=ee.state.hemi,Se.directionalShadowMatrix.value=ee.state.directionalShadowMatrix,Se.spotLightMatrix.value=ee.state.spotLightMatrix,Se.spotLightMap.value=ee.state.spotLightMap,Se.pointShadowMatrix.value=ee.state.pointShadowMatrix),J.currentProgram=ct,J.uniformsList=null,ct}function jt(w){if(w.uniformsList===null){const Z=w.currentProgram.getUniforms();w.uniformsList=So.seqWithValue(Z.seq,w.uniforms)}return w.uniformsList}function Jn(w,Z){const re=x.get(w);re.outputColorSpace=Z.outputColorSpace,re.batching=Z.batching,re.batchingColor=Z.batchingColor,re.instancing=Z.instancing,re.instancingColor=Z.instancingColor,re.instancingMorph=Z.instancingMorph,re.skinning=Z.skinning,re.morphTargets=Z.morphTargets,re.morphNormals=Z.morphNormals,re.morphColors=Z.morphColors,re.morphTargetsCount=Z.morphTargetsCount,re.numClippingPlanes=Z.numClippingPlanes,re.numIntersection=Z.numClipIntersection,re.vertexAlphas=Z.vertexAlphas,re.vertexTangents=Z.vertexTangents,re.toneMapping=Z.toneMapping}function Pn(w,Z,re,J,ee){Z.isScene!==!0&&(Z=ge),L.resetTextureUnits();const Fe=Z.fog,Ve=J.isMeshStandardMaterial||J.isMeshLambertMaterial||J.isMeshPhongMaterial?Z.environment:null,Oe=H===null?v.outputColorSpace:H.isXRRenderTarget===!0?H.texture.colorSpace:Br,Ie=J.isMeshStandardMaterial||J.isMeshLambertMaterial&&!J.envMap||J.isMeshPhongMaterial&&!J.envMap,je=j.get(J.envMap||Ve,Ie),Ze=J.vertexColors===!0&&!!re.attributes.color&&re.attributes.color.itemSize===4,ct=!!re.attributes.tangent&&(!!J.normalMap||J.anisotropy>0),Se=!!re.morphAttributes.position,St=!!re.morphAttributes.normal,Ut=!!re.morphAttributes.color;let zt=Pi;J.toneMapped&&(H===null||H.isXRRenderTarget===!0)&&(zt=v.toneMapping);const bt=re.morphAttributes.position||re.morphAttributes.normal||re.morphAttributes.color,Et=bt!==void 0?bt.length:0,$e=x.get(J),en=P.state.lights;if(Pe===!0&&(Ue===!0||w!==O)){const Kt=w===O&&J.id===V;W.setState(J,w,Kt)}let ft=!1;J.version===$e.__version?($e.needsLights&&$e.lightsStateVersion!==en.state.version||$e.outputColorSpace!==Oe||ee.isBatchedMesh&&$e.batching===!1||!ee.isBatchedMesh&&$e.batching===!0||ee.isBatchedMesh&&$e.batchingColor===!0&&ee.colorTexture===null||ee.isBatchedMesh&&$e.batchingColor===!1&&ee.colorTexture!==null||ee.isInstancedMesh&&$e.instancing===!1||!ee.isInstancedMesh&&$e.instancing===!0||ee.isSkinnedMesh&&$e.skinning===!1||!ee.isSkinnedMesh&&$e.skinning===!0||ee.isInstancedMesh&&$e.instancingColor===!0&&ee.instanceColor===null||ee.isInstancedMesh&&$e.instancingColor===!1&&ee.instanceColor!==null||ee.isInstancedMesh&&$e.instancingMorph===!0&&ee.morphTexture===null||ee.isInstancedMesh&&$e.instancingMorph===!1&&ee.morphTexture!==null||$e.envMap!==je||J.fog===!0&&$e.fog!==Fe||$e.numClippingPlanes!==void 0&&($e.numClippingPlanes!==W.numPlanes||$e.numIntersection!==W.numIntersection)||$e.vertexAlphas!==Ze||$e.vertexTangents!==ct||$e.morphTargets!==Se||$e.morphNormals!==St||$e.morphColors!==Ut||$e.toneMapping!==zt||$e.morphTargetsCount!==Et)&&(ft=!0):(ft=!0,$e.__version=J.version);let Mn=$e.currentProgram;ft===!0&&(Mn=gt(J,Z,ee));let An=!1,Qn=!1,Tt=!1;const Mt=Mn.getUniforms(),Zt=$e.uniforms;if(X.useProgram(Mn.program)&&(An=!0,Qn=!0,Tt=!0),J.id!==V&&(V=J.id,Qn=!0),An||O!==w){X.buffers.depth.getReversed()&&w.reversedDepth!==!0&&(w._reversedDepth=!0,w.updateProjectionMatrix()),Mt.setValue(R,"projectionMatrix",w.projectionMatrix),Mt.setValue(R,"viewMatrix",w.matrixWorldInverse);const Vn=Mt.map.cameraPosition;Vn!==void 0&&Vn.setValue(R,We.setFromMatrixPosition(w.matrixWorld)),Ye.logarithmicDepthBuffer&&Mt.setValue(R,"logDepthBufFC",2/(Math.log(w.far+1)/Math.LN2)),(J.isMeshPhongMaterial||J.isMeshToonMaterial||J.isMeshLambertMaterial||J.isMeshBasicMaterial||J.isMeshStandardMaterial||J.isShaderMaterial)&&Mt.setValue(R,"isOrthographic",w.isOrthographicCamera===!0),O!==w&&(O=w,Qn=!0,Tt=!0)}if($e.needsLights&&(en.state.directionalShadowMap.length>0&&Mt.setValue(R,"directionalShadowMap",en.state.directionalShadowMap,L),en.state.spotShadowMap.length>0&&Mt.setValue(R,"spotShadowMap",en.state.spotShadowMap,L),en.state.pointShadowMap.length>0&&Mt.setValue(R,"pointShadowMap",en.state.pointShadowMap,L)),ee.isSkinnedMesh){Mt.setOptional(R,ee,"bindMatrix"),Mt.setOptional(R,ee,"bindMatrixInverse");const Kt=ee.skeleton;Kt&&(Kt.boneTexture===null&&Kt.computeBoneTexture(),Mt.setValue(R,"boneTexture",Kt.boneTexture,L))}ee.isBatchedMesh&&(Mt.setOptional(R,ee,"batchingTexture"),Mt.setValue(R,"batchingTexture",ee._matricesTexture,L),Mt.setOptional(R,ee,"batchingIdTexture"),Mt.setValue(R,"batchingIdTexture",ee._indirectTexture,L),Mt.setOptional(R,ee,"batchingColorTexture"),ee._colorsTexture!==null&&Mt.setValue(R,"batchingColorTexture",ee._colorsTexture,L));const ei=re.morphAttributes;if((ei.position!==void 0||ei.normal!==void 0||ei.color!==void 0)&&ye.update(ee,re,Mn),(Qn||$e.receiveShadow!==ee.receiveShadow)&&($e.receiveShadow=ee.receiveShadow,Mt.setValue(R,"receiveShadow",ee.receiveShadow)),(J.isMeshStandardMaterial||J.isMeshLambertMaterial||J.isMeshPhongMaterial)&&J.envMap===null&&Z.environment!==null&&(Zt.envMapIntensity.value=Z.environmentIntensity),Zt.dfgLUT!==void 0&&(Zt.dfgLUT.value=nM()),Qn&&(Mt.setValue(R,"toneMappingExposure",v.toneMappingExposure),$e.needsLights&&No(Zt,Tt),Fe&&J.fog===!0&&Ge.refreshFogUniforms(Zt,Fe),Ge.refreshMaterialUniforms(Zt,J,Ke,Te,P.state.transmissionRenderTarget[w.id]),So.upload(R,jt($e),Zt,L)),J.isShaderMaterial&&J.uniformsNeedUpdate===!0&&(So.upload(R,jt($e),Zt,L),J.uniformsNeedUpdate=!1),J.isSpriteMaterial&&Mt.setValue(R,"center",ee.center),Mt.setValue(R,"modelViewMatrix",ee.modelViewMatrix),Mt.setValue(R,"normalMatrix",ee.normalMatrix),Mt.setValue(R,"modelMatrix",ee.matrixWorld),J.isShaderMaterial||J.isRawShaderMaterial){const Kt=J.uniformsGroups;for(let Vn=0,Ui=Kt.length;Vn<Ui;Vn++){const va=Kt[Vn];xe.update(va,Mn),xe.bind(va,Mn)}}return Mn}function No(w,Z){w.ambientLightColor.needsUpdate=Z,w.lightProbe.needsUpdate=Z,w.directionalLights.needsUpdate=Z,w.directionalLightShadows.needsUpdate=Z,w.pointLights.needsUpdate=Z,w.pointLightShadows.needsUpdate=Z,w.spotLights.needsUpdate=Z,w.spotLightShadows.needsUpdate=Z,w.rectAreaLights.needsUpdate=Z,w.hemisphereLights.needsUpdate=Z}function Fo(w){return w.isMeshLambertMaterial||w.isMeshToonMaterial||w.isMeshPhongMaterial||w.isMeshStandardMaterial||w.isShadowMaterial||w.isShaderMaterial&&w.lights===!0}this.getActiveCubeFace=function(){return C},this.getActiveMipmapLevel=function(){return q},this.getRenderTarget=function(){return H},this.setRenderTargetTextures=function(w,Z,re){const J=x.get(w);J.__autoAllocateDepthBuffer=w.resolveDepthBuffer===!1,J.__autoAllocateDepthBuffer===!1&&(J.__useRenderToTexture=!1),x.get(w.texture).__webglTexture=Z,x.get(w.depthTexture).__webglTexture=J.__autoAllocateDepthBuffer?void 0:re,J.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(w,Z){const re=x.get(w);re.__webglFramebuffer=Z,re.__useDefaultFramebuffer=Z===void 0};const Oo=R.createFramebuffer();this.setRenderTarget=function(w,Z=0,re=0){H=w,C=Z,q=re;let J=null,ee=!1,Fe=!1;if(w){const Oe=x.get(w);if(Oe.__useDefaultFramebuffer!==void 0){X.bindFramebuffer(R.FRAMEBUFFER,Oe.__webglFramebuffer),k.copy(w.viewport),N.copy(w.scissor),se=w.scissorTest,X.viewport(k),X.scissor(N),X.setScissorTest(se),V=-1;return}else if(Oe.__webglFramebuffer===void 0)L.setupRenderTarget(w);else if(Oe.__hasExternalTextures)L.rebindTextures(w,x.get(w.texture).__webglTexture,x.get(w.depthTexture).__webglTexture);else if(w.depthBuffer){const Ze=w.depthTexture;if(Oe.__boundDepthTexture!==Ze){if(Ze!==null&&x.has(Ze)&&(w.width!==Ze.image.width||w.height!==Ze.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");L.setupDepthRenderbuffer(w)}}const Ie=w.texture;(Ie.isData3DTexture||Ie.isDataArrayTexture||Ie.isCompressedArrayTexture)&&(Fe=!0);const je=x.get(w).__webglFramebuffer;w.isWebGLCubeRenderTarget?(Array.isArray(je[Z])?J=je[Z][re]:J=je[Z],ee=!0):w.samples>0&&L.useMultisampledRTT(w)===!1?J=x.get(w).__webglMultisampledFramebuffer:Array.isArray(je)?J=je[re]:J=je,k.copy(w.viewport),N.copy(w.scissor),se=w.scissorTest}else k.copy(K).multiplyScalar(Ke).floor(),N.copy(pe).multiplyScalar(Ke).floor(),se=ue;if(re!==0&&(J=Oo),X.bindFramebuffer(R.FRAMEBUFFER,J)&&X.drawBuffers(w,J),X.viewport(k),X.scissor(N),X.setScissorTest(se),ee){const Oe=x.get(w.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+Z,Oe.__webglTexture,re)}else if(Fe){const Oe=Z;for(let Ie=0;Ie<w.textures.length;Ie++){const je=x.get(w.textures[Ie]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+Ie,je.__webglTexture,re,Oe)}}else if(w!==null&&re!==0){const Oe=x.get(w.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,Oe.__webglTexture,re)}V=-1},this.readRenderTargetPixels=function(w,Z,re,J,ee,Fe,Ve,Oe=0){if(!(w&&w.isWebGLRenderTarget)){vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ie=x.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&Ve!==void 0&&(Ie=Ie[Ve]),Ie){X.bindFramebuffer(R.FRAMEBUFFER,Ie);try{const je=w.textures[Oe],Ze=je.format,ct=je.type;if(w.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Oe),!Ye.textureFormatReadable(Ze)){vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ye.textureTypeReadable(ct)){vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Z>=0&&Z<=w.width-J&&re>=0&&re<=w.height-ee&&R.readPixels(Z,re,J,ee,de.convert(Ze),de.convert(ct),Fe)}finally{const je=H!==null?x.get(H).__webglFramebuffer:null;X.bindFramebuffer(R.FRAMEBUFFER,je)}}},this.readRenderTargetPixelsAsync=async function(w,Z,re,J,ee,Fe,Ve,Oe=0){if(!(w&&w.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ie=x.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&Ve!==void 0&&(Ie=Ie[Ve]),Ie)if(Z>=0&&Z<=w.width-J&&re>=0&&re<=w.height-ee){X.bindFramebuffer(R.FRAMEBUFFER,Ie);const je=w.textures[Oe],Ze=je.format,ct=je.type;if(w.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Oe),!Ye.textureFormatReadable(Ze))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ye.textureTypeReadable(ct))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const Se=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,Se),R.bufferData(R.PIXEL_PACK_BUFFER,Fe.byteLength,R.STREAM_READ),R.readPixels(Z,re,J,ee,de.convert(Ze),de.convert(ct),0);const St=H!==null?x.get(H).__webglFramebuffer:null;X.bindFramebuffer(R.FRAMEBUFFER,St);const Ut=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await Gp(R,Ut,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,Se),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,Fe),R.deleteBuffer(Se),R.deleteSync(Ut),Fe}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(w,Z=null,re=0){const J=Math.pow(2,-re),ee=Math.floor(w.image.width*J),Fe=Math.floor(w.image.height*J),Ve=Z!==null?Z.x:0,Oe=Z!==null?Z.y:0;L.setTexture2D(w,0),R.copyTexSubImage2D(R.TEXTURE_2D,re,0,0,Ve,Oe,ee,Fe),X.unbindTexture()};const xa=R.createFramebuffer(),Gr=R.createFramebuffer();this.copyTextureToTexture=function(w,Z,re=null,J=null,ee=0,Fe=0){let Ve,Oe,Ie,je,Ze,ct,Se,St,Ut;const zt=w.isCompressedTexture?w.mipmaps[Fe]:w.image;if(re!==null)Ve=re.max.x-re.min.x,Oe=re.max.y-re.min.y,Ie=re.isBox3?re.max.z-re.min.z:1,je=re.min.x,Ze=re.min.y,ct=re.isBox3?re.min.z:0;else{const Zt=Math.pow(2,-ee);Ve=Math.floor(zt.width*Zt),Oe=Math.floor(zt.height*Zt),w.isDataArrayTexture?Ie=zt.depth:w.isData3DTexture?Ie=Math.floor(zt.depth*Zt):Ie=1,je=0,Ze=0,ct=0}J!==null?(Se=J.x,St=J.y,Ut=J.z):(Se=0,St=0,Ut=0);const bt=de.convert(Z.format),Et=de.convert(Z.type);let $e;Z.isData3DTexture?(L.setTexture3D(Z,0),$e=R.TEXTURE_3D):Z.isDataArrayTexture||Z.isCompressedArrayTexture?(L.setTexture2DArray(Z,0),$e=R.TEXTURE_2D_ARRAY):(L.setTexture2D(Z,0),$e=R.TEXTURE_2D),R.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,Z.flipY),R.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Z.premultiplyAlpha),R.pixelStorei(R.UNPACK_ALIGNMENT,Z.unpackAlignment);const en=R.getParameter(R.UNPACK_ROW_LENGTH),ft=R.getParameter(R.UNPACK_IMAGE_HEIGHT),Mn=R.getParameter(R.UNPACK_SKIP_PIXELS),An=R.getParameter(R.UNPACK_SKIP_ROWS),Qn=R.getParameter(R.UNPACK_SKIP_IMAGES);R.pixelStorei(R.UNPACK_ROW_LENGTH,zt.width),R.pixelStorei(R.UNPACK_IMAGE_HEIGHT,zt.height),R.pixelStorei(R.UNPACK_SKIP_PIXELS,je),R.pixelStorei(R.UNPACK_SKIP_ROWS,Ze),R.pixelStorei(R.UNPACK_SKIP_IMAGES,ct);const Tt=w.isDataArrayTexture||w.isData3DTexture,Mt=Z.isDataArrayTexture||Z.isData3DTexture;if(w.isDepthTexture){const Zt=x.get(w),ei=x.get(Z),Kt=x.get(Zt.__renderTarget),Vn=x.get(ei.__renderTarget);X.bindFramebuffer(R.READ_FRAMEBUFFER,Kt.__webglFramebuffer),X.bindFramebuffer(R.DRAW_FRAMEBUFFER,Vn.__webglFramebuffer);for(let Ui=0;Ui<Ie;Ui++)Tt&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,x.get(w).__webglTexture,ee,ct+Ui),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,x.get(Z).__webglTexture,Fe,Ut+Ui)),R.blitFramebuffer(je,Ze,Ve,Oe,Se,St,Ve,Oe,R.DEPTH_BUFFER_BIT,R.NEAREST);X.bindFramebuffer(R.READ_FRAMEBUFFER,null),X.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(ee!==0||w.isRenderTargetTexture||x.has(w)){const Zt=x.get(w),ei=x.get(Z);X.bindFramebuffer(R.READ_FRAMEBUFFER,xa),X.bindFramebuffer(R.DRAW_FRAMEBUFFER,Gr);for(let Kt=0;Kt<Ie;Kt++)Tt?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Zt.__webglTexture,ee,ct+Kt):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,Zt.__webglTexture,ee),Mt?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,ei.__webglTexture,Fe,Ut+Kt):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,ei.__webglTexture,Fe),ee!==0?R.blitFramebuffer(je,Ze,Ve,Oe,Se,St,Ve,Oe,R.COLOR_BUFFER_BIT,R.NEAREST):Mt?R.copyTexSubImage3D($e,Fe,Se,St,Ut+Kt,je,Ze,Ve,Oe):R.copyTexSubImage2D($e,Fe,Se,St,je,Ze,Ve,Oe);X.bindFramebuffer(R.READ_FRAMEBUFFER,null),X.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else Mt?w.isDataTexture||w.isData3DTexture?R.texSubImage3D($e,Fe,Se,St,Ut,Ve,Oe,Ie,bt,Et,zt.data):Z.isCompressedArrayTexture?R.compressedTexSubImage3D($e,Fe,Se,St,Ut,Ve,Oe,Ie,bt,zt.data):R.texSubImage3D($e,Fe,Se,St,Ut,Ve,Oe,Ie,bt,Et,zt):w.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,Fe,Se,St,Ve,Oe,bt,Et,zt.data):w.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,Fe,Se,St,zt.width,zt.height,bt,zt.data):R.texSubImage2D(R.TEXTURE_2D,Fe,Se,St,Ve,Oe,bt,Et,zt);R.pixelStorei(R.UNPACK_ROW_LENGTH,en),R.pixelStorei(R.UNPACK_IMAGE_HEIGHT,ft),R.pixelStorei(R.UNPACK_SKIP_PIXELS,Mn),R.pixelStorei(R.UNPACK_SKIP_ROWS,An),R.pixelStorei(R.UNPACK_SKIP_IMAGES,Qn),Fe===0&&Z.generateMipmaps&&R.generateMipmap($e),X.unbindTexture()},this.initRenderTarget=function(w){x.get(w).__webglFramebuffer===void 0&&L.setupRenderTarget(w)},this.initTexture=function(w){w.isCubeTexture?L.setTextureCube(w,0):w.isData3DTexture?L.setTexture3D(w,0):w.isDataArrayTexture||w.isCompressedArrayTexture?L.setTexture2DArray(w,0):L.setTexture2D(w,0),X.unbindTexture()},this.resetState=function(){C=0,q=0,H=null,X.reset(),_e.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Ci}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=yt._getDrawingBufferColorSpace(e),t.unpackColorSpace=yt._getUnpackColorSpace()}}const js=new B;function qn(i,e,t,n,r,s){const a=2*Math.PI*r/4,o=Math.max(s-2*r,0),l=Math.PI/4;js.copy(e),js[n]=0,js.normalize();const u=.5*a/(a+o),h=1-js.angleTo(i)/l;return Math.sign(js[t])===1?h*u:o/(a+o)+u+u*(1-h)}class Eu extends Vr{constructor(e=1,t=1,n=1,r=2,s=.1){const a=r*2+1;if(s=Math.min(e/2,t/2,n/2,s),super(1,1,1,a,a,a),this.type="RoundedBoxGeometry",this.parameters={width:e,height:t,depth:n,segments:r,radius:s},a===1)return;const o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;const l=new B,u=new B,h=new B(e,t,n).divideScalar(2).subScalar(s),d=this.attributes.position.array,f=this.attributes.normal.array,c=this.attributes.uv.array,_=d.length/6,S=new B,g=.5/a;for(let p=0,E=0;p<d.length;p+=3,E+=2)switch(l.fromArray(d,p),u.copy(l),u.x-=Math.sign(u.x)*g,u.y-=Math.sign(u.y)*g,u.z-=Math.sign(u.z)*g,u.normalize(),d[p+0]=h.x*Math.sign(l.x)+u.x*s,d[p+1]=h.y*Math.sign(l.y)+u.y*s,d[p+2]=h.z*Math.sign(l.z)+u.z*s,f[p+0]=u.x,f[p+1]=u.y,f[p+2]=u.z,Math.floor(p/_)){case 0:S.set(1,0,0),c[E+0]=qn(S,u,"z","y",s,n),c[E+1]=1-qn(S,u,"y","z",s,t);break;case 1:S.set(-1,0,0),c[E+0]=1-qn(S,u,"z","y",s,n),c[E+1]=1-qn(S,u,"y","z",s,t);break;case 2:S.set(0,1,0),c[E+0]=1-qn(S,u,"x","z",s,e),c[E+1]=qn(S,u,"z","x",s,n);break;case 3:S.set(0,-1,0),c[E+0]=1-qn(S,u,"x","z",s,e),c[E+1]=1-qn(S,u,"z","x",s,n);break;case 4:S.set(0,0,1),c[E+0]=1-qn(S,u,"x","y",s,e),c[E+1]=1-qn(S,u,"y","x",s,t);break;case 5:S.set(0,0,-1),c[E+0]=qn(S,u,"x","y",s,e),c[E+1]=1-qn(S,u,"y","x",s,t);break}}static fromJSON(e){return new Eu(e.width,e.height,e.depth,e.segments,e.radius)}}function Ed(i,e=!1){const t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),r=new Set(Object.keys(i[0].morphAttributes)),s={},a={},o=i[0].morphTargetsRelative,l=new wn;let u=0;for(let h=0;h<i.length;++h){const d=i[h];let f=0;if(t!==(d.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const c in d.attributes){if(!n.has(c))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+c+'" attribute exists among all geometries, or in none of them.'),null;s[c]===void 0&&(s[c]=[]),s[c].push(d.attributes[c]),f++}if(f!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(o!==d.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const c in d.morphAttributes){if(!r.has(c))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;a[c]===void 0&&(a[c]=[]),a[c].push(d.morphAttributes[c])}if(e){let c;if(t)c=d.index.count;else if(d.attributes.position!==void 0)c=d.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(u,c,h),u+=c}}if(t){let h=0;const d=[];for(let f=0;f<i.length;++f){const c=i[f].index;for(let _=0;_<c.count;++_)d.push(c.getX(_)+h);h+=i[f].attributes.position.count}l.setIndex(d)}for(const h in s){const d=Tf(s[h]);if(!d)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,d)}for(const h in a){const d=a[h][0].length;if(d===0)break;l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let f=0;f<d;++f){const c=[];for(let S=0;S<a[h].length;++S)c.push(a[h][S][f]);const _=Tf(c);if(!_)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(_)}}return l}function Tf(i){let e,t,n,r=-1,s=0;for(let u=0;u<i.length;++u){const h=i[u];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(r===-1&&(r=h.gpuType),r!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=h.count*t}const a=new e(s),o=new Cn(a,t,n);let l=0;for(let u=0;u<i.length;++u){const h=i[u];if(h.isInterleavedBufferAttribute){const d=l/t;for(let f=0,c=h.count;f<c;f++)for(let _=0;_<t;_++){const S=h.getComponent(f,_);o.setComponent(f+d,_,S)}}else a.set(h.array,l);l+=h.count*t}return r!==void 0&&(o.gpuType=r),o}function rM(i,e=1e-4){e=Math.max(e,Number.EPSILON);const t={},n=i.getIndex(),r=i.getAttribute("position"),s=n?n.count:r.count;let a=0;const o=Object.keys(i.attributes),l={},u={},h=[],d=["getX","getY","getZ","getW"],f=["setX","setY","setZ","setW"];for(let E=0,M=o.length;E<M;E++){const b=o[E],P=i.attributes[b];l[b]=new P.constructor(new P.array.constructor(P.count*P.itemSize),P.itemSize,P.normalized);const A=i.morphAttributes[b];A&&(u[b]||(u[b]=[]),A.forEach((I,y)=>{const v=new I.array.constructor(I.count*I.itemSize);u[b][y]=new I.constructor(v,I.itemSize,I.normalized)}))}const c=e*.5,_=Math.log10(1/e),S=Math.pow(10,_),g=c*S;for(let E=0;E<s;E++){const M=n?n.getX(E):E;let b="";for(let P=0,A=o.length;P<A;P++){const I=o[P],y=i.getAttribute(I),v=y.itemSize;for(let G=0;G<v;G++)b+=`${~~(y[d[G]](M)*S+g)},`}if(b in t)h.push(t[b]);else{for(let P=0,A=o.length;P<A;P++){const I=o[P],y=i.getAttribute(I),v=i.morphAttributes[I],G=y.itemSize,C=l[I],q=u[I];for(let H=0;H<G;H++){const V=d[H],O=f[H];if(C[O](a,y[V](M)),v)for(let k=0,N=v.length;k<N;k++)q[k][O](a,v[k][V](M))}}t[b]=a,h.push(a),a++}}const p=i.clone();for(const E in i.attributes){const M=l[E];if(p.setAttribute(E,new M.constructor(M.array.slice(0,a*M.itemSize),M.itemSize,M.normalized)),E in u)for(let b=0;b<u[E].length;b++){const P=u[E][b];p.morphAttributes[E][b]=new P.constructor(P.array.slice(0,a*P.itemSize),P.itemSize,P.normalized)}}return p.setIndex(h),p}async function sM(i,e,t){e=Math.max(e,Number.EPSILON);const n={},r=i.getIndex(),s=i.getAttribute("position"),a=r?r.count:s.count;let o=0;const l=Object.keys(i.attributes),u={},h={},d=[],f=["getX","getY","getZ","getW"],c=["setX","setY","setZ","setW"];for(let M=0,b=l.length;M<b;M++){const P=l[M],A=i.attributes[P];u[P]=new A.constructor(new A.array.constructor(A.count*A.itemSize),A.itemSize,A.normalized);const I=i.morphAttributes[P];I&&(h[P]||(h[P]=[]),I.forEach((y,v)=>{const G=new y.array.constructor(y.count*y.itemSize);h[P][v]=new y.constructor(G,y.itemSize,y.normalized)}))}const _=e*.5,S=Math.log10(1/e),g=Math.pow(10,S),p=_*g;for(let M=0;M<a;M++){M%256===0&&await t.checkpoint();const b=r?r.getX(M):M;let P="";for(let A=0,I=l.length;A<I;A++){const y=l[A],v=i.getAttribute(y),G=v.itemSize;for(let C=0;C<G;C++)P+=`${~~(v[f[C]](b)*g+p)},`}if(P in n)d.push(n[P]);else{for(let A=0,I=l.length;A<I;A++){const y=l[A],v=i.getAttribute(y),G=i.morphAttributes[y],C=v.itemSize,q=u[y],H=h[y];for(let V=0;V<C;V++){const O=f[V],k=c[V];if(q[k](o,v[O](b)),G)for(let N=0,se=G.length;N<se;N++)H[N][k](o,G[N][O](b))}}n[P]=o,d.push(o),o++}}const E=i.clone();for(const M in i.attributes){const b=u[M];if(E.setAttribute(M,new b.constructor(b.array.slice(0,o*b.itemSize),b.itemSize,b.normalized)),M in h)for(let P=0;P<h[M].length;P++){const A=h[M][P];E.morphAttributes[M][P]=new A.constructor(A.array.slice(0,o*A.itemSize),A.itemSize,A.normalized)}}return E.setIndex(d),E}function tc(i){return{array:i.array.slice(),itemSize:i.itemSize,normalized:i.normalized,float16:!!i.isFloat16BufferAttribute}}function aM(i){return{attributes:Object.fromEntries(Object.entries(i.attributes).map(([e,t])=>[e,tc(t)])),index:i.index?tc(i.index):null,morphAttributes:Object.fromEntries(Object.entries(i.morphAttributes).map(([e,t])=>[e,t.map(tc)])),morphTargetsRelative:i.morphTargetsRelative}}function Td(i){const e=n=>new(n.float16?am:Cn)(n.array,n.itemSize,n.normalized),t=new wn;for(const[n,r]of Object.entries(i.attributes))t.setAttribute(n,e(r));i.index&&t.setIndex(e(i.index));for(const[n,r]of Object.entries(i.morphAttributes))t.morphAttributes[n]=r.map(e);return t.morphTargetsRelative=i.morphTargetsRelative,t}function oM(i){const e=[...Object.values(i.attributes),...Object.values(i.morphAttributes).flat()];return i.index&&e.push(i.index),[...new Set(e.map(t=>t.array.buffer))]}async function lM(i,e){const t=[];let n;try{for(const r of i){await e?.checkpoint();const s=Td(r.geometry),a=s.index?s.toNonIndexed():s;a!==s&&s.dispose(),t.push(a),r.surfaceIndex!=null&&a.setAttribute("cdSurfaceIndex",new Gt(new Float32Array(a.attributes.position.count).fill(r.surfaceIndex),1)),a.applyMatrix4(new st().fromArray(r.matrix))}if(await e?.checkpoint(),n=Ed(t),!n)throw new Error("CD chassis geometries could not be combined");return await e?.checkpoint(),e?await sM(n,1e-6,e):rM(n,1e-6)}finally{n?.dispose(),t.forEach(r=>r.dispose())}}function cM(i,e,{createWorker:t=()=>new Worker(new URL("/assets/cdGeometry.worker-DDqaKjcV.js",import.meta.url),{type:"module"})}={}){let n,r=!1,s=0,a=!1;const o=new Map,l=()=>new DOMException("CD player loading was cancelled","AbortError"),u=d=>{n?.terminate(),n=null;for(const f of o.values())f.reject(d);o.clear()},h=()=>{a||(a=!0,e?.removeEventListener("abort",h),u(l()))};return e?.addEventListener("abort",h,{once:!0}),i.onCleanup(h),{dispose:h,async batch(d,f,c,_){if(i.check(),a)throw l();const S=async()=>{const g=[];for(const p of d)await i.checkpoint(),g.push({geometry:aM(p.geometry),matrix:new st().multiplyMatrices(f,p.matrixWorld).toArray(),surfaceIndex:_?c.indexOf(p.material):null});return g};if(!r&&!n)try{n=t(),n.onmessage=({data:g})=>{const p=o.get(g.id);p&&(o.delete(g.id),g.error?p.reject(new Error(g.error)):p.resolve(g.result))},n.onerror=g=>{g.preventDefault?.(),r=!0,u(new Error("CD geometry worker could not start"))},n.onmessageerror=()=>{r=!0,u(new Error("Invalid CD geometry worker response"))}}catch{r=!0,u(new Error("CD geometry worker unavailable"))}if(n)try{const g=await S();i.check();const p=await new Promise((E,M)=>{const b=++s;o.set(b,{resolve:E,reject:M});try{n.postMessage({id:b,parts:g},g.flatMap(P=>oM(P.geometry)))}catch(P){o.delete(b),r=!0,u(P),M(P)}});return i.check(),Td(p)}catch(g){if(i.check(),a)throw l();if(!r)throw g}return lM(await S(),i)}}}function uM({stageWidth:i,height:e,mobile:t=!1,cachedRendering:n=!1,powerSave:r=!1,constrainedDevice:s=!1,devicePixelRatio:a=1}){if(i<1||e<1)return null;const o=t?i:Math.min(i,e*1.4),l=r||s,u=n?2e6:l?75e4:175e4,h=n?2:l?1:2,d=n?Math.max(1.5,a):a,f=Math.min(d,h,Math.sqrt(u/(o*e)));return{stageWidth:i,width:o,height:e,pixelRatio:f,pixelWidth:Math.floor(o*f),pixelHeight:Math.floor(e*f),key:`${i}:${o}:${e}:${f}`}}function wf(i,e){if(!e)return;const t=i.getSize({set(n,r){return this.x=n,this.y=r,this}});t.x===e.width&&t.y===e.height&&i.getPixelRatio()===e.pixelRatio||i.setDrawingBufferSize(e.width,e.height,e.pixelRatio)}const hM="/assets/cd-studio-environment.bin-B2Q35nk-.gzip";function Af(i){if(i.byteLength<12)throw new Error("Incomplete CD studio environment");const e=new DataView(i);if(e.getUint32(0,!0)!==1313162307)throw new Error("Invalid CD studio environment");const t=e.getUint32(4,!0),n=e.getUint32(8,!0);if(t!==768||n!==1024||i.byteLength!==12+t*n*8)throw new Error("Invalid CD studio environment dimensions");return{width:t,height:n,pixels:new Uint16Array(i,12)}}function fM({width:i,height:e,pixels:t}){const n=new Mu(t,i,e,Kn,di);return n.mapping=ma,n.colorSpace=Br,n.minFilter=n.magFilter=fn,n.generateMipmaps=!1,n.needsUpdate=!0,n}let nc;async function dM(){const i=await fetch(hM);if(!i.ok)throw new Error(`CD studio environment unavailable (${i.status})`);if(typeof DecompressionStream=="function")return Af(await new Response(i.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());const{gunzipSync:e}=await ep(async()=>{const{gunzipSync:n}=await import("./fflate.module-D9aMRCjS.js");return{gunzipSync:n}},[]),t=e(new Uint8Array(await i.arrayBuffer()));return Af(t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength))}async function pM(i){if(i?.aborted)throw new DOMException("CD player loading was cancelled","AbortError");nc||(nc=dM().catch(t=>{throw nc=null,t}));const e=await new Promise((t,n)=>{const r=()=>{i.removeEventListener("abort",r),n(new DOMException("CD player loading was cancelled","AbortError"))};i?.addEventListener("abort",r,{once:!0}),nc.then(t,n).finally(()=>i?.removeEventListener("abort",r))});if(i?.aborted)throw new DOMException("CD player loading was cancelled","AbortError");return fM(e)}function Tu(){let i=0;return{shouldRender(e,t=60,n=!1,r=!1){if(r)return!0;const s=1e3/t;return!n&&e+1<i?!1:(i=n||i===0?e+s:i+s*Math.max(1,Math.floor((e-i)/s)+1),!0)}}}function mM(i=60){let e=null,t=[],n=0,r=1,s=0;return{reset(){e=null,t=[],n=0,r=1,s=0},shouldRender(a,o=!1){const l=e==null?0:a-e;if(e=a,l>100?(t=[],n=0,r=1,s=0):l>=2&&l<=40&&t.push(l),t.length>=24){const u=[...t].sort((d,f)=>d-f);n=(u[11]+u[12])/2;const h=Math.max(1,Math.floor(1e3/n/i+.04));h!==r&&(s=0),r=h,t=[]}return o||!n||r===1?(s=0,!0):s++%r===0}}}const Zn=new B,xr=(i,e)=>Math.min(e,Math.max(0,i));function gM(i,e,t,n,r=e){if(!i.length||t<=0||n<=0)return;r.clearViewOffset();let s=1/0,a=-1/0,o=1/0,l=-1/0;for(const u of i){if(Zn.copy(u).project(r),!Number.isFinite(Zn.x)||!Number.isFinite(Zn.y))return;s=Math.min(s,Zn.x),a=Math.max(a,Zn.x),o=Math.min(o,Zn.y),l=Math.max(l,Zn.y)}return e.setViewOffset(t,n,(s+a)*t/4,-(o+l)*n/4,t,n),{x:t/2-(a-s)*t/4,y:n/2-(l-o)*n/4,width:(a-s)*t/2,height:(l-o)*n/2}}function ru(i,e,t,n,r=10){let s=t,a=n,o=0,l=0;for(const u of i){if(Zn.copy(u).project(e),!Number.isFinite(Zn.x)||!Number.isFinite(Zn.y))return{x:0,y:0,width:t,height:n};const h=(Zn.x+1)*t/2,d=(Zn.y+1)*n/2;s=Math.min(s,h),o=Math.max(o,h),a=Math.min(a,d),l=Math.max(l,d)}return s=xr(Math.floor(s-r),t),a=xr(Math.floor(a-r),n),o=xr(Math.ceil(o+r),t),l=xr(Math.ceil(l+r),n),o>s&&l>a?{x:s,y:a,width:o-s,height:l-a}:{x:0,y:0,width:t,height:n}}function _M(i,e,t,n,r=32){if(i&&e.x>=i.x&&e.y>=i.y&&e.x+e.width<=i.x+i.width&&e.y+e.height<=i.y+i.height)return i;const s=xr(Math.min(i?.x??t,e.x-r),t),a=xr(Math.min(i?.y??n,e.y-r),n),o=xr(Math.max(i?i.x+i.width:0,e.x+e.width+r),t),l=xr(Math.max(i?i.y+i.height:0,e.y+e.height+r),n);return{x:s,y:a,width:o-s,height:l-a}}const xM="cd-software-poses-v1",wd=2,su=12*1024*1024,pr=new Map;let co,ic;async function Rf(i){if(typeof fetch>"u")return null;try{const e=encodeURIComponent(i.split("|")[0]);ic||(ic=fetch(`/cd-player-frames/manifest.json?version=${e}`).then(a=>a.ok?a.json():{}));const t=(await ic)[i];if(!t)return null;const n=await fetch(`/cd-player-frames/${t.atlas}`);if(!n.ok)return null;const r=await n.blob(),s={...t,key:i,blobs:t.rectangles.map(()=>r),bytes:r.size};return bo(i,s),s}catch{return ic=null,null}}function bo(i,e){for(pr.delete(i),pr.set(i,e);pr.size>wd||[...pr.values()].reduce((t,n)=>t+n.bytes,0)>su;)pr.delete(pr.keys().next().value)}function Cf(){return typeof indexedDB>"u"?Promise.resolve(null):(co||(co=new Promise(i=>{const e=indexedDB.open(xM,1);e.onupgradeneeded=()=>e.result.createObjectStore("poses",{keyPath:"key"}),e.onsuccess=()=>{const t=e.result;t.onversionchange=()=>{t.close(),co=null},i(t)},e.onerror=e.onblocked=()=>{co=null,i(null)}})),co)}const vM={async get(i){if(pr.has(i)){const n=pr.get(i);return bo(i,n),n}const e=await Cf();return e&&await new Promise(n=>{const r=e.transaction("poses").objectStore("poses").get(i);r.onsuccess=()=>{const s=r.result;s&&bo(i,s),n(s||null)},r.onerror=()=>n(null)})||Rf(i)},async put(i,e,t={}){const n=e.reduce((a,o)=>a+o.size,0);if(n>su)return;const r={...t,key:i,blobs:e,bytes:n,savedAt:Date.now()};bo(i,r);const s=await Cf();s&&await new Promise(a=>{const o=s.transaction("poses","readwrite"),l=o.objectStore("poses");l.put(r);const u=l.getAll();u.onsuccess=()=>{const h=u.result.sort((f,c)=>c.savedAt-f.savedAt);let d=0;h.forEach((f,c)=>{d+=f.bytes,(c>=wd||d>su)&&l.delete(f.key)})},o.oncomplete=o.onerror=o.onabort=()=>a()})}},ys=14,Ad=650,kn=.5,Pf=1e3/ys;function wu(i,e=0){if(!i||e>=Ad)return{angle:0,velocity:0};const t=Math.max(0,e)/1e3,n=i.velocity+ys*i.angle,r=Math.exp(-ys*t);return{angle:Math.max(-kn,Math.min(kn,(i.angle+n*t)*r)),velocity:(i.velocity-ys*n*t)*r}}function Rd(i,e=null,t=0){if(i!=="next"&&i!=="previous")return null;const{angle:n,velocity:r}=wu(e,t),s=i==="next"?1:-1,a=Math.max(0,1-n*s/kn),o=kn*Math.E*ys;return{angle:n,velocity:Math.max(-o,Math.min(o,r+s*.28*Math.E*ys*a)),duration:Ad}}function MM(i,e){return Array.from({length:61},(t,n)=>{const r=n/60;return{offset:r,transform:e(wu(i,r*i.duration).angle)}})}const vr=41,yM=24*1024*1024,rc=30,Ss=Object.freeze(Array.from({length:vr},(i,e)=>{const t=(e-(vr-1)/2)/((vr-1)/2);return Math.sign(t)*t*t*kn}));function SM(i,e){const t=yM/(4*(vr+5)),n=Math.min(1,512/Math.max(i,e),Math.sqrt(t/(i*e)));return{width:Math.max(1,Math.floor(i*n)),height:Math.max(1,Math.floor(e*n))}}function bM(i){let e=0;for(let t=1;t<Ss.length;t++)Math.abs(Ss[t]-i)<Math.abs(Ss[e]-i)&&(e=t);return e}function Cd(i,e,t,n){const r=t*4;for(let s=0;s<n;s++)for(let a=0;a<r;a+=4){const o=(n-1-s)*r+a,l=s*r+a,u=i[o+3],h=u?255/u:0;for(let d=0;d<3;d++)e[l+d]=i[o+d]*h;e[l+3]=u}}function Pd(i,e,t,n=.75){const r=i.slice(),s=[-e*4,e*4,-4,4],a=(1-n)/4;for(let o=1;o<t-1;o++)for(let l=1;l<e-1;l++){const u=(o*e+l)*4,h=r[u+3];if(s.every(f=>r[u+f+3]===h))continue;const d=h*n+s.reduce((f,c)=>f+r[u+c+3]*a,0);for(let f=0;f<3;f++){const c=r[u+f]*h*n+s.reduce((_,S)=>_+r[u+S+f]*r[u+S+3]*a,0);i[u+f]=d?c/d:0}i[u+3]=d}}function EM(i,e,t){return{x:(i.x-e/2)/t,y:(i.y-t/2)/t,width:i.width/t,height:i.height/t}}function TM(i,e,t){return{x:e/2+i.x*t,y:t/2+i.y*t,width:i.width*t,height:i.height*t}}function wM({surface:i,renderer:e,scene:t,points:n,captureCamera:r,captureOverlays:s,captureFrameQuad:a,enabled:o,motionClock:l,frameRate:u=l?0:rc,onPose:h,onRest:d,onReady:f,beforeCapture:c,afterCapture:_,frameStore:S=vM}){const g=document.createElement("canvas");g.className="cd-deck-software-frames",g.setAttribute("aria-hidden","true"),Object.assign(g.style,{position:"absolute",pointerEvents:"none",zIndex:"1",display:"none"}),i.after(g);const p=g.getContext("2d",{alpha:!0}),E=Tu();let M=!1,b=null,P=null,A=null,I=null,y=0,v=0,G=0,C=0,q=!1,H=null,V=0,O=-1,k=null,N=null,se=!1,ae=!1,me=null,ve=0,Te=null,Ke="";function tt(){clearTimeout(v),G&&window.cancelIdleCallback?.(G),v=G=0}function Qe(){typeof C=="function"?C():cancelAnimationFrame(C),C=0}function K(){Qe();const X=!!(H||ae);H=null,ae=!1,ve=0,me=null,Te=null,k=null,g.style.display="none",i.style.visibility="",X&&!M&&d()}function pe(X){X.target?.dispose(),X.encoder&&(X.encoder.width=X.encoder.height=0),X.target=X.pixels=X.data=X.encoder=null}function ue(X){typeof X.close=="function"?X.close():X.width=X.height=0}function Le(){if(!A)return;const X=A;A=null;for(const T of X.frames)T&&ue(T.bitmap);X.frames=[],X!==N&&pe(X)}function Pe(){const X=i.clientWidth,T=i.clientHeight,x=n(),L=Ss.map(r);let j=X,oe=T,te=0,be=0;for(const ne of L){const W=ru(x,ne,X,T,20);j=Math.min(j,W.x),oe=Math.min(oe,W.y),te=Math.max(te,W.x+W.width),be=Math.max(be,W.y+W.height)}const he={x:j,y:T-be,width:te-j,height:be-oe},Ge=SM(he.width,he.height),He=Array.from({length:L.length},(ne,W)=>W).sort((ne,W)=>Math.abs(Ss[ne])-Math.abs(Ss[W]));A={region:he,size:Ge,cameras:L,order:He,frames:[],blobs:[],index:0,width:X,height:T,ready:!1,checkedStore:!1}}function Ue(X){const{width:T,height:x}=X.size;X.target=new ln(T,x,{samples:Math.min(2,e.capabilities.maxSamples),colorSpace:on,internalFormat:"RGBA8"}),X.target.isXRRenderTarget=!0,X.pixels=new Uint8Array(T*x*4),X.data=new ImageData(T,x),X.encoder=document.createElement("canvas"),X.encoder.width=T,X.encoder.height=x}function at(X,T,x){const L=X.cameras[T],j=L.clone(),oe=L.view;j.setViewOffset(oe?.fullWidth??X.width,oe?.fullHeight??X.height,(oe?.offsetX??0)+X.region.x,(oe?.offsetY??0)+X.region.y,X.region.width,X.region.height);const te=e.getRenderTarget();c?.();try{return e.setRenderTarget(X.target),e.render(t,j),x()}finally{e.setRenderTarget(te),_?.()}}function We(X,T,x){if(X.frames[T]){ue(x);return}const L=X.cameras[T];X.frames[T]={bitmap:x,camera:L,overlays:s(L),quad:a?.(L)},X.index++,X.index===X.order.length&&(X.ready=!0,N!==X&&pe(X),f?.())}async function ce(X,T){X.checkedStore=!0;let x;try{x=await S.get(I)}catch{return!1}if(!o())return X.checkedStore=!1,!1;if(M||y!==T||x?.blobs?.length!==vr)return!1;const L=[];let j;try{x.rectangles&&(j=await createImageBitmap(x.blobs[0]));for(let oe=0;oe<x.blobs.length;oe++){if(!o())return X.checkedStore=!1,L.forEach(ue),!1;const te=x.blobs[oe],be=x.rectangles?.[oe],he=be?await createImageBitmap(j,be.x,be.y,be.width,be.height):await createImageBitmap(te);L.push(he);const Ge=x.size||X.size;if(M||y!==T||he.width!==Ge.width||he.height!==Ge.height)return L.forEach(ue),!1}}catch{return L.forEach(ue),!1}finally{j?.close()}return x.region&&x.size&&(X.region=TM(x.region,X.width,X.height),X.size=x.size),L.forEach((oe,te)=>We(X,te,oe)),!0}async function ge(){if(M||!o()||H||q||A?.ready)return;q=!0;const X=y,T=performance.now();let x;try{A||Pe();const L=A;if(!L.checkedStore&&await ce(L,X)||M||y!==X||!o())return;const j=L.order.find(te=>!L.frames[te]);if(L.target||Ue(L),N=L,await at(L,j,()=>e.readRenderTargetPixelsAsync(L.target,0,0,L.size.width,L.size.height,L.pixels)),M||y!==X||!o()||L.frames[j])return;if(Cd(L.pixels,L.data.data,L.size.width,L.size.height),Pd(L.data.data,L.size.width,L.size.height),x=await createImageBitmap(L.data),M||y!==X||!o()){x.close();return}try{L.encoder.getContext("2d").putImageData(L.data,0,0),L.blobs[j]=await new Promise(te=>L.encoder.toBlob(te,"image/png"))}catch{}if(M||y!==X||!o()){x.close();return}We(L,j,x),L.ready&&L.blobs.filter(Boolean).length===vr&&(S.put(I,L.blobs,{size:L.size,region:EM(L.region,L.width,L.height)}).catch(()=>{}),L.blobs=[])}catch(L){x?.close(),y===X&&(b=I,P=L.message,Le())}finally{N&&(N!==A||N.ready)&&pe(N),N=null,q=!1,A?.ready&&Te&&o()&&Ye(Te),!M&&I!==b&&!A?.ready&&fe(Math.max(50,performance.now()-T))}}function fe(X=75){M||!o()||v||G||q||A?.ready||b===I||(v=window.setTimeout(()=>{v=0,!(!o()||H)&&(typeof window.requestIdleCallback=="function"?G=window.requestIdleCallback(T=>{G=0,T.timeRemaining()>=8?ge():fe(90)}):ge())},X))}function Re(X){const T=bM(X),x=T!==O;if(!a&&!x)return;const L=A.frames[T];if(x&&(p.clearRect(0,0,g.width,g.height),p.drawImage(L.bitmap,0,0)),O=T,k=a?r(X):L.camera,a){const{region:j}=A,oe=L.quad.map(be=>({x:be.x-j.x,y:be.y-j.y})),te=a(k).map(be=>({x:be.x-j.x,y:be.y-j.y}));g.style.transformOrigin="0 0",g.style.transform=Nf(oe,te)}h(a?s(k):L.overlays)}function R(X){if(l||(C=0),!o()){K();return}let T=Math.max(0,X-V);if(se&&T>Pf&&(T=Pf,V=X-T),T>=H.duration){K(),fe();return}if(!u||E.shouldRender(X,u))try{Re(wu(H,T).angle),se=!1}catch(x){P=x.message,b=I,K();return}l||(C=requestAnimationFrame(R))}function ke(){(g.width!==A.size.width||g.height!==A.size.height)&&(g.width=A.size.width,g.height=A.size.height),Object.assign(g.style,{left:`${i.offsetLeft+A.region.x}px`,top:`${A.region.y}px`,width:`${A.region.width}px`,height:`${A.region.height}px`,display:"block"}),i.style.visibility="hidden"}function De(X){if(M||!p||!o()||!A?.ready||!Number.isFinite(X)||b===I)return!1;const T=performance.now(),x=!ae||me!==null;if(u&&ae&&!x&&!E.shouldRender(T,u))return!0;(!ae||x)&&E.shouldRender(T,u||rc,!0),tt(),Qe(),Te=null,H=null,ae?X!==me&&(me=null):me=X,ae=!0,ke();try{ve=Math.max(-kn,Math.min(kn,X)),Re(ve)}catch(L){return P=L.message,b=I,K(),!1}return!0}function Ye(X,{waitForReady:T=!0}={}){if(M||!p||!o()||i.clientWidth<1||i.clientHeight<1||typeof createImageBitmap!="function"||b!==null&&b===I)return!1;const x=performance.now(),j=Rd(X,H||(ae?{angle:ve,velocity:0}:null),H?x-V:0);if(!j)return!1;if(!A?.ready)return Te=T?X:null,T;Te=null,tt(),Qe(),H=j,ae=!1,se=!0,V=x,E.shouldRender(x,u||rc,!0),O=-1,ke();try{Re(j.angle)}catch(oe){return P=oe.message,b=I,K(),!1}return C=l?l.subscribe(R):requestAnimationFrame(R),!0}return{warm(X){if(M||!p||i.clientWidth<1||i.clientHeight<1||typeof createImageBitmap!="function")return;const T=`${i.clientWidth}|${i.clientHeight}`;(I!==X||Ke!==T)&&(y++,tt(),K(),Le(),I=X,Ke=T,b=null,P=null),o()&&fe()},play:Ye,present:De,stop:K,suspend(){tt(),K()},get camera(){return k},status(){return{ready:!!A?.ready,prepared:A?.index??0,playing:!!H,pending:Te,failure:P,bytes:A?A.size.width*A.size.height*4*(A.ready?vr:vr+5):0}},dispose(){M=!0,y++,tt(),K(),Le(),g.remove()}}}const na=15e3,Df=10,Lf=6,Au=7;function Ru(i){const e=Math.sin(i*Math.PI*2),t=(Df+Lf)/2,n=(Df-Lf)/2;return e*(t+n*e)}function Eo(i=1100){return Array.from({length:121},(e,t)=>{const n=t/120,r=t===120?0:Ru(n),s=t===120?0:Math.sin(n*Math.PI*4)*Au,a=t===120?0:-Math.sin(n*Math.PI*2)*.6;return{offset:n,transform:"perspective("+i+"px) rotateY("+r.toFixed(5)+"deg) rotateX("+s.toFixed(5)+"deg) rotateZ("+a.toFixed(5)+"deg)"}})}function AM(i,e=1100){const t=(i/na%1+1)%1*120,n=Math.floor(t),r=t-n,s=d=>d===1?[0,0,0]:[Ru(d),Math.sin(d*Math.PI*4)*Au,-Math.sin(d*Math.PI*2)*.6],a=s(n/120),o=s((n+1)/120),[l,u,h]=a.map((d,f)=>{const c=Number(d.toFixed(5)),_=Number(o[f].toFixed(5));return c+(_-c)*r});return`perspective(${e}px) rotateY(${l}deg) rotateX(${u}deg) rotateZ(${h}deg)`}function RM({element:i,canRun:e,remaining:t,frameRate:n=0,cadenceAnimation:r,perspective:s=()=>1100,canAlign:a=()=>!0,readTransform:o=()=>getComputedStyle(i).transform,skipTransform:l,canSkip:u=()=>!0,onSeatEnd:h=()=>{},schedule:d=(c,_)=>setTimeout(c,_),cancel:f=c=>clearTimeout(c)}){let c=!1,_=!1,S=null,g=null,p=null,E=null,M=null,b=null,P=0,A=null,I=!0,y=0,v=420;const G=new Set,C=()=>{if(p){p.onfinish=null,p.cancel(),p=null;for(const N of G)N();G.clear()}},q=()=>{E&&(E.onfinish=null,E.cancel()),E=M=null},H=()=>{b?.cancel(),b=null},V=()=>{A&&(A.onfinish=null,A.cancel()),A=null},O=()=>{q(),H(),V()},k=()=>{if(g!==null&&f(g),g=null,_)return;const N=s();if((E||b)&&(!a()||!u()||N!==P)&&O(),S&&N!==y&&(S.effect.setKeyframes(Eo(N)),y=N),p&&!a()&&C(),A&&!a()&&V(),p||A||!c||!e()){S?.pause(),I=!0;return}if(!S){if(typeof i?.animate!="function")return;S=i.animate(Eo(N),{duration:na,iterations:1/0,easing:n>0?`steps(${Math.max(1,Math.round(na*n/1e3))}, end)`:"linear"}),S.id="cd-player-playback-tilt",y=N,S.pause()}if(S.playState!=="running"&&S.play(),n>0&&I&&Number.isFinite(S.startTime)){const ae=r?.();if(ae?.playState==="running"&&Number.isFinite(ae.startTime)){const me=1e3/n;S.startTime=ae.startTime+Math.round((S.startTime-ae.startTime)/me)*me,I=!1}}const se=t?.();Number.isFinite(se)&&(g=d(k,Math.max(20,se+1)))};return{setElement(N){if(!(!N||N===i)){for(const se of[S,E,b,p,A])se?.effect&&(se.effect.target=N);i=N}},setEnabled(N){c=!!N,k()},sync:k,skip(N){if(_||p||!a()||!u()||typeof l!="function"||typeof i?.animate!="function")return!1;const se=1100/650,ae=Rd(N,M,(E?.currentTime||0)/se);if(!ae)return!1;O(),M=ae,E=i.animate(MM(ae,l),{duration:ae.duration*se,easing:"linear",fill:"both",composite:"add"}),E.id="cd-player-track-skip",P=s();const me=E;return E.onfinish=()=>{E===me&&(q(),I=!0,k())},k(),!0},setCarouselAngle(N,se=!0){if(!se)return H(),k(),!0;if(_||p||!Number.isFinite(N)||!a()||!u()||typeof l!="function"||typeof i?.animate!="function")return!1;if(!b){q();const ae=Array.from({length:121},(me,ve)=>({offset:ve/120,transform:l((ve/60-1)*kn)}));b=i.animate(ae,{duration:1e3,easing:"linear",fill:"both",composite:"add"}),b.id="cd-player-carousel-turn",b.pause(),P=s()}return b.currentTime=(Math.max(-kn,Math.min(kn,N))/kn+1)*500,!0},cancelActions:O,seat(){if(_||p||!a()||typeof i?.animate!="function")return!1;O(),A=i.animate([{transform:"translateZ(0px) scale(1)"},{offset:.42,transform:"translateZ(-1.5px) scale(0.998)"},{transform:"translateZ(0px) scale(1)"}],{duration:180,easing:"cubic-bezier(0.22, 0.61, 0.36, 1)",composite:"add"}),A.id="cd-player-disc-seat";const N=A;return A.onfinish=()=>{A!==N||_||(V(),k(),h())},k(),!0},whenAligned(){return p?new Promise(N=>G.add(N)):Promise.resolve()},expediteAlignment(){if(!p)return;const N=Math.max(p.playbackRate||1,Math.min(1.35,(v-(p.currentTime||0))/240));p.updatePlaybackRate?p.updatePlaybackRate(N):p.playbackRate=N},reset(N=!0,se=420){if(_)return;const ae=(S||E||b||p)&&!N&&a()?o():null;if(O(),C(),S&&(S.pause(),S.currentTime=0),ae&&ae!=="none"){v=se,p=i.animate([{transform:ae},{transform:Eo(s())[0].transform}],{duration:se,easing:"cubic-bezier(0.4, 0, 0.2, 1)",fill:"both"}),p.id="cd-player-seek-align";const me=p;p.onfinish=()=>{p!==me||_||(C(),k())}}k()},status(){const N=S?.currentTime||0;return{running:S?.playState==="running",aligning:!!p,seating:!!A,skipping:!!E,carousel:!!b,angle:Ru(N/na),pitch:Math.sin(N/na*Math.PI*4)*Au,elapsed:N}},transform(){return n||p||E||b||A?null:AM(S?.currentTime||0,y||s())},dispose(){_=!0,g!==null&&f(g),g=null,O(),C(),S?.cancel()}}}function CM(i){return[...i.querySelectorAll(".cd-deck-volume-face,.cd-deck-software-disc canvas,.cd-deck-software-control")].filter(e=>{const t=e.closest(".cd-deck-software-disc");return!t||e.classList.contains("cd-deck-disc-reflection")?!0:e.parentElement?.dataset.cdDiscSlot==="current"&&e.parentElement.parentElement===t})}function PM({parent:i,motionElement:e,frameRate:t=60,isAnimating:n=()=>!0,isInteracting:r=()=>!1,refreshAligned:s=!1,pixelRatioCap:a=1.5,getDiscTransform:o,getMotionTransform:l,getMotionEnvelope:u,onDiscProjection:h,onFailure:d}){const f=document.createElement("canvas");f.className="cd-deck-gpu-volume";const c=f.getContext("webgl",{alpha:!0,antialias:!0,premultipliedAlpha:!0,powerPreference:"low-power"});if(!c)return null;const _=document.createElement("canvas");_.className="cd-deck-gpu-volume cd-deck-gpu-still",_.style.display="none";const S=_.getContext("2d"),g=(ne,W)=>{const Me=c.createShader(ne);if(c.shaderSource(Me,W),c.compileShader(Me),!c.getShaderParameter(Me,c.COMPILE_STATUS))throw new Error(c.getShaderInfoLog(Me));return Me},p=g(c.VERTEX_SHADER,`attribute vec4 point; attribute vec2 uv; attribute float faceBias; uniform mat4 projection; uniform mat4 layerTransform; uniform vec2 size; uniform vec2 cropOrigin; uniform float depthBias; varying highp vec2 texUv;
    void main(){vec4 p=projection*layerTransform*point;gl_Position=vec4(2.0*(p.x-cropOrigin.x*p.w)/size.x-p.w,p.w-2.0*(p.y-cropOrigin.y*p.w)/size.y,-p.z/2048.0-(depthBias+faceBias)*p.w,p.w);texUv=uv;}`),E=g(c.FRAGMENT_SHADER,`precision highp float;uniform sampler2D surface;uniform sampler2D discReflection;uniform float combineDisc;uniform float discSeatLight;uniform vec2 discRotation;varying highp vec2 texUv;
    void main(){
      vec4 color;
      if(combineDisc>0.5){
        vec2 p=texUv-0.5;
        vec2 artworkUv=vec2(discRotation.x*p.x-discRotation.y*p.y,discRotation.y*p.x+discRotation.x*p.y)+0.5;
        vec4 artwork=texture2D(surface,artworkUv);
        // Rotating a texture can leave its square. CLAMP_TO_EDGE then extends
        // partially opaque rim texels into diagonal bands outside the disc.
        // Preserve the transparent outside area of the original rotated quad.
        vec2 inside=step(vec2(0.0),artworkUv)*step(artworkUv,vec2(1.0));
        artwork*=inside.x*inside.y;
        vec4 reflection=texture2D(discReflection,texUv);
        color=reflection+artwork*(1.0-reflection.a);
        float glow=(1.0-smoothstep(0.15,0.75,(texUv.x+texUv.y)*0.5))*discSeatLight;
        color.rgb+=vec3(glow)*color.a;
      }else color=texture2D(surface,texUv);
      if(color.a<0.001)discard;gl_FragColor=color;
    }`),M=c.createProgram();if(c.attachShader(M,p),c.attachShader(M,E),c.linkProgram(M),!c.getProgramParameter(M,c.LINK_STATUS))throw new Error(c.getProgramInfoLog(M));c.useProgram(M);const b=c.createBuffer(),P=c.getAttribLocation(M,"point"),A=c.getAttribLocation(M,"uv"),I=c.getAttribLocation(M,"faceBias"),y=c.createBuffer(),v=document.createElement("canvas"),G=c.createTexture(),C=new DOMMatrix().toFloat32Array();let q=null,H=0;const V=(ne,W,Me=!1)=>{c.bindBuffer(c.ARRAY_BUFFER,ne),c.vertexAttribPointer(P,4,c.FLOAT,!1,W,0),c.vertexAttribPointer(A,2,c.FLOAT,!1,W,16),Me?(c.enableVertexAttribArray(I),c.vertexAttribPointer(I,1,c.FLOAT,!1,W,24)):(c.disableVertexAttribArray(I),c.vertexAttrib1f(I,0))},O=c.getUniformLocation(M,"projection"),k=c.getUniformLocation(M,"layerTransform"),N=c.getUniformLocation(M,"size"),se=c.getUniformLocation(M,"depthBias"),ae=c.getUniformLocation(M,"cropOrigin"),me=c.getUniformLocation(M,"combineDisc"),ve=c.getUniformLocation(M,"discRotation"),Te=c.getUniformLocation(M,"discSeatLight");c.uniform1i(c.getUniformLocation(M,"surface"),0),c.uniform1i(c.getUniformLocation(M,"discReflection"),1),c.bindBuffer(c.ARRAY_BUFFER,b),c.bufferData(c.ARRAY_BUFFER,new Float32Array([0,0,0,1,0,1,1,0,0,1,1,1,1,1,0,1,1,0,0,0,0,1,0,1,1,1,0,1,1,0,0,1,0,1,0,0]),c.STATIC_DRAW),c.enableVertexAttribArray(P),c.enableVertexAttribArray(A),c.vertexAttribPointer(P,4,c.FLOAT,!1,24,0),c.vertexAttribPointer(A,2,c.FLOAT,!1,24,16),c.enable(c.BLEND),c.blendFunc(c.ONE,c.ONE_MINUS_SRC_ALPHA),c.enable(c.DEPTH_TEST),c.depthFunc(c.LEQUAL),c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL,!0),c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),i.append(f),i.append(_);const Ke=Tu(),tt=mM(t||60);let Qe=[],K=!1,pe=!1,ue=0,Le=0,Pe=!1,Ue=!1,at=[],We=null,ce=!0,ge=0,fe=0,Re="",R="",ke,De="",Ye="",X,T;const x=ne=>{Pe||Ue||(Ue=!0,K=pe=!1,ue&&(cancelAnimationFrame(ue),ue=0),i.classList.remove("has-gpu-volume"),f.style.display=_.style.display="none",delete i.dataset.cdGpuVolume,d?.(ne))};f.addEventListener("webglcontextlost",ne=>{ne.preventDefault(),x(new Error("CD compositor context lost"))});const L=ne=>`${ne.width}:${ne.height}:${ne.dataset.cdTextureVersion||0}`,j=ne=>{let W=ne.source;if(W.style.clipPath?.startsWith("polygon(")){const Ee=document.createElement("canvas");Ee.width=W.width,Ee.height=W.height;const ye=Ee.getContext("2d"),Ne=W.style.clipPath.slice(8,-1).split(",").map(z=>z.trim().split(/\s+/).map(parseFloat));ye.beginPath(),Ne.forEach(([z,de],_e)=>_e?ye.lineTo(z,de):ye.moveTo(z,de)),ye.closePath(),ye.clip(),ye.drawImage(W,0,0),W=Ee}c.bindTexture(c.TEXTURE_2D,ne.texture),c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,W),ne.source.closest(".cd-deck-software-disc")&&!(W.width&W.width-1)&&!(W.height&W.height-1)?(c.generateMipmap(c.TEXTURE_2D),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR_MIPMAP_LINEAR)):c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),ge++,fe+=W.width*W.height*4,ne.revision=L(ne.source)};function oe(ne=!1){ne&&(q=null),ce=!0;const W=CM(i);at=W.filter(Ee=>Ee.classList.contains("cd-deck-volume-face"));const Me=new Map(Qe.map(Ee=>[Ee.source,Ee]));Qe=W.filter(Ee=>!Ee.classList.contains("cd-deck-volume-face")).map(Ee=>{const ye=Me.get(Ee);if(ye)return Me.delete(Ee),ne&&(ye.revision=null),ye;const Ne=c.createTexture();return c.bindTexture(c.TEXTURE_2D,Ne),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),{source:Ee,texture:Ne,revision:-1}});for(const Ee of Me.values())c.deleteTexture(Ee.texture)}function te(){const ne=at.filter(Me=>Me.width>1&&Me.height>1&&Me.style.display!=="none"&&Me.style.visibility!=="hidden");if(!ne.length){H=0,q=null;return}const W=ne.map(Me=>`${L(Me)}:${Me.style.transform}`).join("|");if(q!==W){const Me=c.getParameter(c.MAX_TEXTURE_SIZE),Ee=Number.isFinite(Me)?Me:4096,ye=[];let Ne=2,z=2,de=0,_e=1;for(const $ of ne)Ne+$.width+2>Ee&&(Ne=2,z+=de+4,de=0),ye.push({source:$,x:Ne,y:z}),Ne+=$.width+4,de=Math.max(de,$.height),_e=Math.max(_e,Ne-2);v.width=_e,v.height=z+de+2;const xe=v.getContext("2d"),ie=[];for(const{source:$,x:we,y:Xe}of ye){xe.drawImage($,we,Xe),xe.drawImage($,0,0,1,$.height,we-2,Xe,2,$.height),xe.drawImage($,$.width-1,0,1,$.height,we+$.width,Xe,2,$.height),xe.drawImage($,0,0,$.width,1,we,Xe-2,$.width,2),xe.drawImage($,0,$.height-1,$.width,1,we,Xe+$.height,$.width,2);for(const[qe,et]of[[0,0],[1,0],[0,1],[1,1]])xe.drawImage($,qe*($.width-1),et*($.height-1),1,1,we+(qe?$.width:-2),Xe+(et?$.height:-2),2,2);const nt=new DOMMatrix($.style.transform==="none"?void 0:$.style.transform);for(const[qe,et]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const it=nt.transformPoint({x:qe*$.width,y:et*$.height,z:0,w:1});ie.push(it.x,it.y,it.z,it.w,(we+qe*$.width)/v.width,1-(Xe+et*$.height)/v.height,$.classList.contains("is-panel")?5e-5:0)}}c.bindBuffer(c.ARRAY_BUFFER,y),c.bufferData(c.ARRAY_BUFFER,new Float32Array(ie),c.STATIC_DRAW),c.bindTexture(c.TEXTURE_2D,G),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,v),ge++,fe+=v.width*v.height*4,H=ie.length/7,q=W}}function be(){H&&(V(y,28,!0),c.uniformMatrix4fv(k,!1,C),c.uniform1f(se,0),c.uniform1f(me,0),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,G),c.enable(c.DEPTH_TEST),c.depthMask(!0),c.enable(c.CULL_FACE),c.frontFace(c.CW),c.cullFace(c.BACK),c.drawArrays(c.TRIANGLES,0,H),V(b,24))}function he(){const ne=i.clientWidth,W=i.clientHeight;if(!ne||!W){We=null;return}const Me=parseFloat(e.style.getPropertyValue("--cd-motion-origin-x"))||ne/2,Ee=parseFloat(e.style.getPropertyValue("--cd-motion-origin-y"))||W/2;let ye=Math.min(ne,(parseFloat(e.style.getPropertyValue("--cd-crop-width"))||ne)*1.3),Ne=Math.min(W,(parseFloat(e.style.getPropertyValue("--cd-crop-height"))||W)*1.3),z=Math.max(0,Math.min(ne-ye,Me-ye/2)),de=Math.max(0,Math.min(W-Ne,Ee-Ne/2));const _e=u?.();if(_e?.length){const Xe=`${ne}:${W}:${Me}:${Ee}:`+at.map(nt=>`${L(nt)}:${nt.style.transform}`).join("|");if(Ye!==Xe||X!==_e){Ye=Xe,X=_e;const nt=at.flatMap(Dt=>{const Lt=new DOMMatrix(Dt.style.transform==="none"?void 0:Dt.style.transform);return[[0,0],[Dt.width,0],[Dt.width,Dt.height],[0,Dt.height]].map(([ht,It])=>Lt.transformPoint({x:ht,y:It}))});let qe=1/0,et=1/0,it=-1/0,qt=-1/0;for(const Dt of _e){const Lt=new DOMMatrix().translate(Me,Ee).multiply(Dt).translate(-Me,-Ee);for(const ht of nt){const It=Lt.transformPoint(ht);It.w<=0||!Number.isFinite(It.x/It.w+It.y/It.w)||(qe=Math.min(qe,It.x/It.w),et=Math.min(et,It.y/It.w),it=Math.max(it,It.x/It.w),qt=Math.max(qt,It.y/It.w))}}const pn=Math.max(0,Math.floor(qe-12)),pi=Math.max(0,Math.floor(et-12));T=it>qe&&qt>et?{x:pn,y:pi,width:Math.min(ne,Math.ceil(it+12))-pn,height:Math.min(W,Math.ceil(qt+12))-pi}:null}T?.width>0&&T?.height>0&&(z=T.x,de=T.y,ye=T.width,Ne=T.height)}const xe=Math.min(a,Math.max(1.5,window.devicePixelRatio||1),Math.sqrt(15e5/(ye*Ne))),ie=Math.max(1,Math.round(ye*xe)),$=Math.max(1,Math.round(Ne*xe));(f.width!==ie||f.height!==$)&&(f.width=ie,f.height=$);const we=`${z}:${de}:${ye}:${Ne}`;Re!==we&&(Re=we,Object.assign(f.style,{left:`${z}px`,top:`${de}px`,width:`${ye}px`,height:`${Ne}px`,right:"auto",bottom:"auto"})),c.viewport(0,0,ie,$),c.uniform2f(N,ye,Ne),c.uniform2f(ae,z,de),te(),We={cropX:z,cropY:de,cropWidth:ye,cropHeight:Ne,originX:Me,originY:Ee,pixelsX:ie,pixelsY:$},ce=!1}function Ge(){if(!K||Pe||c.isContextLost())return;if(ce)try{he()}catch(et){x(et);return}if(!We)return;const{cropX:ne,cropY:W,cropWidth:Me,cropHeight:Ee,originX:ye,originY:Ne,pixelsX:z,pixelsY:de}=We,_e=l?.()||getComputedStyle(e).transform,xe=`${ye}:${Ne}:${_e}`;R!==xe&&(R=xe,ke=new DOMMatrix().translate(ye,Ne).multiply(new DOMMatrix(_e==="none"?void 0:_e)).translate(-ye,-Ne)),c.uniformMatrix4fv(O,!1,ke.toFloat32Array()),c.clearColor(0,0,0,0),c.clear(c.COLOR_BUFFER_BIT|c.DEPTH_BUFFER_BIT),be();let ie;const $=o?.(),we=Qe.find(et=>et.source.classList.contains("cd-deck-disc-reflection")),Xe=we?.source.closest(".cd-deck-software-disc"),nt=Xe&&Qe.find(et=>!et.source.classList.contains("cd-deck-disc-reflection")&&et.source.closest(".cd-deck-software-disc")===Xe),qe=nt&&we.source.width>1&&we.source.height>1&&we.source.style.display!=="none"&&we.source.style.visibility!=="hidden"&&nt.source.width>1&&nt.source.height>1&&nt.source.style.display!=="none"&&nt.source.style.visibility!=="hidden";c.disable(c.DEPTH_TEST),c.disable(c.CULL_FACE),c.depthMask(!1);for(const et of Qe){const it=et.source,qt=it.closest(".cd-deck-software-disc");if(it.width<2||it.height<2||it.style.display==="none"||it.style.visibility==="hidden"||qt?.style.visibility==="hidden"||qe&&et===we)continue;const pn=!!(qe&&et===nt&&qt),Dt=qt&&$||(qt||it).style.transform,Lt=qt?512:it.width,ht=qt?512:it.height,It=`${Dt}:${Lt}:${ht}`;It!==et.baseKey&&(et.baseKey=It,et.base=new DOMMatrix(Dt==="none"?void 0:Dt),et.scaled=et.base.scale(Lt,ht).toFloat32Array());let un=et.base,jn=et.scaled;if(qt){const gt=it.parentElement?.getAnimations?.().find(Pn=>Pn.id==="cd-disc-seat"&&Pn.playState==="running")?.effect?.getComputedTiming().progress;if(Number.isFinite(gt)){const Pn=gt<=.55?1.012-.014*gt/.55:.998+.002*(gt-.55)/.45;un=un.translate(Lt/2,ht/2).scale(Pn).translate(-Lt/2,-ht/2),jn=un.scale(Lt,ht).toFloat32Array()}const Jn=qt.querySelector?.(".cd-deck-disc-seat-light")?.getAnimations?.().find(Pn=>Pn.id==="cd-disc-seat-light"&&Pn.playState==="running")?.effect?.getComputedTiming().progress;c.uniform1f(Te,Number.isFinite(Jn)?(Jn<=.35?Jn/.35:(1-Jn)/.65)*.24:0)}else c.uniform1f(Te,0);if(qt&&!it.classList.contains("cd-deck-disc-reflection")){(!et.spin||et.spin.playState==="idle")&&(et.spin=it.getAnimations().find(jt=>jt.id==="cd-software-disc-spin"));const _t=it.getAnimations().find(jt=>jt.id==="cd-disc-spin-up"&&jt.playState==="running"),gt=rp(_t||et.spin);pn?c.uniform2f(ve,Math.cos(gt*Math.PI/180),Math.sin(gt*Math.PI/180)):(un=un.translate(Lt/2,ht/2).rotate(gt).translate(-Lt/2,-ht/2),jn=un.scale(Lt,ht).toFloat32Array())}if(qt&&(pn||it.classList.contains("cd-deck-disc-reflection"))&&(ie=[[0,0],[Lt,0],[Lt,ht],[0,ht]].map(([_t,gt])=>{const jt=ke.transformPoint(un.transformPoint({x:_t,y:gt}));return{x:jt.x/jt.w,y:jt.y/jt.w}})),c.uniformMatrix4fv(k,!1,jn),c.uniform1f(me,pn?1:0),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,et.texture),et.revision!==L(it))try{j(et)}catch(_t){x(_t);return}if(pn){if(c.activeTexture(c.TEXTURE1),c.bindTexture(c.TEXTURE_2D,we.texture),we.revision!==L(we.source))try{j(we)}catch(_t){x(_t);return}c.activeTexture(c.TEXTURE0)}const Yt=it.classList.contains("cd-deck-disc-reflection");c.uniform1f(se,Yt?2e-4:1e-4),c.drawArrays(c.TRIANGLES,0,6)}if(c.depthMask(!0),c.enable(c.DEPTH_TEST),ie&&h){const et=ie.map(it=>`${it.x}:${it.y}`).join("|");De!==et&&(De=et,h(ie))}!pe&&S&&K&&((_.width!==z||_.height!==de)&&(_.width=z,_.height=de),Object.assign(_.style,{left:`${ne}px`,top:`${W}px`,width:`${Me}px`,height:`${Ee}px`,right:"auto",bottom:"auto",display:"block"}),S.clearRect(0,0,z,de),S.drawImage(f,0,0),f.style.display="none"),Le++}function He(ne){if(ue=0,!pe||!K||Pe)return;if(!n()){pe=!1,Ge();return}const W=r();(!t||(s?tt.shouldRender(ne,W):Ke.shouldRender(ne,t,!1,W)))&&Ge(),pe&&K&&(ue=requestAnimationFrame(He))}return{refresh:oe,sync(ne,W){if(Ue||Pe)return;const Me=K!==!!ne;pe||tt.reset(),K=!!ne,pe=K&&(W==null?n():!!W),ce=!0,i.classList.toggle("has-gpu-volume",K),K?i.dataset.cdGpuVolume="true":delete i.dataset.cdGpuVolume,f.style.display=K?"block":"none",_.style.display="none",K&&(Me||!pe)&&Ge(),K&&pe&&!ue&&(ue=requestAnimationFrame(He)),(!K||!pe)&&ue&&(cancelAnimationFrame(ue),ue=0)},status:()=>({visible:K,running:pe,failed:Ue,draws:Le,uploads:ge,uploadedBytes:fe,width:f.width,height:f.height}),dispose(){Pe=!0,ue&&cancelAnimationFrame(ue);for(const ne of Qe)c.deleteTexture(ne.texture);v.width=v.height=0,c.deleteTexture(G),c.deleteBuffer(y),c.deleteBuffer(b),c.deleteProgram(M),c.deleteShader(p),c.deleteShader(E),_.width=_.height=0,_.remove(),i.classList.remove("has-gpu-volume"),f.remove(),c.getExtension("WEBGL_lose_context")?.loseContext(),delete i.dataset.cdGpuVolume}}}const DM=1024,LM=15e5;function IM(i,e,t=0){const[n,r,s]=i,[a,o,l]=e,u=[["front",[[n,o,l],[a,o,l],[a,r,l],[n,r,l]]],["back",[[a,o,s],[n,o,s],[n,r,s],[a,r,s]]],["left",[[n,o,s],[n,o,l],[n,r,l],[n,r,s]]],["right",[[a,o,l],[a,o,s],[a,r,s],[a,r,l]]],["top",[[n,o,s],[a,o,s],[a,o,l],[n,o,l]]],["bottom",[[n,r,l],[a,r,l],[a,r,s],[n,r,s]]]],h=Math.min(t,(a-n)/2,(o-r)/2);if(h>0){u.splice(2);const f=[[a-h,o-h,90,"right"],[a-h,r+h,0,"bottom"],[n+h,r+h,-90,"left"],[n+h,o-h,-180,"top"]].flatMap(([c,_,S,g],p)=>Array.from({length:9},(E,M)=>{const b=(S-M*90/8)*Math.PI/180;return{x:c+h*Math.cos(b),y:_+h*Math.sin(b),name:M===8?g:`corner-${p}-${M}`}}));f.forEach((c,_)=>{const S=f[(_+1)%f.length];u.push([c.name,[[c.x,c.y,s],[S.x,S.y,s],[S.x,S.y,l],[c.x,c.y,l]]])})}return u.map(([d,f])=>({name:d,corners:f.map(c=>new B(...c))}))}function sc(i,e,t,n,r=0){i.updateMatrixWorld(!0);const s=i.position.distanceTo(e),a=n/(2*Math.tan(i.fov*Math.PI/360)),o=a/s,l=e.clone().project(i),u=new st;u.elements[11]=-1/a;const h=r+(l.x+1)*t/2,d=(1-l.y)*n/2,f=new st().makeTranslation(h,d,0).multiply(new st().makeScale(o,-o,o)).multiply(new st().makeTranslation(0,0,s)).multiply(i.matrixWorldInverse);return{matrix:new st().makeTranslation(h,d,0).multiply(u).multiply(new st().makeTranslation(-h,-d,0)).multiply(f),viewMatrix:f,scale:o,lens:a,centerX:h,centerY:d}}function au(i,e,t,n){const r=e[1].clone().sub(e[0]).divideScalar(t),s=e[3].clone().sub(e[0]).divideScalar(n),a=s.clone().cross(r).normalize(),o=e[0];return i.clone().multiply(new st().set(r.x,s.x,a.x,o.x,r.y,s.y,a.y,o.y,r.z,s.z,a.z,o.z,0,0,0,1))}function UM(i,e){const t=new st;t.elements[11]=1/i.lens;const r=new st().makeTranslation(i.centerX,i.centerY,0).multiply(t).multiply(new st().makeTranslation(-i.centerX,-i.centerY,0)).multiply(e.matrix).multiply(i.viewMatrix.clone().invert());return new st().makeTranslation(-i.centerX,-i.centerY,0).multiply(r).multiply(new st().makeTranslation(i.centerX,i.centerY,0))}function ia(i){return`matrix3d(${i.elements.map(e=>Math.abs(e)<1e-12?0:e).join(",")})`}function NM(i,e,t,n,r=!1){const s=new At(n.x,n.y,0,1);if(r||s.applyMatrix4(t),Math.abs(s.w)<1e-10)return!1;const a=t.clone().multiply(e).invert(),o=new At(0,0,1,0).applyMatrix4(a),l=new At(s.x/s.w,s.y/s.w,0,1).applyMatrix4(a);return Math.abs(o.w)<1e-10||Math.abs(l.w)<1e-10?!1:(i.origin.set(o.x/o.w,o.y/o.w,o.z/o.w),i.direction.set(l.x/l.w,l.y/l.w,l.z/l.w).sub(i.origin).normalize(),[...i.origin.toArray(),...i.direction.toArray()].every(Number.isFinite))}function FM({parent:i,renderer:e,scene:t,faces:n,enabled:r,captureCamera:s,paintFace:a,onReady:o,beforeCapture:l,afterCapture:u}){const h=document.createElement("div");h.className="cd-deck-volume",h.setAttribute("aria-hidden","true"),h.style.display="none",i.append(h);const d=n.map(G=>{const C=document.createElement("canvas");return C.className=`cd-deck-volume-face is-${G.name}`,C.width=C.height=1,h.append(C),{...G,canvas:C}});let f=null,c=0,_=!1,S=!1,g=null,p=null,E=0,M=!1,b=0,P=0,A=null;function I(){if(f)for(const G of d)G.canvas.style.transform=ia(au(f,G.corners,G.canvas.width,G.canvas.height))}function y(){S||M||b||P||!g||g.key===p||!r()||(b=setTimeout(()=>{b=0,r()&&(typeof window.requestIdleCallback=="function"?P=window.requestIdleCallback(()=>{P=0,v()}):v())},60))}async function v(){if(S||M||!r()||!g||g.key===p)return;M=!0;const G=E,C=g,q=[];let H=null;try{for(const V of d){if(S||G!==E||!r())return;const O=V.corners[1].clone().sub(V.corners[0]),k=V.corners[3].clone().sub(V.corners[0]),N=O.length(),se=k.length(),ae=V.name==="back"?256:DM,me=Math.min(C.scale*Math.max(1.5,Math.min(window.devicePixelRatio||1,2)),ae/Math.max(N,se)),ve=document.createElement("canvas"),Te=V.name==="top"||V.name==="bottom"||V.name==="left"||V.name==="right"||V.name.startsWith("corner-")?.75:1;ve.width=Math.max(1,Math.ceil(N*me)),ve.height=Math.max(1,Math.ceil(se*me*Te));const Ke=Math.min(1.5,Math.sqrt(LM/(ve.width*ve.height))),tt=Math.ceil(ve.width*Ke),Qe=Math.ceil(ve.height*Ke);H=new ln(tt,Qe,{samples:Math.min(4,e.capabilities.maxSamples),colorSpace:on,internalFormat:"RGBA8"}),H.isXRRenderTarget=!0;const K=new Lo(-N/2,N/2,se/2,-se/2,.1,40),pe=V.corners[0].clone().add(V.corners[2]).multiplyScalar(.5),ue=k.clone().cross(O).normalize();K.position.copy(pe).addScaledVector(ue,15),K.up.copy(k).multiplyScalar(-1).normalize(),K.lookAt(pe),K.updateMatrixWorld(!0);const Le=e.getRenderTarget();let Pe;const Ue=new Uint8Array(tt*Qe*4);l?.();try{e.setRenderTarget(H),e.render(t,s?.(V)||K),Pe=e.readRenderTargetPixelsAsync(H,0,0,tt,Qe,Ue)}finally{e.setRenderTarget(Le),u?.()}if(await Pe,H.dispose(),H=null,S||G!==E||!r())return;const at=new ImageData(tt,Qe);Cd(Ue,at.data,tt,Qe);const We=document.createElement("canvas");We.width=tt,We.height=Qe,We.getContext("2d").putImageData(at,0,0);const ce=ve.getContext("2d");ce.imageSmoothingQuality="high",ce.drawImage(We,0,0,ve.width,ve.height),We.width=We.height=0,a?.(V,ce,ve.width,ve.height);const ge=ce.getImageData(0,0,ve.width,ve.height);Pd(ge.data,ve.width,ve.height,.5),ce.putImageData(ge,0,0),q.push(ve)}if(S||G!==E)return;d.forEach((V,O)=>{V.canvas.width=q[O].width,V.canvas.height=q[O].height,V.canvas.getContext("2d").drawImage(q[O],0,0)}),p=C.key,A=null,I(),o?.()}catch(V){if(S||G!==E||!r())return;A=V?.message||String(V??"CD surface capture failed"),p=C.key}finally{H?.dispose(),q.forEach(V=>{V.width=V.height=0}),M=!1,y()}}return{setView(G,C){c===C&&f?.equals(G)||(f=G,c=C,I())},refresh(G){const C=`${G}|${c.toFixed(4)}|${window.devicePixelRatio||1}`;g?.key!==C&&(g={key:C,scale:c},E++),y()},setVisible(G){return _=!!(G&&p&&!A),h.style.display=_?"block":"none",_},get visible(){return _},get matrix(){return f},status(){return{ready:!!(p&&!A),visible:_,preparing:M,pending:g?.key!==p,failure:A,faces:d.length,bytes:d.reduce((G,C)=>G+C.canvas.width*C.canvas.height*4,0)}},dispose(){S=!0,_=!1,E++,clearTimeout(b),P&&window.cancelIdleCallback?.(P);for(const{canvas:G}of d)G.width=G.height=0;h.remove()}}}function OM(i,e=[]){const t=new Set(e);i.traverse(n=>{t.has(n)||(n.updateMatrix(),n.matrixAutoUpdate=!1)}),i.updateMatrixWorld(!0)}function BM(i){return i?.isMeshPhysicalMaterial&&!i.transparent&&!i.map&&!i.normalMap&&!i.roughnessMap&&!i.metalnessMap&&!i.clearcoatMap&&!i.clearcoatNormalMap&&!i.clearcoatRoughnessMap&&!i.specularColorMap&&!i.specularIntensityMap&&i.ior===1.5&&i.specularIntensity===1&&i.specularColor.getHex()===16777215&&i.envMapIntensity===1&&i.opacity===1&&i.depthWrite&&i.depthTest&&i.colorWrite&&!i.polygonOffset&&!i.flatShading&&!i.iridescence&&!i.transmission&&!i.anisotropy&&!i.sheen&&!i.emissive.getHex()}function zM(i,e){const t=e[0].clone();t.color.set(16777215),t.roughness=t.metalness=t.bumpScale=1,t.vertexColors=!0,t.customProgramCacheKey=()=>"cd-surface-parameters-v1",t.onBeforeCompile=s=>{s.vertexShader=`attribute vec4 cdSurface;
      attribute float cdCoatRoughness;
      varying vec4 vCdSurface;
      varying float vCdCoatRoughness;
${s.vertexShader}`.replace("#include <color_vertex>",`#include <color_vertex>
vCdSurface = cdSurface; vCdCoatRoughness = cdCoatRoughness;`),s.fragmentShader=`varying vec4 vCdSurface;
      varying float vCdCoatRoughness;
${s.fragmentShader}`.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = vCdSurface.x;`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor = vCdSurface.y;`).replace("#include <bumpmap_pars_fragment>",ot.bumpmap_pars_fragment.replace("uniform float bumpScale;","").replaceAll("bumpScale *","vCdSurface.z *")).replace("#include <lights_physical_fragment>",ot.lights_physical_fragment.replace("material.clearcoat = clearcoat;","material.clearcoat = vCdSurface.w;").replace("material.clearcoatRoughness = clearcoatRoughness;","material.clearcoatRoughness = vCdCoatRoughness;"))};const n=i.attributes.position.count;i.setAttribute("color",new Gt(new Float32Array(n*3),3)),i.setAttribute("cdSurface",new Gt(new Float32Array(n*4),4)),i.setAttribute("cdCoatRoughness",new Gt(new Float32Array(n),1));const r={geometry:i,material:t,sources:e};return Dd(r),r}function Dd({geometry:i,material:e,sources:t}){const n=i.attributes.color,r=i.attributes.cdSurface,s=i.attributes.cdCoatRoughness,a=i.attributes.cdSurfaceIndex.array,o=Math.max(...t.map(l=>l.clearcoat));!!e.clearcoat!=!!o&&(e.needsUpdate=!0),e.clearcoat=o;for(let l=0;l<a.length;l++){const u=t[a[l]];n.setXYZ(l,u.color.r,u.color.g,u.color.b),r.setXYZW(l,u.roughness,u.metalness,u.bumpScale,u.clearcoat),s.setX(l,u.clearcoatRoughness)}n.needsUpdate=r.needsUpdate=s.needsUpdate=!0}function kM(i,{budget:e=8,now:t=()=>performance.now(),requestFrame:n=a=>requestAnimationFrame(a),cancelFrame:r=a=>cancelAnimationFrame(a),yieldTask:s=()=>typeof globalThis.scheduler?.yield=="function"?globalThis.scheduler.yield():new Promise(a=>setTimeout(a,0))}={}){let a=t();const o=[],l=()=>{if(i?.aborted)throw new DOMException("CD player loading was cancelled","AbortError")};return{check:l,onCleanup(u){o.push(u)},async checkpoint(u=!1){l(),(u||t()-a>=e)&&(await s(),l(),a=t())},async waitForGpu(u){l();const h=u.getContext();if(h.isContextLost())throw new Error("CD player WebGL context was lost during loading");const d=h.fenceSync(h.SYNC_GPU_COMMANDS_COMPLETE,0);if(d)try{for(h.flush();!h.isContextLost();){l();const f=h.clientWaitSync(d,0,0);if(f===h.ALREADY_SIGNALED||f===h.CONDITION_SATISFIED)return;if(f===h.WAIT_FAILED)throw new Error("CD player GPU preparation failed");await new Promise(c=>setTimeout(c,10))}throw new Error("CD player WebGL context was lost during loading")}finally{h.deleteSync(d)}},complete(){l(),o.length=0},async waitForPaint(){for(let u=0;u<2;u++)l(),await new Promise((h,d)=>{let f;const c=()=>{r(f),i.removeEventListener("abort",c),d(new DOMException("CD player loading was cancelled","AbortError"))};i?.addEventListener("abort",c,{once:!0}),f=n(()=>{i?.removeEventListener("abort",c),h()})});l()},dispose(){for(const u of o.reverse())try{u()}catch{}o.length=0}}}const ui=Math.PI*2,uo=2.1,ci=2.065,ho=.27,fo=-.245,gs=2.225,VM={theta:Math.PI/18,phi:Math.PI/2},If={theta:0,phi:Math.PI/2},po=2.73,hr=.81,ac=60,Js=1,mo=2,go=.85,GM=1024,HM=4,WM=12,_o=0,XM=420,qM=ui/.4,oc=14,YM={next:{theta:.28,roll:-.065,zoom:0},previous:{theta:-.28,roll:.065,zoom:0},shuffle:{theta:-.18,roll:.12,zoom:.04},repeat:{theta:.18,roll:-.12,zoom:.04},volume:{roll:.06,zoom:.035},seek:{theta:-.12,phi:-.06,zoom:.035}},Fn=(i,e,t)=>Math.min(t,Math.max(e,i));function _s(i,e,t){const n=new cd,r=-i/2,s=-e/2;return n.moveTo(r+t,s),n.lineTo(r+i-t,s),n.quadraticCurveTo(r+i,s,r+i,s+t),n.lineTo(r+i,s+e-t),n.quadraticCurveTo(r+i,s+e,r+i-t,s+e),n.lineTo(r+t,s+e),n.quadraticCurveTo(r,s+e,r,s+e-t),n.lineTo(r,s+t),n.quadraticCurveTo(r,s,r+t,s),n}function Ai(i,e,t){const n=document.createElement("canvas");return n.width=i,n.height=e,t?.(n.getContext("2d"),i,e),n}function $M(){return Ai(512,256,(i,e,t)=>{const n=i.createImageData(e,t);let r=9273;const s=()=>(r=Math.imul(r,1664525)+1013904223>>>0,r/4294967296);for(let a=0;a<t;a++){const o=s()*12;for(let l=0;l<e;l++){const u=(a*e+l)*4,h=170+o*1.5+s()*4;n.data[u]=n.data[u+1]=n.data[u+2]=h,n.data[u+3]=255}}i.putImageData(n,0,0)})}function ZM(){return Ai(512,512,i=>{i.fillStyle="#bdbdbd",i.fillRect(0,0,512,512);for(let e=28;e<257;e+=.8)i.beginPath(),i.arc(256,256,e,0,ui),i.strokeStyle=e%3<1?"#c1c1c1":"#bababa",i.lineWidth=.3,i.stroke()})}function Uf(i,e,t,n="#ffffff"){i.strokeStyle=n,i.fillStyle=n,i.lineWidth=t*.065,i.lineCap="round",i.lineJoin="round";const r=s=>{i.beginPath(),s.forEach(([a,o],l)=>l?i.lineTo(a*t,o*t):i.moveTo(a*t,o*t)),i.stroke()};e==="play"?(i.beginPath(),i.moveTo(t*.38,t*.27),i.lineTo(t*.73,t*.5),i.lineTo(t*.38,t*.73),i.closePath(),i.fill()):e==="pause"?(i.fillRect(t*.32,t*.28,t*.12,t*.44),i.fillRect(t*.56,t*.28,t*.12,t*.44)):e==="previous"||e==="next"?(i.save(),e==="previous"&&(i.translate(t,0),i.scale(-1,1)),i.beginPath(),i.moveTo(t*.28,t*.28),i.lineTo(t*.6,t*.5),i.lineTo(t*.28,t*.72),i.closePath(),i.fill(),i.fillRect(t*.66,t*.28,t*.065,t*.44),i.restore()):e==="shuffle"?(r([[.23,.3],[.35,.3],[.65,.7],[.79,.7]]),r([[.23,.7],[.35,.7],[.65,.3],[.79,.3]]),r([[.68,.2],[.79,.3],[.68,.4]]),r([[.68,.6],[.79,.7],[.68,.8]])):e==="repeat"&&(r([[.25,.45],[.25,.29],[.73,.29],[.81,.38]]),r([[.7,.2],[.81,.38],[.65,.4]]),r([[.75,.55],[.75,.71],[.27,.71],[.19,.62]]),r([[.3,.8],[.19,.62],[.35,.6]]))}async function ty(i,e={}){const t=kM(e.signal);try{const n=await KM(i,e,t);return t.complete(),n}catch(n){throw t.dispose(),n}}async function KM(i,{onError:e,onFirstFrame:t,softwareRendering:n=!1,onDiscOverlayChange:r,onFramingChange:s,onAction:a,onDiscChange:o,playbackElement:l,mapPointer:u,presentation:h="default",appearance:d=Na,signal:f}={},c){let _=!0,S=!1,g=!1,p=!1;const E=i.style.cssText;c.onCleanup(()=>{S=!0,i.style.cssText=E}),await c.checkpoint(!0);const M=h!=="setup"||n,b=l?.parentElement||i.parentElement,P=h==="mobile",A=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4,I=(m=!1)=>uM({stageWidth:b.clientWidth,height:b.clientHeight,mobile:P,cachedRendering:M,powerSave:m,constrainedDevice:A,devicePixelRatio:window.devicePixelRatio||1}),y=I();y&&(i.width=y.pixelWidth,i.height=y.pixelHeight);const v=new iM({canvas:i,alpha:!0,antialias:M,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"});c.onCleanup(()=>{v.dispose(),v.forceContextLoss()}),wf(v,y),v.setClearColor(0,0),v.outputColorSpace=on,v.toneMapping=lu,v.toneMappingExposure=.95,v.shadowMap.enabled=!0,v.shadowMap.type=ra,v.shadowMap.autoUpdate=!1,v.shadowMap.needsUpdate=!0;const G=new Set;c.onCleanup(()=>G.forEach(m=>m.dispose()));const C=m=>(G.add(m),m);await c.checkpoint();let q=null,H=null,V=null,O=null,k=null,N=null,se=null,ae=l,me=null;c.onCleanup(()=>{O?.dispose(),k?.dispose(),N?.dispose(),se?.dispose(),me?.remove(),l?.classList.remove("has-crop","has-volume","is-live-disc")});let ve,Te="",Ke;if(M&&!n&&h!=="setup"){me=document.createElement("span"),me.className="cd-deck-gpu-projection",i.parentElement.append(me);try{se=PM({parent:i.parentElement,motionElement:me,frameRate:ac,refreshAligned:!0,pixelRatioCap:2,isInteracting:()=>{const m=k?.status();return!!(m?.skipping||m?.aligning||m?.seating||m?.carousel||tl())},isAnimating:()=>{const m=k?.status();return m?.running||m?.skipping||m?.aligning||m?.seating||m?.carousel?!0:(xt.audibleTrackId===xt.currentTrack?.id||xt.currentTime>0)&&mn.isAnimating()},getDiscTransform:()=>ve,getMotionTransform:()=>k?.transform(),getMotionEnvelope:()=>{const m=parseFloat(l.style.getPropertyValue("--cd-camera-lens"))||1100,D=[m,ue,Le,W.fov,...W.position.toArray(),R.offsetLeft].join(":");if(Te!==D){Te=D;const F=[-kn,0,kn].map(U=>new DOMMatrix(Ju(U)));Ke=Eo(m).flatMap(({transform:U})=>F.map(Y=>new DOMMatrix(U).multiply(Y)))}return Ke},onFailure:()=>{ae=l,k?.setElement(l),me?.remove(),me=null,se?.dispose(),se=null},onDiscProjection:m=>{const D=pl(m,512),F=i.parentElement.querySelector(".cd-mobile-disc-control");F&&(F.style.transform=D);const U=i.parentElement.querySelector(".cd-deck-playback");if(!U)return;const Y=new DOMMatrix(D).transformPoint({x:256,y:256});U.style.setProperty("--cd-playback-x",`${Y.x/Y.w}px`),U.style.setProperty("--cd-playback-y",`${Y.y/Y.w}px`),U.style.setProperty("--cd-playback-z","2px"),U.style.setProperty("--cd-disc-projection",D)}})}catch{se=null}se?ae=me:(me.remove(),me=null)}let tt=0,Qe="",K=null,pe=null,ue=0,Le=0,Pe=0,Ue=0,at=!1,We=!1,ce=null,ge=!1,fe=!1,Re=0;const R=document.createElement("canvas");c.onCleanup(()=>R.remove());const ke=R?.getContext("2d",{alpha:!0});R&&(R.className="cd-deck-canvas cd-deck-frame is-ready",R.setAttribute("aria-hidden","true"),Object.assign(R.style,{position:"absolute",left:"0",top:"0",pointerEvents:"none"}),i.before(R),i.style.position="absolute");const De=new Hs,Ye=new On,X=M?null:C(new Tn({uniforms:{frameMap:{value:null},frameRegion:{value:new At},frameSize:{value:new Ae},smoothMotion:{value:!1}},vertexShader:"varying vec2 frameUv; void main() { frameUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:`uniform sampler2D frameMap;
      uniform vec4 frameRegion;
      uniform vec2 frameSize;
      uniform bool smoothMotion;
      varying vec2 frameUv;
      float edgeLuma(vec4 color) {
        return max(dot(color.rgb, vec3(0.299, 0.587, 0.114)), color.a * 0.25);
      }
      vec4 antialiasFrame(vec2 uv) {
        vec2 pixel = 1.0 / frameSize;
        vec4 center = texture2D(frameMap, uv);
        float nw = edgeLuma(texture2D(frameMap, uv + vec2(-1.0, -1.0) * pixel));
        float ne = edgeLuma(texture2D(frameMap, uv + vec2(1.0, -1.0) * pixel));
        float sw = edgeLuma(texture2D(frameMap, uv + vec2(-1.0, 1.0) * pixel));
        float se = edgeLuma(texture2D(frameMap, uv + vec2(1.0, 1.0) * pixel));
        float m = edgeLuma(center);
        float low = min(m, min(min(nw, ne), min(sw, se)));
        float high = max(m, max(max(nw, ne), max(sw, se)));
        if (high - low < max(0.0312, high * 0.125)) return center;
        vec2 direction = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
        float reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
        direction = clamp(direction / (min(abs(direction.x), abs(direction.y)) + reduce), -8.0, 8.0) * pixel;
        vec4 a = 0.5 * (texture2D(frameMap, uv - direction / 6.0) + texture2D(frameMap, uv + direction / 6.0));
        vec4 b = a * 0.5 + 0.25 * (texture2D(frameMap, uv - direction * 0.5) + texture2D(frameMap, uv + direction * 0.5));
        float lumaB = edgeLuma(b);
        return lumaB < low || lumaB > high ? a : b;
      }
      void main() {
        vec2 uv = (frameRegion.xy + frameUv * frameRegion.zw) / frameSize;
        gl_FragColor = smoothMotion ? antialiasFrame(uv) : texture2D(frameMap, uv);
      }`,depthTest:!1,depthWrite:!1,toneMapped:!1}));if(X){const m=new vn(C(new $n(2,2)),X);m.frustumCulled=!1,De.add(m)}function T(){if(M)return;const m=Pe,D=Ue;if(H?.width===m&&H?.height===D)return;ce=null,K=null;for(const Y of[H,q,V])Y&&(G.delete(Y),Y.dispose());const F=new As(m,D,Ts);F.format=gr;const U={depthTexture:F,stencilBuffer:!0,colorSpace:on,internalFormat:"RGBA8"};q=C(new ln(m,D,{...U,samples:Math.min(4,v.capabilities.maxSamples)})),H=C(new ln(m,D,U)),V=C(new ln(Math.ceil(Math.min(m,D*1.1)*go),Math.ceil(D*go),{colorSpace:on,internalFormat:"RGBA8"})),q.isXRRenderTarget=H.isXRRenderTarget=!0,V.isXRRenderTarget=!0,v.initRenderTarget(q),v.initRenderTarget(H),v.initRenderTarget(V),X.uniforms.frameMap.value=H.texture,X.uniforms.frameSize.value.set(m,D)}function x(m,D,F,U,Y={x:m,y:D,width:F,height:U}){const Q=v.getPixelRatio();v.setRenderTarget(null),v.setViewport(m/Q,D/Q,(F+1e-4)/Q,(U+1e-4)/Q),v.setScissor(m/Q,D/Q,(F+1e-4)/Q,(U+1e-4)/Q),v.setScissorTest(!0),X.uniforms.frameRegion.value.set(Y.x,Y.y,Y.width,Y.height),v.render(De,Ye),v.setScissorTest(!1)}function L(m){const D=v.getPixelRatio();return{x:Math.round(m.x*D),y:Math.round(m.y*D),width:Math.round(m.width*D),height:Math.round(m.height*D)}}function j(m={x:0,y:0,width:Pe,height:Ue}){const D=v.getPixelRatio();X.uniforms.smoothMotion.value=!1,X.uniforms.frameMap.value=q.texture,X.uniforms.frameRegion.value.set(m.x,m.y,m.width,m.height),X.uniforms.frameSize.value.set(Pe,Ue),v.setRenderTarget(H),v.setViewport(m.x/D,m.y/D,m.width/D,m.height/D),v.setScissor(m.x/D,m.y/D,m.width/D,m.height/D),v.setScissorTest(!0),v.autoClear=!1;try{v.render(De,Ye)}finally{v.autoClear=!0,v.setScissorTest(!1),v.setViewport(0,0,Pe/D,Ue/D)}}function oe(m,D,F){if(m&&F){X.uniforms.smoothMotion.value=!0,X.uniforms.frameMap.value=V.texture,X.uniforms.frameSize.value.set(V.width,V.height),x(K.x,K.y,K.width,K.height,pe),R.style.visibility="hidden",Object.assign(i.style,{left:"0",top:"0",width:`${ue}px`,height:`${Le}px`,display:"block",clipPath:te(K)}),We=!0;return}if(X.uniforms.smoothMotion.value=!1,X.uniforms.frameMap.value=H.texture,X.uniforms.frameSize.value.set(Pe,Ue),K=null,R.style.visibility="",We=!1,m){x(0,0,Pe,Ue),ke.clearRect(0,0,Pe,Ue),ke.drawImage(i,0,0),at=!1,i.style.display="none";return}if(!D&&!at)return;const U=L(Nt),Y=Ue-U.y-U.height;x(U.x,U.y,U.width,U.height),at||(ke.clearRect(U.x+2,Y+2,Math.max(0,U.width-2*2),Math.max(0,U.height-2*2)),at=!0),Object.assign(i.style,{left:"0",top:"0",width:`${ue}px`,height:`${Le}px`,clipPath:te(U),display:"block"})}function te(m){return`inset(${(Ue-m.y-m.height)/Ue*100}% ${(Pe-m.x-m.width)/Pe*100}% ${m.y/Ue*100}% ${m.x/Pe*100}%)`}const be=(m,D=!1)=>{const F=C(new mm(m));return D&&(F.colorSpace=on),F.anisotropy=M?1:Math.min(4,v.capabilities.getMaxAnisotropy()),F},he=new Hs;await c.checkpoint();const Ge=getComputedStyle(i);let He=Ge.getPropertyValue("--brand-accent").trim()||"#C4B0F0";const ne=Ge.getPropertyValue("--brand-accent-hover").trim()||"#D6C6F5",W=new On(34,1,.1,60),Me=W.clone(),Ee=P?W.clone():null,ye={theta:0,phi:0,roll:0,zoom:0,lift:0},Ne=new B(0,po,0),z=M||h==="setup"?If:VM,de={...z};let _e=!1;const xe={...de},ie=new Yn;he.add(ie),he.environment=C(await pM(f)),he.environmentIntensity=1,await c.checkpoint(),he.add(new r0("#f1f3f5","#24262a",.6));const $=new $l("#fffaf2",1.35);$.position.set(-4,7,6.5),$.target.position.copy(Ne),$.castShadow=!0,$.shadow.mapSize.set(512,512),Object.assign($.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:18}),$.shadow.normalBias=.018,$.shadow.bias=-3e-4,$.shadow.radius=4,he.add($,$.target);const we=new $l("#e9eef5",.6);we.position.set(4,3.5,5),we.target.position.copy(Ne),he.add(we,we.target);const Xe=new $l("#e2e8ef",.75);Xe.position.set(4.5,5.5,-3),Xe.target.position.copy(Ne),he.add(Xe,Xe.target);const nt=be($M());await c.checkpoint(),nt.wrapS=nt.wrapT=To,nt.repeat.set(3,3);const qe=m=>C(new n0(m)),et=qe({color:"#3b444d",metalness:.88,roughness:.38,bumpMap:nt,bumpScale:.0017}),it=qe({color:"#a1adb7",metalness:.96,roughness:.3}),qt=qe({color:"#59636d",metalness:.86,roughness:.38,bumpMap:nt,bumpScale:.0015}),pn=qe({color:"#48525b",metalness:.88,roughness:.36,bumpMap:nt,bumpScale:.0012}),pi=qe({color:"#12161a",metalness:.08,roughness:.49}),Dt=qe({color:"#080b0d",roughness:.9}),Lt=qe({color:"#cbd5dd",metalness:1,roughness:.19}),ht=qe({color:"#38434b",metalness:.85,roughness:.32}),It=qe({color:"#3d454d",metalness:.86,roughness:.25,bumpMap:nt,bumpScale:.0014}),un=qe({color:He,metalness:.18,roughness:.42,emissive:He,emissiveIntensity:.2}),jn=qe({color:ne,metalness:.18,roughness:.42,emissive:ne,emissiveIntensity:.28}),Yt=(m,D,F=[0,0,0],U=ie,Y=!0)=>{C(m);const Q=new vn(m,D);return Q.position.set(...F),Q.castShadow=Q.receiveShadow=Y,U.add(Q),Q},_t=(m,D,F,U=ie,Y=.035)=>Yt(new Eu(...m,M&&Math.min(...m)<.1?1:3,Math.min(Y,Math.min(...m)/3)),F,D,U),gt=(m,D,F,U,Y=ie,Q=64)=>Yt(new sa(m,m,D,Q),U,F,Y),jt=(m,D,F,U,Y=ie)=>{const Q=Yt(new ca(m,D,160),U,[0,F,0],Y);return Q.rotation.x=-Math.PI/2,Q},Jn=[];c.onCleanup(()=>{for(const m of Jn)m.onload=null});const Pn=(m,D,F,{background:U,padding:Y=0}={})=>{const Q=Ai(D,F,ze=>{U&&(ze.fillStyle=U,ze.fillRect(0,0,D,F))}),Ce=be(Q,!0),le=new Image;return Jn.push(le),le.onload=()=>{S||(Q.getContext("2d").drawImage(le,Y,Y,D-Y*2,F-Y*2),Ce.needsUpdate=!0,tt++,Ct())},le.src=m,C(new fr({map:Ce,transparent:!U,depthWrite:!!U,toneMapped:!1}))},No=Pn(_h,256,256),Fo=Pn(np,512,200),Oo=Pn(_h,128,128,{background:"#242a2e",padding:16}),xa=(m,D,F,U,Y=ie)=>{const Q=Yt(new $n(D,F),m,U,Y,!1);return Q.userData.ignoreHit=!0,Q},Gr=(m,D,F,U,{top:Y=!1,color:Q="#c7cdd0",font:Ce="500",size:le=30}={},ze=ie)=>{const Je=Ai(512,128,Ht=>{Ht.font=`${Ce} ${Math.min(108,Math.max(80,le))}px Arial, sans-serif`,Ht.fillStyle=Q,Ht.textAlign="center",Ht.textBaseline="middle",Ht.fillText(m,256,64,480)}),mt=C(new fr({map:be(Je,!0),transparent:!0,depthWrite:!1,toneMapped:!0,polygonOffset:!0,polygonOffsetFactor:-1})),Pt=Yt(new $n(D,F),mt,U,ze,!1);return Y&&(Pt.rotation.x=-Math.PI/2),Pt.userData.ignoreHit=!0,Pt};_t([4.8,.47,5.25],[0,.34,0],et,ie,.1),_t([4.75,.025,5.2],[0,.113,0],ht,ie,.05);for(const m of[-1,1]){_t([.012,.014,5.04],[m*2.402,.47,0],ht);for(let D=0;D<15;D++)_t([.012,.165,.06],[m*2.403,.325,-1.63+D*.21],pi,ie,.006),_t([.014,.006,.06],[m*2.405,.408,-1.63+D*.21],it,ie,.002),await c.checkpoint()}const w=_s(4.8,5.25,.12),Z=new la;Z.absarc(0,-fo,gs+.01,0,ui,!0),w.holes.push(Z);const re=Yt(new Po(w,{depth:.12,steps:1,bevelEnabled:!0,bevelSegments:3,bevelSize:.016,bevelThickness:.014,curveSegments:48}),qt,[0,.575,0]);re.rotation.x=-Math.PI/2,await c.checkpoint();const J=new Yn;J.position.z=fo,ie.add(J),gt(gs-.012,.025,[0,.57,0],pi,J),jt(gs-.08,gs-.01,.588,ht,J),jt(gs-.12,gs-.075,.593,Dt,J);const ee=be(Ai(1024,1024,m=>{m.clearRect(0,0,1024,1024);for(const U of[426,438,462,474])m.beginPath(),m.arc(512,512,U,0,ui),m.strokeStyle=U%4?"#0a0c0ebb":"#63707855",m.lineWidth=U===438?5:2,m.stroke();for(let U=0;U<24;U++){const Y=U*ui/24;m.save(),m.translate(512,512),m.rotate(Y),m.fillStyle="#090c0f99",m.fillRect(355,-3,76,6),m.fillStyle="#89959c33",m.fillRect(355,-4,76,1),m.restore()}for(const U of[.55,2.6,4.25,5.5]){const Y=512+Math.cos(U)*394,Q=512+Math.sin(U)*394;m.beginPath(),m.arc(Y,Q,12,0,ui),m.fillStyle="#090b0e",m.fill(),m.beginPath(),m.arc(Y,Q,7,0,ui),m.fillStyle="#6f777d",m.fill(),m.strokeStyle="#171b20",m.lineWidth=2,m.beginPath(),m.moveTo(Y-4,Q),m.lineTo(Y+4,Q),m.moveTo(Y,Q-4),m.lineTo(Y,Q+4),m.stroke()}m.font="16px Arial",m.fillStyle="#8c969d99",m.fillText("OPTICAL DISC SYSTEM",340,800),m.font="11px Arial",m.fillStyle="#727c8488",m.fillText("PRECISION TRANSPORT / DIGITAL AUDIO",340,823)}),!0),Fe=Yt(new $n(4.42,4.42),C(new fr({map:ee,transparent:!0,depthWrite:!1,toneMapped:!0})),[0,.588,0],J,!1);Fe.rotation.x=-Math.PI/2,await c.checkpoint();const Ve=qe({color:"#22262a",metalness:.15,roughness:.48}),Oe=qe({color:"#454b50",metalness:.6,roughness:.36}),Ie=new Yn;Ie.position.set(.88,0,-.38),Ie.rotation.y=.38,J.add(Ie),_t([2.08,.024,.68],[0,.593,0],Oe,Ie,.06),_t([2.02,.019,.6],[0,.608,0],Ve,Ie,.045);for(const m of[-.235,.235])_t([1.74,.012,.018],[.03,.603,m],ht,Ie,.004);gt(.13,.012,[.2,.607,0],ht,Ie),gt(.086,.008,[.2,.612,0],Lt,Ie),gt(.061,.006,[.2,.617,0],qe({color:"#283750",metalness:.65,roughness:.12}),Ie),_t([.44,.013,.3],[.2,.605,0],ht,Ie,.025);for(const m of[-.19,.19]){const D=gt(.012,1.6,[.02,.61,m],Lt,Ie,16);D.rotation.z=Math.PI/2;for(const F of[-.75,.79])_t([.09,.028,.07],[F,.597,m],pi,Ie,.012)}const je=qe({color:"#775131",metalness:.4,roughness:.48});_t([.57,.005,.1],[.59,.613,.09],je,Ie,.005);for(let m=0;m<6;m++)_t([.49,.002,.003],[.59,.617,.05+m*.014],it,Ie,5e-4);for(const m of[-.89,.89])for(const D of[-.25,.25])gt(.026,.005,[m,.618,D],it,Ie,16),_t([.026,.002,.005],[m,.622,D],Dt,Ie,.001);Gr("BOLT / OPTICAL TRANSPORT",.94,.06,[.04,.619,-.16],{top:!0,color:"#969b9f"},Ie),Gr("CLASS 1 LASER",.52,.045,[.58,.619,.16],{top:!0,color:"#737b80"},Ie),gt(.36,.034,[0,.597,0],Ve,J),jt(.27,.35,.616,ht,J);for(const m of[-1.85,1.85])for(const D of[-2.08,2.08])gt(.19,.105,[m,.062,D],Dt),gt(.2,.035,[m,.105,D],ht);const Ze=new Yn;await c.checkpoint(),Ze.position.set(0,.619,fo),Ze.userData.action="seek",ie.add(Ze);const ct=qe({color:"#dae2e8",metalness:.95,roughness:.23,iridescence:.8,iridescenceIOR:1.36,iridescenceThicknessRange:[180,420],anisotropy:.75,bumpMap:be(ZM()),bumpScale:25e-5,side:Bn});{const m=C(new fr({color:"#c7ced3",colorWrite:M,side:Bn}));jt(.24,uo+.002,.006,m,Ze);const D=[new sa(uo,uo,.009,160,1,!0)];for(const[U,Y,Q]of[[.24,ho+.002,.0045],[.24,ho+.002,.006],[ci-.002,uo+.002,.006]]){const Ce=new ca(U,Y,160);Ce.rotateX(-Math.PI/2).translate(0,Q,0),D.push(Ce)}const F=Ed(D);D.forEach(U=>U.dispose()),Yt(F,ct,[0,0,0],Ze)}const Se=qe({color:"#f7f7f4",metalness:.08,roughness:.4,clearcoat:.65,clearcoatRoughness:.3,side:Bn,depthWrite:!1}),St=new ca(ho,ci,160),Ut=St.attributes.position,zt=St.attributes.uv,bt=ci*2;for(let m=0;m<Ut.count;m++)zt.setXY(m,Ut.getX(m)/bt+.5,Ut.getY(m)/bt+.5);const Et=Yt(St,Se,[0,.008,0],Ze);Et.rotation.x=-Math.PI/2,Et.renderOrder=1,M&&(Et.visible=!1),jt(.248,.27,.011,Lt,Ze),jt(ci-.002,ci+.002,.012,Lt,Ze),Yt(new Do([[.229,.629],[.241,.633],[.244,.637],[.239,.648],[.233,.655],[.229,.659]].map(([m,D])=>new Ae(m,D)),64),ht,[0,0,0],J),Yt(new Do([[.229,.655],[.235,.658],[.232,.662],[.225,.666],[.216,.668]].map(([m,D])=>new Ae(m,D)),64),Lt,[0,0,0],J);const $e=gt(.216,.012,[0,.668,0],[ht,Oo,ht],J);$e.userData.spindleCrown=!0,$e.rotation.y=Math.PI/2;const en=4.92,ft=5.37,Mn=4.58,An=4.52,Qn=-.245,Tt=new Yn;await c.checkpoint(),Tt.position.set(0,.782,-ft/2),Tt.rotation.x=_o,Tt.userData.moving=!0,Tt.userData.lid=!0,ie.add(Tt);const Mt=(m,D,F,U,Y=0)=>{const Q=Yt(new Po(m,{depth:D,steps:1,bevelEnabled:F===pn,bevelSegments:2,bevelSize:.008,bevelThickness:.008,curveSegments:16}),F,[0,U,ft/2+Y],Tt);return Q.rotation.x=-Math.PI/2,Q.castShadow=!1,Q.userData.ignoreHit=!0,Q},Zt=(m,D,F,U)=>{const Y=_s(m,D,F);return Y.holes.push(new la(_s(m-U*2,D-U*2,F-U).getPoints(16).reverse())),Y},ei=_s(en,ft,.18),Kt=(m,D,F,U)=>{const Y=_s(m,D,F).getPoints(16);for(const Q of Y)Q.y-=U;ei.holes.push(new la(Y.reverse()))};Kt(Mn,An,.125,Qn),Kt(4.67,.505,.045,2.3475),Mt(ei,.042,pn,-.036),await c.checkpoint(),Mt(Zt(en,ft,.18,.055),.17,pn,-.164),await c.checkpoint(),Mt(Zt(en-.025,ft-.025,.168,.014),.003,it,.013),await c.checkpoint();for(const m of[-2.375,2.375])for(const D of[.15,ft-.15])gt(.029,.004,[m,.011,D],ht,Tt,16),gt(.02,.004,[m,.014,D],it,Tt,16),_t([.024,.002,.004],[m,.017,D],Dt,Tt,.001);for(let m=0;m<12;m++){const D=-1.155+m*.21;_t([.058,.004,.13],[D,.018,.115],pi,Tt,.006),_t([.006,.005,.13],[D+.035,.019,.115],it,Tt,.002),await c.checkpoint()}const Vn=qe({color:"#c4cfd8",metalness:0,roughness:.12,clearcoat:.7,clearcoatRoughness:.12,envMapIntensity:.55,transparent:!0,opacity:.115,depthWrite:!1});Mt(_s(Mn,An,.125),.028,Vn,-.028,Qn),await c.checkpoint();const Ui=C(new fr({color:"#22282e",transparent:!0,opacity:.55,depthWrite:!1}));Mt(Zt(Mn+.024,An+.024,.137,.012),.003,Ui,.008,Qn),await c.checkpoint();for(const m of[-1.43,1.43]){const D=gt(.044,.36,[m,.751,-2.635],ht);D.rotation.z=Math.PI/2,_t([.28,.018,.12],[m,.736,-2.625],et)}const va=ie.children.length;_t([4.63,.445,.066],[0,.35,2.244],It,ie,.035),xa(Fo,.86,.334,[0,.354,2.319]);const ti={};for(const[m,D,F,U]of[["play",.63,.361,.119],["previous",1.025,.441,.074],["next",1.32,.441,.074],["shuffle",1.025,.252,.062],["repeat",1.32,.252,.062]]){const Y=new Yn;Y.position.set(D,F,2.315),Y.userData.action=m,ie.add(Y);const Q=gt(U+.012,.026,[0,0,-.014],Dt,Y,48);Q.rotation.x=Math.PI/2;const Ce=gt(U,.041,[0,0,0],un,Y,48);Ce.rotation.x=Math.PI/2;const le=Ai(128,128,mt=>Uf(mt,m,128)),ze=be(le,!0),Je=Yt(new $n(U*1.5,U*1.5),C(new fr({map:ze,transparent:!0,depthWrite:!1})),[0,0,.022],Y,!1);ti[m]={group:Y,face:Ce,collar:Q,radius:U,icon:Je,restPosition:Y.position.clone(),iconCanvas:le,iconMap:ze,selected:!1,kind:m},await c.checkpoint()}const mi=new Yn;mi.position.set(1.851,.363,2.329),mi.userData.action="volume",ie.add(mi);const Ld=gt(.202,.056,[0,0,-.02],Dt,mi,80);Ld.rotation.x=Math.PI/2;const Id=gt(.188,.121,[0,0,.032],ht,mi,96);Id.rotation.x=Math.PI/2;const gi=new Gl(C(new Vr(.007,.014,.084)),it,72),Ma=new cn;for(let m=0;m<72;m++){const D=m/72*ui;Ma.position.set(Math.sin(D)*.188,Math.cos(D)*.188,.033),Ma.rotation.z=-D,Ma.updateMatrix(),gi.setMatrixAt(m,Ma.matrix)}gi.castShadow=!0,mi.add(gi);const Ud=gt(.172,.012,[0,0,.097],qt,mi,80);Ud.rotation.x=Math.PI/2;const ni=new Yn;mi.add(ni),_t([.009,.041,.006],[0,.128,.108],Lt,ni,.002);const Nd=new B(0,.35,2.3),Fd=new B(0,.72,2.32),Cu=new B(1,0,0);for(const m of ie.children.slice(va))m.position.sub(Nd).applyAxisAngle(Cu,-Math.PI/2).add(Fd),m.rotateOnWorldAxis(Cu,-Math.PI/2);for(const m of Object.values(ti))m.restPosition.copy(m.group.position);const Od=qe({color:"#e9ece4",metalness:.15,roughness:.38});for(let m=0;m<4;m++){const D=-1.51+m*.19;_t([.115,.008,.06],[D,.792,2.32],ht,ie,.01),_t([.087,.008,.034],[D,.798,2.32],Od,ie,.004)}Gr("CD / 01",.48,.075,[1.28,.804,2.32],{top:!0,color:"#899399"});const ji=[];c.onCleanup(()=>{for(const{patch:m}of ji)m.width=m.height=0,m.remove()});const Hr=[];c.onCleanup(()=>{for(const{batch:m}of Hr)m.dispose()});const ii=Object.values(ti),Wr=new st,Pu=new B;let _i=null;c.onCleanup(()=>_i?.dispose());let Bo=null,zo=null;const Du=[];let Xr=!0;if(!M){const m=C(new sa(1,1,1,48));for(const[U,Y]of[[Dt,"collar"],[un,"face"],[jn,"face"]]){const Q=new Gl(m,U,ii.length);Q.castShadow=Q.receiveShadow=!0,Q.frustumCulled=!1,Q.userData.ignoreHit=!0,ie.add(Q),Hr.push({batch:Q,part:Y})}for(const U of ii)for(const Y of["face","collar"]){const Q=U[Y];Q.visible=!1,Q.updateMatrix()}Bo=Ai(128*ii.length,128),zo=be(Bo,!0);const D=C(new $n(1,1));D.setAttribute("iconSlot",new jc(Float32Array.from(ii,(U,Y)=>Y/ii.length),1));const F=C(new Tn({uniforms:{iconMap:{value:zo},iconWidth:{value:1/ii.length}},vertexShader:`attribute float iconSlot;
        uniform float iconWidth;
        varying vec2 iconUv;
        void main() {
          iconUv = vec2(iconSlot + uv.x * iconWidth, uv.y);
          vec3 transformed = vec3(position);
          #include <project_vertex>
        }`,fragmentShader:`uniform sampler2D iconMap;
        varying vec2 iconUv;
        void main() {
          gl_FragColor = texture2D(iconMap, iconUv);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,transparent:!0,depthWrite:!1}));_i=new Gl(D,F,ii.length),_i.frustumCulled=!1,_i.userData.ignoreHit=!0,ie.add(_i);for(const U of ii)U.icon.visible=!1}function Bd(){if(!Hr.length||!Xr)return;Xr=!1;for(const F of ii)F.group.updateMatrix();for(const{batch:F,part:U}of Hr){let Y=0;for(const Q of ii){if(Q[U].material!==F.material)continue;const Ce=Q.radius+(U==="collar"?.012:0);Wr.multiplyMatrices(Q.group.matrix,Q[U].matrix),Wr.scale(Pu.set(Ce,U==="collar"?.026:.041,Ce)),F.setMatrixAt(Y++,Wr)}F.count=Y,F.instanceMatrix.needsUpdate=!0}const m=Bo.getContext("2d");let D=!1;ii.forEach((F,U)=>{F.icon.updateMatrix(),Wr.multiplyMatrices(F.group.matrix,F.icon.matrix);const Y=F.radius*1.5;Wr.scale(Pu.set(Y,Y,1)),_i.setMatrixAt(U,Wr),Du[U]!==F.iconMap.version&&(m.clearRect(U*128,0,128,128),m.drawImage(F.iconCanvas,U*128,0),Du[U]=F.iconMap.version,D=!0)}),_i.instanceMatrix.needsUpdate=!0,D&&(zo.needsUpdate=!0)}for(const m of Object.values(ti))ie.remove(m.group);ie.remove(mi);for(const{batch:m}of Hr)ie.remove(m);_i&&ie.remove(_i);for(const m of[-1.78,-1.49,1.72]){const D=gt(.065,.045,[m,.345,-2.652],Lt);D.rotation.x=Math.PI/2;const F=gt(.046,.047,[m,.345,-2.661],Dt);F.rotation.x=Math.PI/2}_t([.23,.093,.022],[1.35,.345,-2.653],Dt);const zd=Gr("BOLT  /  DIGITAL AUDIO  /  12V DC",1.96,.088,[0,.365,-2.676],{size:48,color:"#899399"});zd.rotation.y=Math.PI,xa(No,1.35,1.35,[0,.091,fo]).rotation.set(-Math.PI/2,Math.PI,0);const Lu=[],Iu=cM(c,f);for(const m of M?[ie]:[ie,Tt,Ze,mi]){ie.updateMatrixWorld(!0);const D=m.matrixWorld.clone().invert(),F=new Map;m.traverse(U=>{if(!U.isMesh||U.isInstancedMesh||Array.isArray(U.material)||U.material.transparent||U===Et||!U.visible)return;for(let Ce=U;Ce&&Ce!==m;Ce=Ce.parent)if(Ce.userData.action||Ce.userData.moving||Ce===ni)return;const Q=`${!M&&BM(U.material)?`surface:${U.material.bumpMap?.uuid||"plain"}:${U.material.side}`:U.material.uuid}:${U.castShadow}:${U.receiveShadow}:${!!U.userData.ignoreHit}`;F.has(Q)||F.set(Q,[]),F.get(Q).push(U)});for(const U of F.values()){if(await c.checkpoint(),U.length<2)continue;const Y=[...new Set(U.map(mt=>mt.material))],Q=Y.length>1,Ce=C(await Iu.batch(U,D,Y,Q));await c.checkpoint();const le=U[0];let ze=le.material;if(Q){const mt=zM(Ce,Y);ze=C(mt.material),Lu.push(mt)}const Je=Yt(Ce,ze,[0,0,0],m,!1);Je.castShadow=le.castShadow,Je.receiveShadow=le.receiveShadow,Je.userData.ignoreHit=le.userData.ignoreHit;for(const mt of U)mt.removeFromParent(),G.delete(mt.geometry),mt.geometry.dispose()}}Iu.dispose(),ie.rotation.x=Math.PI/2,ie.position.y=po,ie.updateMatrixWorld(!0),await c.checkpoint();const Uu=[[-2.5,-2.7],[2.5,-2.7],[2.5,2.7],[-2.5,2.7]].map(([m,D])=>new B(m,.7,D).applyMatrix4(ie.matrixWorld)),yr=[];for(const m of[-2.5,2.5])for(const D of[0,1])for(const F of[-2.7,2.7])yr.push(new B(m,D,F).applyMatrix4(ie.matrixWorld));const ko=new B,Vo=new B,ya=[];for(const m of[-en/2-.1,en/2+.1])for(const D of[-.2,.07])for(const F of[-.1,ft+.1])ya.push(new B(m,D,F));const Sa=[...yr,...ya.map(()=>new B)];function kd(){Tt.updateWorldMatrix(!0,!1),ya.forEach((F,U)=>Sa[yr.length+U].copy(F).applyMatrix4(Tt.matrixWorld)),K=_M(K,ru(Sa,W,Pe,Ue),Pe,Ue),pe={x:0,y:0,width:Math.ceil(K.width*go),height:Math.ceil(K.height*go)},(pe.width>V.width||pe.height>V.height)&&V.setSize(Math.max(V.width,pe.width),Math.max(V.height,pe.height)),Me.copy(W);const m=W.view,D=Ue-K.y-K.height;Me.setViewOffset(m.fullWidth,m.fullHeight,m.offsetX+K.x/Pe*m.width,m.offsetY+D/Ue*m.height,K.width/Pe*m.width,K.height/Ue*m.height),V.viewport.set(0,0,pe.width,pe.height),V.scissor.copy(V.viewport),V.scissorTest=!0,v.setRenderTarget(V),v.render(he,Me),v.setScissorTest(!1)}const Go=new Set;if(!M){for(const m of he.children.filter(D=>D.isLight))m.layers.enable(Js),m.layers.enable(mo);Et.layers.enable(Js),Se.stencilRef=1,Se.stencilFunc=Ao,Se.stencilZPass=Sh,Tt.traverse(m=>{if(!m.isMesh||!m.material.transparent)return;m.layers.enable(mo);const D=m.material;D.stencilRef=1,D.stencilFunc=xl,D.stencilZPass=Wi,Go.add(D)})}const Ni=new Ae,Ho=new B;let Nt=null,Us=!0;const mn=sp();let Nu=null,Fu=NaN,Gn=!0,Ji=null,qr=null,Ns=null,Fi=null;const Fs=W.clone(),Ou=new Ae,Qi=M?null:C(Se.clone());Qi&&(Qi.map=null,Qi.stencilWrite=!1,Qi.onBeforeCompile=m=>{m.uniforms.shadowPixelOffset={value:Ou},m.fragmentShader=`uniform vec2 shadowPixelOffset;
${m.fragmentShader}`.replace("#include <shadowmap_pars_fragment>",ot.shadowmap_pars_fragment.replaceAll("interleavedGradientNoise( gl_FragCoord.xy )","interleavedGradientNoise( gl_FragCoord.xy + shadowPixelOffset )"))});const Oi=M?null:C(new Tn({uniforms:{artworkMap:{value:null},artworkTransform:{value:null},whiteLight:{value:null},blackLight:{value:null},midLight:{value:null},visiblePrint:{value:null},lightingRegion:{value:new At}},vertexShader:`uniform mat3 artworkTransform;
      varying vec2 artworkUv;
      void main() {
        artworkUv = (artworkTransform * vec3(uv, 1.0)).xy;
        vec3 transformed = vec3(position);
        #include <project_vertex>
      }`,fragmentShader:`uniform sampler2D artworkMap;
      uniform sampler2D whiteLight;
      uniform sampler2D blackLight;
      uniform sampler2D midLight;
      uniform sampler2D visiblePrint;
      uniform vec4 lightingRegion;
      varying vec2 artworkUv;
      void main() {
        vec2 lightUv = (gl_FragCoord.xy - lightingRegion.xy) / lightingRegion.zw;
        if (texture2D(visiblePrint, lightUv).r < 0.5) discard;
        vec3 artworkColor = texture2D(artworkMap, artworkUv).rgb;
        vec3 black = texture2D(blackLight, lightUv).rgb;
        vec3 white = texture2D(whiteLight, lightUv).rgb;
        vec3 mid = texture2D(midLight, lightUv).rgb;
        vec3 curvature = 4.0 * (mid - 0.5 * (black + white));
        vec3 litColor = mix(black, white, artworkColor) + curvature * artworkColor * (1.0 - artworkColor);
        gl_FragColor = vec4(litColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,side:Bn,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilRef:1,stencilFunc:Ao,stencilZPass:Sh})),Bu=new Hs,zu=M?null:C(new Tn({vertexShader:"void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:"void main() { gl_FragColor = vec4(1.0); }",depthTest:!1,depthWrite:!1,toneMapped:!1,stencilWrite:!0,stencilRef:1,stencilFunc:xl,stencilZPass:Wi}));if(zu){const m=new vn(C(new $n(2,2)),zu);m.frustumCulled=!1,Bu.add(m)}let xi=null,Hn=!0,Yr=-1/0;const $r=new Ae,Os=M?null:C(new Tn({uniforms:{overlayMap:{value:null},overlayRegion:{value:new At}},vertexShader:"void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:`uniform sampler2D overlayMap;
      uniform vec4 overlayRegion;
      void main() {
        vec2 uv = (gl_FragCoord.xy - overlayRegion.xy) / overlayRegion.zw;
        gl_FragColor = texture2D(overlayMap, uv);
      }`,transparent:!0,premultipliedAlpha:!0,toneMapped:!1,depthTest:!1,depthWrite:!1,stencilWrite:!0,stencilRef:1,stencilFunc:xl,stencilZPass:Wi})),Bi=Os?Yt(new $n(2,2),Os,[0,0,0],he,!1):null;Bi&&(Bi.layers.set(Js),Bi.frustumCulled=!1,Bi.renderOrder=1/0,Bi.visible=!1),OM(he,[Tt,ni,gi,...M?Object.values(ti).flatMap(m=>[m.group,m.icon]):[]]);const ba=new c0,Wo=new Ae,ku=new dr(new B(0,0,1),-.63),Vu=new B,Ea=new B;let xt={currentTime:0,currentIndex:0,volume:1,duration:0},Ta=!1,Sr=!0,Xo=!0,kt=!1,er=!1,sn=null,Zr=!1,wa=!1,Bs=!1,br=!1,Kr=!1,vi=0,jr=!1,qo=0,Er=0,Tr=0;c.onCleanup(ir);let Jr=-1/0;const Vd=Tu();let Yo=!1,Gu=0,Hu=performance.now(),Aa=0,Wu=null,Dn=null,Xu="",qu=!1,Yu=!1,Ra=_o,$t=null,pt=null;const $o=new Set;function Zo(){if(!pt){for(const m of $o)m();$o.clear()}}let Ft=null,Jt=null;const yn={value:0,velocity:0};let zs=null,Ca=!1;const ri={theta:0,phi:0,roll:0,zoom:0,lift:0},Ko=new Set,Vt=window.matchMedia("(prefers-reduced-motion: reduce)"),Mi=new Map;let jo=!0;v.shadowMap.enabled=!A;const $u=()=>{if(jr)return qo;const m=(performance.now()-Hu)/1e3,D=Gu+(xt.isPlaying&&!kt&&!Vt.matches?Math.min(m,1.5):0),F=xt.duration||xt.currentTrack?.duration||0;return F>0?Fn(D/F,0,1):0};function Ot(){return!S&&!g&&Sr&&Xo&&!document.hidden}function Zu(){return jo&&Ot()&&!M&&!kt&&!Vt.matches}function Qr(){(er||sn)&&Qo(),k?.cancelActions(),O?.stop(),Ft=null;for(const m of Object.keys(ri))ri[m]=0;a?.(null),Sn(),yi()}function Ku(m=performance.now()){if(!Ft)return;const D=Math.max(m,Ft.updatedAt),F=(D-Ft.updatedAt)/1e3;Ft.updatedAt=D;let U=!0;for(const Q of Object.keys(ri)){const Ce=Pa(ri[Q],Ft.velocity[Q],0,F,oc);ri[Q]=Ce.value,Ft.velocity[Q]=Ce.velocity,(Math.abs(Ce.value)>5e-4||Math.abs(Ce.velocity)>.005)&&(U=!1)}Sn();const Y=Ft.rest;if(Y&&m-Ft.startedAt>180&&!pt&&Y.theta===xe.theta&&Y.phi===xe.phi){let Q=0;for(const Ce of yr)ko.copy(Ce).project(W),Vo.copy(Ce).project(Y.camera),Q=Math.max(Q,Math.hypot((ko.x-Vo.x)*ue/2,(ko.y-Vo.y)*Le/2));Q<.5&&(U=!0)}if(U||m-Ft.startedAt>650){Ft=null;for(const Q of Object.keys(ri))ri[Q]=0;Sn()}yi()}function Jo(m){const D=YM[m];if(!D||!jo||!Ot()||kt||Vt.matches||yn.value||Jt||h==="setup")return;if(M)if(m==="next"||m==="previous"){if(a?.(null),N?.visible&&k?.skip(m)||Wn()&&(O?.warm(rl()),O?.play(m,{waitForReady:n})))return;O?.stop()}else{O?.stop(),a?.(m);return}const F=performance.now(),U=Ft?.rest||(!Ft&&!pt?{camera:W.clone(),theta:xe.theta,phi:xe.phi}:null);Ku(F);const Y=Ft?.velocity||Object.fromEntries(Object.keys(ri).map(Q=>[Q,0]));for(const Q of Object.keys(ri)){const Ce=(D[Q]||0)*Math.E*oc,le=(Q==="zoom"?.14:Q==="roll"?.22:.5)*Math.E*oc;Y[Q]=Fn(Y[Q]+Ce,-le,le)}Ft={velocity:Y,rest:U,updatedAt:F,startedAt:F},Sn(),yi(),Ct()}function Qo(){er=!1,Zr=!1,sn=null,k?.setCarouselAngle(0,!1),i.style.transform="",i.style.transformOrigin="",O?.stop(),N?.visible||es(),yi(!0),Wn()&&O?.warm(rl())}function ju(m){Bt(),sl(m.controls),r?.(m.disc,!0)}function Ju(m){if(Math.abs(m)<1e-10)return ia(new st);const D=W.clone();Sn(D,{theta:m,phi:0,roll:-m*.065/.28,zoom:0,lift:0});const F=sc(W,Ne,ue,Le,R.offsetLeft),U=sc(D,Ne,ue,Le,R.offsetLeft);return ia(UM(F,U))}function Gd({angle:m,active:D}){if(M&&o)return;if(!D){(er||sn)&&Qo(),Bt();return}if(!P||_e||!Ot()||kt||Vt.matches||jr||Jt||yn.value||(er||(Qr(),Zr=!!N?.visible,er=!0),Bt(),Zr&&k?.setCarouselAngle(m)))return;if(Zr&&(Zr=!1,Bt()),sn=W.clone(),Sn(sn,{theta:m,phi:0,roll:-m*.065/.28,zoom:0,lift:0}),Wn()&&O?.present(m)){sn=O.camera,i.style.transform="",i.style.transformOrigin="";return}O?.stop();const F=U=>Uu.map(Y=>{const Q=Y.clone().project(U);return{x:(Q.x+1)*ue/2,y:(1-Q.y)*Le/2}});i.style.transformOrigin="0 0",i.style.transform=Nf(F(W),F(sn)),ju({disc:La(sn),controls:Vs(sn)})}function el(m=performance.now()){Mi.size&&(Xr=!0);for(const[D,F]of Mi){const U=Math.max(m,F.updatedAt??F.startedAt);F.updatedAt=U;const Y=Fn((U-F.startedAt)/F.duration,0,1);F.apply(F.from+(F.to-F.from)*(1-Math.pow(1-Y,3))),Y===1&&Mi.delete(D)}}function ks(m,D,F,U,Y,Q=!0){if(Xr=!0,Mi.delete(m),!Zu()){Y(F);return}Mi.set(m,{from:D,to:F,duration:U,apply:Y,fullScene:Q,startedAt:performance.now()}),Y(D)}function wr(){Xr=!0;for(const m of Mi.values())m.apply(m.to);Mi.clear();for(const m of Object.values(ti))m.group.position.copy(m.restPosition);v.shadowMap.needsUpdate=!0,Qr()}function tl(){for(const m of Mi.values())if(m.fullScene)return!0;return!1}function Hd(m,D,F,U,Y){Xr=!0;const Q=D.getContext("2d");if(!Y||!Zu()){Mi.delete(m),U(Q),F.needsUpdate=!0;return}const Ce=Ai(D.width,D.height);Ce.getContext("2d").drawImage(D,0,0);const le=Ai(D.width,D.height,U);ks(m,0,1,180,ze=>{Q.clearRect(0,0,D.width,D.height),Q.globalAlpha=1-ze,Q.drawImage(Ce,0,0),Q.globalAlpha=ze,Q.drawImage(le,0,0),Q.globalAlpha=1,F.needsUpdate=!0})}function Qu(m){for(const D of Ko)D(m);Ko.clear()}function tr(){Tt.rotation.x=Ra,$t=null,v.shadowMap.needsUpdate=!0,Hn=!0,Gn=!0,Qu(Ra===0)}function eh(m=performance.now()){if(!$t)return;const D=Math.max(m,$t.updatedAt??$t.startedAt);$t.updatedAt=D;const F=Fn((D-$t.startedAt)/XM,0,1),U=1-Math.pow(1-F,3);Tt.rotation.x=$t.from+($t.to-$t.from)*U,v.shadowMap.needsUpdate=!0,Hn=!0,Gn=!0,F===1&&tr()}function th(m,D=!1){const F=D||kt||Vt.matches||!Ot();Ra===m&&(!$t||!F)||(eh(),Ra=m,F||Math.abs(Tt.rotation.x-m)<.001?tr():$t?.to!==m&&($t={from:Tt.rotation.x,to:m,startedAt:performance.now()}),Ct())}function Sn(m=W,D=ri,F=yn.value,U=!0){m===W&&(Hn=!0,Gn=!0);const Ce=(h==="setup"?.78+Math.max(2.82,2.62/m.aspect)/Math.tan(m.fov*Math.PI/360):P?.78+1.13*Math.max(2.88,2.64/m.aspect)/Math.tan(m.fov*Math.PI/360):Math.max(11.1,12.2/m.aspect)*1.18)/((1+Fn(D.zoom,-.12,.16))*(1+F*.12)),le=xe.theta+D.theta,ze=Math.atan2(Math.sin(le),Math.cos(le))*(1-F),Je=Math.PI/2+(Fn(xe.phi+D.phi,.22,2.65)-Math.PI/2)*(1-F);if(m.position.set(Ce*Math.sin(Je)*Math.sin(ze),Ne.y+Ce*Math.cos(Je),Ce*Math.sin(Je)*Math.cos(ze)),m.up.set(Math.sin(D.roll*(1-F)),Math.cos(D.roll*(1-F)),0),m.lookAt(Ne.x,Ne.y-D.lift*(1-F),Ne.z),m.updateMatrixWorld(),P&&U){Ee.copy(m),Sn(Ee,ye,F,!1);const mt=gM(yr,m,ue,Le,Ee);m===W&&!F&&mt&&s?.(mt)}}function nr(){pt=null,Object.assign(xe,de),Sn(),Zo()}function Pa(m,D,F,U,Y=qM){const Q=m-F,Ce=D+Y*Q,le=Math.exp(-Y*U);return{value:F+(Q+Ce*U)*le,velocity:(D-Y*Ce*U)*le}}function nh(m=performance.now()){if(!Jt)return;const D=Math.max(0,m-Jt.updatedAt)/1e3;Jt.updatedAt=m;const F=Pa(yn.value,yn.velocity,Jt.target,D,28);yn.value=F.value,yn.velocity=F.velocity,Math.abs(F.value-Jt.target)<.001&&Math.abs(F.velocity)<.01&&(yn.value=Jt.target,yn.velocity=0,Jt=null),Sn()}function ih(m,D=!1){O?.suspend(),nh();const F=m?1:0;D||kt||Vt.matches||!Ot()?(yn.value=F,yn.velocity=0,Jt=null,Sn()):Jt={target:F,updatedAt:performance.now()},m?(zs=W.clone(),Sn(zs,ri,1)):zs=null,Ct()}function nl(m=performance.now()){if(!pt)return;const D=Math.max(m,pt.updatedAt),F=Fn((D-pt.updatedAt)/1e3,0,.05);pt.updatedAt=D;const U=Pa(xe.theta,pt.thetaVelocity,pt.theta,F),Y=Pa(xe.phi,pt.phiVelocity,pt.phi,F);xe.theta=U.value,xe.phi=Y.value,pt.thetaVelocity=U.velocity,pt.phiVelocity=Y.velocity,Math.abs(xe.theta-pt.theta)<5e-4&&Math.abs(xe.phi-pt.phi)<5e-4&&Math.abs(U.velocity)<.005&&Math.abs(Y.velocity)<.005&&(xe.theta=pt.theta,xe.phi=pt.phi,pt=null),Sn(),Zo()}function il(){if(n&&!P)return;if(O?.suspend(),Ft&&Qr(),kt||Vt.matches||!Ot()){nr(),Ct();return}const m=performance.now();nl(m),pt={theta:de.theta+Math.round((xe.theta-de.theta)/ui)*ui,phi:de.phi,thetaVelocity:pt?.thetaVelocity||0,phiVelocity:pt?.phiVelocity||0,updatedAt:m},Ct()}function ir(){cancelAnimationFrame(Er),clearTimeout(Tr),Er=Tr=0}function Ct(m=!0,D=m){if(_||S||(mn.setEnabled(Ot()&&!kt&&!Vt.matches),Bt(),D&&(Us=!0),m&&(Yo=!0),m&&(clearTimeout(Tr),Tr=0),Er||Tr||!Ot()))return;if(Jt||pt||!M||!n&&($t||Ft||Bs||br||performance.now()-Yr<80)){Er=requestAnimationFrame(Da);return}const U=Math.max(0,1e3/(m||$t?WM:HM)-(performance.now()-Jr));U>0?Tr=setTimeout(()=>{Tr=0,Ot()&&(Er=requestAnimationFrame(Da))},U):Er=requestAnimationFrame(Da)}function Wd(){Ni.set(ue,Le),Et.updateWorldMatrix(!0,!1);let m=Ni.x,D=Ni.y,F=0,U=0;for(const Y of[-ci,ci])for(const Q of[-ci,ci]){Ho.set(Y,Q,0).applyMatrix4(Et.matrixWorld).project(W);const Ce=(Ho.x+1)*Ni.x/2,le=(Ho.y+1)*Ni.y/2;m=Math.min(m,Ce),F=Math.max(F,Ce),D=Math.min(D,le),U=Math.max(U,le)}m=Fn(Math.floor(m)-2,0,Ni.x),D=Fn(Math.floor(D)-2,0,Ni.y),F=Fn(Math.ceil(F)+2,0,Ni.x),U=Fn(Math.ceil(U)+2,0,Ni.y),Nt=F>m&&U>D?{x:m,y:D,width:F-m,height:U-D}:null}function Xd(m){Se.map.rotation=-m;const D=W.layers.mask;Se.stencilWrite=!0;for(const F of Go)F.stencilWrite=!0;v.autoClear=!1,v.setScissor(Nt.x,Nt.y,Nt.width,Nt.height),v.setScissorTest(!0),Bi.visible=!Hn&&!!xi,!Gn&&Ji&&qr&&Fi&&(Se.map.updateMatrix(),Oi.uniforms.artworkMap.value=Se.map,Oi.uniforms.artworkTransform.value=Se.map.matrix,Et.material=Oi);try{v.clear(!1,!1,!0),W.layers.set(Js),Bi.visible||W.layers.enable(mo),v.render(he,W)}finally{W.layers.mask=D,v.autoClear=!0,v.setScissorTest(!1),Bi.visible=!1,Et.material=Se,Se.stencilWrite=!1;for(const F of Go)F.stencilWrite=!1}}function qd(){const m=L(Nt);if(!(m.width<1||m.height<1)){(Fi?.image.width!==m.width||Fi?.image.height!==m.height)&&(Fi&&(G.delete(Fi),Fi.dispose()),Fi=C(new Hh(m.width,m.height)),Oi.uniforms.visiblePrint.value=Fi),v.autoClear=!1,v.setScissor(Nt.x,Nt.y,Nt.width,Nt.height),v.setScissorTest(!0);try{v.clear(!0,!1,!1),v.render(Bu,Ye),$r.set(m.x,m.y),v.copyFramebufferToTexture(Fi,$r),j()}finally{v.autoClear=!0,v.setScissorTest(!1)}}}function rh(){const m=L(Nt);if(!(m.width<1||m.height<1)){if(Ji?.width!==m.width||Ji?.height!==m.height){for(const F of[Ji,qr,Ns])F&&(G.delete(F),F.dispose());const D={type:di,depthBuffer:!1};Ji=C(new ln(m.width,m.height,D)),qr=C(new ln(m.width,m.height,D)),Ns=C(new ln(m.width,m.height,D)),Oi.uniforms.whiteLight.value=Ji.texture,Oi.uniforms.blackLight.value=qr.texture,Oi.uniforms.midLight.value=Ns.texture}Fs.copy(W);for(const D of[Ji,qr,Ns])D.viewport.set(-m.x,-m.y,Pe,Ue);Ou.set(m.x,m.y),Fs.layers.set(Js),Oi.uniforms.lightingRegion.value.set(m.x,m.y,m.width,m.height),Et.material=Qi,v.setScissorTest(!1);try{Qi.color.copy(Se.color),v.setRenderTarget(Ji),v.render(he,Fs),Qi.color.multiplyScalar(.5),v.setRenderTarget(Ns),v.render(he,Fs),Qi.color.setRGB(0,0,0),v.setRenderTarget(qr),v.render(he,Fs),Gn=!1}finally{Et.material=Se,v.setRenderTarget(H)}}}function sh(){const m=L(Nt),{width:D,height:F}=m;if(D<1||F<1)return;(!xi||xi.image.width!==D||xi.image.height!==F)&&(xi&&(G.delete(xi),xi.dispose()),xi=C(new Hh(D,F)),Os.uniforms.overlayMap.value=xi),$r.set(m.x,m.y),Os.uniforms.overlayRegion.value.set($r.x,$r.y,D,F);const U=W.layers.mask;v.setScissor(Nt.x,Nt.y,Nt.width,Nt.height),v.setScissorTest(!0),v.autoClear=!1;try{v.clear(!0,!1,!1),W.layers.set(mo),v.render(he,W),v.copyFramebufferToTexture(xi,$r),W.layers.mask=U,v.autoClear=!0,v.setRenderTarget(q),v.setScissor(Nt.x,Nt.y,Nt.width,Nt.height),v.setScissorTest(!0),v.render(he,W),j(m),v.setRenderTarget(H),Hn=!1}finally{W.layers.mask=U,v.autoClear=!0,v.setScissorTest(!1)}}function ah(){return[...W.matrixWorld.elements,...W.projectionMatrix.elements,Tt.rotation.x,ni.rotation.z,gi.rotation.z,Qe,v.shadowMap.enabled,Re,!!Se.map,...Object.values(ti).flatMap(m=>[...m.group.position.toArray(),m.icon.position.x,m.icon.scale.x,m.kind,m.selected])]}function Wn(){const m=xe.theta-de.theta;return!!ke&&!_e&&!yn.value&&!Jt&&!$t&&!pt&&!Ft&&Math.abs(Math.atan2(Math.sin(m),Math.cos(m)))<1e-7&&Math.abs(xe.phi-de.phi)<1e-7}function oh(){return M&&!n&&h!=="setup"&&!P&&!!Se.map&&(yn.value>.001||!!Jt)}function Bt(){if(l&&M&&h!=="setup"){let m=null;const D=O?.status(),F=!g&&ue>0&&Wn()&&(!er||Zr)&&!O?.camera&&!D?.playing&&!D?.pending;if(F){m=N?sc(W,Ne,ue,Le,R.offsetLeft):null;const U=ru(yr,W,ue,Le,12),Y=Le-U.y-U.height,Q=R.offsetLeft+U.x,Ce={"--cd-crop-x":Q,"--cd-crop-y":Y,"--cd-crop-width":U.width,"--cd-crop-height":U.height,"--cd-stage-width":b.clientWidth,"--cd-stage-height":b.clientHeight,"--cd-motion-origin-x":m?.centerX??Q+U.width/2,"--cd-motion-origin-y":m?.centerY??Y+U.height/2,"--cd-camera-lens":m?.lens??1100};for(const[le,ze]of Object.entries(Ce)){const Je=`${ze}px`;l.style.getPropertyValue(le)!==Je&&l.style.setProperty(le,Je),me&&me.style.setProperty(le,Je)}}if(l.classList.toggle("has-crop",F),N){const U=N.visible;F&&(N.setView(m.viewMatrix,m.scale),N.refresh(`${tt}|${Qe}|${v.shadowMap.enabled}`));const Y=N.setVisible(F&&Ot());l.classList.toggle("has-volume",Y),Y?R.style.visibility="hidden":F&&Ot()&&(R.style.visibility=""),Y!==U&&(yi(!0),Y?sl(Vs()):!O?.camera&&!sn&&es())}}if(k?.sync(),se){ve=La(W)?.transform,se.refresh();const m=N?.visible&&Ot()&&!Bs&&!br&&!Kr;ae=m?me:l,k?.setElement(ae),se.sync(m)}}function rl(){return[P?"machined-graphite-mobile-v28":"machined-graphite-v30",W.fov,W.position.distanceTo(Ne).toFixed(6),de.theta,de.phi,0,0,Tt.rotation.x,Qe,v.shadowMap.enabled].join("|")}function Da(m=performance.now()){if(Er=0,!Ot()||!ue||!Le)return;const D=Yo||Us,F=!!(Jt||$t||pt||Ft||tl());if(!M&&!Vd.shouldRender(m,ac,D,F)){Ct(!1,!1);return}Yo=!1,Jr=performance.now(),v.shadowMap.needsUpdate&&(Hn=!0,Gn=!0),eh(m),nl(m),Ku(m),nh(m),el(m);const U=!!(Jt||$t||pt||Ft||tl());let Y=!1;if(!M&&We&&!U&&!Us&&!v.shadowMap.needsUpdate&&ce){const Je=ah();Y=Je.length===ce.length&&Je.every((mt,Pt)=>mt===ce[Pt]),Y&&(Gn=!ge,Hn=!fe)}const Q=mn.angle(),Ce=oh();M&&Et.visible!==Ce&&(Et.visible=Ce),l?.classList.toggle("is-live-disc",Ce);const le=!M&&(!We||Y)&&!Us&&!U&&!v.shadowMap.needsUpdate&&Nt&&Se.map,ze=Y||!le||Se.map!==Nu||Q!==Fu||Gn||Hn;if(le)v.setRenderTarget(H),Gn&&Jr-Yr>100&&rh(),Hn&&Jr-Yr>100?(Se.map.rotation=-Q,sh()):ze&&Xd(Q);else{if(Bd(),M?Ce&&Se.map&&(Se.map.rotation=-Q):(Se.map&&(Se.map.rotation=-Q),Se.stencilWrite=!0),v.shadowMap.needsUpdate&&Re++,!M&&U?kd():(M||v.setRenderTarget(q),v.render(he,W)),M){if(P&&v.getContext().isContextLost())return;const Je=Wn();(Je||P&&ke&&!p)&&(ke.clearRect(0,0,R.width,R.height),ke.imageSmoothingQuality="high",ke.drawImage(i,0,0,R.width,R.height),p=!0),Je?(i.style.display="none",!O?.camera&&!sn&&(R.style.visibility="")):(R.style.visibility="hidden",i.style.display="block"),Wn()?Yd():es(),!Ce&&!O?.camera&&!sn&&yi(),Wn()&&O?.warm(rl())}M||(Se.stencilWrite=!1,U||(j(),v.setRenderTarget(H))),Us=!1,!M&&!U&&(Wd(),Se.map&&Nt&&qd(),Gn&&Se.map&&Nt&&!$t&&!pt&&!Ft&&Jr-Yr>100&&rh(),Hn&&Nt&&!$t&&!pt&&!Ft&&Jr-Yr>100&&sh(),ce=ah())}if(t){const Je=t;t=null,Je()}!M&&!U&&(ge=!Gn,fe=!Hn),ze&&(Nu=Se.map,Fu=Q),M||oe(!le,ze,U),Bt(),(Jt||$t||pt||Ft||Mi.size||!M&&Se.map&&mn.isAnimating())&&Ct(!1,!1)}function La(m=W){const D=R||i,F=D.clientWidth,U=D.clientHeight;if(F<1||U<1)return;Ze.updateWorldMatrix(!0,!1),m.updateMatrixWorld(!0);const Y=Ze.localToWorld(new B(0,.02,0)),Ce=new B(0,1,0).transformDirection(Ze.matrixWorld).dot(m.position.clone().sub(Y))>0,le=ci,ze=[[-le,-le],[le,-le],[le,le],[-le,le]].map(([Pt,Ht])=>{const gn=new B(Pt,.02,Ht);return Ze.localToWorld(gn),gn}),Je=ze.map(Pt=>{const Ht=Pt.clone().project(m);return{x:D.offsetLeft+(Ht.x+1)*F/2,y:(1-Ht.y)*U/2}}),mt=N?.visible&&m===W?ia(au(N.matrix,ze.map(Pt=>Pt.clone().setZ(hr)),512,512)):void 0;return{quad:Je,transform:mt,hubRadiusRatio:ho/ci,facing:Ce}}function yi(m=!1){if(!r)return;const D=La(sn||O?.camera||W);D&&r(D,m||!!O?.camera)}function Vs(m=W){return ji.map(({object:D,radius:F,depth:U})=>{D.updateWorldMatrix(!0,!1);const Y=D.getWorldPosition(new B),Q=new B(0,0,1).transformDirection(D.matrixWorld),Ce=[[-F,F],[F,F],[F,-F],[-F,-F]].map(([le,ze])=>D.localToWorld(new B(le,ze,U)));return{facing:Q.dot(m.position.clone().sub(Y))>0,transform:N?.visible&&m===W?ia(au(N.matrix,Ce.map(le=>le.clone().setZ(hr)),1,1)):void 0,quad:Ce.map(le=>{const ze=le.clone().project(m);return{x:(ze.x+1)*ue/2,y:(1-ze.y)*Le/2}})}})}function sl(m){ji.forEach((D,F)=>{const U=m[F];if(!D.sourceInverse||!U.facing){D.patch.style.display="none";return}const Y=new DOMMatrix(U.transform||pl(U.quad,1,1));D.patch.style.left=N?.visible?"0":i.style.marginLeft,D.patch.style.transform=Y.multiply(D.sourceInverse).toString(),D.patch.style.display=Sr?"block":"none"})}function es(){for(const{patch:m}of ji)m.style.display="none"}function Yd(){const m=i.width/ue;Vs().forEach((D,F)=>{const U=ji[F],Y=Math.max(0,Math.floor(Math.min(...D.quad.map(Je=>Je.x))*m)),Q=Math.max(0,Math.floor(Math.min(...D.quad.map(Je=>Je.y))*m)),Ce=Math.min(i.width,Math.ceil(Math.max(...D.quad.map(Je=>Je.x))*m)),le=Math.min(i.height,Math.ceil(Math.max(...D.quad.map(Je=>Je.y))*m));if(!D.facing||Ce<=Y||le<=Q){U.sourceInverse=null;return}U.patch.width=Ce-Y,U.patch.height=le-Q,U.patch.getContext("2d").drawImage(i,Y,Q,Ce-Y,le-Q,0,0,Ce-Y,le-Q),U.patch.dataset.cdTextureVersion=String(Number(U.patch.dataset.cdTextureVersion||0)+1);const ze=D.quad.map(Je=>({x:Je.x*m-Y,y:Je.y*m-Q}));U.patch.style.clipPath=`polygon(${ze.map(Je=>`${Je.x}px ${Je.y}px`).join(",")})`,U.sourceInverse=new DOMMatrix(pl(ze,1,1)).inverse()}),N?.visible||sn||O?.camera?sl(Vs(sn||O?.camera||W)):es()}function lh(){Sn(),M||yi(),Ct()}let ch="";function Ia(){if(g)return;const m=I(kt);if(!m||ch===m.key)return;const{stageWidth:D,width:F,height:U,pixelRatio:Y}=m;ch=m.key,i.style.width=`${F}px`,i.style.marginLeft=`${(D-F)/2}px`;for(const{patch:Q}of ji)Q.style.left=i.style.marginLeft;if(wf(v,m),ue=F,Le=U,Pe=i.width,Ue=i.height,R){const Q=M?Math.min(window.devicePixelRatio||1,Y):Y;R.width=Math.round(F*Q),R.height=Math.round(U*Q),p=!1,Object.assign(R.style,{width:`${F}px`,height:`${U}px`,marginLeft:i.style.marginLeft}),Object.assign(i.style,{left:"0",top:"0",height:`${U}px`,display:"none"}),at=!1}T(),W.aspect=D/U,W.setViewOffset(D,U,(D-F)/2,0,F,U),W.updateProjectionMatrix(),lh()}const al=new ResizeObserver(Ia);c.onCleanup(()=>al.disconnect());const ol=new IntersectionObserver(([m])=>{Xo=m.isIntersecting,mn.setEnabled(Ot()&&!kt&&!Vt.matches),Xo?Ct():(O?.suspend(),wr(),tr(),pt&&nr(),ir()),Bt()});c.onCleanup(()=>ol.disconnect()),ol.observe(R||i);const ll=()=>{mn.setEnabled(Ot()&&!kt&&!Vt.matches),document.hidden?(O?.suspend(),wr(),tr(),pt&&nr(),ir()):Ct(),Bt()},cl=m=>{if(m.preventDefault(),!P||!p){e?.();return}g=!0,ir(),mn.setEnabled(!1),O?.suspend(),Bt(),i.style.display="none",R.style.visibility="",e?.()},ul=()=>{g&&(g=!1,v.shadowMap.needsUpdate=v.shadowMap.enabled,Ia(),Ct())},hl=()=>{mn.setEnabled(Ot()&&!kt&&!Vt.matches),wr(),Vt.matches&&Jt&&(yn.value=Jt.target,yn.velocity=0,Jt=null,Sn()),tr(),Vt.matches&&pt&&nr(),ir(),Ct(),Bt()};if(document.addEventListener("visibilitychange",ll),Vt.addEventListener("change",hl),i.addEventListener("webglcontextlost",cl),i.addEventListener("webglcontextrestored",ul),c.onCleanup(()=>{document.removeEventListener("visibilitychange",ll),Vt.removeEventListener("change",hl),i.removeEventListener("webglcontextlost",cl),i.removeEventListener("webglcontextrestored",ul),r?.(null)}),M&&h!=="setup"){const m=Object.values(ti).map(le=>({button:le,position:new B,material:null,iconVisible:!0}));let D,F,U;const Y=()=>{U=Ze.visible,Ze.visible=!1;for(const le of m)le.position.copy(le.button.group.position),le.button.group.position.copy(le.button.restPosition),le.material=le.button.face.material,le.iconVisible=le.button.icon.visible,le.button.face.material=un,le.button.icon.visible=!1;D=ni.visible,F=gi.rotation.z,ni.visible=!1,gi.rotation.z=0},Q=()=>{Ze.visible=U;for(const le of m)le.button.group.position.copy(le.position),le.button.face.material=le.material,le.button.icon.visible=le.iconVisible;ni.visible=D,gi.rotation.z=F},Ce=[new B(-2.335,.635,hr),new B(2.335,.635,hr),new B(2.335,.13,hr),new B(-2.335,.13,hr)];(!n||!o||P)&&(N=FM({parent:i.parentElement,renderer:v,scene:he,faces:[...IM([-2.46,po-2.685,.01],[2.46,po+2.685,hr],.18),{name:"panel",corners:Ce}],enabled:()=>Ot()&&Wn(),beforeCapture:Y,afterCapture:Q,captureCamera:le=>{if(le.name!=="front"&&le.name!=="panel")return null;const ze=le.corners.map(bi=>bi.clone().project(W)),Je=ze.map(bi=>(bi.x+1)*ue/2),mt=ze.map(bi=>(1-bi.y)*Le/2),Pt=Math.min(...Je),Ht=Math.min(...mt),gn=W.view,Si=W.clone();return Si.setViewOffset(gn?.fullWidth||ue,gn?.fullHeight||Le,(gn?.offsetX||0)+Pt,(gn?.offsetY||0)+Ht,Math.max(...Je)-Pt,Math.max(...mt)-Ht),Si},paintFace:(le,ze,Je,mt)=>{if(le.name!=="panel"){const Ln=Je/le.corners[0].distanceTo(le.corners[1]),Wt=mt/le.corners[0].distanceTo(le.corners[3]),hn=.18;if(ze.save(),le.name==="front"||le.name==="back")ze.globalCompositeOperation="destination-in",ze.beginPath(),ze.roundRect(0,0,Je,mt,hn*Math.min(Ln,Wt)),ze.fill();else{const bn=le.corners[1].clone().sub(le.corners[0]),si=le.corners[3].clone().sub(le.corners[0]).cross(bn).normalize(),ts=.08+Math.max(0,si.y)*.07,mh=ze.createLinearGradient(0,0,0,mt),jd=Ar=>ht.color.clone().multiplyScalar(Math.max(.18,Ar/.08)).getStyle(),Ua=(Ar,rr,dl)=>Math.exp(-.5*((Ar-rr)/dl)**2);for(let Ar=0;Ar<=64;Ar++){const rr=Ar/64,dl=ts*(.55+.45*Math.sin(rr*Math.PI)),Jd=-.035*(Ua(rr,.22,.035)+Ua(rr,.74,.035)),Qd=.025*(Ua(rr,.28,.04)+Ua(rr,.8,.04));mh.addColorStop(rr,jd(Math.max(0,dl+Jd+Qd)))}ze.globalCompositeOperation="copy",ze.fillStyle=mh,ze.fillRect(0,0,Je,mt)}ze.restore()}if(le.name!=="front"&&le.name!=="panel")return;const Pt=le.corners[0],Ht=Je/le.corners[0].distanceTo(le.corners[1]),gn=mt/le.corners[0].distanceTo(le.corners[3]),Si=se?.75:0,bi=Ln=>{const Wt=Ln.reduce((bn,Ei)=>bn+(Ei.x-Pt.x)*Ht,0)/Ln.length,hn=Ln.reduce((bn,Ei)=>bn+(Pt.y-Ei.y)*gn,0)/Ln.length;ze.beginPath(),Ln.forEach((bn,Ei)=>{let si=(bn.x-Pt.x)*Ht,ts=(Pt.y-bn.y)*gn;si+=Math.sign(Wt-si)*Si,ts+=Math.sign(hn-ts)*Si,Ei?ze.lineTo(si,ts):ze.moveTo(si,ts)}),ze.closePath(),ze.fill()};if(ze.save(),ze.globalCompositeOperation="destination-out",le.name==="front")se||bi(Ce);else for(const{object:Ln,radius:Wt,depth:hn}of ji){const bn=Ln.localToWorld(new B(0,0,hn));ze.beginPath(),ze.ellipse((bn.x-Pt.x)*Ht,(Pt.y-bn.y)*gn,Math.max(.01,Wt*Ht-Si),Math.max(.01,Wt*gn-Si),0,0,ui),ze.fill()}ze.restore()},onReady:()=>{se?.refresh(!0),Bt()}})),k=RM({element:ae,perspective:()=>parseFloat(l?.style.getPropertyValue("--cd-camera-lens"))||1100,frameRate:se?0:n?ap:ac,cadenceAnimation:()=>i.parentElement.querySelector(".cd-deck-software-disc canvas")?.getAnimations().find(le=>le.id==="cd-software-disc-spin"),canAlign:()=>Ot()&&!kt&&!Vt.matches,canSkip:()=>N?.visible&&Wn(),skipTransform:Ju,onSeatEnd:Bt,canRun:()=>{if(!N?.visible||!Ot()||kt||Vt.matches||Ta||!xt.isPlaying||!xt.currentTrack||!(xt.audibleTrackId===xt.currentTrack.id||xt.currentTime>0)||!mn.isAnimating()||er||wa||!Wn())return!1;const le=O?.status();return!le?.playing&&!le?.pending&&!O?.camera},remaining:()=>mn.remainingMs()}),o||(O=wM({surface:R,renderer:v,scene:he,motionClock:ip,frameRate:n?60:0,enabled:()=>Ot()&&!kt&&!Vt.matches&&Wn(),points:()=>(Tt.updateWorldMatrix(!0,!1),ya.forEach((le,ze)=>Sa[yr.length+ze].copy(le).applyMatrix4(Tt.matrixWorld)),Sa),captureCamera:le=>{const ze=W.clone();return Sn(ze,{theta:le,phi:0,roll:-le*.065/.28,zoom:0,lift:0}),ze},captureFrameQuad:le=>Uu.map(ze=>{const Je=ze.clone().project(le);return{x:(Je.x+1)*ue/2,y:(1-Je.y)*Le/2}}),beforeCapture:Y,afterCapture:Q,captureOverlays:le=>({disc:La(le),controls:Vs(le)}),onPose:ju,onRest:()=>{S||(N?.visible||es(),yi(!0),Bt())}}))}Ia();const uh=P?gh.subscribe(Gd):null;c.onCleanup(()=>uh?.());function hh(m,D=Ta){el(),mn.sync(m);const F=m.currentTrack?.id!==xt.currentTrack?.id,U=qu;m.currentTrack!==void 0&&(qu=!0);const Y=!!xt.currentTrack,Q=xt,Ce=xt.isShuffle,le=m.isPlaying!==xt.isPlaying,ze=m.isShuffle!==xt.isShuffle||m.isRepeatOne!==xt.isRepeatOne,Je=m.volume!==xt.volume,mt=F?Math.sign((m.isShuffle?m.currentShuffleIndex:m.currentIndex)-(xt.isShuffle?xt.currentShuffleIndex:xt.currentIndex)):0,Pt=F||D!==Ta||["currentIndex","duration","volume","isPlaying","isShuffle","isRepeatOne","source"].some(Wt=>m[Wt]!==xt[Wt]);(F||m.currentTime!==xt.currentTime||m.isPlaying!==xt.isPlaying)&&(Gu=m.currentTime||0,Hu=performance.now(),F&&(jr=!1)),xt=m,Ta=D;const Ht=(135-xt.volume*270)*Math.PI/180;U?Je&&ks("volume",ni.rotation.z,Ht,140,Wt=>{ni.rotation.z=Wt,gi.rotation.z=Wt}):ni.rotation.z=gi.rotation.z=Ht;const gn=!!xt.currentTrack,Si=gn&&xt.isPlaying;Yu||(Yu=!0,th(_o,!0));const bi=[gn,Si,xt.isShuffle,xt.isRepeatOne].join(":"),Ln=bi!==Xu;if(Ln){Xu=bi;for(const Wt of["play","shuffle","repeat"]){const hn=ti[Wt],bn=Wt==="play"?gn:Wt==="shuffle"?xt.isShuffle:xt.isRepeatOne,Ei=Wt==="play"&&Si?"pause":Wt;bn===hn.selected&&Ei===hn.kind||(hn.face.material=bn?jn:un,Hd(`icon:${Wt}`,hn.iconCanvas,hn.iconMap,si=>{si.clearRect(0,0,128,128),Uf(si,Ei,128)},U),hn.selected=bn,hn.kind=Ei,U&&ks(`feedback:${Wt}`,Math.min(hn.icon.scale.x,.94),1,200,si=>hn.icon.scale.setScalar(si)))}}if(U&&F&&mt&&!M){const Wt=ti[mt>0?"next":"previous"].icon;ks(`skip:${mt}`,Wt.position.x-mt*.018,0,180,hn=>{Wt.position.x=hn})}U&&(F&&Y?M&&o?o(mt||1,Q,m):P&&gh.isConnected()||Jo(mt<0?"previous":"next"):!le&&ze&&Jo(m.isShuffle!==Ce?"shuffle":"repeat")),M?(Ln||Je)&&Ct():Ct(Pt,Ln||Je),Bt()}function fh(m,D,F=sn||O?.camera||W){const U=sn?i.parentElement:R||i;if(u){const Y=u(m,D,F===zs);if(!Y||!U.clientWidth||!U.clientHeight)return!1;const Q=i.parentElement;if(N?.visible&&F===W){const ze=se&&k.transform()||getComputedStyle(ae).transform,Je=new DOMMatrix(ze&&ze!=="none"?ze:void 0),mt=parseFloat(l.style.getPropertyValue("--cd-motion-origin-x"))||Q.clientWidth/2,Pt=parseFloat(l.style.getPropertyValue("--cd-motion-origin-y"))||Q.clientHeight/2,Ht=new st().makeTranslation(mt,Pt,0).multiply(new st().fromArray(Je.toFloat64Array())).multiply(new st().makeTranslation(-mt,-Pt,0));return NM(ba.ray,N.matrix,Ht,{x:Y.x*Q.clientWidth,y:Y.y*Q.clientHeight},!!se)}const Ce=U===Q?0:U.offsetLeft,le=U===Q?0:U.offsetTop;Wo.set((Y.x*Q.clientWidth-Ce)/U.clientWidth*2-1,-(Y.y*Q.clientHeight-le)/U.clientHeight*2+1)}else{const Y=U.getBoundingClientRect();if(!Y.width||!Y.height)return!1;Wo.set((m-Y.left)/Y.width*2-1,-(D-Y.top)/Y.height*2+1)}return ba.setFromCamera(Wo,F),!0}const dh=[et,qt,ht,It,pn],$d=dh.map(m=>({color:m.color.clone(),metalness:m.metalness,roughness:m.roughness,bumpScale:m.bumpScale,clearcoat:m.clearcoat,clearcoatRoughness:m.clearcoatRoughness})),Zd=it.color.clone();function ph(m){if(S)return;const D=tp(m),F=JSON.stringify(D);if(Qe===F)return;Qe=F;const U=new lt(D.bodyColor);dh.forEach((Q,Ce)=>{const le=$d[Ce];D.bodyColor===Na.bodyColor?Q.color.copy(le.color):(Q.color.copy(U),Ce===1&&Q.color.lerp(new lt("#ffffff"),.035),Ce===2&&Q.color.multiplyScalar(.72),Ce===3&&Q.color.lerp(new lt("#ffffff"),.045)),D.finish==="brushed"?Object.assign(Q,{metalness:le.metalness,roughness:le.roughness,bumpScale:le.bumpScale,clearcoat:le.clearcoat,clearcoatRoughness:le.clearcoatRoughness}):Object.assign(Q,D.finish==="matte"?{metalness:.08,roughness:.68,bumpScale:4e-4,clearcoat:0,clearcoatRoughness:.4}:{metalness:.3,roughness:.16,bumpScale:0,clearcoat:1,clearcoatRoughness:.1}),Q.needsUpdate=!0}),it.color.copy(D.bodyColor===Na.bodyColor?Zd:U.clone().lerp(new lt("#ffffff"),.28)),He=D.accentColor;const Y=He===Na.accentColor?new lt(ne):new lt(He).lerp(new lt("#ffffff"),.18);un.color.set(He),un.emissive.set(He),jn.color.copy(Y),jn.emissive.copy(Y),Vn.color.set(D.lid==="smoked"?"#667386":"#c4cfd8"),Vn.opacity=D.lid==="smoked"?.32:.115,Ui.color.set(D.lid==="smoked"?"#7f8c9e":"#adb5bb");for(const Q of Lu)Dd(Q);Hn=Gn=!0,hh(xt),Ct()}const fl=i.parentElement;c.onCleanup(()=>{delete fl.cdPerformance}),fl.cdPerformance=async()=>{const m=performance.now(),D=se?.status(),F=v.info.render.frame;await new Promise(Q=>setTimeout(Q,2e3));const U=se?.status(),Y=(performance.now()-m)/1e3;return{gpu:U,fps:D&&U?Math.round((U.draws-D.draws)/Y):null,uploadsPerSecond:D&&U?(U.uploads-D.uploads)/Y:null,uploadMBPerSecond:D&&U?(U.uploadedBytes-D.uploadedBytes)/Y/1e6:null,sceneFramesPerSecond:(v.info.render.frame-F)/Y,volume:N?.status(),motion:k?.status()}},ph(d),await c.checkpoint(!0);const Kd=v.getRenderTarget();try{M||v.setRenderTarget(q),await v.compileAsync(he,W),c.check();const m=new Hs,D=new Map;if(he.traverse(F=>{if(!F.isMesh||!F.castShadow)return;const U=F.material.shadowSide??{0:1,1:0,2:2}[F.material.side];D.has(U)||D.set(U,C(new md({side:U})));const Y=F.clone(!1);Y.material=D.get(U),m.add(Y)}),await v.compileAsync(m,$.shadow.camera),c.check(),!M){const F=new Hs;F.add(new vn(Et.geometry,Oi),new vn(Bi.geometry,Os)),v.setRenderTarget(H),await v.compileAsync(F,W,he),c.check(),await v.compileAsync(De,Ye)}}finally{v.setRenderTarget(Kd)}return await c.waitForGpu(v),await c.checkpoint(!0),_=!1,h==="setup"&&!document.hidden&&(Da(),await c.waitForGpu(v),await c.waitForPaint(),await c.checkpoint(!0)),al.observe(b),Ct(),{setState:hh,refreshDiscArtwork:Bt,beginDiscExchange(){wa=!0,clearTimeout(vi),vi=0,Kr=!1,Qr();let m=Promise.resolve();if(!P){er||sn?Qo():O?.stop(),k?.reset(kt||Vt.matches||!Ot(),220);const D=xe.theta-de.theta;(pt||Math.abs(Math.atan2(Math.sin(D),Math.cos(D)))>1e-7||Math.abs(xe.phi-de.phi)>1e-7)&&(n?(nr(),yi(),Ct()):il(),pt&&(m=new Promise(F=>$o.add(F))))}return Bt(),Promise.all([m,k?.whenAligned()])},expediteDiscExchange(){k?.expediteAlignment()},seatDisc(){k?.seat(),Bt()},setDiscExchangeSliding(m){Bs=!!m,l?.classList.toggle("is-disc-exchanging",Bs||br),clearTimeout(vi),vi=0,m?Kr=!1:(wa=!1,Kr=!0,vi=setTimeout(()=>{vi=0,Kr=!1,Bt()},240)),Bt()},setDiscSwipeActive(m){br!==!!m&&(br=!!m,br&&(clearTimeout(vi),vi=0,Kr=!1),l?.classList.toggle("is-disc-exchanging",Bs||br),Bt())},setPlaybackMotionEnabled(m){k?.setEnabled(m),Bt()},playbackMotionStatus(){return k?.status()},playbackVolumeStatus(){return N?.status()},gpuVolumeStatus(){return se?.status()},setInitialPlayback(m){h==="setup"||_e===m||(_e=m,O?.suspend(),a?.(null),Qr(),Object.assign(de,m?If:z),m||n||kt||Vt.matches||!Ot()?(nr(),yi(),Ct()):il())},reactToAction:Jo,setAppearance:ph,closeLid(){return S?Promise.resolve(!1):(th(_o),$t?new Promise(m=>{Ko.add(m)}):Promise.resolve(!0))},setActive(m){Sr=m,R&&(R.style.display=Sr?"block":"none"),!Sr||g?i.style.display="none":M&&(i.style.display=Wn()?"none":"block"),Sr||es(),mn.setEnabled(Ot()&&!kt&&!Vt.matches),Sr?Ct():(O?.suspend(),wr(),tr(),pt&&nr(),ir()),Bt()},setPowerSave(m){m!==kt&&(kt=m,mn.setEnabled(Ot()&&!kt&&!Vt.matches),kt&&(O?.suspend(),wr(),tr(),pt&&nr()),v.shadowMap.enabled=!A&&(!kt||M),v.shadowMap.needsUpdate=v.shadowMap.enabled,ir(),Ia(),Bt())},rotateBy(m,D){wa||P||n||(O?.suspend(),Ft&&Qr(),Yr=performance.now(),pt&&nl(),pt=null,xe.theta+=m*.008,xe.phi=Fn(xe.phi+D*.008,.22,2.65),lh())},reset:il,setControlMotionEnabled(m){jo=m,m||(wr(),Ct())},press(m,D){const F=ti[m];if(F){el();const U=F.restPosition.y-(D?.026:0);ks(`press:${m}`,F.group.position.y,U,D?90:160,Y=>{F.group.position.y=Y,Y===U&&!Ft&&(v.shadowMap.needsUpdate=!0)}),Ct()}},hitTest(m,D){if(!fh(m,D))return null;const F=ba.intersectObject(ie,!0);for(const U of F){if(U.object.userData.ignoreHit)continue;let Y=U.object;for(;Y&&Y!==ie;){if(Y.userData.action)return Y.userData.action;Y=Y.parent}return P||n?null:"rotate"}return null},discAngleAt(m,D){return!fh(m,D,zs||O?.camera||W)||(ku.constant=-(N?.visible?hr:.63),!ba.ray.intersectPlane(ku,Vu))?null:(Ea.copy(Vu),Ze.worldToLocal(Ea),Math.atan2(Ea.z,Ea.x))},progress:$u,turnDisc(m){if(jr||(mn.hold($u()),Ca=!!N?.visible,k?.reset(kt||Vt.matches||!Ot()),Ca||ih(!0)),jr=!0,qo=Fn(m,0,1),M&&!oh()){Bt();return}mn.turn(qo),Ct(!0,!1)},releaseDisc(m=!1){jr=!1,mn.release(),Ca||ih(!1,m),Ca=!1,Bt()},setCover(m){if(m===Wu)return;Wu=m;const D=++Aa;if(Dn&&(Dn.onload=null,Dn.onerror=null),!m){const F=Se.map;Se.map=null,F&&(G.delete(F),F.dispose()),Se.needsUpdate=!0,Ct();return}Dn=new Image,Dn.crossOrigin="anonymous",Dn.decoding="async",Dn.onload=()=>{if(S||D!==Aa)return;const F=Dn,U=Math.min(F.naturalWidth,F.naturalHeight),Y=Math.min(GM,U),Q=Ai(Y,Y,le=>op(le,Y,F)),Ce=Se.map;Se.map=be(Q,!0),Se.map.center.set(.5,.5),Ce||(Se.needsUpdate=!0),Ce&&(G.delete(Ce),Ce.dispose()),Ct(!0,!Ce)},Dn.onerror=()=>{if(S||D!==Aa)return;const F=Se.map;Se.map=null,F&&(G.delete(F),F.dispose()),Se.needsUpdate=!0,Ct()},Dn.src=m},dispose(){delete fl.cdPerformance,clearTimeout(vi),vi=0,k?.dispose(),se?.dispose(),me?.remove(),N?.dispose(),l?.classList.remove("has-crop","has-volume","is-live-disc"),uh?.(),wr(),S=!0,pt=null,Zo(),O?.dispose(),$t=null,Qu(!1),Aa++;for(const m of Jn)m.onload=null;Dn&&(Dn.onload=null,Dn.onerror=null),ir(),al.disconnect(),ol.disconnect(),document.removeEventListener("visibilitychange",ll),Vt.removeEventListener("change",hl),i.removeEventListener("webglcontextlost",cl),i.removeEventListener("webglcontextrestored",ul),r?.(null),$.shadow.map?.dispose(),G.forEach(m=>m.dispose());for(const{batch:m}of Hr)m.dispose();_i?.dispose(),R?.remove();for(const{patch:m}of ji)m.width=m.height=0,m.remove();Object.assign(i.style,{display:""}),R&&Object.assign(i.style,{position:"",left:"",top:"",width:"",height:"",marginLeft:""}),v.dispose(),v.forceContextLoss()}}}export{ty as createCdDeckScene};
