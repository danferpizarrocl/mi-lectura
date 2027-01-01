/* Copia la app publicada a www/, que es lo que va dentro de la APK. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),W=path.join(__dirname,'www');
fs.rmSync(W,{recursive:true,force:true});fs.mkdirSync(W);
for(const f of ['index.html','calc.js','boleta.js','foto.js','visor.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fuentes','vendor'])fs.cpSync(path.join(R,f),path.join(W,f),{recursive:true});
