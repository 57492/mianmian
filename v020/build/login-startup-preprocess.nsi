; Syntax-only hook expansion: makensis /PPO login-startup-preprocess.nsi.
; No installer is produced and no registry operation is executed.
!include LogicLib.nsh
!define APP_ID "local.mianmian.desktop.v020.test"
!define APP_EXECUTABLE_FILENAME "Mianmian.exe"
!define isUpdated '"0" == "1"'
!include installer.nsh
Name "Startup hook syntax check"
OutFile "unused.exe"
Section
  !insertmacro customInstall
SectionEnd
Section Uninstall
  !insertmacro customUnInstall
SectionEnd
