import json, time, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
MODE = {'m': 'ok'}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['content-length'])))
        if self.path == '/mode':
            MODE['m'] = body['m']; self.send_response(200); self.end_headers(); self.wfile.write(b'{}'); return
        assert self.headers.get('x-api-key') == 'test-key'
        open('/tmp/ai_last.json', 'w').write(json.dumps(body))
        if MODE['m'] == 'slow': time.sleep(9)
        if MODE['m'] == 'error':
            self.send_response(500); self.end_headers(); self.wfile.write(b'{}'); return
        self.send_response(200); self.send_header('content-type', 'application/json'); self.end_headers()
        self.wfile.write(json.dumps({'content': [{'type': 'text', 'text': 'MOCK: It is sulphate-free, as the brand brief states.'}]}).encode())
HTTPServer(('127.0.0.1', 3999), H).serve_forever()
