import {copyFileSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

function files(dir){
  return readdirSync(join('dist',dir),{withFileTypes:true}).flatMap(entry=>{
    const path=dir+entry.name
    return entry.isDirectory()?files(path+'/'):[path]
  })
}
const assets=['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',...files('assets/')].sort()
const worker=readFileSync('scripts/offline.js','utf8')
const hash=createHash('sha256').update(worker)
for(const file of assets)hash.update(file).update(readFileSync(join('dist',file)))
writeFileSync('dist/sw.js',`const version='${hash.digest('hex').slice(0,20)}', files=${JSON.stringify(assets)};\n`+worker)
// The offline worker strips query strings from index.html, so a release
// link needs a separate online entry while a previous tab is still open.
copyFileSync('dist/index.html','dist/jouer.html')
