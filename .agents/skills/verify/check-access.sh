#!/bin/bash
# Checks what a logged-out visitor can read from the live database.
# Read-only: it only sends GET requests with the public anon key from .env.
cd "$(dirname "$0")/../../.." || exit 1
[ -f .env ] || { echo "No .env here, so this check can't run."; exit 1; }
set -a; . ./.env; set +a
fail=0
check() { # name, expected (open|refused), path
  code=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$VITE_SUPABASE_URL/rest/v1/$3" -H "apikey: $VITE_SUPABASE_ANON_KEY")
  case "$2:$code" in
    open:2*|refused:401|refused:403) echo "ok    $1 ($2, $code)" ;;
    *) echo "FAIL  $1: expected $2, got $code"; fail=1 ;;
  esac
}
check "matches" open "matches?select=id&limit=1"
check "standings" open "standings?select=*&limit=1"
check "team form" open "team_form?select=code&limit=1"
check "head-to-head" open "head_to_head?select=pair_key&limit=1"
check "leaderboard" open "leaderboard?select=username&limit=1"
check "scored picks" open "scored_predictions?select=*&limit=1"
check "handles" open "profiles?select=id,username&limit=1"
check "who is admin" refused "profiles?select=is_admin&limit=1"
check "when players joined" refused "profiles?select=created_at&limit=1"
check "whole profiles" refused "profiles?select=*&limit=1"
check "popular picks function" refused "rpc/prediction_distributions"
check "handle lookup function" refused "rpc/username_available?name=test"
check "admin check function" refused "rpc/is_admin"
exit $fail
