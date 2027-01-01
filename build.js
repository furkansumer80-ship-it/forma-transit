import fs from 'node:fs';
fs.mkdirSync('public',{recursive:true});
for(const file of ['index.html','style.css','app.js','model.js','vendor','studies','models','assets']){
  fs.cpSync(file,'public/'+file,{recursive:true});
}
