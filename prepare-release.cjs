/* Optional local publishing helper. Not needed on the hosting server. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const source of ['style.css','main.js','world.js','vendor/three.js']){
  const content=fs.readFileSync(path.join(root,source));const hash=crypto.createHash('sha256').update(content).digest('hex').slice(0,10);const extension=path.extname(source),stem=source.slice(0,-extension.length),release=stem+'.'+hash+extension;
  fs.writeFileSync(path.join(root,release),content);
  const escapedStem=stem.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const escapedExtension=extension.replace('.','\\.');
  const pattern=new RegExp('(src|href)="\\./'+escapedStem+'(?:\\.[a-f0-9]{10})?'+escapedExtension+'(?:\\?[^"\\s]*)?"','g');let count=0;html=html.replace(pattern,(_,attribute)=>{count++;return attribute+'="./'+release+'"';});if(count!==1)throw Error('Expected one asset reference for '+source+', found '+count);
  console.log(source+' -> '+release);
}
if(!html.includes('rel="canonical"'))html=html.replace('</head>','<link rel="canonical" href="https://graffiti.scit.edu/">\n</head>');
fs.writeFileSync(path.join(root,'index.html'),html);
