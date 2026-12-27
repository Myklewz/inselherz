#!/bin/bash
# Baut die startfertigen Programme neu (braucht Go ab 1.22). Nach dem Hochladen holen sich alle Laptops die neue Version selbst.
set -e
cd "$(dirname "$0")"
export CGO_ENABLED=0 GOARCH=amd64
v="$(date -u +%Y%m%d%H%M%S)"
GOOS=linux go build -trimpath -ldflags "-s -w -X main.version=$v" -o inselherz-linux .
GOOS=windows go build -trimpath -ldflags "-s -w -X main.version=$v" -o Inselherz.exe .
echo "$v $(sha256sum < Inselherz.exe | cut -d' ' -f1) $(sha256sum < inselherz-linux | cut -d' ' -f1)" > version.txt
echo "Fertig: inselherz-linux und Inselherz.exe, Version $v"
