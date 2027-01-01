#!/usr/bin/env bash
set -eu
set +x
umask 077
dir="$HOME/.config/garmin"
file="$dir/connect-personal-api-key"
if [[ -e "$file" || -L "$file" ]]; then
  printf '%s\n' "A Garmin key file already exists. Keeping it unchanged." "Run npm run verify:live to check it."
  exit 0
fi
printf '%s\n' 'Create your key at https://connect.garmin.com/app/settings/personalApiToken'
IFS= read -r -s -p 'Paste Garmin Personal API key (hidden): ' key
printf '\n'
if [[ -z "$key" || "$key" =~ [[:space:]] ]]; then
  printf '%s\n' 'Expected one non-empty key without whitespace.' >&2
  exit 1
fi
mkdir -p "$dir"
set -C
printf '%s\n' "$key" > "$file"
unset key
printf '%s\n' 'Saved the key outside the repository. Run npm run verify:live to check access.'
