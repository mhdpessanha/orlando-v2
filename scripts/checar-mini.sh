#!/bin/bash
# Checagem do Mac Mini antes da viagem: confere o que faria o site sumir enquanto
# não tem ninguém em casa pra religar. SÓ LÊ — não muda nenhuma configuração.
#
# Uso (no Mini):  scripts/checar-mini.sh
# Sai com 0 se está tudo certo, 1 se algum item pede atenção.

set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

REPO="$(cd "$(dirname "$0")/.." && pwd)"
SITE="https://orlando.pessanhaserver.com.br/login"
JOB="br.com.pessanhaserver.orlando-deploy"
PENDENTES=0

ok()      { echo "  ok       $*"; }
atencao() { echo "  ATENÇÃO  $*"; PENDENTES=$((PENDENTES + 1)); }
titulo()  { echo; echo "$*"; }

titulo "Energia: se a luz cair, o Mini volta sozinho?"
PM="$(pmset -g 2>/dev/null)"
if echo "$PM" | grep -Eq '^[[:space:]]*autorestart[[:space:]]+1'; then
  ok "religa sozinho quando a energia volta"
else
  atencao "não religa depois de queda de energia  →  sudo pmset -a autorestart 1"
fi
if echo "$PM" | grep -Eq '^[[:space:]]*sleep[[:space:]]+0'; then
  ok "nunca dorme"
else
  atencao "o Mini pode dormir  →  sudo pmset -a sleep 0"
fi

titulo "Login: depois de religar, o Docker e o deploy sobem sem ninguém digitar a senha?"
# o Docker e o launchd do deploy só rodam com o usuário logado
if defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser >/dev/null 2>&1; then
  ok "login automático ligado ($(defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser))"
else
  atencao "sem login automático: depois de uma queda de energia o Mini para na tela de senha e o site não volta  →  Ajustes > Usuários e Grupos > Iniciar sessão automaticamente"
fi
if fdesetup status 2>/dev/null | grep -q "FileVault is On"; then
  atencao "FileVault ligado: o disco pede senha no boot e o login automático não funciona"
else
  ok "FileVault desligado (não trava o boot)"
fi
if [ "$(defaults read /Library/Preferences/com.apple.SoftwareUpdate AutomaticallyInstallMacOSUpdates 2>/dev/null)" = "1" ]; then
  atencao "o macOS instala atualizações sozinho e pode reiniciar no meio da viagem  →  Ajustes > Geral > Atualização de Software > Atualizações Automáticas"
else
  ok "macOS não instala atualização grande sozinho"
fi

titulo "Docker e containers"
if docker info >/dev/null 2>&1; then
  ok "Docker respondendo"
  APP="$(docker ps -q --filter "label=com.docker.compose.project=orlando-v2" --filter "label=com.docker.compose.service=app" | head -1)"
  if [ -n "$APP" ]; then
    ok "container do site no ar"
    POLITICA="$(docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' "$APP" 2>/dev/null)"
    case "$POLITICA" in
      unless-stopped|always) ok "o container volta sozinho (restart: $POLITICA)" ;;
      *) atencao "o container não volta sozinho (restart: ${POLITICA:-nenhum})" ;;
    esac
  else
    atencao "container do site não está rodando  →  scripts/deploy-auto.sh --agora"
  fi
  TUNNEL="$(docker ps --format '{{.Names}} {{.Image}}' | grep -i cloudflare | head -1)"
  if [ -n "$TUNNEL" ]; then
    ok "tunnel da Cloudflare no ar (${TUNNEL%% *})"
    NOME="${TUNNEL%% *}"
    POLITICA="$(docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' "$NOME" 2>/dev/null)"
    case "$POLITICA" in
      unless-stopped|always) ok "o tunnel volta sozinho (restart: $POLITICA)" ;;
      *) atencao "o tunnel não volta sozinho (restart: ${POLITICA:-nenhum})  →  conferir ~/docker/cloudflare" ;;
    esac
  else
    atencao "não achei o container do tunnel da Cloudflare  →  conferir ~/docker/cloudflare"
  fi
else
  atencao "Docker não está respondendo"
fi
if launchctl print "gui/$(id -u)/$JOB" >/dev/null 2>&1; then
  ok "deploy automático carregado no launchd"
else
  atencao "deploy automático não está carregado  →  ver scripts/deploy-auto.plist"
fi

titulo "O site responde?"
CODIGO="$(curl -s -o /dev/null -m 10 -w '%{http_code}' http://localhost:3000/login 2>/dev/null)"
[ "$CODIGO" = "200" ] && ok "no Mini (localhost:3000)" || atencao "localhost:3000 respondeu ${CODIGO:-nada}"
CODIGO="$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$SITE" 2>/dev/null)"
[ "$CODIGO" = "200" ] && ok "pela internet ($SITE)" || atencao "$SITE respondeu ${CODIGO:-nada}"

titulo "Dados"
LIVRE="$(df -g "$REPO" 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -n "$LIVRE" ] && [ "$LIVRE" -ge 10 ]; then
  ok "${LIVRE} GB livres no disco"
else
  atencao "pouco espaço em disco (${LIVRE:-?} GB livres) — o build do deploy precisa de folga"
fi
if [ -n "$(find "$REPO/data/backups" -type f -mtime -30 2>/dev/null | head -1)" ]; then
  ok "há backup do banco dos últimos 30 dias em data/backups/"
else
  atencao "nenhum backup recente do banco em data/backups/ (o deploy faz um a cada publicação)"
fi
if command -v sqlite3 >/dev/null 2>&1 && [ -f "$REPO/data/orlando.db" ]; then
  # createdAt é gravado em milissegundos; sync roda a cada 30 min
  ULTIMO="$(sqlite3 -readonly "$REPO/data/orlando.db" \
    "select cast((strftime('%s','now') - max(createdAt)/1000) / 60 as integer) from SyncLog where status = 'ok';" 2>/dev/null)"
  if [ -n "$ULTIMO" ] && [ "$ULTIMO" -le 90 ]; then
    ok "planilha sincronizada há $ULTIMO min"
  else
    atencao "último sync da planilha com sucesso há ${ULTIMO:-?} min (o normal é até 30)"
  fi
  ERROS="$(sqlite3 -readonly "$REPO/data/orlando.db" \
    "select group_concat(distinct aba) from SyncLog where status = 'erro' and createdAt/1000 > strftime('%s','now') - 86400;" 2>/dev/null)"
  [ -z "$ERROS" ] && ok "nenhuma aba com erro de sync nas últimas 24 h" || atencao "abas com erro de sync nas últimas 24 h: $ERROS"
fi

echo
if [ "$PENDENTES" -eq 0 ]; then
  echo "Tudo certo: o Mini está pronto pra ficar sozinho."
else
  echo "$PENDENTES item(ns) pedem atenção antes de viajar."
fi
[ "$PENDENTES" -eq 0 ]
