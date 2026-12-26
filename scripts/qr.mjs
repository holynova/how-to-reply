import QRCode from 'qrcode'
import {writeFileSync} from 'node:fs'

export const home='https://reply.xiaosang.cc/'
export function generate(cards){
  const matrices={}
  for (const card of cards) for (const lang of ['','?lang=en']) {
    const url=home+lang+'#'+card.id
    const {size,data}=QRCode.create(url,{errorCorrectionLevel:'M'}).modules
    const bits=Buffer.alloc(Math.ceil(data.length/8))
    data.forEach((v,i)=>{bits[i>>3]|=v<<(i%8)})
    matrices[url]=[size,bits.toString('base64')]
  }
  writeFileSync('dist/qr.js','window.replyQR = '+JSON.stringify(matrices,null,1)+';\n')
}
