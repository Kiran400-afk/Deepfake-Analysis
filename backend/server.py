from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse

HOST = '0.0.0.0'
PORT = int(os.getenv('PORT', '8000'))
ROOT_DIR = Path(__file__).resolve().parent.parent

RESULTS = {
    'Low': {
        'confidence': 93,
        'indicators': ['Natural blink cadence', 'Consistent skin texture', 'Stable spectral signature'],
        'recommendation': 'Safe to publish with standard review.',
        'anomaly': 0.11,
    },
    'Moderate': {
        'confidence': 68,
        'indicators': ['Minor lip-sync drift', 'Frame interpolation artifacts', 'Unexpected frequency spikes'],
        'recommendation': 'Route for analyst verification before distribution.',
        'anomaly': 0.43,
    },
    'High': {
        'confidence': 87,
        'indicators': ['Facial boundary halo', 'Voiceprint mismatch', 'Temporal inconsistency under motion'],
        'recommendation': 'Quarantine asset and trigger incident workflow.',
        'anomaly': 0.86,
    },
}


def json_response(handler: BaseHTTPRequestHandler, code: int, payload: dict) -> None:
    body = json.dumps(payload).encode('utf-8')
    handler.send_response(code)
    handler.send_header('Content-Type', 'application/json')
    handler.send_header('Content-Length', str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


def file_response(handler: BaseHTTPRequestHandler, file_path: Path, head_only: bool = False) -> None:
    if not file_path.exists() or not file_path.is_file():
        return json_response(handler, 404, {'error': 'not_found'})

    body = file_path.read_bytes()
    mime, _ = mimetypes.guess_type(str(file_path))
    content_type = mime or 'application/octet-stream'

    handler.send_response(200)
    handler.send_header('Content-Type', content_type)
    handler.send_header('Content-Length', str(len(body)))
    handler.end_headers()
    if not head_only:
        handler.wfile.write(body)


class Handler(BaseHTTPRequestHandler):
    def _resolve_static_path(self):
        relative = urlparse(self.path).path.lstrip('/')
        requested = ROOT_DIR / (relative if relative else 'index.html')

        if requested.is_dir():
            requested = requested / 'index.html'

        if not requested.exists() and '.' not in Path(relative).name:
            requested = ROOT_DIR / 'index.html'

        return requested

    def do_HEAD(self):
        path = self.path.rstrip('/') or '/'

        if path == '/api/health':
            return json_response(self, 200, {'status': 'ok', 'service': 'deepfake-analysis-backend'})

        if path.startswith('/api/'):
            return json_response(self, 404, {'error': 'not_found'})

        return file_response(self, self._resolve_static_path(), head_only=True)

    def do_GET(self):
        path = self.path.rstrip('/') or '/'

        if path == '/api/health':
            return json_response(self, 200, {'status': 'ok', 'service': 'deepfake-analysis-backend'})

        if path.startswith('/api/'):
            return json_response(self, 404, {'error': 'not_found'})

        return file_response(self, self._resolve_static_path())

    def do_POST(self):
        path = self.path.rstrip('/') or '/'
        if path != '/api/analyze':
            return json_response(self, 404, {'error': 'not_found'})

        try:
            content_length = int(self.headers.get('Content-Length', '0'))
            raw = self.rfile.read(content_length) if content_length > 0 else b'{}'
            payload = json.loads(raw.decode('utf-8'))
        except (ValueError, json.JSONDecodeError):
            return json_response(self, 400, {'error': 'invalid_json'})

        risk = payload.get('risk', 'Moderate')
        mode = payload.get('mode', 'Real-time')
        media = payload.get('media', 'live-camera-priority')
        result = RESULTS.get(risk, RESULTS['Moderate'])

        return json_response(
            self,
            200,
            {
                'risk': risk if risk in RESULTS else 'Moderate',
                'mode': mode,
                'media': media,
                **result,
            },
        )

    def log_message(self, format: str, *args):
        return


if __name__ == '__main__':
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f'App listening on http://{HOST}:{PORT}')
    server.serve_forever()
