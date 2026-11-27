$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $version = '1.0.4370.26'
    $package = "sdk\webview2-$version"
    if (!(Test-Path "$package\lib\net462\Microsoft.Web.WebView2.Core.dll")) {
        New-Item sdk -ItemType Directory -Force | Out-Null
        Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile "sdk\$version.zip"
        Expand-Archive "sdk\$version.zip" $package -Force
    }
    New-Item -ItemType Directory -Force bin | Out-Null
    foreach ($source in @("$package\lib\net462\Microsoft.Web.WebView2.Core.dll","$package\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$package\runtimes\win-x64\native\WebView2Loader.dll")) {
        $dest = Join-Path bin (Split-Path $source -Leaf)
        if (!(Test-Path $dest) -or (Get-FileHash $source).Hash -ne (Get-FileHash $dest).Hash) { Copy-Item $source $dest -Force }
    }
    & "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /out:bin\Mervive.exe /win32icon:assets\Mervive.ico /resource:assets\Mervive.ico,Mervive.ico /resource:LessonExport.js,LessonExport.js /resource:PromptNavigation.js,PromptNavigation.js /reference:System.Web.Extensions.dll /reference:bin\Microsoft.Web.WebView2.Core.dll /reference:bin\Microsoft.Web.WebView2.WinForms.dll Browser.cs LessonExport.cs
    if ($LASTEXITCODE) { throw 'Browser compilation failed.' }
} finally {
    Pop-Location
}
