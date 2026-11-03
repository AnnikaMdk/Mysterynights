const sharp=require('E:/Mysterynights/node_modules/sharp');const O=process.argv[2];const pre=process.argv[3]||'board-';const n=+(process.argv[4]||8);
(async()=>{const parts=[];for(let i=0;i<n;i++){parts.push({input:await sharp(O+'/'+pre+i+'.png').flatten({background:'#120a10'}).resize(800,450,{fit:'contain',background:'#333'}).toBuffer(),left:(i%2)*800,top:Math.floor(i/2)*450});}
await sharp({create:{width:1600,height:450*Math.ceil(n/2),channels:4,background:'#333'}}).composite(parts).png().toFile(O+'/sheet.png');})()
