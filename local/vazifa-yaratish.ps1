# Windows'da qo'riqchi vazifa yaratadi: har 5 daqiqada donat va efir hodisalari kuzatuvchilarini tekshiradi, o'chgan bo'lsa yoqadi.
# FAQAT bitta kompyuterda ishlating (hozir: uy kompyuteri). Ikkinchi kompyuterda yaratmang.
$vbs = Join-Path $PSScriptRoot 'yashirin-yoqish.vbs'
$act = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`""
$trg = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$set = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
Register-ScheduledTask -TaskName 'YoutubeLiveCountKuzatuvchi' -Action $act -Trigger $trg -Settings $set -Description 'Donat va efir hodisalari kuzatuvchisi' -Force | Select-Object TaskName, State
# O'chirish: Unregister-ScheduledTask -TaskName YoutubeLiveCountKuzatuvchi -Confirm:$false
