#!/bin/sh
# Builds the UltraNautic Hub Windows app into ../desktop/UltraNauticHub.exe and writes ../desktop/version.txt
# (the app updates itself when that number is higher than its own VERSION in main.go). Pure Go, no C compiler:
# works on Linux, Mac or Windows. Needs Go and go-winres (go install github.com/tc-hib/go-winres@latest) for the
# icon and Windows manifest in winres/. On every release raise VERSION in main.go.
set -e
cd "$(dirname "$0")"
GOWINRES=${GOWINRES:-$(go env GOPATH)/bin/go-winres}
"$GOWINRES" make --arch amd64
mkdir -p ../desktop
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o ../desktop/UltraNauticHub.exe .
sed -n 's/^\s*VERSION = \([0-9]*\).*/\1/p' main.go > ../desktop/version.txt
echo built ../desktop/UltraNauticHub.exe "(version $(cat ../desktop/version.txt))"
