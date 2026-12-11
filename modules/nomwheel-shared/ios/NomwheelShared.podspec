Pod::Spec.new do |s|
  s.name           = 'NomwheelShared'
  s.version        = '1.0.0'
  s.summary        = 'App Group data for the Nomwheel widget and Siri'
  s.description    = 'Local Expo module: writes widget/Siri data to the App Group, reloads widgets, relays Siri spin requests to JS.'
  s.author         = ''
  s.homepage       = 'https://example.invalid/nomwheel'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WidgetKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
