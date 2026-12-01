import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
test('both photo controls are native image-only inputs, without forced camera capture',()=>{
  const inputs=html.match(/<input\b[^>]*type="file"[^>]*>/g);
  assert.equal(inputs.length,2);
  for(const input of inputs){
    assert.match(input,/accept="image\/\*"/);
    assert.match(input,/aria-label="[^"]+"/);
    assert.doesNotMatch(input,/\b(?:capture|multiple|hidden|webkitdirectory)\b/);
  }
  assert.match(inputs[0],/id="file"/);
  assert.match(inputs[1],/id="replace-file"/);
});
test('each native file input is inside its visible tap target',()=>{
  for(const id of ['choose','replace']){
    assert.match(html,new RegExp(`<label id="${id}"[^>]*>[\\s\\S]*?<input[^>]*type="file"[^>]*><\\/label>`));
  }
});
