# Abre o Hub com a plataforma simulada.  powershell -File testes\servir.ps1
#   http://localhost:8765/test    Hub com dados simulados
#   http://localhost:8765/testes  roda os testes e mostra o resultado
#   http://localhost:8765/        cópia local, sem IA
param($root = (Split-Path $PSScriptRoot), $port = 8765)
$root = (Resolve-Path $root).Path
$h = New-Object Net.HttpListener; $h.Prefixes.Add("http://localhost:$port/"); $h.Start()
$ty = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.png'='image/png';'.jpg'='image/jpeg'}
while ($true) {
  $c = $h.GetContext(); $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath)
  try {
    if ($p -in '/', '/test', '/testes') { $f = "$root\index.html" } elseif ($p -like '/testes/*') { $f = "$PSScriptRoot\" + $p.Substring(8) } else { $f = [IO.Path]::GetFullPath("$root$p") }
    if (-not ($f.StartsWith($root) -or $f.StartsWith($PSScriptRoot))) { throw 'fora da pasta' }
    $b = [IO.File]::ReadAllBytes($f)
    if ($p -in '/test', '/testes') {
      $t = [Text.Encoding]::UTF8.GetString($b).Replace('<head>', '<head><script src="/testes/simulador.js"></script>')
      if ($p -eq '/testes') { $t = $t.Replace('</body>', '<script src="/testes/testes.js"></script></body>') }
      $b = [Text.Encoding]::UTF8.GetBytes($t)
    }
    $c.Response.ContentType = $ty[[IO.Path]::GetExtension($f)]; $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.OutputStream.Write($b, 0, $b.Length)
  } catch { $c.Response.StatusCode = 404 }
  try { $c.Response.Close() } catch { }
}
