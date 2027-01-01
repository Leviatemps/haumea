import * as T from 'three'

export type Cast={classic:T.Texture,extra:T.Texture}

// Landmarks in bind space. Both eye and face meshes use the same projection.
export function portrait(material:T.MeshStandardMaterial,atlas:Cast,expression?:T.Vector4){
 material.customProgramCacheKey=()=>expression?'sh-runner':'sh-resident'
 material.onBeforeCompile=shader=>{
   const vars='varying vec3 skinPoint; varying vec4 identity;\n'+(expression?'':'varying vec2 look;\n')
   shader.uniforms.portraits={value:atlas.classic}
   if(expression)shader.uniforms.expression={value:expression}
   else shader.uniforms.extra={value:atlas.extra}
   shader.vertexShader=vars+(expression?'uniform vec4 expression;\n':'attribute vec4 portraitId; attribute vec2 eyeMotion;\n')+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ${expression?`
       skinPoint=vec3(position.x*1.13,position.y-1.691,.012+position.z*1.07);
       identity=expression;
       float jaw=smoothstep(.04,.087,-skinPoint.y)*(1.-smoothstep(.102,.156,-skinPoint.y));
       transformed.y-=jaw*.003*identity.z*smoothstep(.028,.07,skinPoint.z);
     `:`
       skinPoint=position;
       identity=portraitId;
       look=eyeMotion;
       float age=step(30.,identity.x)+step(8.,identity.x)*(1.-step(12.,identity.x));
       float cheek=1.-smoothstep(.0,.049,abs(position.y+.03));
       float temple=smoothstep(.021,.087,position.y);
       transformed.x*=1.+.069*cheek*identity.w-.038*age*temple;
       transformed.y+=.004*age*cheek-.005*identity.w*temple;
       transformed.z+=.006*cheek*age;
       float jaw=1.-smoothstep(-.109,-.04,position.y);
       float bridge=smoothstep(.087,.132,position.z);
       float feminine=mod(identity.x,2.);
       transformed.x*=1.+jaw*(identity.w*.178-.083*feminine+.061*age);
       transformed.z+=bridge*(identity.w*.014-.004*feminine);
       transformed.y-=jaw*.006*identity.z;
       transformed.z-=jaw*.004*identity.z;
     `}
   `)
   shader.fragmentShader=vars+'uniform sampler2D portraits;\n'+(expression?'':'uniform sampler2D extra;\n')+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=skinPoint;
     float xFace=abs(q.x);
     float eyelid=length(vec2(xFace-.0355,1.66*(q.y-.008)));
     float blink=identity.y*(1.-smoothstep(.009,.021,eyelid));
     ${expression?`
       float eyes=.427,lips=.776;
       float u=.505+q.x*4.07;
       float v=mix(eyes,lips,(.008-q.y)/.074);
       // Fade into clean skin samples before the atlas reaches the fringe.
       float forehead=smoothstep(.037,.061,q.y);
       v=mix(v,.25+.012*sin(81.*q.x+112.*q.y),forehead);
       u=mix(u,.5+(u-.5)*.81,forehead);
       u+=identity.w*.012*(1.-smoothstep(.003,.013,eyelid));
       v-=identity.x*.012*(1.-smoothstep(.002,.016,abs(q.y-.025)));
       float speak=identity.z*(1.-smoothstep(.015,.032,xFace));
       v-=speak*.013*smoothstep(lips-.013,lips+.026,v);
       vec2 st=clamp(vec2(u,1.-v),.001,.999);
       // Recover detail in the close-up only. Clamp the local contrast
       // to avoid a bright outline at the hairline and around the lips.
       float detail=1.-smoothstep(.007,.024,max(fwidth(st.x),fwidth(st.y)));
       vec3 face=texture2D(portraits,st,-.38*detail).rgb;
       vec3 soft=texture2D(portraits,st,1.22).rgb;
       float features=1.-smoothstep(.014,.032,eyelid);
       float mouth=1.-smoothstep(.005,.021,abs(q.y+.066));
       float brow=1.-smoothstep(.004,.016,abs(q.y-.024));
       face+=clamp(face-soft,vec3(-.052),vec3(.046))*detail*(.21+.53*max(max(features,mouth),brow));
       float flush=identity.x*(1.-smoothstep(.007,.036,length(vec2(xFace-.046,q.y+.024))));
       face*=vec3(1.+.073*flush,1.-.042*flush,1.-.053*flush);
       vec2 pore=floor(q.xy*1770.);
       face*=1.+.034*detail*(fract(52.982*fract(dot(pore,vec2(.06711,.005837))))-.5);
       float glint=length(vec2(q.x-sign(q.x)*.0355+.0013,q.y-.0096));
       face+=vec3(.23,.22,.2)*detail*(1.-smoothstep(.00035,.0016+fwidth(q.y),glint));
       vec3 lid=texture2D(portraits,vec2(st.x,.619)).rgb;
       float lash=1.-smoothstep(.0005,.0017+fwidth(q.y),abs(q.y-.006-4.*pow(abs(xFace-.0355),2.)));
       face=mix(face,lid*(1.-.84*lash),blink);
       float blend=smoothstep(.018,.056,q.z)*(1.-smoothstep(.078,.102,q.y))
         *(1.-smoothstep(.09,.116,-q.y))*(1.-smoothstep(.058,.093,xFace));
     `:`
       float tile=floor(identity.x+.5),row=floor(tile*.25),column=mod(tile,4.);
       bool recent=tile>=12.;
       float eyes=recent?.335:.245+.013*mod(column,2.)-.007*step(.5,row)+.015*step(1.5,row);
       float lips=recent?.81:.744-.014*step(.5,row)+.019*step(1.5,row);
       float u=.5+q.x*((recent?5.65:6.55)-1.44*smoothstep(.035,.087,xFace));
       float v=mix(eyes,lips,(.008-q.y)/.074);
       v+=.075*smoothstep(.03,.065,q.y)-.078*smoothstep(.077,.116,-q.y);
       float speak=identity.z*(1.-smoothstep(.064,.204,abs(u-.5)));
       float aperture=1.-smoothstep(.007,.019,eyelid);
       u+=.018*look.x*aperture;
       v-=look.y*.182*(1.-smoothstep(.003,.018,abs(q.y-.027)));
       v-=speak*.045*smoothstep(lips-.028,lips+.06,v);
       vec2 localUV=clamp(vec2(u,1.-v),.025,.975);
       vec3 face=recent?texture2D(extra,(vec2(mod(tile,6.),3.-floor((tile-12.)/6.))+localUV)/vec2(6.,4.)).rgb:
         texture2D(portraits,(vec2(column,2.-row)+localUV)/vec2(4.,3.)).rgb;
       float edge=abs(q.y-.006+5.*pow(abs(xFace-.0355),2.));
       float line=1.-smoothstep(.00045,.0018+fwidth(q.y),edge);
       float glint=1.-smoothstep(.0001,.0015+fwidth(q.y),length(vec2(xFace-.034,q.y-.009)));
       face+=vec3(.27,.255,.24)*glint*(1.-blink);
       face=mix(face,diffuseColor.rgb*(.82-.68*line),blink);
       float blush=1.-smoothstep(.006,.045,length(vec2(xFace-.049,q.y+.03)));
       face*=vec3(1.+.09*blush,1.-.044*blush,1.-.04*blush);
       float blend=smoothstep(.02,.057,q.z)*(1.-smoothstep(.028,.052,q.y))
         *(1.-smoothstep(.083,.112,-q.y))*(1.-smoothstep(.067,.093,xFace));
     `}
     face*=1.-speak*.71*(1.-smoothstep(.005,.021,abs(v-lips)));
     diffuseColor.rgb=mix(diffuseColor.rgb,face*1.08,blend);
     ${expression?'':`
       diffuseColor.rgb*=1.-.19*smoothstep(.037,.068,q.y);
       diffuseColor.rgb*=1.-.19*smoothstep(.078,.132,-q.y);
     `}
     ${expression?`
       // Continue the fabric under the shoulder and sleeve seams. The
       // wrists and hands are outside the sleeve in the bind pose.
       if(xFace>.263&&xFace<.748)diffuseColor.rgb=vec3(.008,.028,.046);
       if(xFace>.128&&xFace<=.263&&q.y<-.126&&q.y>-.202)diffuseColor.rgb=vec3(.009,.065,.09);
     `:''}
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
     outgoingLight+=vec3(.085,.036,.018)*grazing*grazing*blend;
     #include <opaque_fragment>
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float shine=smoothstep(.028,.064,q.y)+smoothstep(.043,.079,xFace);
     float nose=1.-smoothstep(.008,.028,abs(q.x)+abs(q.y+.022)*.45);
     roughnessFactor=mix(roughnessFactor,.46,blend*min(1.,.51*shine+nose));
     ${expression?'roughnessFactor=mix(roughnessFactor,.39,detail*blend*identity.x*min(1.,shine+.7*nose)); roughnessFactor=mix(roughnessFactor,.32,blend*detail*(1.-blink)*(1.-smoothstep(.007,.014,eyelid)));':''}
   `)
 }
}
