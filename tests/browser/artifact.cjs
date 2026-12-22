// Development only. Run from the repository root. The user download stays dependency-free.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {name,version} = require('../../package.json');
const sha = data => createHash('sha256').update(data).digest('hex');
const zip = path.resolve(process.env.RELEASE_ZIP || fs.readFileSync('release/current.txt','utf8').trim());
const digest = sha(fs.readFileSync(zip));
assert.equal(digest,fs.readFileSync(zip+'.sha256','utf8').trim().split(/\s+/)[0],'ZIP checksum mismatch');
const html = execFileSync(process.platform==='win32'?'python':'python3', [
  '-c','import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))',
  zip,name+'/'+name+'.html'
],{maxBuffer:4*1024*1024});
assert.equal(sha(html),sha(fs.readFileSync('dist/'+name+'.html')),
  'This ZIP differs from dist. Run npm run package and set RELEASE_ZIP to its printed path.');
const out = path.resolve('output','browser',version+'-'+digest.slice(0,12));
fs.mkdirSync(out,{recursive:true});
const file = path.join(out,name+'.html');
fs.writeFileSync(file,html);
console.log('Verified release HTML',file);
module.exports={out,file,digest,zip,version,htmlSha256:sha(html)};
