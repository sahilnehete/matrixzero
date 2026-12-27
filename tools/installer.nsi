Target amd64-unicode
ManifestSupportedOS Win10
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
SetDatablockOptimize on
CRCCheck force
!include "MUI2.nsh"
!include "WinVer.nsh"
!define APP "Mark Zero"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Sahil.MarkZero"
Name "${APP}"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Mark Zero"
BrandingText "Build with AI by Sahil"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "CompanyName" "Sahil Nehete"
VIAddVersionKey "FileDescription" "Mark Zero Setup - Build with AI by Sahil"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 Sahil Nehete"
!define MUI_ICON "${BUILD}\app.ico"
!define MUI_UNICON "${BUILD}\app.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${BUILD}\welcome.bmp"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Welcome to Mark Zero"
!define MUI_WELCOMEPAGE_TEXT "Install Mark Zero and May for this Windows account. The offline assistant is included.$\r$\n$\r$\nClose any running copy of Mark Zero before continuing.$\r$\n$\r$\nBuild with AI by Sahil"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Mark Zero.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open Mark Zero"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${BUILD}\win\LICENSE.txt"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_OK "Mark Zero requires Windows 10 or later." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd
Section "Install"
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File /r "${BUILD}\win\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Mark Zero.lnk" "$INSTDIR\Mark Zero.exe" "" "$INSTDIR\Mark-Zero-${VERSION}.ico" 0
 CreateShortcut "$DESKTOP\Mark Zero.lnk" "$INSTDIR\Mark Zero.exe" "" "$INSTDIR\Mark-Zero-${VERSION}.ico" 0
 WriteRegStr HKCU "${KEY}" "DisplayName" "Mark Zero"
 WriteRegStr HKCU "${KEY}" "Publisher" "Sahil Nehete"
 WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Mark Zero.exe"
 WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
 WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegDWORD HKCU "${KEY}" "EstimatedSize" ${KB}
 WriteRegDWORD HKCU "${KEY}" "NoModify" 1
 WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 Delete "$SMPROGRAMS\Mark Zero.lnk"
 Delete "$DESKTOP\Mark Zero.lnk"
 DeleteRegKey HKCU "${KEY}"
 !include "${BUILD}\files.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
