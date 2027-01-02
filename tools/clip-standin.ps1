# Stand-in voice for a clip: the Windows computer voice reads one line into a WAV file and prints the start time of every word.
# Used only until the real voice is there. Called by tools/clip-audio.mjs.
param([string]$Text, [string]$Out, [string]$Culture = 'en-US', [int]$Rate = -2)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -eq $Culture } | Sort-Object { $_.VoiceInfo.Gender -ne 'Female' } | Select-Object -First 1
if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }
$s.Rate = $Rate
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$s.SetOutputToWaveFile($Out, $fmt)
$words = New-Object System.Collections.ArrayList
$s.add_SpeakProgress({ param($o, $e) [void]$words.Add(@($e.CharacterPosition, $e.AudioPosition.TotalSeconds)) })
$s.Speak($Text)
$s.SetOutputToNull(); $s.Dispose()
@{ voice = $(if ($v) { $v.VoiceInfo.Name } else { 'default' }); words = $words } | ConvertTo-Json -Depth 4 -Compress
