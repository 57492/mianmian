!macro customInstallMode
  ; Keep the simple flow per-user and skip the installer-mode page.
  StrCpy $isForceCurrentInstall "1"
!macroend

; Only the official per-user identity grants access to login-startup settings.
!macro customInstall
  !if "${APP_ID}" == "local.mianmian.desktop.v020.test"
    FileOpen $R0 "$INSTDIR\mianmian-installed.txt" w
    FileWrite $R0 "local.mianmian.desktop.v020.test"
    FileClose $R0
  !endif
!macroend

!macro customUnInstall
  !if "${APP_ID}" == "local.mianmian.desktop.v020.test"
    ; An upgrade invokes the old uninstaller: retain the user's opt-in then.
    ${ifNot} ${isUpdated}
      ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "local.mianmian.desktop.v020.test.login"
      ; Electron quotes the executable only when its path needs quoting.
      StrCpy $R1 '$\"$INSTDIR\${APP_EXECUTABLE_FILENAME}$\" --mianmian-login-startup'
      StrCpy $R2 '$INSTDIR\${APP_EXECUTABLE_FILENAME} --mianmian-login-startup'
      ${if} $R0 == $R1
      ${orIf} $R0 == $R2
        ; Exact command match protects startup entries owned by other copies.
        DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "local.mianmian.desktop.v020.test.login"
        DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "local.mianmian.desktop.v020.test.login"
      ${endif}
    ${endif}
  !endif
!macroend
