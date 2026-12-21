# PETXANTE — servidor estático local.
# Sirve la carpeta del proyecto en http://localhost:8787 sin caché
# (imprescindible para iterar y para que el GPS funcione en localhost).

import http.server
import socketserver
import sys

PUERTO = 8787


class Manejador(http.server.SimpleHTTPRequestHandler):
    # .mjs y .js como JavaScript; SimpleHTTPRequestHandler no conoce .mjs.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.mjs': 'text/javascript',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.html': 'text/html',
        '.mp3': 'audio/mpeg',
    }

    def end_headers(self):
        # Sin caché: cada recarga toma los archivos actuales.
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, formato, *args):
        sys.stdout.write('[petxante] %s\n' % (formato % args))
        sys.stdout.flush()


class Servidor(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    print(f'PETXANTE sirviendo en http://localhost:{PUERTO}  (Ctrl+C para salir)')
    try:
        with Servidor(('', PUERTO), Manejador) as httpd:
            httpd.serve_forever()
    except KeyboardInterrupt:
        print('\nServidor detenido.')


if __name__ == '__main__':
    main()
