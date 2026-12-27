"""Local SDK bridge. Requires Node 24 and installed repository dependencies."""
import json, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def evaluate(source, readings):
    """Compile an Oracle predicate and evaluate it without passing readings in argv."""
    if type(source) is not str or type(readings) is not list or any(type(v) is not int for v in readings):
        raise ValueError("expected program text and integer list")
    js = """
    import {compile} from './src/compiler.mjs';
    import fs from 'node:fs';
    const [source,values]=JSON.parse(fs.readFileSync(0,'utf8'));
    const p=compile(source);
    console.log(JSON.stringify({id:p.digest,answer:p.run(values),name:p.name}));
    """
    r=subprocess.run(['node','--input-type=module','-e',js],cwd=ROOT,text=True,
                     input=json.dumps([source,readings]),capture_output=True,timeout=15)
    if r.returncode:
        raise ValueError(r.stderr)
    return json.loads(r.stdout)

if __name__ == '__main__':
    text=(ROOT/'examples/reserve.zko').read_text()
    assert evaluate(text,[99,100,101,130])['answer']
    assert not evaluate(text,[99,99,101,130])['answer']
    print("Python bridge passed")
