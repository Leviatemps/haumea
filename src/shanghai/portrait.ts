import * as T from 'three'

// Landmarks in bind space. Crop the skin before the hairline and blend
// temples and jaw back into the original three-dimensional complexion.
export function portrait(material:T.MeshStandardMaterial,atlas:T.Texture,runner=false){
 material.customProgramCacheKey=()=>runner?'sh-runner':'sh-resident'
 material.onBeforeCompile=shader=>{
   const vars='varying vec3 skinPoint; varying vec4 identity;\n'
   shader.uniforms.portraits={value:atlas}
   shader.vertexShader=vars+(runner?'':'attribute vec4 portraitId;\n')+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ${runner?`
       skinPoint=vec3(position.x*1.13,position.y-1.691,.012+position.z*1.07);
       identity=vec4(0.);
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
   shader.fragmentShader=vars+'uniform sampler2D portraits;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=skinPoint;
     float tile=floor(identity.x+.5),row=floor(tile*.25),column=mod(tile,4.);
     float eyes=.245+.013*mod(column,2.)-.007*step(.5,row)+.015*step(1.5,row);
     float lips=.744-.014*step(.5,row)+.019*step(1.5,row);
     float u=.5+q.x*(6.55-1.56*smoothstep(.035,.087,abs(q.x)));
     float v=mix(eyes,lips,(.008-q.y)/.074);
     v+=.075*smoothstep(.03,.065,q.y)-.078*smoothstep(.077,.116,-q.y);
     float blink=identity.y*(1.-smoothstep(.004,.015,abs(q.y-.008)))*smoothstep(.01,.027,abs(q.x));
     float speak=identity.z*(1.-smoothstep(.064,.204,abs(u-.5)));
     v-=blink*.094+speak*.037*smoothstep(lips-.028,lips+.06,v);
     vec2 st=(vec2(column,2.-row)+clamp(vec2(u,1.-v),.025,.975))/vec2(4.,3.);
     vec3 face=texture2D(portraits,st).rgb;
     face*=1.-speak*.71*(1.-smoothstep(.005,.021,abs(v-lips)));
     float blend=smoothstep(.023,.061,q.z)*(1.-smoothstep(.026,.049,q.y))
       *(1.-smoothstep(.083,.112,-q.y))*(1.-smoothstep(.067,.093,abs(q.x)));
     diffuseColor.rgb=mix(diffuseColor.rgb,face*1.08,blend);
   `)
 }
}
