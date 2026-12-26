import {readFileSync,writeFileSync} from 'node:fs'
const asset = name=>readFileSync('dist/'+name,'utf8')
function inline(text) {
  return text.replace(/(calm|laugh|logo|duck)\.svg/g,file=>'data:image/svg+xml;base64,'+Buffer.from(asset(file)).toString('base64'))
}
const script=['boot','cards','words','qr','share','app'].map(name=>inline(asset(name+'.js'))).join('\n;\n')
const html=inline(asset('index.html'))
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+asset('style.css')+'</style>')
  .replace(/<template id="analytics">.*?<\/template>/,'')
  .replace(/<script defer.*<\/script>\n/g,'')
  .replace('</body>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script></body>')
writeFileSync('接话小抄·高赞版.html',html)
