import glob
import os
import re
import sys

target_port = os.environ.get('TARGET_PORT', '3342').strip()
nginx_root = os.environ.get('NGINX_ROOT', '/etc/nginx').rstrip('/')
domain_marker = 'hiwayapi.com'
prefix = '/api-tanakra'

nginx_block = f"""
    # --------------------------------------------------------------------------
    # Tanakra API health/status alias -> port {target_port}
    # URL publik: https://{domain_marker}{prefix}
    # Aplikasi tetap memakai https://api-tanakra.candelion.co.id/api/v1 agar
    # cookie sesi SameSite=Strict tetap terkirim.
    # --------------------------------------------------------------------------
    location {prefix} {{
        rewrite ^{prefix}/?$ / break;
        rewrite ^{prefix}/(.*)$ /$1 break;
        proxy_pass http://127.0.0.1:{target_port};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_buffering off;
        client_max_body_size 55M;
    }}
"""

patterns = [
    f'{nginx_root}/sites-available/*',
    f'{nginx_root}/sites-enabled/*',
    f'{nginx_root}/conf.d/*.conf',
    f'{nginx_root}/nginx.conf',
    f'{nginx_root}/**/*.conf',
]

candidates = set()
for pattern in patterns:
    for path in glob.glob(pattern, recursive=True):
        if os.path.isfile(path):
            candidates.add(os.path.realpath(path))

updated_files = []
found_domain = False

for file_path in sorted(candidates):
    try:
        with open(file_path, 'r') as handle:
            content = handle.read()
    except OSError:
        continue

    if domain_marker not in content:
        continue

    found_domain = True
    print(f'Menemukan {domain_marker} di: {file_path}')

    # Hapus blok lama agar aman dijalankan berulang.
    cleaned = re.sub(
        r'\s*location\s+\^?~?\s*' + re.escape(prefix) + r'[^{]*\{[^}]*\}',
        '',
        content,
    )

    parts = cleaned.split('server {')
    updated_parts = [parts[0]]

    for part in parts[1:]:
        if domain_marker in part:
            last_brace = part.rfind('}')
            if last_brace != -1:
                part = part[:last_brace] + nginx_block + part[last_brace:]
        updated_parts.append(part)

    new_content = 'server {'.join(updated_parts)

    try:
        with open(file_path, 'w') as handle:
            handle.write(new_content)
        updated_files.append(file_path)
    except OSError as error:
        print(f'Gagal menulis {file_path}: {error}')
        sys.exit(1)

if not found_domain:
    print(
        f'::warning::Server block {domain_marker} tidak ditemukan di {nginx_root}. '
        'Alias /api-tanakra tidak dipasang; periksa konfigurasi nginx hiwayapi.com.'
    )
    sys.exit(0)

print(f'Blok {prefix} dipasang pada: {updated_files}')
