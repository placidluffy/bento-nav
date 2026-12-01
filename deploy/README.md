# VPS 部署：Docker + GHCR + 宿主机 nginx

目标架构：

```text
push main
  -> GitHub Actions: 测试 -> 构建镜像 -> 推送 GHCR
  -> SSH 登录 VPS
  -> /opt/bento-nav/deploy/remote-deploy.sh
  -> docker compose pull + up
  -> 宿主机 nginx (443/TLS) -> 127.0.0.1:8080 -> 容器内 nginx -> dist
```

## 1. 一次性准备 VPS

假设 Ubuntu 22.04/24.04，使用 `deploy` 用户：

```bash
sudo adduser deploy
sudo usermod -aG docker deploy
sudo mkdir -p /opt/bento-nav /var/www/certbot
sudo chown -R deploy:deploy /opt/bento-nav
```

安装 Docker Engine + Compose v2、nginx、certbot：

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx curl
```

防火墙：

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

## 2. 拉取部署仓库

```bash
sudo -u deploy git clone https://github.com/placidluffy/bento-nav.git /opt/bento-nav
cd /opt/bento-nav
cp deploy/.env.example deploy/.env
# 编辑 deploy/.env
# PUBLIC_SITE_URL=https://nav.example.com
```

`deploy/.env` 不要提交；它保存生产域名。仓库是公开的，VPS 用 HTTPS clone 即可；如果以后改为私有，再给 deploy 用户配只读 deploy key。

## 3. 配置宿主机 nginx + TLS

1. 复制 `deploy/nginx-host.conf.example` 到 `/etc/nginx/conf.d/bento-nav.conf`；
2. 替换 `nav.example.com`；
3. 先只启用 HTTP/ACME 段，确保 `http://nav.example.com/.well-known/acme-challenge/` 可访问；
4. 申请证书：

```bash
sudo mkdir -p /var/www/certbot
sudo certbot certonly --webroot -w /var/www/certbot -d nav.example.com
```

5. 启用 443 反代配置：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

6. 验证 `https://nav.example.com/`，确认无误后再打开示例里的 HSTS。
7. 证书续期由 certbot 的 systemd timer 负责，可用 `sudo certbot renew --dry-run` 验证。

> 如果 VPS 使用宝塔/1Panel，不需要安装宿主机 nginx，直接用面板反向代理到 `127.0.0.1:8080`，证书在面板申请。

## 4. GHCR 可见性

CI 使用 `GITHUB_TOKEN` 推送镜像：

```text
ghcr.io/placidluffy/bento-nav:<sha>
ghcr.io/placidluffy/bento-nav:latest
```

推荐把 GHCR package 设为 public，VPS 可匿名 pull。如果保持 private，在 VPS 上执行一次：

```bash
echo "$GHCR_READ_TOKEN" | docker login ghcr.io -u placidluffy --password-stdin
```

Token 只需 `read:packages`，不要使用账号密码。

## 5. GitHub Actions 配置

Repository Settings → Secrets and variables → Actions：

| 类型     | 名称              | 说明                                           |
| -------- | ----------------- | ---------------------------------------------- |
| Variable | `PUBLIC_SITE_URL` | 例如 `https://nav.example.com`；构建镜像时固化 |
| Secret   | `VPS_HOST`        | VPS IP/域名                                    |
| Secret   | `VPS_USER`        | `deploy`                                       |
| Secret   | `VPS_PORT`        | SSH 端口，默认 22                              |
| Secret   | `VPS_SSH_KEY`     | 专用部署私钥                                   |
| Secret   | `VPS_KNOWN_HOSTS` | `ssh-keyscan -H <host>` 的结果                 |

把 `VPS_SSH_KEY` 对应公钥加入 `/home/deploy/.ssh/authorized_keys`。不要复用 root 或个人私钥。

## 6. 首次部署

先确保 GHCR 已有 `latest` 镜像：在 GitHub 上配置 `PUBLIC_SITE_URL` 后手动运行一次 `CI/CD`（或在本地 build/push）。

然后在 VPS 上手动执行一次，确认镜像与 compose 配置：

```bash
cd /opt/bento-nav
IMAGE_TAG=latest bash deploy/remote-deploy.sh
```

之后 push 到 `main`（或在 Actions 里手动 `Run workflow`），GitHub Actions 会自动：

1. 跑测试与构建；
2. 构建并推送 GHCR 镜像；
3. SSH 到 VPS 执行 `remote-deploy.sh`；
4. 健康检查失败自动回滚到上一个成功 tag。

## 7. 更新 / 回滚

更新由 CI 完成，不需要登录 VPS。手动回滚：

```bash
cd /opt/bento-nav
IMAGE_TAG=<previous-sha> docker compose --env-file deploy/.env up -d --remove-orphans
printf '%s\n' "<previous-sha>" > deploy/.previous-image-tag
```

查看状态：

```bash
docker compose --env-file deploy/.env ps
docker compose --env-file deploy/.env logs -f --tail=100
curl -I https://nav.example.com/
```

## 8. 常见问题

- **401 pulling GHCR**：package 仍为 private，或 VPS 未 `docker login ghcr.io`。
- **image/deploy job 被跳过**：仓库没有配置 `PUBLIC_SITE_URL` Variable；配置后重新 push 或手动运行 workflow。
- **canonical/sitemap 域名错误**：`PUBLIC_SITE_URL` GitHub Variable 不对，改后重新跑 image job。
- **502/504**：容器未启动或宿主机反代端口不是 8080；检查 `docker compose ps` 与 `curl 127.0.0.1:8080/`。
- **证书失败**：80 端口被占用、DNS 未生效、或 ACME 路径未放行。
- **磁盘增长**：配置 GHCR retention，VPS 保留最近几个版本后手动清理旧镜像。
- **VPS 上不要手改 git 仓库**：`remote-deploy.sh` 会 `git reset --hard origin/main`。
