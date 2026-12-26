import {readFileSync,writeFileSync,cpSync,readdirSync} from 'node:fs'
import {generate} from './qr.mjs'
// Only copy the public source files. Refuse unexpected files in the upload folder.
const expected=new Set(['404.html','_headers','app.js','boot.js','calm.svg','cards.js','duck.svg','index.html','laugh.svg','logo.svg','og.png','share.js','style.css','words.js'])
for(const file of expected)cpSync('src/'+file,'dist/'+file)
for(const file of readdirSync('dist'))if(!expected.has(file)&&file!=='qr.js')throw Error('Unexpected deployment file: '+file)
globalThis.window={}
await import('../dist/cards.js')
await import('../dist/words.js')
for(const card of window.cards){
  // Editorial order and public, per-prompt ordinals must survive the build.
  const {replies,source}=card
  if(!replies.length || source.views!==null || typeof source.threadsReviewed!=='boolean')throw Error('Missing source context '+card.id)
  for(const [i,r] of replies.entries()){
    if(r.id!==String(i+1)||!['calm','laugh'].includes(r.kind)||!r.text.trim()||/[\r\n]/.test(r.text))throw Error('Invalid reply '+card.id)
    if(r.nested&&!source.threadsReviewed)throw Error('Unverified thread '+card.id)
    if(r.likes===null&&r.thousand)throw Error('Missing like count '+card.id)
  }
  const translation=window.words.en[card.id]
  if(!translation || !translation.scene || !translation.question || translation.advice?.length!==2 || translation.replies.some(reply=>!reply.trim()) || translation.replies.length!==card.replies.length) throw Error('Translation mismatch '+card.id)
}
generate(window.cards)
const version=JSON.parse(readFileSync('package.json')).version
const index=readFileSync('dist/index.html','utf8')
writeFileSync('dist/index.html',index.replace(/id="release">v[\d.]+/,'id="release">v'+version))
await import('./pack.mjs')
