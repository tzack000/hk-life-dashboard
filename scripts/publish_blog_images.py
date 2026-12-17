#!/usr/bin/env python3
"""把时光博客的微博原图同步到服务器 $DATA_DIR/blog-images/（或本地预览目录）。

在存有原图文件夹的电脑上运行：

    python3 scripts/publish_blog_images.py /path/to/images --dry-run
    python3 scripts/publish_blog_images.py /path/to/images
    python3 scripts/publish_blog_images.py /path/to/images --stage-only public/data/blog-images

原图目录按 <mblogid>/01.jpg 结构组织，与 src/data/weibo-blog-data.json 中的 images 字段对应。
服务器目录会与本地文件夹保持一致，上传前请确认图片中不含不愿公开的隐私信息。
"""

import argparse
import os
import shlex
import shutil
import subprocess
import sys
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
REMOTE_SUBDIR = "blog-images"
REMOTE_STAGING = "/var/tmp/blog-images-upload"
RSYNC_CHMOD = "--chmod=Du+rwx,Dg+rx,Do+rx,Fu+r,Fg+r,Fo+r"
REPO_ROOT = Path(__file__).resolve().parent.parent


def load_env(env_path: Path) -> dict:
    env = {}
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            env[key.strip()] = value.strip().strip('"').strip("'")
    for key in ("SERVER_HOST", "SERVER_USER", "SERVER_PORT", "DATA_DIR", "WEB_DIR", "SITE_DOMAIN"):
        if os.environ.get(key):
            env[key] = os.environ[key]
    return env


def scan_images(folder: Path):
    files = []
    total_bytes = 0
    for path in sorted(folder.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(folder)
        if any(part.startswith(".") for part in rel.parts):
            continue
        if path.suffix.lower() in IMAGE_EXTS:
            size = path.stat().st_size
            files.append((rel.as_posix(), size))
            total_bytes += size
    return files, total_bytes


def run(cmd):
    print("$", " ".join(shlex.quote(part) for part in cmd))
    subprocess.run(cmd, check=True)


def stage_local(folder: Path, target: Path, files):
    if target.exists():
        shutil.rmtree(target)
    target.mkdir(parents=True, exist_ok=True)
    for rel, _ in files:
        dest = target / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(folder / rel, dest)


def upload(folder: Path, env: dict):
    host, user = env.get("SERVER_HOST"), env.get("SERVER_USER")
    if not host or not user:
        sys.exit("缺少 SERVER_HOST / SERVER_USER，请检查项目 .env")
    port = env.get("SERVER_PORT", "22")
    data_dir = env.get("DATA_DIR") or f"{env.get('WEB_DIR', '/var/www/kai-tak-rental')}/data"
    remote_dir = f"{data_dir.rstrip('/')}/{REMOTE_SUBDIR}/"
    target = f"{user}@{host}"
    ssh = ["ssh", "-p", port, target]

    run(ssh + [f"rm -rf {shlex.quote(REMOTE_STAGING)} && mkdir -p {shlex.quote(REMOTE_STAGING)}"])
    run(["rsync", "-a", "--info=progress2", "-e", f"ssh -p {port}", f"{folder}/", f"{target}:{REMOTE_STAGING}/"])
    run(
        ssh
        + [
            f"sudo mkdir -p {shlex.quote(remote_dir)} && "
            f"sudo rsync -a --delete {RSYNC_CHMOD} {shlex.quote(REMOTE_STAGING)}/ {shlex.quote(remote_dir)} && "
            f"rm -rf {shlex.quote(REMOTE_STAGING)}"
        ]
    )
    domain = env.get("SITE_DOMAIN")
    if domain:
        print(f"\n已发布。打开 https://{domain}/blog 查看原图（静态路径：/data/{REMOTE_SUBDIR}/）")


def main():
    parser = argparse.ArgumentParser(description="发布时光博客微博原图到服务器或本地预览目录")
    parser.add_argument("folder", help="原图目录（包含按 mblogid 分类的图片文件）")
    parser.add_argument("--dry-run", action="store_true", help="只统计图片数量与大小，不复制或上传")
    parser.add_argument(
        "--stage-only",
        metavar="DIR",
        help="只复制到本地目录供预览（如 public/data/blog-images，已被 .gitignore 忽略）",
    )
    parser.add_argument("--env", default=str(REPO_ROOT / ".env"), help="服务器连接配置 .env 路径")
    args = parser.parse_args()

    folder = Path(args.folder).expanduser().resolve()
    if not folder.is_dir():
        sys.exit(f"找不到目录：{folder}")

    files, total_bytes = scan_images(folder)
    mb = total_bytes / (1024 * 1024)
    print(f"扫描到 {len(files)} 张图片，共 {mb:.1f} MB")
    if not files:
        sys.exit("目录中没有可发布的图片文件")

    if args.dry_run:
        return

    if args.stage_only:
        target = Path(args.stage_only).expanduser().resolve()
        stage_local(folder, target, files)
        print(f"已复制到本地预览目录：{target}")
        return

    upload(folder, load_env(Path(args.env)))


if __name__ == "__main__":
    main()
