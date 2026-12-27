#!/bin/bash
# Richtet Inselherz auf Ubuntu ein (Ordner ~/Inselherz, Eintrag im Anwendungsmenü) und startet es.
# Updates holt sich das Programm danach selbst.
{
  set -e
  q="https://raw.githubusercontent.com/Myklewz/inselherz/main"
  z="$HOME/Inselherz"
  mkdir -p "$z"
  if [ ! -x "$z/inselherz-linux" ]; then
    echo "  Lade Inselherz herunter ..."
    curl -fL --progress-bar "$q/inselherz-linux" -o "$z/inselherz-linux.neu"
    chmod +x "$z/inselherz-linux.neu"
    mv "$z/inselherz-linux.neu" "$z/inselherz-linux"
  fi
  [ -e "$z/inselherz.png" ] || curl -fsSL "$q/inselherz.png" -o "$z/inselherz.png" || true
  m="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
  mkdir -p "$m"
  printf '[Desktop Entry]\nType=Application\nName=Inselherz\nComment=Abenteuer für zwei\nExec="%s/inselherz-linux"\nIcon=%s/inselherz.png\nTerminal=true\nCategories=Game;\n' "$z" "$z" > "$m/inselherz.desktop"
  exec "$z/inselherz-linux"
}
