import * as T from 'three'

export type Cast={classic:T.Texture,extra:T.Texture}

// Landmarks in bind space. Both eye and face meshes use the same projection.
export function portrait(material:T.MeshStandardMaterial,atlas:Cast,expression?:T.Vector4){
 material.customProgramCacheKey=()=>expression?'sh-runner':'sh-resident'
 material.onBeforeCompile=shader=>{
   const vars='varying vec3 skinPoint; varying vec4 identity;\n'
   shader.uniforms.portraits={value:atlas.classic}
   if(expression)shader.uniforms.expression={value:expression}
   else shader.uniforms.extra={value:atlas.extra}
   shader.vertexShader=vars+(expression?'uniform vec4 expression;\n':'attribute vec4 portraitId;\n')+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ${expression?`
       skinPoint=vec3(position.x*1.13,position.y-1.691,.012+position.z*1.07);
       identity=expression;
       float jaw=smoothstep(.04,.087,-skinPoint.y)*(1.-smoothstep(.102,.156,-skinPoint.y));
       transformed.y-=jaw*.003*identity.z*smoothstep(.028,.07,skinPoint.z);
     `:`
       skinPoint=position;
       identity=portraitId;
       float jaw=1.-smoothstep(-.109,-.04,position.y);
       float bridge=smoothstep(.087,.132,position.z);
       float feminine=mod(identity.x,2.);
       transformed.x*=1.+jaw*(identity.w*.21-.102*feminine);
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
       float eyes=.425,lips=.776;
       float u=.506+q.x*4.05;
       float v=mix(eyes,lips,(.008-q.y)/.074);
       u+=identity.w*.012*(1.-smoothstep(.003,.013,eyelid));
       v-=identity.x*.012*(1.-smoothstep(.002,.016,abs(q.y-.025)));
       float speak=identity.z*(1.-smoothstep(.015,.032,xFace));
       v-=speak*.013*smoothstep(lips-.013,lips+.026,v);
       vec2 st=clamp(vec2(u,1.-v),.001,.999);
       vec3 face=texture2D(portraits,st).rgb;
       vec3 lid=texture2D(portraits,vec2(st.x,.619)).rgb;
       float lash=1.-smoothstep(.0005,.0017,abs(q.y-.006-4.*pow(abs(xFace-.0355),2.)));
       face=mix(face,lid*(1.-.84*lash),blink);
       float blend=smoothstep(.018,.056,q.z)*(1.-smoothstep(.059,.086,q.y))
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
       v-=blink*.094+speak*.037*smoothstep(lips-.028,lips+.06,v);
       vec2 localUV=clamp(vec2(u,1.-v),.025,.975);
       vec3 face=recent?texture2D(extra,(vec2(mod(tile,6.),3.-floor((tile-12.)/6.))+localUV)/vec2(6.,4.)).rgb:
         texture2D(portraits,(vec2(column,2.-row)+localUV)/vec2(4.,3.)).rgb;
       float blend=smoothstep(.023,.061,q.z)*(1.-smoothstep(.026,.049,q.y))
         *(1.-smoothstep(.083,.112,-q.y))*(1.-smoothstep(.067,.093,xFace));
     `}
     face*=1.-speak*.71*(1.-smoothstep(.005,.021,abs(v-lips)));
     diffuseColor.rgb=mix(diffuseColor.rgb,face*1.08,blend);
     ${expression?`
       // Continue the fabric under the shoulder and sleeve seams. The
       // wrists and hands are outside the sleeve in the bind pose.
       if(xFace>.263&&xFace<.748)diffuseColor.rgb=vec3(.008,.028,.046);
       if(xFace>.128&&xFace<=.263&&q.y<-.126&&q.y>-.202)diffuseColor.rgb=vec3(.009,.065,.09);
     `:''}
   `)
   if(expression)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float shine=smoothstep(.028,.064,q.y)+smoothstep(.043,.079,xFace);
     roughnessFactor=mix(roughnessFactor,.32,blend*min(1.,shine)*identity.x);
   `)
 }
}
