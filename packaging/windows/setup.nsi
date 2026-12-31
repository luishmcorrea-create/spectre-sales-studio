Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"
Name "Spectre Sales Studio"
OutFile "..\dist\Spectre-Sales-Studio-Setup-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Spectre Sales Studio"
SetCompressor /SOLID zlib
SetOverwrite off
BrandingText "Spectre Sales Studio   |   0.1.0-beta.1"
!define MUI_ICON ".work\Spectre.ico"
!define MUI_UNICON ".work\Spectre.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP ".work\Spectre.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP ".work\Spectre.bmp"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Spectre Sales Studio"
!define MUI_WELCOMEPAGE_TEXT "Crie sua apresentação no navegador. O exemplo funciona sem conexão e o PDF usa o Edge ou o Chrome já instalado.$\r$\n$\r$\nO Spectre ficará disponível no menu Iniciar para seu usuário do Windows. O instalador inclui o Node.js e os componentes necessários.$\r$\n$\r$\nSeus projetos ficam em uma pasta separada no computador."
!define MUI_FINISHPAGE_TITLE "Spectre instalado"
!define MUI_FINISHPAGE_TEXT "Comece por Explorar exemplo. Para voltar depois, abra Spectre Sales Studio no menu Iniciar.$\r$\n$\r$\nPara encerrar, use Ajuda no estúdio."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Abrir Spectre.cmd"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o Spectre no navegador"
!define MUI_FINISHPAGE_RUN_FUNCTION OpenStudio
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
Var testRun
Function .onInit
 SetShellVarContext current
 StrCpy $testRun "0"
 ${IfNot} ${RunningX64}
   MessageBox MB_ICONSTOP "Este piloto requer Windows x64." /SD IDOK
   SetErrorLevel 2
   Abort
 ${EndIf}
 ${GetParameters} $0
 ClearErrors
 ${GetOptions} $0 "/TEST" $1
 ${IfNot} ${Errors}
   StrCpy $testRun "1"
   StrCpy $INSTDIR "$TEMP\Spectre Sales Studio"
 ${Else}
   IfSilent 0 +3
   SetErrorLevel 3
   Abort
   StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Spectre Sales Studio"
 ${EndIf}
 IfFileExists "$INSTDIR\*.*" 0 newFolder
 MessageBox MB_ICONSTOP "A pasta do Spectre já existe. Encerre a versão anterior e use Desinstalar.exe na pasta do aplicativo antes de reinstalar. Seus projetos serão mantidos." /SD IDOK
 SetErrorLevel 4
 Abort
 newFolder:
FunctionEnd
Function OpenStudio
 StrCmp $testRun "1" done
 SetOutPath "$INSTDIR"
 ExecShell "open" "$INSTDIR\Abrir Spectre.cmd" "" SW_SHOWMINIMIZED
 done:
FunctionEnd
Section "Spectre Sales Studio"
 SetOutPath "$INSTDIR"
 File /r ".work\app\*"
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 StrCmp $testRun "1" done
 CreateShortcut "$SMPROGRAMS\Spectre Sales Studio.lnk" "$INSTDIR\Abrir Spectre.cmd" "" "$INSTDIR\Spectre.ico" 0 SW_SHOWMINIMIZED
 done:
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 StrCmp "$INSTDIR" "$LOCALAPPDATA\Programs\Spectre Sales Studio" 0 +2
 Delete "$SMPROGRAMS\Spectre Sales Studio.lnk"
 !include ".work\remove-files.nsh"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
