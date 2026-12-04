import os
import re
import glob

target_port = os.environ.get('TARGET_PORT', '3342').strip()

nginx_block = f"""
    # --------------------------------------------------------------------------
    # VEXORA API Reverse Proxy -> Port {target_port}
    # --------------------------------------------------------------------------
    location /api-vexora {{
        rewrite ^/api-vexora/?$ / break;
        rewrite ^/api-vexora/(.*)$ /$1 break;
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
        client_max_body_size 100M;
    }}
"""

candidate_files = set(
    glob.glob('/etc/nginx/sites-available/*') +
    glob.glob('/etc/nginx/sites-enabled/*') +
    glob.glob('/etc/nginx/conf.d/*')
)

updated_files = []
for file_path in candidate_files:
    if not os.path.isfile(file_path):
        continue
    try:
        with open(file_path, 'r') as f:
            content = f.read()
    except Exception:
        continue

    if 'hiwayapi.com' not in content:
        continue

    print(f"Found hiwayapi.com in: {file_path}")

    # Clean old /api-vexora blocks (idempotent re-runs)
    cleaned = re.sub(r'\s*location\s+\^?~?\s*/api-vexora[^{]*\{[^}]*\}', '', content)

    parts = cleaned.split("server {")
    updated_parts = [parts[0]]

    for part in parts[1:]:
        if "hiwayapi.com" in part:
            last_brace = part.rfind("}")
            if last_brace != -1:
                part = part[:last_brace] + nginx_block + part[last_brace:]
        updated_parts.append(part)

    new_content = "server {".join(updated_parts)

    try:
        with open(file_path, 'w') as f:
            f.write(new_content)
        updated_files.append(file_path)
    except Exception as e:
        print(f"Error writing to {file_path}: {e}")

print(f"✅ Successfully updated Nginx in files: {updated_files}")
