' Oynasiz ishga tushiradi (Windows vazifalar rejalashtiruvchisi har 5 daqiqada chaqiradi; ikkinchi nusxa ochilmaydi).
Set sh = CreateObject("WScript.Shell")
base = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File """ & base & "\donat-kuzatuvchi.ps1""", 0, False
sh.Run "powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File """ & base & "\events-kuzatuvchi.ps1""", 0, False
