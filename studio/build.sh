#!/bin/sh
# builds the single-file app: index.html (Nautic Studio, owner-only beta of the reworked Nautic Editor)
cd "$(dirname "$0")"
{
  printf '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="theme-color" content="#121316">\n<title>Nautic Studio</title>\n<link rel="icon" href="icons/nautic10-192.png">\n<link rel="apple-touch-icon" href="icons/nautic10-touch.png">\n<meta name="mobile-web-app-capable" content="yes">\n'
  # beta gate: only the Outernautica hub account opens Nautic Studio; everyone else goes to Nautic Editor
  printf '<script>(function(){var a=null;try{a=JSON.parse(localStorage.getItem("ultranautic.account")||"null")}catch(e){}if(!a||String(a.name||"").toLowerCase()!=="outernautica"){location.replace("../nautic/"+location.search+location.hash)}})()</script>\n<style>\n'
  cat src/style.css
  cat src/studio.css
  printf '</style></head><body>\n'
  cat src/body.html
  printf '<script>\n'
  for f in src/js/*.js; do cat "$f"; printf '\n'; done
  printf '</script></body></html>\n'
} > index.html
