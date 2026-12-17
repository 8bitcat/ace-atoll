# Appvärdena för bygget i WSL (kopierat från santa-surfer/ios-linux 2026-12-17; Poly Racket har bara en variant).
#   . ios-linux/variant.sh [ace]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-ace}
case "$VARIANT" in
  ace) APPNAMN=AceAtoll; BUNDLE=io.eightbitcat.aceatoll; APPID=6848499832; NAMN="Poly Racket"; SCHEMA=aceatoll ;;
  *) echo "okänd variant «$VARIANT» (bara ace)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
