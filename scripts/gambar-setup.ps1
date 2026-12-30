# Mengambil gambar tiap halaman pemasang untuk panduan. Gambar dan letak tombolnya dicetak ke catatan.
param([string]$Setup)
Add-Type -AssemblyName System.Drawing, System.Windows.Forms, UIAutomationClient, UIAutomationTypes
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);'
$A = [System.Windows.Automation.AutomationElement]; $S = [System.Windows.Automation.TreeScope]; $semua = [System.Windows.Automation.Condition]::TrueCondition
$p = Start-Process $Setup -PassThru; Start-Sleep 12
function Jendela { foreach ($w in $A::RootElement.FindAll($S::Children, $semua)) { if ($w.Current.Name -match 'Vibetool' -and $w.Current.ClassName -eq '#32770') { return $w } } }
for ($i = 1; $i -le 8; $i++) {
  $w = $null; for ($k = 0; $k -lt 60 -and -not $w; $k++) { $w = Jendela; if (-not $w) { Start-Sleep 1 } }
  if (-not $w) { Write-Output 'Jendela pemasang sudah tertutup.'; break }
  try { $w.SetFocus() } catch { }; Start-Sleep 1; $r = $w.Current.BoundingRectangle
  $x = [int]$r.X + 7; $y = [int]$r.Y; $lb = [int]$r.Width - 14; $tg = [int]$r.Height - 7
  $b = New-Object System.Drawing.Bitmap $lb, $tg; $g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($x, $y, 0, 0, $b.Size); $m = New-Object System.IO.MemoryStream; $b.Save($m, [System.Drawing.Imaging.ImageFormat]::Png)
  $e = @(); foreach ($q in $w.FindAll($S::Descendants, $semua)) { $c = $q.Current; if ($c.Name -and -not $c.IsOffscreen) { $e += [ordered]@{ n = $c.Name.Substring(0, [Math]::Min(60, $c.Name.Length)); t = $c.ClassName; x = [int]$c.BoundingRectangle.X - $x; y = [int]$c.BoundingRectangle.Y - $y; w = [int]$c.BoundingRectangle.Width; h = [int]$c.BoundingRectangle.Height; a = $c.IsEnabled } } }
  Write-Output ("HALAMAN $i ${lb}x${tg} " + ($e | ConvertTo-Json -Compress)); Write-Output ("GAMBAR setup-$i.png " + [Convert]::ToBase64String($m.ToArray()))
  $t = $null; for ($k = 0; $k -lt 120 -and -not $t; $k++) { $w = Jendela; if ($w) { $t = $w.FindAll($S::Descendants, $semua) | Where-Object { $_.Current.ClassName -eq 'Button' -and $_.Current.IsEnabled -and ($_.Current.Name -replace '&', '') -match '^(Saya )?(Setuju|Lanjut|Pasang|Instal|Selesai|Tutup|I Agree|Next|Install|Finish)' } | Select-Object -First 1 }; if (-not $t) { Start-Sleep 1 } }
  if (-not $t) { Write-Output 'Tombol lanjut tidak ditemukan.'; break }
  Write-Output ('KLIK ' + $t.Current.Name); [void][W.U]::PostMessage([IntPtr]$t.Current.NativeWindowHandle, 0xF5, [IntPtr]::Zero, [IntPtr]::Zero); Start-Sleep 2
}
