# Mengambil gambar tiap halaman pemasang untuk panduan. Gambar dan letak tombolnya dicetak ke catatan.
param([string]$Setup)
Add-Type -AssemblyName System.Drawing, System.Windows.Forms, UIAutomationClient, UIAutomationTypes
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, IntPtr e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);'
$A = [System.Windows.Automation.AutomationElement]; $S = [System.Windows.Automation.TreeScope]; $semua = [System.Windows.Automation.Condition]::TrueCondition
$p = Start-Process $Setup -PassThru; Start-Sleep 12
function Jendela { foreach ($w in $A::RootElement.FindAll($S::Children, $semua)) { if ($w.Current.Name -match 'Vibetool' -and $w.Current.ClassName -eq '#32770') { return $w } } }
function Isi { $w = Jendela; if ($w) { ($w.FindAll($S::Descendants, $semua) | ForEach-Object { $_.Current.Name + $_.Current.NativeWindowHandle }) -join '|' } }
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
  if ($k -gt 2) { Start-Sleep 1; continue } # halaman sudah berganti selama ditunggu, ambil gambarnya dulu
  Write-Output ('KLIK ' + $t.Current.Name); $q = $t.Current.BoundingRectangle; $h = [IntPtr]$w.Current.NativeWindowHandle; [void][W.U]::SetForegroundWindow($h); $dulu = Isi
  [void][W.U]::SetCursorPos([int]($q.X + $q.Width / 2), [int]($q.Y + $q.Height / 2)); Start-Sleep -Milliseconds 400; [W.U]::mouse_event(2, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 80; [W.U]::mouse_event(4, 0, 0, 0, [IntPtr]::Zero); Start-Sleep 3
  if ((Isi) -eq $dulu) { Write-Output 'Klik tetikus tidak memindahkan halaman, dicoba lewat perintah tombol.'; [void][W.U]::PostMessage($h, 0x111, [IntPtr]1, [IntPtr]$t.Current.NativeWindowHandle); Start-Sleep 3 }
}
