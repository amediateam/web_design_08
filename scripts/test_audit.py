import unittest
from audit import Assets, map_refs, import_refs, map_summary, same_origin
class Tests(unittest.TestCase):
    def test_html(self):
        p=Assets()
        p.feed('<script type="module" src="/assets/main.js"></script><link rel="modulepreload" href="/assets/chunk.js"><link rel="stylesheet" href="/style.css">')
        self.assertEqual(p.refs,[('/assets/main.js','js'),('/assets/chunk.js','js'),('/style.css','css')])
    def test_map(self):
        self.assertEqual(map_refs('//# sourceMappingURL=a.js.map'),['a.js.map'])
        self.assertEqual(map_summary(b'{"version":3,"sources":["a.ts"],"sourcesContent":["x"]}')["embedded_count"],1)
        with self.assertRaises(ValueError): map_summary(b'{"version":2}')
    def test_edges(self):
        self.assertEqual(import_refs('import("./chunk.js"); import x from "./x.js"'),['./chunk.js','./x.js'])
    def test_origin(self):
        self.assertTrue(same_origin('https://tara.com/x'))
        self.assertFalse(same_origin('https://tara.com.example/x'))
        self.assertFalse(same_origin('https://tara.com@other.example/x'))
if __name__ == '__main__': unittest.main()
