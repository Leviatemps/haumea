/** Isolated Web Audio smoke test. Run with node scripts/audio/check.mjs. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { chromium } from 'playwright'
import ts from 'typescript'

const root = new URL('../../', import.meta.url)
const js = ts.transpileModule(readFileSync(new URL('src/audio.ts', root), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
}).outputText
const server = createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' })
    res.end(`<!doctype html><link rel="icon" href="data:,"><button>Audio</button>
<script type="module">
import {Sound} from './sound.js'
window.sound = new Sound()
document.querySelector('button').onclick = () => sound.unlock()
</script>`)
  } else if (req.url === '/sound.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' })
    res.end(js)
  } else if (/^\/assets\/audio\/[a-z]+\.(wav|mp3)$/.test(req.url)) {
    res.writeHead(200, { 'Content-Type': req.url.endsWith('wav') ? 'audio/wav' : 'audio/mpeg' })
    res.end(readFileSync(new URL('public' + req.url, root)))
  } else {
    res.writeHead(404)
    res.end()
  }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  const local = '/usr/bin/chromium'
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || (existsSync(local) ? local : undefined),
    args: ['--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', line => {
    if (['warning', 'error'].includes(line.type())) errors.push(line.text())
  })
  page.on('response', r => { if (!r.ok()) errors.push(r.url()) })
  await page.goto('http://127.0.0.1:' + server.address().port)
  assert.equal(await page.evaluate(() => !!sound.env), false)
  await page.click('button')
  await page.waitForFunction(() => sound.reel && sound.loops.size === 3 && sound.env.ctx.state === 'running')
  const result = await page.evaluate(async () => {
    const {ctx,out} = sound.env
    const analyser = ctx.createAnalyser()
    out.connect(analyser)
    const data = new Float32Array(analyser.fftSize)
    const pause = millis => new Promise(resolve => setTimeout(resolve, millis))
    const peak = () => {
      analyser.getFloatTimeDomainData(data)
      return Math.max(...data.map(x => Math.abs(x)))
    }
    const durations = Object.fromEntries([...sound.loops].map(([key,{source}]) => [key,source.buffer.duration]))
    durations.echos = sound.reel.duration
    sound.set(.56,.75,false)
    sound.update('running',10,'jungle',true)
    sound.play('start')
    for (const [i,name] of ['jump','land','slide','lane','turn','bonus','shield','roar','crash','death','click'].entries()) {
      sound.update('running',10+i,['bridge','temple','hill','falls'][i%4],i!==0)
      sound.play(name,(i-5)/5)
      await pause(125)
    }
    const theme=sound.loops.get('monume').source
    if(!theme.loop || theme.playbackRate.value!==1 || theme.buffer.numberOfChannels!==2)throw Error('Incorrect soundtrack playback')
    const mixed = peak()
    sound.update('pause',0,'bridge',false)
    sound.set(.56,.75,true)
    await pause(530)
    const muted = peak()
    sound.set(1,0,false)
    await pause(630)
    const score = peak()
    sound.set(0,.95,false)
    await pause(480)
    sound.play('coin')
    await pause(110)
    const fx = peak()
    const sampleRate = ctx.sampleRate
    sound.dispose()
    return {durations, sampleRate, mixed, muted, score, fx}
  })
  console.log(result)
  assert.deepEqual(errors, [])
  assert.ok(Math.abs(result.durations.monume - 144) < .1)
  assert.ok(Math.abs(result.durations.echos - 18.2) < .005)
  for (const key of ['score','fx','mixed']) assert.ok(result[key] > .001, key)
  assert.ok(result.muted < .0001)
} finally {
  await browser?.close()
  server.close()
}
