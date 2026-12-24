Pod::Spec.new do |s|
  s.name           = 'MoviemigoPhone'
  s.version        = '1.0.0'
  s.summary        = 'What Moviemigo needs from the phone itself'
  s.author         = 'Alperen Aktürk'
  s.homepage       = 'https://github.com/alperenakturk/screen-with-me'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
