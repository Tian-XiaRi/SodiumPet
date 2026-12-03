!macro customInstall
  FileOpen $0 "$INSTDIR\installed.marker" w
  FileWrite $0 "installed"
  FileClose $0
!macroend

!macro customUnInstall
!macroend
