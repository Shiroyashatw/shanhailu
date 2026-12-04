/* 測試共用（layout80 (A)）：像素對照的新基準＝main（6b3a9a6）＋刪除說書人／乞兒的 e943e5d（只套 js/，不含 3e 專用的 stage3d_e3_hint.js、stage3d_e3_town.js）。
 * 用暫時的 index 拼出一棵 git tree，回傳 tree sha；git show <tree>:<path> 可直接讀，不動工作目錄。 */
'use strict';
const { execSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const MAIN = '6b3a9a6269ae516c0076908026ccc5170fb6d9e7', DEL = 'e943e5d57125d92d45cf70d57669a0972b9e9c2d';
let TREE = null;
function baseTree() {
  if (TREE) return TREE;
  const idx = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shl-base-')), 'index'), env = Object.assign({}, process.env, { GIT_INDEX_FILE: idx }), run = (c, o) => execSync(c, Object.assign({ cwd: ROOT, env, maxBuffer: 1 << 26 }, o)).toString().trim();
  run('git read-tree ' + MAIN);
  const diff = execSync('git diff ' + DEL + '^ ' + DEL + ' -- js', { cwd: ROOT, maxBuffer: 1 << 26 });
  run('git apply --cached --exclude=js/stage3d_e3_hint.js --exclude=js/stage3d_e3_town.js', { input: diff });
  return (TREE = run('git write-tree'));
}
module.exports = { baseTree, MAIN, DEL };
if (require.main === module) console.log(baseTree());
