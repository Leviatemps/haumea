import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {build} from 'vite'

// Use the actual released renderer, separate from the game and PWA bundle.
const revision='ddc234923b72524efa4d909cb3e3f1450f356680'
const web=process.argv.includes('--web')
const baseline='.build/portraits/v22'
if(spawnSync('git',['cat-file','-e',revision],{stdio:'ignore'}).status!==0){
  // GitHub Pages checks out only HEAD. Retrieve just the pinned baseline.
  if(web&&process.env.GITHUB_ACTIONS==='true'){
    execFileSync('git',['fetch','--no-tags','--depth=1','origin',revision],{stdio:'inherit'})
  }else if(web){
    console.warn('Historique V22 absent. Compilation du jeu seul.')
    process.exit(0)
  }else throw new Error('La comparaison nécessite la révision Git '+revision)
}
mkdirSync(baseline,{recursive:true})
const archive=execFileSync('git',['archive',revision,'src/firenze','src/hero.ts'],{maxBuffer:10*1024*1024})
execFileSync('tar',['-xf','-','-C',baseline],{input:archive})
const {output}=await build({
  configFile:false,publicDir:false,resolve:{alias:{'three/webgpu':'three'}},
  build:{write:false,reportCompressedSize:false,chunkSizeWarningLimit:850,
    rollupOptions:{input:'scripts/portraits/main.js',output:{inlineDynamicImports:true}}}
})
const script=output.find(chunk=>chunk.type==='chunk'&&chunk.isEntry).code
const source=name=>readFileSync('scripts/portraits/'+name,'utf8')
function data(file,mime){
  return 'data:'+mime+';base64,'+readFileSync('public/assets/'+file).toString('base64')
}
const assets={}
if(!web){
  assets['hero.glb']=data('models/hero.glb','model/gltf-binary')
  for(const sample of ['faces','weave','visages','draperie','seta']){
    const name='firenze-'+sample+'.webp'
    assets[name]=data('textures/'+name,'image/webp')
  }
}
const css=source('style.css').replace(/\/assets\/fonts\/([\w-]+\.woff2)/g,
  (url,font)=>web?'.'+url:data('fonts/'+font,'font/woff2'))
const code='globalThis.localFirenze='+JSON.stringify(assets)+';\n'+script.replaceAll('</script','<\\/script')
const page=source('index.html')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./main.js"></script>',()=>'<script type="module">'+code+'</script>')
const destination=web?'dist/Firenze-Atelier.html':'Firenze-Atelier.html'
writeFileSync(destination,page)
console.log('Atelier prêt dans '+destination)
