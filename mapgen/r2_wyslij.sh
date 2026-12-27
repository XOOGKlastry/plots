#!/usr/bin/env bash
# Wysyła pliki .pmtiles do Cloudflare R2 przez API zgodne z S3 (curl --aws-sigv4, bez dodatkowych narzędzi).
# Klucze w pliku POZA repozytorium (domyślnie C:/Users/kompu/Documents/mapgen/r2_klucz.txt), format:
#   R2_ACCOUNT=<Account ID>
#   R2_KEY=<Access Key ID>
#   R2_SECRET=<Secret Access Key>
#   R2_BUCKET=<nazwa bucketu>
# Użycie: bash r2_wyslij.sh <folder z plikami .pmtiles> [prefiks w buckecie, np. stare]
# Zanim cokolwiek wyśle, liczy miejsce w buckecie i przerywa, gdy po wysyłce przekroczyłoby LIMIT_MB (domyślnie 9800, darmowe jest 10 GB).
# Tylko sprawdzenie, bez wysyłki: SUCHO=1
# Pliki o tej samej wielkości co w buckecie są pomijane.
set -euo pipefail
KF="${R2_KLUCZ:-/c/Users/kompu/Documents/mapgen/r2_klucz.txt}"
# shellcheck disable=SC1090
source <(tr -d '\r' < "$KF")
SRC="${1:?folder z .pmtiles}"; PRE="${2:-stare}"
EP="https://${R2_ACCOUNT}.r2.cloudflarestorage.com/${R2_BUCKET}"
SIG=(--aws-sigv4 "aws:amz:auto:s3" --user "${R2_KEY}:${R2_SECRET}")
cd "$SRC"; n=0; skip=0; LIMIT_MB="${LIMIT_MB:-9800}"
# spis przychodzi po 1000 plików; wycinków podkładów (r2_obrazy.py) jest ponad 2000
LISTA=""; TOK=""
while :; do
  STR=$(curl -sf "${SIG[@]}" "$EP?${TOK:+continuation-token=$TOK&}list-type=2&max-keys=1000") || { echo "BŁĄD: nie mogę odczytać zawartości bucketu"; exit 1; }
  LISTA+="$STR"; grep -q "<IsTruncated>true" <<< "$STR" || break
  TOK=$(sed -nE 's/.*<NextContinuationToken>([^<]*)<.*/\1/p' <<< "$STR" | sed 's/%/%25/g; s/+/%2B/g; s/\//%2F/g; s/=/%3D/g')
  [ -n "$TOK" ] || { echo "BŁĄD: niepełny spis bucketu"; exit 1; }
done
ZDALNE=$(sed 's/<Contents>/\n/g' <<< "$LISTA" | sed -nE 's/.*<Key>([^<]*)<\/Key>.*<Size>([0-9]+)<\/Size>.*/\2 \1/p')
PO=$( { echo "$ZDALNE"; find . -name "*.pmtiles" | while IFS= read -r f; do echo "$(stat -c %s "$f") ${PRE:+$PRE/}${f#./}"; done; } | awk 'NF{s=$1; sub(/^[0-9]+ /,""); r[$0]=s} END{for(k in r)t+=r[k]; printf "%d", t/1000000}')
echo "miejsce: teraz $(awk '{t+=$1} END{printf "%d", t/1000000}' <<< "$ZDALNE") MB, po wysyłce $PO MB, limit $LIMIT_MB MB"
if [ "$PO" -gt "$LIMIT_MB" ]; then echo "STOP: przekroczony limit, nic nie wysłano"; exit 1; fi
if [ -n "${SUCHO:-}" ]; then exit 0; fi
while IFS= read -r f; do
  rel="${f#./}"; key="${PRE:+$PRE/}${rel}"; sz=$(stat -c %s "$f")
  have=$(curl -sI "${SIG[@]}" "$EP/$key" | tr -d '\r' | awk -F': ' 'tolower($1)=="content-length"{print $2}')
  if [ "$have" = "$sz" ]; then skip=$((skip+1)); continue; fi
  code=$(curl -s -o /dev/null -w "%{http_code}" "${SIG[@]}" -X PUT -H "Content-Type: application/vnd.pmtiles" \
    -H "Cache-Control: public, max-age=86400" -H "x-amz-content-sha256: UNSIGNED-PAYLOAD" --upload-file "$f" "$EP/$key")
  if [ "$code" != "200" ]; then echo "BŁĄD $code: $key"; exit 1; fi
  n=$((n+1)); echo "wysłano $key ($((sz/1000000)) MB)"
done < <(find . -name "*.pmtiles" | sort)
echo "gotowe: wysłano $n, bez zmian $skip"
