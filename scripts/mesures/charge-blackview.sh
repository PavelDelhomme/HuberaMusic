#!/usr/bin/env bash
# Mesure le chargement musical sur le Blackview.
# Durée : DUREE_SEC (défaut 7200). Le journal est la sortie standard,
# conservée par journal-long.py. Une lecture qui n'avance pas est notée
# tout de suite. La mesure continue.
set -u
DEVICE="${DEVICE:-EEA9700PRO0014587}"
PKG="${PKG:-cloud.hubera.music}"
DUREE="${DUREE_SEC:-7200}"
fin=$((SECONDS + DUREE))
echo "MESURE debut=$(date '+%Y-%m-%d %H:%M:%S') appareil=$DEVICE paquet=$PKG duree=${DUREE}s"
adb -s "$DEVICE" shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 || true
sleep 3
dernier=""
dernier_appui=0
while (( SECONDS < fin )); do
  maintenant=$(date '+%H:%M:%S')
  reste=$((fin - SECONDS))
  ligne=$(adb -s "$DEVICE" shell dumpsys media_session 2>/dev/null | grep -m1 'PlaybackState {state=' || true)
  etat=$(printf '%s' "$ligne" | sed -n 's/.*PlaybackState {state=\([0-9]*\).*/\1/p')
  pos=$(printf '%s' "$ligne" | sed -n 's/.*position=\([0-9]*\).*/\1/p')
  etat=${etat:-inconnu}
  pos=${pos:--1}
  if [[ "$etat" != "3" && "$etat" != "6" ]]; then
    echo "PROBLEME $maintenant reste=${reste}s etat=$etat position=$pos lecture arretee"
    if (( SECONDS - dernier_appui > 120 )); then
      adb -s "$DEVICE" shell input keyevent 126 >/dev/null 2>&1 || true
      dernier_appui=$SECONDS
      echo "ACTION $maintenant KEYCODE_MEDIA_PLAY"
    fi
  elif [[ -n "$dernier" && "$pos" == "$dernier" ]]; then
    echo "PROBLEME $maintenant reste=${reste}s etat=$etat position=$pos position figee"
  else
    echo "OK $maintenant reste=${reste}s etat=$etat position=$pos"
  fi
  dernier="$pos"
  adb -s "$DEVICE" logcat -d -t 80 2>/dev/null \
    | grep -E 'No valid URL|public-audio|streamAuth|AUTHENTICATIONFAILED|Unable to resolve' \
    | tail -n 6 \
    | while IFS= read -r row; do
        echo "URL $maintenant $row"
      done
  sleep 30
done
echo "FIN code=0 $(date '+%Y-%m-%d %H:%M:%S')"
