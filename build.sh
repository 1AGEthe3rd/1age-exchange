#!/bin/sh
set -eu
esbuild pillar.mjs --bundle --minify --format=iife --outfile=pillar.js
openssl dgst -sha384 -binary pillar.js | openssl base64 -A
